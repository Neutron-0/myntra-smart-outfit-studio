export type Category = "Tops" | "Bottoms" | "Footwear" | "Accessories";
export type Department = "Men" | "Women" | "Unisex";
export type Occasion = "Casual" | "Ethnic" | "Party" | "Office";
export type GarmentFit = "Slim" | "Regular" | "Relaxed" | "Oversized";
export type PreferredFit = "Slim" | "Regular" | "Relaxed";
export type SizeCode = "S" | "M" | "L" | "XL" | "Free Size";
export type ApparelSize = "S" | "M" | "L" | "XL";
export type AvailabilityStatus = "in_stock" | "out_of_stock" | "unknown";
export type DeliveryMethod = "standard" | "express";

export type FitRating =
  | "Perfect Fit"
  | "Runs Small"
  | "Runs Large"
  | "Too Short"
  | "Too Long";

export type FeedbackOutcome = "Keep" | "Exchange" | "Return";

export interface ProductVariant {
  id: string;
  sizeCode: SizeCode;
  availabilityStatus: AvailabilityStatus;
  stockQty: number | null;
  chestCm: number | null;
  waistCm: number | null;
  lengthCm: number | null;
  shoulderCm: number | null;
  sizeChartSource: string | null;
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  altText: string;
  isPrimary: boolean;
  sourceUrl: string | null;
  licenceInfo: string;
  attribution: string | null;
  verified: boolean;
}

export interface Product {
  id: string;
  slug: string;
  externalId: string;
  name: string;
  brand: string;
  department?: Department;
  category: Category;
  productType: string;
  occasion: Occasion;
  pricePaise: number;
  mrpPaise: number;
  price: number; // INR rupees derived from pricePaise for display compatibility
  mrp: number; // INR rupees derived from mrpPaise for display compatibility
  currency: "INR";
  color: string;
  colorHex: string;
  fabric: string;
  garmentFit: GarmentFit;
  sizes: SizeCode[];
  variants: ProductVariant[];
  images: ProductImage[];
  imageUrl: string;
  tags: string[];
  description: string;
  isDemo: boolean;
  sourceProvider?: string;
  sourceUrl: string | null;
  lastVerifiedAt: string | null;
}

export interface FitProfile {
  heightCm: number;
  weightKg: number;
  preferredFit: PreferredFit;
  recommendedSize?: ApparelSize;
}

export interface SizeScoreItem {
  size: ApparelSize;
  confidencePct: number;
  label: "Too Snug" | "Snug" | "Ideal Match" | "Recommended" | "Roomy" | "Too Loose";
}

export interface SizeAdviceResult {
  recommendedSize: ApparelSize;
  confidencePct: number;
  evidenceLevel: "insufficient" | "limited" | "moderate" | "high";
  method:
    | "measurement-matched"
    | "feedback-calibrated"
    | "rule-based-estimate"
    | "insufficient-data";
  rationale: string;
  limitationNote: string | null;
  feedbackAlert: string | null;
  sizeBreakdown: SizeScoreItem[];
}

export interface OutfitRecord {
  id: string;
  shareCode: string;
  title: string;
  occasion: Occasion;
  ownerId: string;
  isPublic: boolean;
  savesCount: number;
  createdAt: string;
  totalPrice: number;
  items?: {
    top: Product | null;
    bottom: Product | null;
    footwear: Product | null;
    accessory: Product | null;
  };
}

export interface CartItem {
  product: Product;
  variantId?: string;
  selectedSize: SizeCode;
  quantity: number;
  recommendedSize?: ApparelSize;
  fitConfidence?: number;
}

export interface OrderItemRecord {
  id: string;
  orderId: string;
  productId: string;
  variantId: string;
  productName: string;
  productBrand: string;
  productCategory: Category;
  productColorHex: string;
  productImageUrl: string;
  selectedSize: SizeCode;
  quantity: number;
  unitPricePaise: number;
  unitPrice: number;
  recommendedSize: string | null;
  fitConfidence: number | null;
  feedbackSubmitted: boolean;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  addressSummary: string;
  couponCode: string | null;
  pincode?: string | null;
  deliveryMethod?: DeliveryMethod;
  shippingPaise?: number;
  shipping?: number;
  subtotalPaise: number;
  discountPaise: number;
  totalPaise: number;
  subtotal: number;
  discount: number;
  total: number;
  status: string;
  isSimulation: boolean;
  createdAt: string;
  items: OrderItemRecord[];
}

export interface InsightsSummary {
  hasData: boolean;
  kpis: {
    totalOrders: number;
    totalFeedback: number;
    avgFitConfidence: number | null;
    returnExchangeRate: number | null;
    totalSavedOutfits: number;
  };
  mostSavedOutfits: OutfitRecord[];
  topSizingIssues: Array<{
    issue: string;
    count: number;
    percentage: number;
  }>;
  productFitHealth: Array<{
    productId: string;
    productName: string;
    brand: string;
    category: Category;
    totalFeedback: number;
    issueCount: number;
    topIssue: string;
    returnRate: number;
  }>;
  returnReasons: Array<{
    reason: string;
    count: number;
  }>;
}

export function formatInrFromPaise(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}
