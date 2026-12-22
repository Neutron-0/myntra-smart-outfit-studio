import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildInsightsSummary,
  computeFeedbackSkew,
  type FeedbackAggregateRecord,
} from "@/modules/analytics/domain/aggregation";
import type { FeedbackSkew } from "./size-advisor";
import type {
  Category,
  Department,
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

export interface DbProductRow {
  id: string;
  slug: string;
  external_id: string;
  name: string;
  brand: string;
  department?: Department | null;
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
    department: row.department ?? undefined,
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
  productId: string,
  selectedSize?: string
): Promise<FeedbackSkew> {
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "get_product_feedback_skew",
    {
      p_product_id: productId,
      p_selected_size: selectedSize ?? null,
    }
  );

  if (!rpcError && rpcData && typeof rpcData === "object") {
    const row = rpcData as {
      runsSmallCount?: number;
      runsLargeCount?: number;
      totalCount?: number;
    };
    return {
      runsSmallCount: Number(row.runsSmallCount ?? 0),
      runsLargeCount: Number(row.runsLargeCount ?? 0),
      totalCount: Number(row.totalCount ?? 0),
    };
  }

  let query = supabase
    .from("fit_feedback")
    .select("fit_rating, selected_size")
    .eq("product_id", productId);

  if (selectedSize) {
    query = query.eq("selected_size", selectedSize);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to fetch product feedback skew: ${error.message}`);
  }

  const rows = ((data ?? []) as Array<{ fit_rating: string; selected_size?: string }>).map(
    (r) => ({ fitRating: r.fit_rating, selectedSize: r.selected_size })
  );
  return computeFeedbackSkew(rows, { selectedSize });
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
  const mostSavedOutfits = (await queryPgOutfits(supabase)).slice(0, 6);

  const { data: detailed, error: detailedErr } = await supabase.rpc(
    "get_store_insights_detailed"
  );

  if (!detailedErr && detailed && typeof detailed === "object") {
    const payload = detailed as {
      kpis?: {
        totalOrders?: number;
        totalFeedback?: number;
        avgFitConfidence?: number;
        returnExchangeRate?: number;
        totalSavedOutfits?: number;
      };
      feedbackRows?: FeedbackAggregateRecord[];
    };
    const k = payload.kpis ?? {};
    return buildInsightsSummary({
      totalOrders: Number(k.totalOrders ?? 0),
      totalFeedback: Number(k.totalFeedback ?? 0),
      avgFitConfidence:
        k.avgFitConfidence !== undefined ? Number(k.avgFitConfidence) : null,
      returnExchangeRate:
        k.returnExchangeRate !== undefined
          ? Number(k.returnExchangeRate)
          : null,
      totalSavedOutfits: Number(k.totalSavedOutfits ?? 0),
      mostSavedOutfits,
      feedbackRows: Array.isArray(payload.feedbackRows)
        ? payload.feedbackRows
        : [],
    });
  }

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

  const { data: fbRows, error: fbError } = await supabase
    .from("fit_feedback")
    .select(
      "product_id, selected_size, fit_rating, outcome, return_reason, product:products(name, brand, category)"
    );

  if (fbError) {
    throw new Error(`Failed to load feedback breakdown: ${fbError.message}`);
  }

  const feedback = (fbRows ?? []) as unknown as Array<{
    product_id: string;
    selected_size?: string;
    fit_rating: string;
    outcome: string;
    return_reason: string;
    product: { name: string; brand: string; category: Category } | null;
  }>;

  const feedbackRows: FeedbackAggregateRecord[] = feedback.map((f) => ({
    productId: f.product_id,
    productName: f.product?.name ?? "Unknown",
    productBrand: f.product?.brand ?? "",
    productCategory: f.product?.category ?? "Tops",
    selectedSize: f.selected_size,
    fitRating: f.fit_rating,
    outcome: f.outcome,
    returnReason: f.return_reason,
  }));

  return buildInsightsSummary({
    totalOrders: stats.totalOrders ?? 0,
    totalFeedback: stats.totalFeedback ?? 0,
    avgFitConfidence: stats.avgFitConfidence ?? null,
    returnExchangeRate: stats.returnExchangeRate ?? null,
    totalSavedOutfits: stats.totalSavedOutfits ?? 0,
    mostSavedOutfits,
    feedbackRows,
  });
}
