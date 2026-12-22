# Phase 1 — Engineering Roadmap & Target Architecture

**Project:** Myntra Smart Outfit Builder & Size-Confidence Storefront  
**Target:** 24-Hour Hackathon Delivery Plan  

---

## 1. Target Architecture

### Stack Decisions
- **Framework:** Keep **Next.js 16.5.3 (App Router, TypeScript, Tailwind CSS v4)**. Follow `AGENTS.md` and `node_modules/next/dist/docs/` (`<Suspense>` around `useSearchParams()`, `connection()` for dynamic route handlers under `cacheComponents: true`).
- **Database & Auth:** Migrate from ephemeral `/tmp/myntra.db` SQLite to **Supabase (Managed PostgreSQL + Auth + Row-Level Security)** or **Neon Serverless Postgres (`@neondatabase/serverless`)**.
  - **Recommended Pick for 24h Hackathon:** **Supabase** if user accounts/saved profiles are needed out-of-the-box (Auth + Postgres + Supavisor pooler in one SDK); **Neon** if keeping lightweight anonymous session tokens + zero inactivity-pause risk. Either way, use **PostgreSQL transactions** (`BEGIN...COMMIT`) for order placement.
- **UI/UX Direction (`/impeccable` & `modern-web-guidance`):**
  - Clean, white, product-first Myntra-inspired commerce layout (`#FFFFFF` canvas, `#F5F5F6` subtle surfaces, `#282C3F` charcoal typography, `#FF3F6C` primary CTA, `#03A685` confidence/success).
  - Remove baked-in text from product images; use clean 3:4 / 4:5 vertical fashion photography with crisp metadata below the image.
  - Convert all modals/drawers (`FitProfileModal`, `ProductDetailModal`, `CartDrawer`, `StylistModal`, Feedback modal) to **native `<dialog>` with `showModal()`**, `overscroll-behavior: contain`, `Esc` dismissal, and proper `<label for>` + `autocomplete` form semantics.

---

## 2. Database & Domain Model (Phase 2 Target)

```text
products (id, slug, source_provider, source_id, source_url, brand, title, category, occasion, price, mrp, color, color_hex, fabric, garment_fit, image_url, imported_at, last_verified_at)
  └── product_variants (id, product_id, size_code, stock_qty, chest_cm, waist_cm, length_cm, shoulder_cm)
fit_profiles (id, session_or_user_id, height_cm, weight_kg, preferred_fit, updated_at)
outfits (id, share_code, owner_id, title, occasion, top_id, bottom_id, footwear_id, accessory_id, saves_count, created_at)
orders (id, order_number, session_or_user_id, customer_name, customer_email, address_summary, coupon_code, subtotal, discount, total, status, is_simulation, created_at)
  └── order_items (id, order_id, product_id, variant_size, quantity, unit_price, recommended_size, fit_confidence, confidence_basis)
fit_feedback (id, order_id, product_id, selected_size, fit_rating, outcome, return_reason, comment, created_at, UNIQUE(order_id, product_id))
```

---

## 3. Revised Intelligence Models

### A. Honest Size & Fit Confidence Engine (`src/lib/size-advisor.ts`)
- **Inputs:** `heightCm`, `weightKg`, `preferredFit`, `product.garmentFit`, `product_variants` size chart (`chest_cm`, `waist_cm`, `length_cm`), and `fit_feedback` count + skew.
- **Evidence-Weighted Confidence:**
  - Base structural estimate (from height/weight/size-chart mapping): capped at **78% (`Estimated`)** when `feedbackCount < 3`.
  - Feedback-calibrated prediction: scales up to **95% (`Feedback-Calibrated`)** only when `feedbackCount >= 5` and variance is low.
  - Explicitly returns `evidenceLevel: "low" | "moderate" | "high"` and `methodologyNote` so shoppers never see an inflated `96%` claim without backing data.

### B. Explainable Outfit Compatibility & Optional LLM Stylist (`src/lib/stylist.ts`)
- **Rename:** Label the deterministic engine **"Smart Look Recommender"** (rule-based color/occasion/budget scoring) unless a real LLM is wired.
- **Optional Real LLM Integration (Phase 7):**
  - Provider: Gemini API (`GEMINI_API_KEY`) or OpenAI (`OPENAI_API_KEY`) via server-side `POST /api/stylist`.
  - **Strict Grounding:** Pass only compact catalog IDs/attributes in prompt; validate returned JSON with Zod/schema against live DB `product_id`s; fall back gracefully to deterministic scoring if key is missing or rate-limited.

---

## 4. Phased Implementation Plan (24-Hour Budget)

| Phase | Scope & Deliverables | Est. Effort | Exit Criteria |
|---|---|---|---|
| **Phase 2** | Managed Postgres (Supabase/Neon), transactional orders, real/licensed catalog + `product_variants` stock & size charts, fix seeded order math | 4–5 hrs | Zero `/tmp` SQLite in prod; `product_variants` enforces stock; order totals match item sums; API validation tests pass. |
| **Phase 3** | Design system tokens, native `<dialog>` modals, accessible `<label>`s, fix mobile `390px` header/modal/table issues, clean product photography | 3–4 hrs | 0 mobile overflows at `390×844`; all modals close on `Esc`; `impeccable detect` clean; 0 broken images. |
| **Phase 4** | Enhanced Catalog (multi-select filters, variant stock badges, PDP size chart modal) & Outfit Builder (compatibility breakdown, real shareable URLs) | 3 hrs | Out-of-stock sizes disabled; shared `/lookbook?outfit=...` works in fresh incognito session. |
| **Phase 5** | Evidence-weighted Size & Fit Confidence engine using `product_variants` measurements + feedback skew | 2–3 hrs | Unit tests verify low-evidence cap vs feedback-calibrated confidence. |
| **Phase 6** | Cart dynamic confidence sync, transactional mock checkout, duplicate-safe fit feedback, live Store Insights with true empty states | 2–3 hrs | Updating Fit Profile updates Cart badges live; submitting feedback immediately updates `/insights`. |
| **Phase 7** | Optional grounded LLM Stylist (if API key configured), Playwright/Vitest E2E suite, final Vercel deploy & demo script | 2–3 hrs | All tests + lint + build pass; 12-step judging demo verified end-to-end on live URL. |

---

## 5. Judging Strategy & End-to-End Demo Scenario

1. **Working Full-Stack Functionality (35 pts):** Show real Postgres persistence across page reloads and incognito share links, server-side stock/price validation, and live Insights updates.
2. **UI/UX & Responsiveness (25 pts):** Demo desktop (`1440px`) + mobile (`390px`) side-by-side with clean product photography, zero badge overlaps, and keyboard-accessible `<dialog>` flows.
3. **Code Quality & Real GitHub Commits (20 pts):** Maintain small, scoped, descriptive commits by `Neutron-0`, strict TypeScript, and unit + API + integration tests.
4. **Innovation & Myntra Relevance (20 pts):** Highlight the **closed-loop Fit-Confidence + Outfit Compatibility** flywheel—where post-order return reasons directly recalibrate pre-purchase size confidence and Store Insights.
