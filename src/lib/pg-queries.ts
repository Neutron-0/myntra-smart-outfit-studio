import type { SupabaseClient } from "@supabase/supabase-js";
import type { FeedbackSkew } from "./size-advisor";
import type {
  Category,
  InsightsSummary,
  Occasion,
  OrderItemRecord,
  OrderRecord,
  OutfitRecord,
  Product,
  ProductImage,
  ProductVariant,
  SizeCode,
} from "./types";

interface DbProductRow {
  id: string;
  slug: string;
  external_id: string;
  name: string;
  brand: string;
  category: Category;
  product_type: string;
  occasion: Occasion;
  description: string;
  color: string;
  color_hex: string;
  fabric: string;
  garment_fit: Product["garmentFit"];
  price_paise: number;
  mrp_paise: number;
  currency: "INR";
  source_url: string | null;
  tags: string[];
  is_demo: boolean;
  last_verified_at: string | null;
  product_images?: Array<{
    id: string;
    image_url: string;
    alt_text: string;
    is_primary: boolean;
    source_url: string | null;
    licence_info: string;
    attribution: string | null;
    verified: boolean;
  }>;
  product_variants?: Array<{
    id: string;
    size_code: SizeCode;
    availability_status: ProductVariant["availabilityStatus"];
    stock_qty: number | null;
    chest_cm: number | null;
    waist_cm: number | null;
    length_cm: number | null;
    shoulder_cm: number | null;
    size_chart_source: string | null;
  }>;
}

export function mapPgProduct(row: DbProductRow): Product {
  const images: ProductImage[] = (row.product_images ?? []).map((img) => ({
    id: img.id,
    imageUrl: img.image_url,
    altText: img.alt_text,
    isPrimary: img.is_primary,
    sourceUrl: img.source_url,
    licenceInfo: img.licence_info,
    attribution: img.attribution,
    verified: img.verified,
  }));

  const variants: ProductVariant[] = (row.product_variants ?? []).map((v) => ({
    id: v.id,
    sizeCode: v.size_code,
    availabilityStatus: v.availability_status,
    stockQty: v.stock_qty,
    chestCm: v.chest_cm,
    waistCm: v.waist_cm,
    lengthCm: v.length_cm,
    shoulderCm: v.shoulder_cm,
    sizeChartSource: v.size_chart_source,
  }));

  const primaryImg = images.find((i) => i.isPrimary) ?? images[0];
  const availableSizes = variants
    .filter((v) => v.availabilityStatus !== "out_of_stock" && v.stockQty !== 0)
    .map((v) => v.sizeCode);

  return {
    id: row.id,
    slug: row.slug,
    externalId: row.external_id,
    name: row.name,
    brand: row.brand,
    category: row.category,
    productType: row.product_type,
    occasion: row.occasion,
    pricePaise: row.price_paise,
    mrpPaise: row.mrp_paise,
    price: Math.round(row.price_paise / 100),
    mrp: Math.round(row.mrp_paise / 100),
    currency: row.currency,
    color: row.color,
    colorHex: row.color_hex,
    fabric: row.fabric,
    garmentFit: row.garment_fit,
    sizes: availableSizes,
    variants,
    images,
    imageUrl: primaryImg?.imageUrl ?? "",
    tags: row.tags ?? [],
    description: row.description,
    isDemo: row.is_demo,
    sourceUrl: row.source_url,
    lastVerifiedAt: row.last_verified_at,
  };
}

