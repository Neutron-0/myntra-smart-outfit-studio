# Phase 2 — Implementation Report: Data Foundation, Auth & Backend Modernization

**Branch:** `phase-2/data-foundation`  
**Base Commit:** `1181b8cf6ea7c04b91522eacbbfcb91b88b45c35` (`phase-1-backup` tag)  
**Date:** 2026-12-22  

---

## 1. Architecture Implemented

- **Database:** Replaced `node:sqlite` (`/tmp/myntra.db` + synthetic seed data) with **Supabase PostgreSQL** (`supabase/migrations/`) and `@supabase/supabase-js` + `@supabase/ssr`.
- **Next.js 16 Proxy (`src/proxy.ts`):** Implements Next.js 16's `proxy(request: NextRequest)` convention to refresh Supabase Auth session cookies across requests when configured.
- **No Silent Fallback:** When `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` are absent, API routes return an explicit `503 Service Unavailable` rather than silently serving fabricated SQLite records.

---

## 2. Database Schema & Migrations

Created reproducible SQL migrations:
- `supabase/migrations/202612220001_initial_schema.sql`:
  - `catalogue_sources` (provider, provider_product_id, licence_terms, verification_status, sync timestamps)
  - `products` (UUID PK, `price_paise` / `mrp_paise` integer INR paise, `is_demo`, `source_url`, `last_verified_at`)
  - `product_images` (`image_url`, `alt_text`, `is_primary`, `licence_info`, `attribution`, `verified`)
  - `product_variants` (`size_code`, `availability_status` in `in_stock | out_of_stock | unknown`, nullable `stock_qty`, garment measurements `chest_cm`, `waist_cm`, `length_cm`, `shoulder_cm`)
  - `profiles`, `fit_profiles` (private user-owned measurements)
  - `outfits`, `outfit_items` (slot-unique outfit composition, `share_code`, `is_public`, `owner_id`)
  - `carts`, `cart_items`
  - `orders`, `order_items` (`is_simulation = true`, `unit_price_paise`, `variant_id`)
  - `fit_feedback` (`UNIQUE(order_item_id)` preventing duplicate feedback per purchased item)
- `supabase/migrations/202612220002_rls_and_checkout_rpc.sql`:
  - Enables RLS on all 13 tables.
  - Public `SELECT` only on catalogue tables (`products`, `product_images`, `product_variants`, `catalogue_sources`) and public outfits (`is_public = true`).
  - Strict `auth.uid()` ownership on `profiles`, `fit_profiles`, `carts`, `cart_items`, `orders`, `order_items`, and `fit_feedback`.
  - `place_order_tx(...)` (`SECURITY INVOKER` PL/pgSQL RPC): validates auth, locks variants `FOR UPDATE`, verifies stock/availability, computes authoritative `subtotal_paise`, `discount_paise`, and `total_paise`, inserts `orders` + `order_items` atomically, and decrements tracked `stock_qty`.
  - `get_store_insights()` (`SECURITY DEFINER` non-PII RPC): aggregates store-wide metrics without exposing user emails/addresses.

---

## 3. Authentication & API Migration

- **Auth Endpoints:** `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session` using `@supabase/ssr` cookie-based sessions.
- **Migrated Routes (with Zod validation in `src/lib/validation.ts`):**
  - `GET /api/products` — PostgreSQL query with variant/size availability filtering.
  - `POST /api/size-advisor` — Evidence-weighted `calculateSizeRecommendation` (`low` evidence capped at 78%; `high` >= 5 feedback reports up to 95%); `saveProfile: true` requires auth (`401` if unauthenticated).
  - `GET /api/outfits`, `POST /api/outfits`, `GET /api/outfits/[shareCode]` — `POST` requires auth; public share codes readable without auth.
  - `GET /api/orders`, `POST /api/orders` — Both require auth (`401`); `POST` invokes `place_order_tx` RPC.
  - `POST /api/feedback` — Requires auth (`401`), verifies purchased `order_item`, returns `409 Conflict` on duplicate submission.
  - `GET /api/insights` — Calls `get_store_insights()` and returns `hasData: false` / `null` rates when empty.
  - `POST /api/stylist` — Deterministic compatibility recommender (`engine: "deterministic-compatibility-v1"`).

---

## 4. Catalogue Import Pipeline

- `src/lib/catalogue/schema.ts` & `src/lib/catalogue/importer.ts` + CLI `src/scripts/import-catalogue.ts`.
- Validates every record with Zod (`mrpPaise >= pricePaise`, `currency === "INR"`, image licence/provenance, unique variant sizes, batch duplicate detection) and normalizes categories/occasions.
- Sample fixture `data/demo-catalogue.sample.json` is strictly isolated from production auto-seeding (`isDemo: true`, `verificationStatus: "demo_only"`).

---

## 5. Verification Results (Local)

- **`npm test` (Vitest 5.1.2):** **15/15 passed** across 3 files:
  - `src/lib/__tests__/domain.test.ts` (6 tests: Size Advisor low/high evidence caps, feedback skew, deterministic stylist)
  - `src/lib/__tests__/catalogue.test.ts` (4 tests: normalization, invalid MRP, duplicates, missing image provenance)
  - `src/lib/__tests__/api-routes.test.ts` (5 mocked-Supabase route tests: `503` unconfigured, `401` unauthenticated, `400` malformed payload, `400` RPC rollback, `409` duplicate feedback)
- **`npm run lint` (ESLint 10):** **0 errors**, 8 pre-existing `@next/next/no-img-element` warnings.
- **`npm run build` (Next.js 16.5.3):** **Passed**, including `ƒ Proxy (Middleware)` and all 12 `ƒ (Dynamic)` API routes.

---

## 6. Remaining External Configuration & Risks

- **External Blocker:** No Supabase project URL/keys or `supabase` CLI are configured in this environment, so live PostgreSQL migration execution, remote RLS enforcement, and live Supabase Auth round-trips remain **unverified against a remote Supabase instance**.
- **Manual Setup Required:**
  1. Create a Supabase project and copy `.env.example` → `.env.local` with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
  2. Run `supabase/migrations/202612220001_initial_schema.sql` and `202612220002_rls_and_checkout_rpc.sql` in the Supabase SQL Editor (or via `supabase db push`).
  3. Import an authorized catalogue JSON (or `data/demo-catalogue.sample.json` for dev testing) using `npx tsx src/scripts/import-catalogue.ts <file>`.
  4. Add the public Supabase env vars to Vercel before any future deployment.
