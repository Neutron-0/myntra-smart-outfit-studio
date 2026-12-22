# System Architecture

## Architectural Style

**Modular Monolith** built on Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4, with explicit boundaries separating:

1. **Presentation Layer (`src/app/`, `src/components/`)** — UI rendering, routing, and user interaction.
2. **State & Session Layer (`src/context/StoreContext.tsx`)** — Memoized client state orchestrating cart, wishlist, fit profile, outfit draft, and demo persistence.
3. **Domain Layer (`src/modules/*/domain/`, `src/lib/{outfit-compatibility,size-advisor,stylist,outfit-share,catalogue-quality}.ts`)** — Pure TypeScript business rules with zero React/Next.js dependencies.
4. **Repository / Data-Access Layer (`src/modules/catalogue/repositories/`)** — Interchangeable `ProductRepository` contract with explicit `DemoProductRepository` and `SupabaseProductRepository` adapters.
5. **Infrastructure Layer (`src/lib/configuration/`, `src/lib/observability/`, `src/lib/api/`, `src/lib/supabase/`)** — Environment validation, redacted structured logging, standardized API envelopes, and Supabase client factories.

## Key Principles Enforced

- **No silent fallback in production:** When `NEXT_PUBLIC_DATA_SOURCE_MODE=supabase`, backend errors return explicit `503`/`500` API error envelopes rather than substituting seeded demo items.
- **Single source of truth for pricing:** `src/modules/commerce/domain/pricing.ts` performs all coupon eligibility and integer-paise math across client preview and demo order creation, matching the authoritative PostgreSQL `place_order_tx` RPC.
- **Shared analytics aggregation:** `src/modules/analytics/domain/aggregation.ts` powers both Guest Demo Insights and PostgreSQL Insights without duplicated loops.
