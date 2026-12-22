-- Phase 2: Normalized PostgreSQL Schema for Myntra Smart Outfit Builder & Size-Confidence Storefront
-- Monetary values are stored as integer paise (INR * 100) to avoid floating-point rounding bugs.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Catalogue Sources (Provenance)
CREATE TABLE IF NOT EXISTS public.catalogue_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  provider_product_id TEXT NOT NULL,
  source_url TEXT,
  licence_terms TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'unverified', 'demo_only')),
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, provider_product_id)
);

-- 2. Products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  external_id TEXT NOT NULL,
  source_id UUID REFERENCES public.catalogue_sources(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Tops', 'Bottoms', 'Footwear', 'Accessories')),
  product_type TEXT NOT NULL,
  occasion TEXT NOT NULL CHECK (occasion IN ('Casual', 'Ethnic', 'Party', 'Office')),
  description TEXT NOT NULL,
  color TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  fabric TEXT NOT NULL,
  garment_fit TEXT NOT NULL CHECK (garment_fit IN ('Slim', 'Regular', 'Relaxed', 'Oversized')),
  price_paise INTEGER NOT NULL CHECK (price_paise >= 0),
  mrp_paise INTEGER NOT NULL CHECK (mrp_paise >= price_paise),
  currency TEXT NOT NULL DEFAULT 'INR',
  source_url TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  is_demo BOOLEAN NOT NULL DEFAULT false,
  last_verified_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_products_category_occasion ON public.products (category, occasion);
CREATE INDEX IF NOT EXISTS idx_products_price_paise ON public.products (price_paise);

-- 3. Product Images
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  source_url TEXT,
  licence_info TEXT NOT NULL,
  attribution TEXT,
  verified BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images (product_id);

-- 4. Product Variants (Size-level availability & garment measurements)
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size_code TEXT NOT NULL CHECK (size_code IN ('S', 'M', 'L', 'XL', 'Free Size')),
  availability_status TEXT NOT NULL CHECK (availability_status IN ('in_stock', 'out_of_stock', 'unknown')),
  stock_qty INTEGER CHECK (stock_qty IS NULL OR stock_qty >= 0),
  chest_cm NUMERIC(5, 1),
  waist_cm NUMERIC(5, 1),
  length_cm NUMERIC(5, 1),
  shoulder_cm NUMERIC(5, 1),
  size_chart_source TEXT,
  last_verified_at TIMESTAMPTZ,
  UNIQUE (product_id, size_code)
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product_size ON public.product_variants (product_id, size_code);

-- 5. User Profiles (linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Fit Profiles (Private user-owned body measurements)
CREATE TABLE IF NOT EXISTS public.fit_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  height_cm INTEGER NOT NULL CHECK (height_cm BETWEEN 120 AND 230),
  weight_kg INTEGER NOT NULL CHECK (weight_kg BETWEEN 30 AND 200),
  preferred_fit TEXT NOT NULL CHECK (preferred_fit IN ('Slim', 'Regular', 'Relaxed')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Outfits & Outfit Items
CREATE TABLE IF NOT EXISTS public.outfits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_code TEXT UNIQUE NOT NULL,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  occasion TEXT NOT NULL CHECK (occasion IN ('Casual', 'Ethnic', 'Party', 'Office')),
  is_public BOOLEAN NOT NULL DEFAULT true,
  saves_count INTEGER NOT NULL DEFAULT 1 CHECK (saves_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.outfit_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outfit_id UUID NOT NULL REFERENCES public.outfits(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  slot TEXT NOT NULL CHECK (slot IN ('top', 'bottom', 'footwear', 'accessory')),
  UNIQUE (outfit_id, slot)
);

CREATE INDEX IF NOT EXISTS idx_outfits_share_code ON public.outfits (share_code);
CREATE INDEX IF NOT EXISTS idx_outfits_owner ON public.outfits (owner_id);

-- 8. Carts & Cart Items
CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0 AND quantity <= 20),
  UNIQUE (cart_id, variant_id)
);

-- 9. Orders & Order Items (Mock checkout simulation)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  address_summary TEXT NOT NULL,
  coupon_code TEXT,
  subtotal_paise INTEGER NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise INTEGER NOT NULL CHECK (discount_paise >= 0),
  total_paise INTEGER NOT NULL CHECK (total_paise >= 0),
  status TEXT NOT NULL DEFAULT 'Confirmed',
  is_simulation BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  selected_size TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_paise INTEGER NOT NULL CHECK (unit_price_paise >= 0),
  recommended_size TEXT,
  fit_confidence INTEGER CHECK (fit_confidence IS NULL OR fit_confidence BETWEEN 0 AND 100)
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders (user_id, created_at DESC);

-- 10. Fit Feedback (1 feedback per purchased order_item)
CREATE TABLE IF NOT EXISTS public.fit_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id UUID UNIQUE NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  selected_size TEXT NOT NULL,
  fit_rating TEXT NOT NULL CHECK (fit_rating IN ('Perfect Fit', 'Runs Small', 'Runs Large', 'Too Short', 'Too Long')),
  outcome TEXT NOT NULL CHECK (outcome IN ('Keep', 'Exchange', 'Return')),
  return_reason TEXT NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fit_feedback_product ON public.fit_feedback (product_id);
