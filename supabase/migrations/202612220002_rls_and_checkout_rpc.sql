-- Phase 2: Row Level Security (RLS) Policies & Transactional Checkout RPC

-- Enable RLS across all public tables
ALTER TABLE public.catalogue_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fit_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outfits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outfit_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fit_feedback ENABLE ROW LEVEL SECURITY;

-- Catalogue: publicly readable, never publicly writable
DROP POLICY IF EXISTS "Public read catalogue_sources" ON public.catalogue_sources;
CREATE POLICY "Public read catalogue_sources" ON public.catalogue_sources FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public read products" ON public.products;
CREATE POLICY "Public read products" ON public.products FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public read product_images" ON public.product_images;
CREATE POLICY "Public read product_images" ON public.product_images FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public read product_variants" ON public.product_variants;
CREATE POLICY "Public read product_variants" ON public.product_variants FOR SELECT USING (true);

-- Profiles: user-owned
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Fit Profiles: strictly private to owner
DROP POLICY IF EXISTS "Users manage own fit_profile" ON public.fit_profiles;
CREATE POLICY "Users manage own fit_profile" ON public.fit_profiles
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Outfits: public read when is_public = true, owner full control
DROP POLICY IF EXISTS "Read public or own outfits" ON public.outfits;
CREATE POLICY "Read public or own outfits" ON public.outfits
  FOR SELECT USING (is_public = true OR auth.uid() = owner_id);
DROP POLICY IF EXISTS "Insert own outfit" ON public.outfits;
CREATE POLICY "Insert own outfit" ON public.outfits
  FOR INSERT WITH CHECK (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Update own outfit" ON public.outfits;
CREATE POLICY "Update own outfit" ON public.outfits
  FOR UPDATE USING (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Delete own outfit" ON public.outfits;
CREATE POLICY "Delete own outfit" ON public.outfits
  FOR DELETE USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Read outfit_items of visible outfits" ON public.outfit_items;
CREATE POLICY "Read outfit_items of visible outfits" ON public.outfit_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.outfits o
      WHERE o.id = outfit_id AND (o.is_public = true OR o.owner_id = auth.uid())
    )
  );
DROP POLICY IF EXISTS "Manage outfit_items of own outfits" ON public.outfit_items;
CREATE POLICY "Manage outfit_items of own outfits" ON public.outfit_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.outfits o WHERE o.id = outfit_id AND o.owner_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.outfits o WHERE o.id = outfit_id AND o.owner_id = auth.uid())
  );

-- Carts & Cart Items: strictly owner-only
DROP POLICY IF EXISTS "Users manage own cart" ON public.carts;
CREATE POLICY "Users manage own cart" ON public.carts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own cart_items" ON public.cart_items;
CREATE POLICY "Users manage own cart_items" ON public.cart_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  );

-- Orders & Order Items: strictly owner-only
DROP POLICY IF EXISTS "Users read own orders" ON public.orders;
CREATE POLICY "Users read own orders" ON public.orders
  FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users insert own orders" ON public.orders;
CREATE POLICY "Users insert own orders" ON public.orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users read own order_items" ON public.order_items;
CREATE POLICY "Users read own order_items" ON public.order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "Users insert own order_items" ON public.order_items;
CREATE POLICY "Users insert own order_items" ON public.order_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );

-- Fit Feedback: owner can insert/read own; aggregated insights exposed via SECURITY DEFINER RPC
DROP POLICY IF EXISTS "Users read own fit_feedback" ON public.fit_feedback;
CREATE POLICY "Users read own fit_feedback" ON public.fit_feedback
  FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users insert own fit_feedback" ON public.fit_feedback;
CREATE POLICY "Users insert own fit_feedback" ON public.fit_feedback
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );

-- Transactional Checkout RPC (atomic order + items creation, server-side price & stock check)
CREATE OR REPLACE FUNCTION public.place_order_tx(
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_address_summary TEXT,
  p_coupon_code TEXT,
  p_items JSONB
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

  -- Authoritative discount calculation
  IF v_coupon = 'OUTFIT15' THEN
    v_discount_paise := ROUND(v_subtotal_paise * 0.15);
  ELSIF v_coupon = 'MYNTRA10' THEN
    v_discount_paise := ROUND(v_subtotal_paise * 0.10);
  ELSIF v_coupon <> '' THEN
    RAISE EXCEPTION 'Invalid coupon code: %', v_coupon;
  END IF;

  v_total_paise := GREATEST(0, v_subtotal_paise - v_discount_paise);
  v_order_number := 'MYN-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD((FLOOR(RANDOM() * 9000 + 1000))::TEXT, 4, '0');

  INSERT INTO public.orders (
    order_number, user_id, customer_name, customer_email, address_summary,
    coupon_code, subtotal_paise, discount_paise, total_paise, status, is_simulation
  ) VALUES (
    v_order_number, v_user_id, p_customer_name, p_customer_email, p_address_summary,
    NULLIF(v_coupon, ''), v_subtotal_paise, v_discount_paise, v_total_paise, 'Confirmed (Simulation)', true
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

-- Safe non-PII aggregated Store Insights RPC
CREATE OR REPLACE FUNCTION public.get_store_insights()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_orders INTEGER;
  v_total_feedback INTEGER;
  v_avg_confidence INTEGER;
  v_return_rate INTEGER;
  v_total_saved_outfits INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_total_orders FROM public.orders;
  SELECT COUNT(*) INTO v_total_feedback FROM public.fit_feedback;
  SELECT COALESCE(ROUND(AVG(fit_confidence)), 0) INTO v_avg_confidence
    FROM public.order_items WHERE fit_confidence IS NOT NULL;
  SELECT CASE WHEN v_total_feedback > 0
    THEN ROUND((COUNT(*) FILTER (WHERE outcome <> 'Keep')::NUMERIC / v_total_feedback) * 100)
    ELSE 0 END INTO v_return_rate
    FROM public.fit_feedback;
  SELECT COALESCE(SUM(saves_count), 0) INTO v_total_saved_outfits FROM public.outfits WHERE is_public = true;

  RETURN jsonb_build_object(
    'totalOrders', v_total_orders,
    'totalFeedback', v_total_feedback,
    'avgFitConfidence', v_avg_confidence,
    'returnExchangeRate', v_return_rate,
    'totalSavedOutfits', v_total_saved_outfits
  );
END;
$$;
