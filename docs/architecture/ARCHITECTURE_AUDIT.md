# Architecture Audit — Myntra Smart Outfit Studio

**Date:** 2026-12-22  
**Auditor Role:** Principal Software Architect / Senior Full-Stack & Database Engineer  
**Baseline Commit:** `d564de5` (`main`)

## Baseline Verification (Pre-Refactor)

Verified locally prior to any code changes:

- **Tests (`npm.cmd test`, Vitest 5.1.2):** `6/6` files, `28/28` tests passed.
- **Lint (`npm.cmd run lint`, ESLint 10):** `0` errors, `12` `@next/next/no-img-element` warnings.
- **Production Build (`npm.cmd run build`, Next.js 16.5.3 + Turbopack):** Passed, 18 routes generated.
- **Environment:** Node `v25.9.0` (repo `engines` specifies `24.x`).

---

## 1. Current Architecture Diagram

```mermaid
flowchart TB
  subgraph Client["Presentation & Client State (Browser)"]
    Pages["App Router Pages<br/>/, /lookbook, /orders, /insights"]
    Components["Components & Modals<br/>Navbar, ProductCard, ProductDetailModal,<br/>CartDrawer, WishlistDrawer, AiStylistModal"]
    Store["StoreContext.tsx (642 LOC Monolith)<br/>Auth + Cart + Wishlist + Fit + Outfits +<br/>Orders + Feedback + UI Modals + Toast"]
    LocalStore["localStorage (demo-store.ts)<br/>myntra_studio_demo_store"]
    Bundle["src/data/catalogue/products.json<br/>24 seeded demo products"]
  end

  subgraph Domain["Shared Pure TS Engines (src/lib/)"]
    Compat["outfit-compatibility.ts"]
    SizeAdv["size-advisor.ts"]
    Stylist["stylist.ts"]
    Share["outfit-share.ts"]
    Quality["catalogue-quality.ts"]
  end

  subgraph API["Next.js Route Handlers (src/app/api/)"]
    AuthAPI["/api/auth/{login,logout,session,signup}"]
    ProdAPI["/api/products"]
    OutfitAPI["/api/outfits, /api/outfits/[shareCode]"]
    OrderAPI["/api/orders"]
    FeedbackAPI["/api/feedback"]
    InsightsAPI["/api/insights"]
    SizeAPI["/api/size-advisor"]
    StylistAPI["/api/stylist"]
  end

  subgraph Data["Supabase / PostgreSQL (Unprovisioned)"]
    PgQ["src/lib/pg-queries.ts"]
    DB[("PostgreSQL Tables + RLS + RPCs<br/>products, variants, orders, outfits,<br/>fit_profiles, fit_feedback")]
  end

  Pages --> Components
  Pages --> Store
  Pages --> Bundle
  Pages --> Domain
  Components --> Store
  Components --> Domain
  Store --> LocalStore
  Store --> Bundle
  Store --> AuthAPI
  API --> PgQ
  API --> Domain
  PgQ --> DB
```

---

## 2. Actual Data-Flow Diagrams

### A. Guest Demo Mode (Default when Supabase env vars absent)

```mermaid
sequenceDiagram
  participant U as User / Browser
  participant P as Page / Component
  participant SC as StoreContext
  participant LS as localStorage
  participant Cat as DEV_PREVIEW_CATALOGUE

  P->>Cat: Direct static import (24 JSON items)
  SC->>LS: readDemoStore() on mount
  U->>P: Filter / View / Build Outfit / Add to Cart / Checkout
  P->>SC: Mutate state + inline pricing math
  SC->>LS: writeDemoStore() on every state change
  P->>P: computeDemoInsights(demoStoreSnapshot, catalogue)
```

### B. Backend-Connected Mode (When Supabase env vars present)

```mermaid
sequenceDiagram
  participant C as Client
  participant R as API Route Handler
  participant S as Supabase Server Client
  participant DB as PostgreSQL

  C->>R: HTTP Request (no request-id, inconsistent envelope)
  R->>S: createSupabaseServerClient()
  S->>DB: Query / RPC (subject to RLS)
  DB-->>S: Rows / Error
  S-->>R: Result
  R-->>C: Ad-hoc JSON shape / raw error.message
```

---

## 3. Dependency Map & Boundary Violations

1. **UI directly imports seeded data:** `StoreContext.tsx` and App Router pages directly import `DEV_PREVIEW_CATALOGUE` instead of consuming a catalogue repository / provider.
2. **God Context (`StoreContext.tsx`, 642 lines):** Combines 9 unrelated concerns (auth session, cart, wishlist, fit profile, outfit draft, saved outfits, mock orders, mock feedback, recently viewed, modal/drawer open states, toast notifications).
3. **Duplicated business logic:**
   - Coupon & order pricing math (`OUTFIT15` / `MYNTRA10`) is duplicated in `StoreContext.tsx`, `CartDrawer.tsx`, and `place_order_tx` SQL.
   - Feedback skew aggregation (`runsSmallCount`, `runsLargeCount`) is duplicated in `StoreContext.tsx` and `pg-queries.ts`.
   - Store insights aggregation is duplicated in `demo-store.ts` and `pg-queries.ts`.
