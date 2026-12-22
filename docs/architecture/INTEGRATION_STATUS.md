# Phase 3 — Integration Dependency Map & Backend Status

**Date:** 2026-12-22

---

## 1. Environment Connectivity Status

| Dependency | Local Status | Evidence |
| --- | --- | --- |
| `.env` / `.env.local` | **Absent** | Only `.env.example` exists |
| `psql` | **Not installed** | Command lookup returned empty |
| `supabase` CLI | **Not installed** | Command lookup returned empty |
| Docker Desktop daemon | **Stopped** | `docker info` failed: `npipe:////./pipe/dockerDesktopLinuxEngine` not found |
| Live PostgreSQL / Supabase | **Unverified** | Cannot apply migrations `0001`–`0004` or execute live RLS/RPC tests until credentials or Docker daemon are available |

---

## 2. Repository Implementation Matrix

| Domain | Contract | Demo Adapter | Supabase Adapter | API Route Consumer |
| --- | --- | --- | --- | --- |
| **Catalogue** | `src/modules/catalogue/repositories/product-repository.ts` | `DemoProductRepository` | `SupabaseProductRepository` | `GET /api/products` |
| **Outfits** | `src/modules/outfits/repositories/outfit-repository.ts` | `StoreContext` (`demo-store.ts`) | `SupabaseOutfitRepository` | `GET/POST /api/outfits`, `GET /api/outfits/[shareCode]` |
| **Orders / Checkout** | `src/modules/commerce/repositories/order-repository.ts` | `StoreContext` (`demo-store.ts`) | `SupabaseOrderRepository` | `GET/POST /api/orders` |
| **Analytics / Insights** | `src/modules/analytics/repositories/insights-repository.ts` | `computeDemoInsights` (`demo-store.ts`) | `SupabaseInsightsRepository` | `GET /api/insights` |
| **Fit Advisor** | `src/lib/size-advisor.ts` (pure engine) | `calculateSizeRecommendation` | `POST /api/size-advisor` (loads `product_variants` + feedback skew) | `POST /api/size-advisor` |
| **Stylist** | `src/lib/stylist.ts` (pure engine) | `generateStylistRecommendations` | `POST /api/stylist` (reads `queryPgProducts`) | `POST /api/stylist` |
| **Feedback** | Direct RLS-guarded insert | `StoreContext` (`demo-store.ts`) | `POST /api/feedback` (explicit owner + product/variant check) | `POST /api/feedback` |

---

## 3. Remaining Direct `DEV_PREVIEW_CATALOGUE` Consumers (Guest Demo Mode)

Zero UI files import `@supabase/*` or access `localStorage` directly (enforced by `architecture-boundaries.test.ts`). The following 5 UI files still import `DEV_PREVIEW_CATALOGUE` directly for Guest Demo Mode:

- `src/app/page.tsx`
- `src/app/lookbook/page.tsx`
- `src/app/insights/page.tsx`
- `src/components/AiStylistModal.tsx`
- `src/components/navigation/CommandSearch.tsx`

---

## 4. Required Manual Setup for Live Supabase & RLS Verification

1. Create a Supabase project (or start Docker Desktop and run `supabase start`).
2. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_DATA_SOURCE_MODE=supabase`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server/CLI only)
3. Apply migrations in order:
   1. `supabase/migrations/202612220001_initial_schema.sql`
   2. `supabase/migrations/202612220002_rls_and_checkout_rpc.sql`
   3. `supabase/migrations/202612220003_shipping_and_realtime.sql`
   4. `supabase/migrations/202612220004_architectural_overhaul.sql`
   5. `supabase/migrations/202612220005_security_and_analytics_fixes.sql`
   6. `supabase/migrations/202612220006_reconcile_place_order_tx.sql`
4. Import the catalogue:
   ```bash
   npx tsx src/scripts/import-catalogue.ts src/data/catalogue/products.json
   ```
5. Create 2 test accounts and verify:
   - Cross-user `SELECT`/`INSERT` on `orders`, `order_items`, `fit_feedback`, `wishlists`, `recently_viewed`, `user_preferences` is blocked by RLS.
   - `place_order_tx` rejects duplicate `variantId` payloads exceeding stock, returns identical order ID for repeated `p_idempotency_key`, and decrements `product_variants.stock_qty`.
   - `get_store_insights_detailed()` returns matching global KPIs and breakdown rows with zero PII.
