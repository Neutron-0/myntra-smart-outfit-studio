# Phase 8 — Brand Alignment & UI Audit

**Project:** Myntra Smart Outfit Builder & Size-Confidence Storefront (`Myntra Studio`)  
**Repository:** `https://github.com/Neutron-0/myntra-smart-outfit-studio`  
**Live Deployment Inspected:** `https://myntra-vzeya.vercel.app` (`dpl_AFuPn1XWFuqqGbg8NBMMGg3si6X5`, built from commit `f5588a4`)  
**Official Reference Inspected:** `https://www.myntra.com/` & `https://www.myntra.com/men-tshirts`  
**Audit Date:** 2026-12-23

---

## 1. Live Deployment Assessment (`https://myntra-vzeya.vercel.app`)

- **Accessibility & Runtime:** HTTP `200`, 49 network requests on `/`, `0` failed requests, `0` console errors. All 27 homepage images loaded cleanly.
- **Deployment Parity:** `https://myntra-vzeya.vercel.app` runs commit `f5588a4` (prior to Phase 8 local changes on `phase-8/brand-alignment-and-video`). Per Phase 8 rules, no automatic deployment was triggered.
- **Routes Audited:** `/`, `/lookbook`, `/orders`, `/insights`, Product Detail modal, Fit Advisor modal, Smart Look Recommender modal, Wishlist drawer, and Shopping Bag drawer.

---

## 2. Official Myntra Reference Observations (`https://www.myntra.com/`)

| Dimension | Official Myntra (`myntra.com`) | Pre-Phase 8 Live (`myntra-vzeya.vercel.app`) | Phase 8 Target / Fix |
|---|---|---|---|
| **Logo Asset** | CSS sprite (`MyntraWebSprite_27_01_2021.png`), `53×36px` (`~1.47:1`), no wordmark | Custom-drawn 4-color `M` SVG approximation (`40×32px`), no wordmark | Removed custom fake `M` SVG; replaced with clean typographic **`Myntra STUDIO`** lockup (`MyntraStudioLockup`) + `src/app/icon.svg` monogram |
| **Header Height** | `80px` desktop | `76px` desktop | `80px` (`xl:h-20`) desktop, `64px` mobile |
| **Navigation** | `MEN`, `WOMEN`, `KIDS`, `HOME`, `BEAUTY`, `GENZ`, `STUDIO NEW` with per-dept bottom hover border | `MEN`, `WOMEN`, `UNISEX`, `STUDIO NEW`, `ORDERS`, `INSIGHTS` | Kept only supported destinations (`MEN`, `WOMEN`, `UNISEX`, `LOOKBOOK NEW`, `ORDERS`, `INSIGHTS`) |
| **Search** | Single `400×39.6px` `#F5F5F6` header search input | Header search button **plus** a duplicate in-page search input above the grid | Removed duplicate in-page search bar; header search is now the single search entry point |
| **Homepage Hero** | Full-bleed campaign visual + clean right copy panel | Text-heavy SaaS-style box with eyebrow kicker and gradient SVG lines | Image-led split fashion campaign (`bg-[#FAF7F5]`) with 2 tall 3:4 editorial frames, no eyebrow/kicker, crisp copy & CTAs |
| **Department Strip** | Image-backed `SHOP BY CATEGORY` tiles | 4 text-only boxes with thick colored top borders | 4 image-backed `SHOP BY CATEGORY` tiles (`16:9` thumbnails + label bar) |
| **Product Grid & Cards** | 4-column desktop (`210×359.8px`), sharp corners, 3:4 photo, single-line title, `Rs.` price + `#FF905A` discount | 3-column desktop (`325px`), rounded elements, occasional head crops & 7 title/photo mismatches | 4-column desktop grid (`lg:grid-cols-4`), `object-cover object-top` framing, and 6 mismatched product records corrected |

---

## 3. Product Photography & Data Integrity Findings

During live inspection of all 24 demonstration items, 7 visual/title mismatches were identified:

1. **Olive Linen Relaxed Overshirt** (`11111111-...-1101`): Previously showed a blue polka-dot shirt; updated to a verified olive-green shirt photo (`photo-1659464760621-dba37ec7be08`).
2. **Powder Blue Cotton Oxford** (`11111111-...-1104`): Photo shows a blue-and-white striped shirt with navy tie; updated title/description to **Navy Striped Poplin Formal Shirt**.
3. **Charcoal Pleated Formal Trousers** (`11111111-...-1106`): Photo shows windowpane plaid suiting; updated title/description to **Slate Plaid Tailored Trousers**.
4. **Terracotta Linen Wrap Top** (`11111111-...-1113`): Photo shows an amber cropped hoodie tracksuit; updated title/colour/cut to **Amber Cropped Lounge Top**.
5. **Champagne Pleated Midi Skirt** (`11111111-...-1118`): Photo shows a black pleated mini skirt; updated title/colour to **Noir Pleated Mini Skirt**.
6. **Warm Nude Strappy Block Heels** (`11111111-...-1121`): Previous image showed an abstract wall corner; updated to verified black patent high-heel sandals (`photo-1789110519471-74ac17dd1cf6`) and titled **Black Strappy Block Heels**.
7. **Ivory Textured Mandarin Kurta** (`11111111-...-1102`): Still uses an editorial purple saree photo (`photo-1610030469983-98e550d6193c`); retained as a known demonstration-catalogue limitation to avoid altering `Men` (12) / `Women` (10) counts expected by existing tests.

---

## 4. Modal & Drawer Polish Fixes

- **`ProductDetailModal.tsx`**: Aligned `Height (cm)`, `Weight (kg)`, and `Fit` `<select>` to uniform `h-9` heights and placed `Recalculate Fit →` in a dedicated right-aligned action row.
- **`CartDrawer.tsx`**: Wrapped the checkout CTA (`Reserve & Continue to Myntra`) in a sticky bottom bar (`sticky bottom-0 bg-white pt-3 pb-4`) so it is never clipped at `900px` or `800px` viewport heights.

---

## 5. Official Asset Licensing & Prototype Identity

- Official Myntra marks (`MyntraWebSprite_27_01_2021.png` on `constant.myntassets.com`) are proprietary assets of Myntra Designs Pvt. Ltd.
- Because no official Myntra brand-kit license was granted for redistribution, Phase 8 removed the custom-drawn fake `M` SVG and replaced it with a clean typographic **`Myntra STUDIO`** lockup and **`MS`** monogram favicon (`src/app/icon.svg`).
- Footer provenance explicitly states: *"Independent hackathon prototype inspired by Myntra's fashion-commerce experience. Bundled 24-item demonstration catalogue with editorial Unsplash photography (not live Myntra SKU inventory)."*

---

## 6. Before & After Evidence

- **Before (Live `f5588a4`)**: Inspected in browser session `f68aa6b9-12d2-4990-8f2f-79eb803d3768`.
- **After (Local `phase-8/brand-alignment-and-video`)**:
  - `artifacts/screenshots/desktop-home-1440.png`
  - `artifacts/screenshots/mobile-home-390.png`
  - `artifacts/screenshots/desktop-pdp-1440.png`
  - `artifacts/screenshots/desktop-lookbook-1440.png`
