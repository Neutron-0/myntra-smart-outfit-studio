# Database Architecture

## Migration History (Preserved)

1. `supabase/migrations/202612220001_initial_schema.sql` — Core normalized schema (`catalogue_sources`, `products`, `product_images`, `product_variants`, `profiles`, `fit_profiles`, `outfits`, `outfit_items`, `carts`, `cart_items`, `orders`, `order_items`, `fit_feedback`).
2. `supabase/migrations/202612220002_rls_and_checkout_rpc.sql` — Initial Row Level Security policies, `place_order_tx`, and `get_store_insights`.
3. `supabase/migrations/202612220003_architectural_overhaul.sql` — Corrective migration adding `products.department`, owner-scoped tables (`wishlists`, `recently_viewed`, `user_preferences`, `analytics_events`), tightened order RLS, `SECURITY DEFINER` `place_order_tx`, `order_number_seq`, `create_outfit_tx`, and `get_product_feedback_skew`.
4. `supabase/migrations/202612220004_security_and_analytics_fixes.sql` — Phase 2 corrective migration fixing:
   - **Self-referencing RLS bug in `fit_feedback`:** Qualified `fit_feedback.order_item_id`, `fit_feedback.order_id`, `fit_feedback.product_id`, and `fit_feedback.variant_id` inside the `EXISTS` subquery (in `0003`, unqualified column names resolved to `oi.* = oi.*`).
   - **Duplicate variant overselling in `place_order_tx`:** Pass 1 now aggregates quantities per `(productId, variantId)` via `GROUP BY` before checking stock and locking rows `FOR UPDATE`.
   - **Checkout idempotency:** Added `orders.idempotency_key` (unique per `user_id` where non-null) and optional `p_idempotency_key` parameter on `place_order_tx`.
   - **Safe `fit_confidence` casting:** Regex-guarded numeric cast clamped to `[0, 100]`.
   - **Cross-user global insights:** Added non-PII `SECURITY DEFINER` RPC `get_store_insights_detailed()` returning KPIs + anonymized feedback rows so breakdowns match global KPIs under RLS.

## Setup Order

```bash
# Apply migrations in order in Supabase SQL Editor or CLI:
# 1. 202612220001_initial_schema.sql
# 2. 202612220002_rls_and_checkout_rpc.sql
# 3. 202612220003_architectural_overhaul.sql
# 4. 202612220004_security_and_analytics_fixes.sql

# Optional: import validated catalogue using server-only service role key
npx tsx src/scripts/import-catalogue.ts src/data/catalogue/products.json
```

> **Verification Status:** Migrations are statically verified in this repository; live execution against a provisioned Supabase PostgreSQL instance remains unverified until credentials are supplied.