export async function queryPgProducts(
  supabase: SupabaseClient,
  filters: {
    category?: string | null;
    occasion?: string | null;
    minPrice?: number | null;
    maxPrice?: number | null;
    size?: string | null;
    q?: string | null;
    sort?: string | null;
  } = {}
): Promise<Product[]> {
  let query = supabase
    .from("products")
    .select("*, product_images(*), product_variants(*)");

  if (filters.category && filters.category !== "All") {
    query = query.eq("category", filters.category);
  }
  if (filters.occasion && filters.occasion !== "All") {
    query = query.eq("occasion", filters.occasion);
  }
  if (typeof filters.minPrice === "number" && !Number.isNaN(filters.minPrice)) {
    query = query.gte("price_paise", Math.round(filters.minPrice * 100));
  }
  if (typeof filters.maxPrice === "number" && !Number.isNaN(filters.maxPrice)) {
    query = query.lte("price_paise", Math.round(filters.maxPrice * 100));
  }

  switch (filters.sort) {
    case "price_asc":
      query = query.order("price_paise", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price_paise", { ascending: false });
      break;
    default:
      query = query.order("name", { ascending: true });
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load products: ${error.message}`);
  }

  let items = ((data ?? []) as DbProductRow[]).map(mapPgProduct);

  if (filters.size && filters.size !== "All") {
    items = items.filter((p) =>
      p.variants.some(
        (v) =>
          v.sizeCode === filters.size &&
          v.availabilityStatus !== "out_of_stock"
      )
    );
  }

  if (filters.q && filters.q.trim()) {
    const q = filters.q.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.color.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  return items;
}

export async function getPgProductFeedbackSkew(
  supabase: SupabaseClient,
  productId: string
): Promise<FeedbackSkew> {
  const { data } = await supabase
    .from("fit_feedback")
    .select("fit_rating")
    .eq("product_id", productId);

  const rows = (data ?? []) as Array<{ fit_rating: string }>;
  let runsSmallCount = 0;
  let runsLargeCount = 0;
  for (const r of rows) {
    if (r.fit_rating === "Runs Small" || r.fit_rating === "Too Short") {
      runsSmallCount++;
    } else if (r.fit_rating === "Runs Large" || r.fit_rating === "Too Long") {
      runsLargeCount++;
    }
  }
  return { runsSmallCount, runsLargeCount, totalCount: rows.length };
}

export async function queryPgOutfits(
  supabase: SupabaseClient,
  shareCode?: string
): Promise<OutfitRecord[]> {
  let q = supabase
    .from("outfits")
    .select(
      "*, outfit_items(slot, product:products(*, product_images(*), product_variants(*)))"
    )
    .order("saves_count", { ascending: false });

  if (shareCode) {
    q = q.eq("share_code", shareCode);
  }

  const { data, error } = await q;
  if (error) {
    throw new Error(`Failed to fetch outfits: ${error.message}`);
  }

  return (data ?? []).map((row: Record<string, unknown>) => {
    const outfitItems = (row.outfit_items ?? []) as Array<{
      slot: "top" | "bottom" | "footwear" | "accessory";
      product: DbProductRow | null;
    }>;
    const mapped = {
      top: null as Product | null,
      bottom: null as Product | null,
      footwear: null as Product | null,
      accessory: null as Product | null,
    };
    let totalPrice = 0;
    for (const oi of outfitItems) {
      if (oi.product) {
        const p = mapPgProduct(oi.product);
        mapped[oi.slot] = p;
        totalPrice += p.price;
      }
    }

    return {
      id: String(row.id),
      shareCode: String(row.share_code),
      title: String(row.title),
      occasion: row.occasion as Occasion,
      ownerId: String(row.owner_id),
      isPublic: Boolean(row.is_public),
      savesCount: Number(row.saves_count),
      createdAt: String(row.created_at),
      totalPrice,
      items: mapped,
    };
  });
}

export async function queryPgUserOrders(
  supabase: SupabaseClient
): Promise<OrderRecord[]> {
  const { data, error } = await supabase
    .from("orders")
    .select(
      "*, order_items(*, product:products(name, brand, category, color_hex, product_images(image_url, is_primary)), fit_feedback(id))"
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load orders: ${error.message}`);
  }

  return (data ?? []).map((o: Record<string, unknown>) => {
    const rawItems = (o.order_items ?? []) as Array<Record<string, unknown>>;
    const items: OrderItemRecord[] = rawItems.map((it) => {
      const prod = (it.product ?? {}) as Record<string, unknown>;
      const imgs = (prod.product_images ?? []) as Array<{
        image_url: string;
        is_primary: boolean;
      }>;
      const primary = imgs.find((i) => i.is_primary) ?? imgs[0];
      const fb = it.fit_feedback as unknown[] | null;

      return {
        id: String(it.id),
        orderId: String(it.order_id),
        productId: String(it.product_id),
        variantId: String(it.variant_id),
        productName: String(prod.name ?? ""),
        productBrand: String(prod.brand ?? ""),
        productCategory: (prod.category ?? "Tops") as Category,
        productColorHex: String(prod.color_hex ?? "#282C3F"),
        productImageUrl: primary?.image_url ?? "",
        selectedSize: it.selected_size as SizeCode,
        quantity: Number(it.quantity),
        unitPricePaise: Number(it.unit_price_paise),
        unitPrice: Math.round(Number(it.unit_price_paise) / 100),
        recommendedSize: it.recommended_size
          ? String(it.recommended_size)
          : null,
        fitConfidence:
          it.fit_confidence !== null ? Number(it.fit_confidence) : null,
        feedbackSubmitted: Array.isArray(fb) && fb.length > 0,
      };
    });

    return {
      id: String(o.id),
      orderNumber: String(o.order_number),
      customerName: String(o.customer_name),
      customerEmail: String(o.customer_email),
      addressSummary: String(o.address_summary),
      couponCode: o.coupon_code ? String(o.coupon_code) : null,
      pincode: o.pincode ? String(o.pincode) : null,
      deliveryMethod:
        o.delivery_method === "express" ? "express" : "standard",
      shippingPaise: Number(o.shipping_paise ?? 0),
      shipping: Math.round(Number(o.shipping_paise ?? 0) / 100),
      subtotalPaise: Number(o.subtotal_paise),
      discountPaise: Number(o.discount_paise),
      totalPaise: Number(o.total_paise),
      subtotal: Math.round(Number(o.subtotal_paise) / 100),
      discount: Math.round(Number(o.discount_paise) / 100),
      total: Math.round(Number(o.total_paise) / 100),
      status: String(o.status),
      isSimulation: Boolean(o.is_simulation),
      createdAt: String(o.created_at),
      items,
    };
  });
}

