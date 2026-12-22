# Database Architecture

## Migration History (Preserved)

1. `supabase/migrations/202612220001_initial_schema.sql` — Core normalized schema (`catalogue_sources`, `products`, `product_images`, `product_variants`, `profiles`, `fit_profiles`, `outfits`, `outfit_items`, `carts`, `cart_items`, `orders`, `order_items`, `fit_feedback`).
2. `supabase/migrations/202612220002_rls_and_checkout_rpc.sql` — Initial Row Level Security policies, `place_order_tx`, and `get_store_insights`.
3. `supabase/migrations/202612220003_shipping_and_realtime.sql` — Shipping charges (`pincode`, `delivery_method`, `shipping_paise` on `orders`) and Supabase Realtime publication on `product_variants`.
4. `supabase/migrations/202612220004_architectural_overhaul.sql` — Corrective migration adding `products.department`, owner-scoped tables (`wishlists`, `recently_viewed`, `user_preferences`, `analytics_events`), tightened order RLS, `SECURITY DEFINER` `place_order_tx`, `order_number_seq`, `create_outfit_tx`, and `get_product_feedback_skew`.
5. `supabase/migrations/202612220005_security_and_analytics_fixes.sql` — Phase 2 corrective migration fixing self-referencing `fit_feedback` RLS, duplicate-variant `GROUP BY` stock locking, `idempotency_key`, regex-guarded `fit_confidence`, and `get_store_insights_detailed()`.
6. `supabase/migrations/202612220006_reconcile_place_order_tx.sql` — Drops conflicting 5/6/7-arg `place_order_tx` overloads and defines the unified 8-arg `SECURITY DEFINER` RPC combining shipping (`p_pincode`, `p_delivery_method`), idempotency (`p_idempotency_key`), and `GROUP BY` `FOR UPDATE` stock locking.

## Setup Order

```bash
# Apply migrations in order in Supabase SQL Editor or CLI:
# 1. 202612220001_initial_schema.sql
# 2. 202612220002_rls_and_checkout_rpc.sql
# 3. 202612220003_shipping_and_realtime.sql
# 4. 202612220004_architectural_overhaul.sql
# 5. 202612220005_security_and_analytics_fixes.sql
# 6. 202612220006_reconcile_place_order_tx.sql

# Import validated catalogue using server-only service role key
npx tsx src/scripts/import-catalogue.ts src/data/catalogue/products.json

# Run live RLS, idempotency, and checkout concurrency checks
npx tsx src/scripts/verify-supabase.ts
```

> **Verification Status:** Migrations are statically verified in this repository; live execution against a provisioned Supabase PostgreSQL instance remains unverified until credentials are supplied.
