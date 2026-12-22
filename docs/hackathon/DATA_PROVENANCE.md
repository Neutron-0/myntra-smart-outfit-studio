# Phase 1, 2 & 5 — Data Provenance & Licensing Analysis

**Project:** Myntra Smart Outfit Builder & Size-Confidence Storefront  
**Updated:** 2026-12-22 (Phase 5 Catalogue Authenticity & Merchandising)  

---

## 1. Current Catalogue Status

- **Verified Live Myntra Feed Records:** **0** (Admitad `myntra-content-10-cps-in` publisher approval & credentials are not provisioned in this environment).
- **Bundled Demonstration Catalogue (`src/data/catalogue/products.json`):** **24** independently sourced demonstration records (`isDemo: true`, `sourceProvider: "demo-unsplash"`, snapshot `2026-12-22T00:00:00Z`), covering Men (12), Women (10), and Unisex (2) across Tops (11), Bottoms (6), Footwear (4), and Accessories (3).
- **Image Licensing:** All 24 images use Unsplash fashion photography URLs under the **Unsplash License (Demo Fixture)**, explicitly marked `verified: false` (not verified Myntra SKU photography).
- **Quality Gate:** `src/lib/catalogue-quality.ts` classifies all 24 items as `Partially verified` (purchasable in demo mode only) and blocks any record with invalid pricing or missing image provenance.
- **Synthetic SQLite Seed Removed:** `src/lib/seed-data.ts`, `src/lib/product-art.ts`, and `src/lib/db.ts` remain removed.

---

## 2. Investigation of Authorized Data Sources

### A. Admitad — Myntra Content [CPS] Affiliate Feed
- **URL Investigated:** `https://www.admitad.com/store/offers/myntra-content-10-cps-in/`
- **Findings:**
  - **Model:** Cost-Per-Sale (CPS) affiliate program for Pan-India publishers, offering deep-linked product feeds (SKUs, prices, images, availability) once a publisher application is approved.
  - **Restrictions:** Strict prohibition on brand-bidding SEM, misrepresentation, or unauthorized redistribution outside approved publisher channels. Validation TAT is 45–74+ days.
  - **Hackathon Blocker:** Publisher onboarding and feed approval cannot be assumed or verified within a 24-hour hackathon without an existing approved Admitad publisher account. **Status: Unverified / Pending Account Approval.**

### B. Kaggle "Myntra Fashion Product" Datasets
- **Findings:** Several Kaggle datasets carry `CC0` / `PDDL` licenses from the uploader, **but** the underlying product metadata, descriptions, and model photography were scraped from `myntra.com`.
- **Legal Risk:** Kaggle's `CC0` applies only to the CSV compilation, not Myntra's or third-party brands' copyrights/trademarks or Myntra's Terms of Service. **Rejected** for displaying scraped Myntra images or claiming live Myntra inventory.

### C. Direct Scraping of `myntra.com`
- **Rejected:** Explicitly prohibited by Myntra's Terms of Service and project engineering rules.

---

## 3. Recommended Legally Usable Fallback Strategy (Phase 2)

If organizer-provided Myntra sandbox APIs or an approved Admitad product feed are **not** available before Phase 2:

1. **Product Metadata:** Use an honestly labeled **Curated Demo Fashion Catalogue** (or open-licensed product catalog) with explicit provenance fields (`source_provider`, `source_url`, `last_verified_at`) and **no fabricated review counts or fake Myntra live-stock claims**.
2. **Product Photography:** Replace generated SVG silhouettes with **real, high-resolution fashion photography** from legally permissive sources:
   - **Unsplash** (Unsplash License — free commercial/non-commercial use, optional photographer attribution) or **Pexels** (Pexels License — free use without attribution required).
   - Store local copies or verified CDN URLs with explicit attribution metadata in `data/catalog-attribution.json` and an `<Image>` / `<img>` fallback handler.
3. **Analytics & Orders Transparency:**
   - Do **not** mix synthetic demo orders into "live" Store Insights without a clear badge/toggle, OR start Store Insights with clean **Empty States** + a clearly labeled **"Load Sample Demo Data"** action for judges.

---

## 4. Required Provenance Schema Fields

Every product record in Phase 2 must carry:
- `source_provider`: `"admitad-myntra" | "organizer-feed" | "curated-demo-unsplash"`
- `source_id`: External SKU or photo/asset ID
- `source_url`: Traceable origin URL
- `image_license`: e.g., `"Unsplash License"` or `"Admitad Partner Feed"`
- `imported_at` & `last_verified_at`: ISO-8601 timestamps
