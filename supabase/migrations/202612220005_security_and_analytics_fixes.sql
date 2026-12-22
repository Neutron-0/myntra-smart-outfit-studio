-- Phase 2 Audit: Corrective Security, Commerce & Analytics Migration
-- Preserves existing migration history (0001, 0002, 0003).
-- Fixes real defects discovered during independent review of migration 0003.

-- 1. P0 FIX: Qualify fit_feedback.* columns inside RLS EXISTS subquery.
--    In migration 0003, unqualified order_id/product_id/variant_id resolved
--    to oi.order_id = oi.order_id (self-comparison, always true).
DROP POLICY IF EXISTS "Users insert own fit_feedback" ON public.fit_feedback;
CREATE POLICY "Users insert own fit_feedback" ON public.fit_feedback
  FOR INSERT WITH CHECK (
    auth.uid() = fit_feedback.user_id AND
    EXISTS (
      SELECT 1
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE oi.id = fit_feedback.order_item_id
        AND oi.order_id = fit_feedback.order_id
        AND oi.product_id = fit_feedback.product_id
        AND oi.variant_id = fit_feedback.variant_id
        AND o.user_id = auth.uid()
    )
  );

-- 2. P1: Order idempotency key to prevent accidental duplicate checkouts
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_user_idempotency
  ON public.orders (user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 3. P0/P1 FIX: Harden place_order_tx against duplicate variantId overselling
--    and support optional p_idempotency_key.
CREATE OR REPLACE FUNCTION public.place_order_tx(
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_address_summary TEXT,
  p_coupon_code TEXT,
  p_items JSONB,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_order_id UUID;
  v_order_number TEXT;
  v_subtotal_paise INTEGER := 0;
  v_discount_paise INTEGER := 0;
  v_total_paise INTEGER := 0;
  v_item JSONB;
  v_agg RECORD;
  v_product RECORD;
  v_variant RECORD;
  v_qty INTEGER;
  v_conf_raw TEXT;
  v_conf INTEGER;
  v_coupon TEXT := UPPER(COALESCE(NULLIF(TRIM(p_coupon_code), ''), ''));
  v_idem_key TEXT := NULLIF(TRIM(COALESCE(p_idempotency_key, '')), '');
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place order';
  END IF;

  -- Idempotency check: return existing order for same user + key
  IF v_idem_key IS NOT NULL THEN
    SELECT id INTO v_order_id
    FROM public.orders
    WHERE user_id = v_user_id AND idempotency_key = v_idem_key;

    IF FOUND THEN
      RETURN v_order_id;
    END IF;
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  -- Pass 1: Aggregate requested quantities per (productId, variantId) so duplicate
  -- lines in the same checkout payload cannot bypass stock checks.
  FOR v_agg IN
    SELECT
      (el->>'productId')::UUID AS product_id,
      (el->>'variantId')::UUID AS variant_id,
      SUM((el->>'quantity')::INTEGER)::INTEGER AS total_qty
    FROM jsonb_array_elements(p_items) AS el
    GROUP BY (el->>'productId')::UUID, (el->>'variantId')::UUID
    ORDER BY (el->>'variantId')::UUID
  LOOP
    IF v_agg.total_qty IS NULL OR v_agg.total_qty <= 0 OR v_agg.total_qty > 20 THEN
      RAISE EXCEPTION 'Invalid item quantity for variant %', v_agg.variant_id;
    END IF;

    SELECT id, price_paise INTO v_product
    FROM public.products
    WHERE id = v_agg.product_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found: %', v_agg.product_id;
    END IF;

    SELECT id, product_id, size_code, availability_status, stock_qty INTO v_variant
    FROM public.product_variants
    WHERE id = v_agg.variant_id AND product_id = v_product.id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Variant not found for product: %', v_product.id;
    END IF;

    IF v_variant.availability_status = 'out_of_stock' THEN
      RAISE EXCEPTION 'Variant % is out of stock', v_variant.size_code;
    END IF;

    IF v_variant.stock_qty IS NOT NULL AND v_variant.stock_qty < v_agg.total_qty THEN
      RAISE EXCEPTION 'Insufficient stock for size %', v_variant.size_code;
    END IF;

    v_subtotal_paise := v_subtotal_paise + (v_product.price_paise * v_agg.total_qty);
  END LOOP;

  -- Authoritative discount calculation (mirrors src/modules/commerce/domain/pricing.ts)
  IF v_coupon = 'OUTFIT15' THEN
    v_discount_paise := ROUND(v_subtotal_paise * 0.15);
  ELSIF v_coupon = 'MYNTRA10' THEN
    v_discount_paise := ROUND(v_subtotal_paise * 0.10);
  ELSIF v_coupon <> '' THEN
    RAISE EXCEPTION 'Invalid coupon code: %', v_coupon;
  END IF;

  v_total_paise := GREATEST(0, v_subtotal_paise - v_discount_paise);
  v_order_number := 'MYN-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(nextval('public.order_number_seq')::TEXT, 6, '0');

  INSERT INTO public.orders (
    order_number, user_id, customer_name, customer_email, address_summary,
    coupon_code, subtotal_paise, discount_paise, total_paise, status,
    is_simulation, idempotency_key
  ) VALUES (
    v_order_number, v_user_id, p_customer_name, p_customer_email, p_address_summary,
    NULLIF(v_coupon, ''), v_subtotal_paise, v_discount_paise, v_total_paise,
    'Confirmed (Simulation)', true, v_idem_key
  )
  RETURNING id INTO v_order_id;

  -- Pass 2: Insert order items & decrement tracked stock atomically
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;
    v_conf_raw := NULLIF(TRIM(COALESCE(v_item->>'fitConfidence', '')), '');
    v_conf := CASE
      WHEN v_conf_raw ~ '^[0-9]+$' THEN LEAST(100, GREATEST(0, v_conf_raw::INTEGER))
      ELSE NULL
    END;

    SELECT price_paise INTO v_product
    FROM public.products
    WHERE id = (v_item->>'productId')::UUID;

    SELECT id, size_code, stock_qty INTO v_variant
    FROM public.product_variants
    WHERE id = (v_item->>'variantId')::UUID;

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, selected_size, quantity,
      unit_price_paise, recommended_size, fit_confidence
    ) VALUES (
      v_order_id,
      (v_item->>'productId')::UUID,
      v_variant.id,
      v_variant.size_code,
      v_qty,
      v_product.price_paise,
      NULLIF(v_item->>'recommendedSize', ''),
      v_conf
    );

    IF v_variant.stock_qty IS NOT NULL THEN
      UPDATE public.product_variants
      SET stock_qty = stock_qty - v_qty,
          availability_status = CASE WHEN stock_qty - v_qty <= 0 THEN 'out_of_stock' ELSE 'in_stock' END
      WHERE id = v_variant.id;
    END IF;
  END LOOP;

  RETURN v_order_id;
END;
$$;

-- 4. P1 FIX: Non-PII global store insights breakdown RPC so topSizingIssues,
--    returnReasons, and productFitHealth match global KPIs under RLS.
CREATE OR REPLACE FUNCTION public.get_store_insights_detailed()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_kpis JSONB;
  v_feedback_rows JSONB;
BEGIN
  v_kpis := public.get_store_insights();

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'productId', f.product_id,
        'productName', COALESCE(p.name, 'Unknown'),
        'productBrand', COALESCE(p.brand, ''),
        'productCategory', COALESCE(p.category, 'Tops'),
        'selectedSize', f.selected_size,
        'fitRating', f.fit_rating,
        'outcome', f.outcome,
        'returnReason', f.return_reason
      )
    ),
    '[]'::jsonb
  )
  INTO v_feedback_rows
  FROM public.fit_feedback f
  LEFT JOIN public.products p ON p.id = f.product_id;

  RETURN jsonb_build_object(
    'kpis', v_kpis,
    'feedbackRows', v_feedback_rows
  );
END;
$$;

-- Remove old 5-arg overload ambiguity only if safe; keep explicit grants
REVOKE ALL ON FUNCTION public.place_order_tx(TEXT, TEXT, TEXT, TEXT, JSONB, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order_tx(TEXT, TEXT, TEXT, TEXT, JSONB, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.get_store_insights_detailed() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_store_insights_detailed() TO anon, authenticated;
