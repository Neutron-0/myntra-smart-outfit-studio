# Hackathon Judge Demo Script (3–5 Minutes)

**Positioning Statement:**
> *"Discover the right pieces, build a complete outfit, understand your fit, and shop with greater confidence."*

---

## Pre-Demo Setup (15 Seconds)

1. Open the app in a clean browser window (`http://localhost:3000`).
2. If prior demo activity exists, click **Insights** in the top navigation and click **Reset Demo Data** so the KPIs start cleanly at `0`.
3. Confirm the header shows **Guest Demo** (no login or backend credentials required).

---

## Live Demo Sequence

### 1. The Shopping Problem & Product Discovery (45s)
- **Say:** *"Online shoppers hesitate for two reasons: they don't know what pairs well together, and they aren't sure which size will fit comfortably."*
- **Do:** On `/`, click **Women's Edit (10)** or **Men's Edit (12)**, then filter by **Occasion: Party** or **Casual**, and show the honest demonstration catalogue banner.

### 2. Personalized Size & Fit Confidence Advisor (45s)
- **Do:** Click any shirt or kurta (e.g., *Olive Linen Relaxed Overshirt*) to open the Product Detail dialog.
- **Point out:**
  - Real size-chart garment measurements (`chestCm`, `lengthCm`, `shoulderCm`) and out-of-stock handling (`XL` disabled).
  - Enter measurements (e.g., `176 cm`, `72 kg`, `Regular` fit) and click **Recalculate Fit**.
  - Highlight the **evidence level** (`Moderate` when matched to garment measurements, vs `Limited` when charts are absent) — no fake 99% AI claims.
- **Do:** Click **Build Outfit** to jump straight into `/lookbook` with that item loaded.

### 3. Interactive Lookbook, Compatibility & Budget (60s)
- **Do:** In `/lookbook`, select a matching **Bottoms** item, **Footwear**, and optional **Accessory** (or open **Smart Look Recommender** to generate ranked looks within a budget).
- **Point out:**
  - The **5-dimension Compatibility Breakdown** (Occasion, Colour Coordination, Garment Cut, Completeness, Budget) and plain-language explanation.
  - Combined price and MRP savings.
- **Do:** Name the outfit (e.g., *"Evening Smart Look"*), click **Save Look**, and click **Copy Link**.
- **Optional Proof:** Open the copied `?top=...&bottom=...` URL in a new incognito/fresh tab to show client-only reconstruction without private fit data.

### 4. Shopping Bag & Mock Checkout (30s)
- **Do:** Click **Add Complete Look to Bag**. The Shopping Bag drawer opens automatically with live Fit Confidence indicators per item.
- **Do:** Adjust a quantity (`+`/`-`), enter coupon `OUTFIT15` (15% off), fill the mock shipping fields, and click **Place Mock Order**.

### 5. Post-Order Fit Feedback Loop -> Store Insights (45s)
- **Do:** Click **Go to Orders & Fit Feedback** on the confirmation card.
- **Do:** Click **Submit Fit Feedback** on one item, choose `Runs Small` + `Exchange` + reason `Tight across chest/shoulders`, and submit.
- **Do:** Click **View Store Insights ->** (`/insights`) and show the KPIs (`1` Saved Outfit, `1` Demo Order, `1` Fit Feedback, Return/Exchange Rate, and Top Sizing Issues) updating live from the exact interactions just performed.
