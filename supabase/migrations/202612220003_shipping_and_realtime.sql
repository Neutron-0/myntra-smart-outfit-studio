-- Path B Enhancement: Shipping charges, pincode, delivery method, and realtime stock publication

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS pincode TEXT,
  ADD COLUMN IF NOT EXISTS delivery_method TEXT NOT NULL DEFAULT 'standard'
    CHECK (delivery_method IN ('standard', 'express')),
  ADD COLUMN IF NOT EXISTS shipping_paise INTEGER NOT NULL DEFAULT 0
    CHECK (shipping_paise >= 0);

-- Update transactional checkout RPC to accept pincode & delivery method
-- and calculate authoritative shipping fee server-side.
CREATE OR REPLACE FUNCTION public.place_order_tx(
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_address_summary TEXT,
  p_coupon_code TEXT,
  p_items JSONB,
  p_pincode TEXT DEFAULT NULL,
  p_delivery_method TEXT DEFAULT 'standard'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_order_id UUID;
  v_order_number TEXT;
  v_subtotal_paise INTEGER := 0;
  v_discount_paise INTEGER := 0;
  v_shipping_paise INTEGER := 0;
  v_total_paise INTEGER := 0;
  v_item JSONB;
  v_product RECORD;
  v_variant RECORD;
  v_qty INTEGER;
  v_coupon TEXT := UPPER(COALESCE(NULLIF(TRIM(p_coupon_code), ''), ''));
  v_delivery TEXT := LOWER(COALESCE(NULLIF(TRIM(p_delivery_method), ''), 'standard'));
  v_pincode TEXT := NULLIF(TRIM(COALESCE(p_pincode, '')), '');
  v_prefix2 TEXT := '';
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place order';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  IF v_delivery NOT IN ('standard', 'express') THEN
    RAISE EXCEPTION 'Invalid delivery method: %', v_delivery;
  END IF;

  IF v_pincode IS NOT NULL AND v_pincode !~ '^[1-9][0-9]{5}$' THEN
    RAISE EXCEPTION 'Invalid Indian pincode: %', v_pincode;
  END IF;

  IF v_pincode IS NOT NULL THEN
    v_prefix2 := SUBSTRING(v_pincode FROM 1 FOR 2);
    IF v_prefix2 IN ('00', '99') THEN
      RAISE EXCEPTION 'Pincode % is not serviceable', v_pincode;
    END IF;
  END IF;

  -- Pass 1: Validate products, variants, stock, and compute authoritative subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;
    IF v_qty IS NULL OR v_qty <= 0 OR v_qty > 20 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    SELECT id, price_paise INTO v_product
    FROM public.products
    WHERE id = (v_item->>'productId')::UUID;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found: %', v_item->>'productId';
    END IF;

    SELECT id, product_id, size_code, availability_status, stock_qty INTO v_variant
    FROM public.product_variants
    WHERE id = (v_item->>'variantId')::UUID AND product_id = v_product.id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Variant not found for product: %', v_product.id;
    END IF;

    IF v_variant.availability_status = 'out_of_stock' THEN
      RAISE EXCEPTION 'Variant % is out of stock', v_variant.size_code;
    END IF;

    IF v_variant.stock_qty IS NOT NULL AND v_variant.stock_qty < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for size %', v_variant.size_code;
    END IF;

    v_subtotal_paise := v_subtotal_paise + (v_product.price_paise * v_qty);
  END LOOP;

  -- Authoritative discount calculation
  IF v_coupon = 'OUTFIT15' THEN
    v_discount_paise := ROUND(v_subtotal_paise * 0.15);
  ELSIF v_coupon = 'MYNTRA10' THEN
    v_discount_paise := ROUND(v_subtotal_paise * 0.10);
  ELSIF v_coupon <> '' THEN
    RAISE EXCEPTION 'Invalid coupon code: %', v_coupon;
  END IF;

  -- Authoritative shipping calculation (matches src/lib/shipping.ts)
  IF v_delivery = 'express' THEN
    v_shipping_paise := 14900;
  ELSIF v_subtotal_paise >= 149900 THEN
    v_shipping_paise := 0;
  ELSE
    v_shipping_paise := 7900;
  END IF;

  IF v_prefix2 IN ('19', '34', '73', '74', '78', '79') THEN
    v_shipping_paise := v_shipping_paise + 4900;
  END IF;

  v_total_paise := GREATEST(0, v_subtotal_paise - v_discount_paise) + v_shipping_paise;
  v_order_number := 'MYN-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD((FLOOR(RANDOM() * 9000 + 1000))::TEXT, 4, '0');

  INSERT INTO public.orders (
    order_number, user_id, customer_name, customer_email, address_summary,
    pincode, delivery_method, coupon_code,
    subtotal_paise, discount_paise, shipping_paise, total_paise,
    status, is_simulation
  ) VALUES (
    v_order_number, v_user_id, p_customer_name, p_customer_email, p_address_summary,
    v_pincode, v_delivery, NULLIF(v_coupon, ''),
    v_subtotal_paise, v_discount_paise, v_shipping_paise, v_total_paise,
    'Confirmed (Simulation)', true
  )
  RETURNING id INTO v_order_id;

  -- Pass 2: Insert order items & decrement tracked stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;
    SELECT price_paise INTO v_product FROM public.products WHERE id = (v_item->>'productId')::UUID;
    SELECT id, size_code, stock_qty INTO v_variant FROM public.product_variants WHERE id = (v_item->>'variantId')::UUID;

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
      NULLIF(v_item->>'fitConfidence', '')::INTEGER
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

-- Enable Supabase Realtime on product_variants for live inventory updates
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.product_variants;
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;
  END IF;
END
$$;