export async function queryPgInsights(
  supabase: SupabaseClient
): Promise<InsightsSummary> {
  const { data: rpcStats, error: rpcErr } = await supabase.rpc(
    "get_store_insights"
  );
  if (rpcErr) {
    throw new Error(`Failed to aggregate store insights: ${rpcErr.message}`);
  }

  const stats = (rpcStats ?? {}) as {
    totalOrders?: number;
    totalFeedback?: number;
    avgFitConfidence?: number;
    returnExchangeRate?: number;
    totalSavedOutfits?: number;
  };

  const mostSavedOutfits = (await queryPgOutfits(supabase)).slice(0, 6);

  const { data: fbRows } = await supabase
    .from("fit_feedback")
    .select(
      "product_id, fit_rating, outcome, return_reason, product:products(name, brand, category)"
    );

  const feedback = (fbRows ?? []) as unknown as Array<{
    product_id: string;
    fit_rating: string;
    outcome: string;
    return_reason: string;
    product: { name: string; brand: string; category: Category } | null;
  }>;

  const issueMap = new Map<string, number>();
  const reasonMap = new Map<string, number>();
  const prodMap = new Map<
    string,
    {
      productId: string;
      productName: string;
      brand: string;
      category: Category;
      totalFeedback: number;
      issueCount: number;
      nonKeepCount: number;
      issues: Map<string, number>;
    }
  >();

  for (const f of feedback) {
    if (f.fit_rating !== "Perfect Fit") {
      issueMap.set(f.fit_rating, (issueMap.get(f.fit_rating) ?? 0) + 1);
    }
    if (f.outcome !== "Keep") {
      reasonMap.set(f.return_reason, (reasonMap.get(f.return_reason) ?? 0) + 1);
    }
    let entry = prodMap.get(f.product_id);
    if (!entry) {
      entry = {
        productId: f.product_id,
        productName: f.product?.name ?? "Unknown",
        brand: f.product?.brand ?? "",
        category: f.product?.category ?? "Tops",
        totalFeedback: 0,
        issueCount: 0,
        nonKeepCount: 0,
        issues: new Map(),
      };
      prodMap.set(f.product_id, entry);
    }
    entry.totalFeedback++;
    if (f.fit_rating !== "Perfect Fit") {
      entry.issueCount++;
      entry.issues.set(f.fit_rating, (entry.issues.get(f.fit_rating) ?? 0) + 1);
    }
    if (f.outcome !== "Keep") {
      entry.nonKeepCount++;
    }
  }

  const totalIssues = Array.from(issueMap.values()).reduce((a, b) => a + b, 0);
  const topSizingIssues = Array.from(issueMap.entries())
    .map(([issue, count]) => ({
      issue,
      count,
      percentage: totalIssues > 0 ? Math.round((count / totalIssues) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const returnReasons = Array.from(reasonMap.entries())
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);

  const productFitHealth = Array.from(prodMap.values())
    .map((p) => {
      const topIssueEntry = Array.from(p.issues.entries()).sort(
        (a, b) => b[1] - a[1]
      )[0];
      return {
        productId: p.productId,
        productName: p.productName,
        brand: p.brand,
        category: p.category,
        totalFeedback: p.totalFeedback,
        issueCount: p.issueCount,
        topIssue: topIssueEntry ? topIssueEntry[0] : "None (True to Size)",
        returnRate: Math.round((p.nonKeepCount / p.totalFeedback) * 100),
      };
    })
    .sort((a, b) => b.returnRate - a.returnRate || b.issueCount - a.issueCount);

  const totalOrders = stats.totalOrders ?? 0;
  const totalFeedback = stats.totalFeedback ?? 0;

  return {
    hasData: totalOrders > 0 || totalFeedback > 0 || mostSavedOutfits.length > 0,
    kpis: {
      totalOrders,
      totalFeedback,
      avgFitConfidence: totalOrders > 0 ? (stats.avgFitConfidence ?? null) : null,
      returnExchangeRate:
        totalFeedback > 0 ? (stats.returnExchangeRate ?? null) : null,
      totalSavedOutfits: stats.totalSavedOutfits ?? 0,
    },
    mostSavedOutfits,
    topSizingIssues,
    productFitHealth,
    returnReasons,
  };
}
