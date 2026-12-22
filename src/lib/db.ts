import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SEED_PRODUCTS } from "./seed-data";
import type { Category, Occasion, Product, SizeCode } from "./types";

const globalForDb = globalThis as unknown as {
  __myntraDb?: DatabaseSync;
};

export function getDb(customPath?: string): DatabaseSync {
  if (!customPath && globalForDb.__myntraDb) {
    return globalForDb.__myntraDb;
  }

  const defaultDbPath = process.env.VERCEL
    ? path.join(os.tmpdir(), "myntra.db")
    : path.join(process.cwd(), "data", "myntra.db");

  const dbPath =
    customPath ??
    process.env.MYNTRA_DB_PATH ??
    defaultDbPath;

  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  initSchema(db);
  seedDatabaseIfEmpty(db);

  if (!customPath) {
    globalForDb.__myntraDb = db;
  }
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      occasion TEXT NOT NULL,
      price INTEGER NOT NULL,
      mrp INTEGER NOT NULL,
      color TEXT NOT NULL,
      color_hex TEXT NOT NULL,
      fabric TEXT NOT NULL,
      garment_fit TEXT NOT NULL,
      sizes_json TEXT NOT NULL,
      rating REAL NOT NULL,
      rating_count INTEGER NOT NULL,
      image_url TEXT NOT NULL,
      tags_json TEXT NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS outfits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      share_code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      occasion TEXT NOT NULL,
      creator_name TEXT NOT NULL,
      top_id INTEGER REFERENCES products(id),
      bottom_id INTEGER REFERENCES products(id),
      footwear_id INTEGER REFERENCES products(id),
      accessory_id INTEGER REFERENCES products(id),
      total_price INTEGER NOT NULL,
      saves_count INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fit_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT UNIQUE NOT NULL,
      height_cm INTEGER NOT NULL,
      weight_kg INTEGER NOT NULL,
      preferred_fit TEXT NOT NULL,
      recommended_size TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      address_summary TEXT NOT NULL,
      coupon_code TEXT,
      subtotal INTEGER NOT NULL,
      discount INTEGER NOT NULL,
      total INTEGER NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      selected_size TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price INTEGER NOT NULL,
      recommended_size TEXT,
      fit_confidence INTEGER
    );

    CREATE TABLE IF NOT EXISTS fit_feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
      product_id INTEGER NOT NULL REFERENCES products(id),
      selected_size TEXT NOT NULL,
      fit_rating TEXT NOT NULL,
      outcome TEXT NOT NULL,
      return_reason TEXT NOT NULL,
      comment TEXT,
      created_at TEXT NOT NULL
    );
  `);
}

function seedDatabaseIfEmpty(db: DatabaseSync) {
  const row = db.prepare("SELECT COUNT(*) AS count FROM products").get() as {
    count: number;
  };
  if (row.count > 0) return;

  const insertProduct = db.prepare(`
    INSERT INTO products (
      slug, name, brand, category, occasion, price, mrp, color, color_hex,
      fabric, garment_fit, sizes_json, rating, rating_count, image_url, tags_json, description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of SEED_PRODUCTS) {
    insertProduct.run(
      p.slug,
      p.name,
      p.brand,
      p.category,
      p.occasion,
      p.price,
      p.mrp,
      p.color,
      p.colorHex,
      p.fabric,
      p.garmentFit,
      JSON.stringify(p.sizes),
      p.rating,
      p.ratingCount,
      p.imageUrl,
      JSON.stringify(p.tags),
      p.description
    );
  }

  // Helper to get product id by slug
  const getId = (slug: string): number => {
    const res = db
      .prepare("SELECT id, price FROM products WHERE slug = ?")
      .get(slug) as { id: number; price: number };
    return res.id;
  };
  const getPrice = (slug: string): number => {
    const res = db
      .prepare("SELECT price FROM products WHERE slug = ?")
      .get(slug) as { price: number };
    return res.price;
  };

  // Seed 4 curated saved outfits
  const outfitsToSeed = [
    {
      shareCode: "MYN-WEEKEND-01",
      title: "Olive Linen Weekend Edit",
      occasion: "Casual",
      creatorName: "Aarav S.",
      top: "roadster-olive-linen-overshirt",
      bottom: "zara-beige-wide-linen-chinos",
      footwear: "puma-white-court-sneakers",
      accessory: "rayban-tortoiseshell-wayfarer",
      savesCount: 42,
    },
    {
      shareCode: "MYN-FESTIVE-02",
      title: "Royal Ivory Festive Look",
      occasion: "Ethnic",
      creatorName: "Diya M.",
      top: "wrogn-ivory-mandarin-kurta",
      bottom: "manyavar-cream-raw-silk-pajama",
      footwear: "mochi-antique-gold-mojari",
      accessory: "bharat-saj-maroon-silk-pocket-square",
      savesCount: 37,
    },
    {
      shareCode: "MYN-OFFICE-03",
      title: "Boardroom Crisp Oxford",
      occasion: "Office",
      creatorName: "Rohan K.",
      top: "van-heusen-powder-blue-oxford",
      bottom: "marks-spencer-charcoal-pleated-trousers",
      footwear: "aldo-espresso-penny-loafers",
      accessory: "fossil-cognac-chronograph-watch",
      savesCount: 29,
    },
    {
      shareCode: "MYN-PARTY-04",
      title: "Midnight Noir Afterhours",
      occasion: "Party",
      creatorName: "Meera V.",
      top: "rare-rabbit-noir-satin-shirt",
      bottom: "jack-jones-jet-black-party-chinos",
      footwear: "clarks-black-chelsea-boots",
      accessory: "diesel-gunmetal-chain-bracelet",
      savesCount: 51,
    },
  ];

  const insertOutfit = db.prepare(`
    INSERT INTO outfits (
      share_code, title, occasion, creator_name, top_id, bottom_id,
      footwear_id, accessory_id, total_price, saves_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = new Date().toISOString();
  for (const o of outfitsToSeed) {
    const total =
      getPrice(o.top) +
      getPrice(o.bottom) +
      getPrice(o.footwear) +
      getPrice(o.accessory);
    insertOutfit.run(
      o.shareCode,
      o.title,
      o.occasion,
      o.creatorName,
      getId(o.top),
      getId(o.bottom),
      getId(o.footwear),
      getId(o.accessory),
      total,
      o.savesCount,
      now
    );
  }

  // Seed initial demo orders + fit feedback for Store Insights
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      order_number, customer_name, customer_email, address_summary,
      coupon_code, subtotal, discount, total, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, selected_size, quantity, unit_price, recommended_size, fit_confidence
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertFeedback = db.prepare(`
    INSERT INTO fit_feedback (
      order_id, product_id, selected_size, fit_rating, outcome, return_reason, comment, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const ord1 = insertOrder.run(
    "MYN-2026-8412",
    "Ananya Verma",
    "ananya@example.com",
    "Indiranagar, Bengaluru 560038",
    "OUTFIT15",
    3598,
    540,
    3058,
    "Delivered",
    now
  );
  const ord1Id = Number(ord1.lastInsertRowid);
  insertOrderItem.run(
    ord1Id,
    getId("rare-rabbit-noir-satin-shirt"),
    "M",
    1,
    2499,
    "L",
    78
  );
  insertOrderItem.run(
    ord1Id,
    getId("levis-512-indigo-tapered-jeans"),
    "M",
    1,
    2299,
    "M",
    93
  );

  const ord2 = insertOrder.run(
    "MYN-2026-8419",
    "Kabir Nair",
    "kabir@example.com",
    "Bandra West, Mumbai 400050",
    null,
    4698,
    0,
    4698,
    "Delivered",
    now
  );
  const ord2Id = Number(ord2.lastInsertRowid);
  insertOrderItem.run(
    ord2Id,
    getId("wrogn-ivory-mandarin-kurta"),
    "L",
    1,
    1899,
    "L",
    94
  );
  insertOrderItem.run(
    ord2Id,
    getId("mochi-antique-gold-mojari"),
    "M",
    1,
    1799,
    "L",
    74
  );

  // Historical fit feedback rows for realistic Store Insights & feedback-adjusted Size Advisor
  const feedbackSeeds: Array<{
    orderId: number | null;
    slug: string;
    size: string;
    rating: string;
    outcome: string;
    reason: string;
    comment: string;
  }> = [
    {
      orderId: ord1Id,
      slug: "rare-rabbit-noir-satin-shirt",
      size: "M",
      rating: "Runs Small",
      outcome: "Exchange",
      reason: "Size Too Tight",
      comment: "Shoulders felt snug, exchanging for L.",
    },
    {
      orderId: null,
      slug: "rare-rabbit-noir-satin-shirt",
      size: "M",
      rating: "Runs Small",
      outcome: "Return",
      reason: "Size Too Tight",
      comment: "Slim satin cut runs half a size small.",
    },
    {
      orderId: null,
      slug: "rare-rabbit-noir-satin-shirt",
      size: "L",
      rating: "Perfect Fit",
      outcome: "Keep",
      reason: "None - Keeping It",
      comment: "Sized up to L as advised and fits great.",
    },
    {
      orderId: ord1Id,
      slug: "levis-512-indigo-tapered-jeans",
      size: "M",
      rating: "Perfect Fit",
      outcome: "Keep",
      reason: "None - Keeping It",
      comment: "Spot-on tapered fit.",
    },
    {
      orderId: ord2Id,
      slug: "wrogn-ivory-mandarin-kurta",
      size: "L",
      rating: "Perfect Fit",
      outcome: "Keep",
      reason: "None - Keeping It",
      comment: "Comfortable chest room and crisp collar.",
    },
    {
      orderId: ord2Id,
      slug: "mochi-antique-gold-mojari",
      size: "M",
      rating: "Runs Small",
      outcome: "Exchange",
      reason: "Size Too Tight",
      comment: "Narrow toe box, sizing up.",
    },
    {
      orderId: null,
      slug: "hm-terracotta-ribbed-knit",
      size: "M",
      rating: "Too Short",
      outcome: "Return",
      reason: "Length Issue",
      comment: "Torso length felt slightly short for 182cm.",
    },
    {
      orderId: null,
      slug: "zara-beige-wide-linen-chinos",
      size: "L",
      rating: "Runs Large",
      outcome: "Exchange",
      reason: "Size Too Loose",
      comment: "Relaxed waist was roomier than expected.",
    },
    {
      orderId: null,
      slug: "roadster-olive-linen-overshirt",
      size: "M",
      rating: "Perfect Fit",
      outcome: "Keep",
      reason: "None - Keeping It",
      comment: "Great drape over a white tee.",
    },
    {
      orderId: null,
      slug: "puma-white-court-sneakers",
      size: "L",
      rating: "Perfect Fit",
      outcome: "Keep",
      reason: "None - Keeping It",
      comment: "True to size and super cushioned.",
    },
  ];

  for (const fb of feedbackSeeds) {
    insertFeedback.run(
      fb.orderId,
      getId(fb.slug),
      fb.size,
      fb.rating,
      fb.outcome,
      fb.reason,
      fb.comment,
      now
    );
  }
}

export function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    brand: String(row.brand),
    category: row.category as Category,
    occasion: row.occasion as Occasion,
    price: Number(row.price),
    mrp: Number(row.mrp),
    color: String(row.color),
    colorHex: String(row.color_hex),
    fabric: String(row.fabric),
    garmentFit: row.garment_fit as Product["garmentFit"],
    sizes: JSON.parse(String(row.sizes_json)) as SizeCode[],
    rating: Number(row.rating),
    ratingCount: Number(row.rating_count),
    imageUrl: String(row.image_url),
    tags: JSON.parse(String(row.tags_json)) as string[],
    description: String(row.description),
  };
}