4. **No repository abstraction:** API routes call `pg-queries.ts` directly and return `503` when Supabase is unconfigured instead of composing against an explicit repository contract and mode configuration.
5. **No centralized environment validation:** `process.env.NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are read ad-hoc in 4+ files.

---

## 4. Prioritized Issue Inventory

### P0 — Critical Correctness, Security & Data Integrity

| ID | Area | Issue | Location |
| --- | --- | --- | --- |
| P0-1 | Database Schema | `public.products` is missing the `department` column (`Men` / `Women` / `Unisex`) used by the storefront, `products.json`, and quality tests. `DbProductRow`, `mapPgProduct`, `queryPgProducts`, `schema.ts`, and `importer.ts` also omit `department`. | `supabase/migrations/202612220001_initial_schema.sql`, `src/lib/pg-queries.ts`, `src/lib/catalogue/schema.ts`, `src/lib/catalogue/importer.ts` |
| P0-2 | Database RLS / Stock Integrity | `place_order_tx` is declared `SECURITY INVOKER`, yet `product_variants` has **no UPDATE RLS policy**. Under RLS, stock decrements inside `place_order_tx` silently update 0 rows! | `supabase/migrations/202612220002_rls_and_checkout_rpc.sql` |
| P0-3 | Database Security / Price Tampering | `orders` and `order_items` have permissive `"Users insert own orders"` / `"Users insert own order_items"` INSERT policies, allowing authenticated users to bypass `place_order_tx` and insert forged totals/prices. | `supabase/migrations/202612220002_rls_and_checkout_rpc.sql` |
| P0-4 | Database Security / Feedback Integrity | `fit_feedback` INSERT RLS checks order ownership, but does not verify that `order_item_id` belongs to `order_id` or that `product_id`/`variant_id` match the purchased `order_item`. `/api/feedback` also omits explicit `product_id`/`variant_id` match checks. | `supabase/migrations/202612220002_rls_and_checkout_rpc.sql`, `src/app/api/feedback/route.ts` |
| P0-5 | Database RLS / Broken Insights | `queryPgInsights` calls `get_store_insights()` (`SECURITY DEFINER`, global counts), then queries `fit_feedback` directly under RLS (`auth.uid() = user_id`), causing global KPIs to disagree with empty/user-scoped breakdown tables. Same RLS issue affects `getPgProductFeedbackSkew`. | `src/lib/pg-queries.ts`, `supabase/migrations/202612220002_rls_and_checkout_rpc.sql` |

### P1 — Major Architectural Weaknesses

| ID | Area | Issue | Location |
| --- | --- | --- | --- |
| P1-1 | Data Access | No repository interfaces or interchangeable adapters (Demo vs Supabase). UI and API routes are tightly coupled to specific sources. | `src/lib/pg-queries.ts`, `src/app/api/**`, `src/context/StoreContext.tsx` |
| P1-2 | API Contracts | Inconsistent response shapes across routes (no `{ success, data }` / `{ success, error }` envelope), no structured error codes, no `x-request-id` correlation headers, and raw Supabase `error.message` leaked to clients. | `src/app/api/**` |
| P1-3 | Size Advisor API | `/api/size-advisor` does not load `product_variants` from the catalogue/DB, so API calls always fall back to `rule-based-estimate` instead of `measurement-matched`. Upsert errors on `fit_profiles` are also silently ignored. | `src/app/api/size-advisor/route.ts` |
| P1-4 | State Management | `StoreContext.tsx` is a 642-line monolith with unmemoized context value (causes unnecessary rerenders across the app), side-effect `showToast` called inside `setStoreState` updater (double-fires in Strict Mode), and un-cleared toast timeout. | `src/context/StoreContext.tsx` |
| P1-5 | Pricing Logic | No single authoritative domain service for coupon eligibility and integer-paise order total calculation. | `src/context/StoreContext.tsx`, `src/components/CartDrawer.tsx` |
| P1-6 | Catalogue Filtering & Pagination | `queryPgProducts` fetches the entire table and applies `size` and `q` filters in JS with no pagination (`limit`/`offset`). `/api/products` lacks Zod validation and `department`/`brand`/`garmentFit` filters. | `src/lib/pg-queries.ts`, `src/app/api/products/route.ts` |

### P2 — Maintainability & Reliability

| ID | Area | Issue | Location |
| --- | --- | --- | --- |
| P2-1 | Observability | No centralized environment validator, structured logger, or `/api/health` endpoint. | Missing |
| P2-2 | Importer Integrity | `importCatalogueToSupabase` ignores Supabase errors on `product_images` delete/insert and `product_variants` upsert. | `src/lib/catalogue/importer.ts` |
| P2-3 | Duplicate Aggregation | `computeDemoInsights` and `queryPgInsights` duplicate the exact same feedback/issue/product-fit-health aggregation loop. | `src/lib/demo-store.ts`, `src/lib/pg-queries.ts` |
| P2-4 | Outfit Persistence | `POST /api/outfits` inserts into `outfits` and `outfit_items` sequentially with best-effort delete rollback rather than an atomic DB RPC. | `src/app/api/outfits/route.ts` |
| P2-5 | Route Error Handling | `GET /api/outfits/[shareCode]` has no `try/catch` or `await connection()`, risking raw Next.js HTML 500s. `POST /api/auth/signup` ignores `profiles.upsert` error. | `src/app/api/outfits/[shareCode]/route.ts`, `src/app/api/auth/signup/route.ts` |
| P2-6 | Validation Organization | `LoginSchema` and `SignupSchema` are defined inline in route handlers instead of shared validation module. | `src/app/api/auth/login/route.ts`, `src/app/api/auth/signup/route.ts` |

### P3 — Optimization & Cleanup

| ID | Area | Issue | Location |
| --- | --- | --- | --- |
| P3-1 | Test Coverage | Missing tests for commerce pricing/coupons, centralized env config, API error envelopes, health endpoint, repository adapters, feedback skew aggregation, and negative cases. | `src/lib/__tests__/` |
| P3-2 | Image Warnings | 12 `@next/next/no-img-element` ESLint warnings across components (acceptable for unoptimized external Unsplash demo URLs, documented). | Multiple components |
| P3-3 | Schema Drift | `order_number` in `place_order_tx` uses 4-digit random suffix (`RANDOM() * 9000 + 1000`), which can collide under concurrent checkouts. | `supabase/migrations/202612220002_rls_and_checkout_rpc.sql` |

---

## 5. Prioritized Remediation Plan

1. **Configuration, Observability & Shared Infrastructure (`src/lib/configuration/`, `src/lib/observability/`, `src/lib/api/`)**
   - Add centralized Zod-validated environment/mode config (`demo`, `development`, `production`).
   - Add structured server-side logger with PII/secret redaction.
   - Add standardized API response envelope helpers (`apiSuccess`, `apiError`, `withRequestId`).
2. **Domain & Module Architecture (`src/modules/`)**
   - Extract clean domain services: `commerce/domain/pricing.ts`, `analytics/domain/aggregation.ts`, `catalogue/domain/filters.ts`.
   - Re-export/integrate existing `outfit-compatibility`, `size-advisor`, `stylist`, `outfit-share`, and `catalogue-quality` cleanly through module barrels without breaking existing imports.
3. **Repository Contracts & Adapters (`src/modules/*/repositories/`)**
   - Define repository interfaces (`ProductRepository`, `OutfitRepository`, `OrderRepository`, `FeedbackRepository`, `InsightsRepository`).
   - Implement Demo adapters (explicitly reading `DEV_PREVIEW_CATALOGUE` / `DemoStoreState`) and Supabase adapters (typed queries, `department` support, variant loading, explicit error propagation, zero silent fallback).
4. **Corrective Database Migration (`supabase/migrations/202612220003_architectural_overhaul.sql`)**
   - Preserve existing migrations `0001` and `0002` untouched.
   - Add `department` column + index + constraint on `public.products`.
   - Add `wishlists`, `recently_viewed`, `analytics_events`, and `user_preferences` tables with strict RLS.
   - Tighten RLS on `orders`, `order_items`, and `fit_feedback` (prevent direct forged inserts; enforce `order_item` ownership and product/variant match).
   - Add `SECURITY DEFINER` RPCs for `place_order_tx` (fixing stock decrement under RLS and adding collision-safe order numbers), `create_outfit_tx`, `get_product_feedback_skew`, and `get_store_insights_detailed`.
5. **Standardize API Routes + Health Check (`src/app/api/**`)**
   - Add `/api/health`.
   - Standardize all API routes with Zod validation, `{ success, data | error }` envelopes, correlation IDs, structured logging, safe error messages, and repository usage.
   - Fix `/api/size-advisor` to load `product_variants` and check `fit_profiles` upsert error.
   - Fix `/api/feedback` to verify `product_id`/`variant_id` match the purchased `order_item`.
6. **Decompose `StoreContext.tsx`**
   - Split cleanly into focused hooks/slices inside `StoreProvider` (`UIProvider` for modals/drawers/toast with proper cleanup, memoized context values, zero side effects inside state updaters, centralized pricing & feedback skew domain functions).
   - Preserve exact `useStore()` public API so existing pages/components keep working seamlessly with zero visual regressions.
7. **Expand Tests & Architecture Documentation**
   - Add comprehensive unit + integration tests for pricing, env config, API envelopes, health endpoint, repositories, analytics aggregation, and negative scenarios.
   - Update all requested docs under `docs/architecture/`.
