-- Phase 3: Corrective Architectural Migration
-- Preserves existing migration history (0001, 0002).
-- Safe to apply in order on fresh or previously migrated databases.

-- 1. Add missing department column to public.products (P0-1)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT 'Unisex';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_department_check'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_department_check
      CHECK (department IN ('Men', 'Women', 'Unisex'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_products_dept_cat_occ
  ON public.products (department, category, occasion);

CREATE INDEX IF NOT EXISTS idx_products_brand
  ON public.products (brand);

CREATE INDEX IF NOT EXISTS idx_products_garment_fit
  ON public.products (garment_fit);

-- 2. Add missing supporting tables with strict ownership & timestamps
CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlists_user ON public.wishlists (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.recently_viewed (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_recently_viewed_user ON public.recently_viewed (user_id, viewed_at DESC);

CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  preferred_department TEXT CHECK (preferred_department IN ('Men', 'Women', 'Unisex')),
  preferred_budget_paise INTEGER CHECK (preferred_budget_paise IS NULL OR preferred_budget_paise >= 0),
  preferred_occasion TEXT CHECK (preferred_occasion IN ('Casual', 'Ethnic', 'Party', 'Office')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (char_length(event_type) BETWEEN 2 AND 80),
  entity_type TEXT,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_type_time
  ON public.analytics_events (event_type, created_at DESC);

-- Enable RLS on new tables
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recently_viewed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Strict owner-only RLS policies on new tables
DROP POLICY IF EXISTS "Users manage own wishlists" ON public.wishlists;
CREATE POLICY "Users manage own wishlists" ON public.wishlists
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own recently_viewed" ON public.recently_viewed;
CREATE POLICY "Users manage own recently_viewed" ON public.recently_viewed
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own user_preferences" ON public.user_preferences;
CREATE POLICY "Users manage own user_preferences" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users insert own analytics_events" ON public.analytics_events;
CREATE POLICY "Authenticated users insert own analytics_events" ON public.analytics_events
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND (user_id IS NULL OR user_id = auth.uid()));

DROP POLICY IF EXISTS "Users read own analytics_events" ON public.analytics_events;
CREATE POLICY "Users read own analytics_events" ON public.analytics_events
  FOR SELECT USING (auth.uid() = user_id);

-- 3. Tighten orders/order_items RLS so clients CANNOT forge totals by bypassing place_order_tx (P0-3)
DROP POLICY IF EXISTS "Users insert own orders" ON public.orders;
DROP POLICY IF EXISTS "Users insert own order_items" ON public.order_items;

-- 4. Tighten fit_feedback INSERT RLS to verify order_item ownership + product/variant match (P0-4)
DROP POLICY IF EXISTS "Users insert own fit_feedback" ON public.fit_feedback;
CREATE POLICY "Users insert own fit_feedback" ON public.fit_feedback
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE oi.id = order_item_id
        AND oi.order_id = order_id
        AND oi.product_id = product_id
        AND oi.variant_id = variant_id
        AND o.user_id = auth.uid()
    )
  );

-- 5. Collision-safe sequence for order numbers (P3-3)
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START WITH 100001;

-- 6. Fix place_order_tx: SECURITY DEFINER so stock decrements work under RLS (P0-2)
CREATE OR REPLACE FUNCTION public.place_order_tx(
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_address_summary TEXT,
  p_coupon_code TEXT,
  p_items JSONB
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
  v_product RECORD;
  v_variant RECORD;
  v_qty INTEGER;
  v_coupon TEXT := UPPER(COALESCE(NULLIF(TRIM(p_coupon_code), ''), ''));
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place order';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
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
    coupon_code, subtotal_paise, discount_paise, total_paise, status, is_simulation
  ) VALUES (
    v_order_number, v_user_id, p_customer_name, p_customer_email, p_address_summary,
    NULLIF(v_coupon, ''), v_subtotal_paise, v_discount_paise, v_total_paise, 'Confirmed (Simulation)', true
  )
  RETURNING id INTO v_order_id;

  -- Pass 2: Insert order items & decrement tracked stock atomically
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

-- 7. Atomic outfit creation RPC (P2-4)
CREATE OR REPLACE FUNCTION public.create_outfit_tx(
  p_share_code TEXT,
  p_title TEXT,
  p_occasion TEXT,
  p_is_public BOOLEAN,
  p_items JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_outfit_id UUID;
  v_item JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to save outfit';
  END IF;

  INSERT INTO public.outfits (share_code, owner_id, title, occasion, is_public, saves_count)
  VALUES (p_share_code, v_user_id, p_title, p_occasion, p_is_public, 1)
  RETURNING id INTO v_outfit_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    INSERT INTO public.outfit_items (outfit_id, product_id, slot)
    VALUES (
      v_outfit_id,
      (v_item->>'productId')::UUID,
      v_item->>'slot'
    );
  END LOOP;

  RETURN v_outfit_id;
END;
$$;

-- 8. Safe non-PII product feedback skew RPC (P0-5)
CREATE OR REPLACE FUNCTION public.get_product_feedback_skew(
  p_product_id UUID,
  p_selected_size TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_small INTEGER := 0;
  v_large INTEGER := 0;
  v_total INTEGER := 0;
BEGIN
  SELECT
    COUNT(*) FILTER (WHERE fit_rating IN ('Runs Small', 'Too Short')),
    COUNT(*) FILTER (WHERE fit_rating IN ('Runs Large', 'Too Long')),
    COUNT(*)
  INTO v_small, v_large, v_total
  FROM public.fit_feedback
  WHERE product_id = p_product_id
    AND (p_selected_size IS NULL OR selected_size = p_selected_size);

  RETURN jsonb_build_object(
    'runsSmallCount', COALESCE(v_small, 0),
    'runsLargeCount', COALESCE(v_large, 0),
    'totalCount', COALESCE(v_total, 0)
  );
END;
$$;

-- Restrict direct invocation privileges appropriately
REVOKE ALL ON FUNCTION public.place_order_tx(TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order_tx(TEXT, TEXT, TEXT, TEXT, JSONB) TO authenticated;

REVOKE ALL ON FUNCTION public.create_outfit_tx(TEXT, TEXT, TEXT, BOOLEAN, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_outfit_tx(TEXT, TEXT, TEXT, BOOLEAN, JSONB) TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_product_feedback_skew(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_store_insights() TO anon, authenticated;
