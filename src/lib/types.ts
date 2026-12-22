export type Category = "Tops" | "Bottoms" | "Footwear" | "Accessories";
export type Occasion = "Casual" | "Ethnic" | "Party" | "Office";
export type GarmentFit = "Slim" | "Regular" | "Relaxed" | "Oversized";
export type PreferredFit = "Slim" | "Regular" | "Relaxed";
export type SizeCode = "S" | "M" | "L" | "XL" | "Free Size";
export type ApparelSize = "S" | "M" | "L" | "XL";

export type FitRating =
  | "Perfect Fit"
  | "Runs Small"
  | "Runs Large"
  | "Too Short"
  | "Too Long";

export type FeedbackOutcome = "Keep" | "Exchange" | "Return";

export interface Product {
  id: number;
  slug: string;
  name: string;
  brand: string;
  category: Category;
  occasion: Occasion;
  price: number;
  mrp: number;
  color: string;
  colorHex: string;
  fabric: string;
  garmentFit: GarmentFit;
  sizes: SizeCode[];
  rating: number;
  ratingCount: number;
  imageUrl: string;
  tags: string[];
  description: string;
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
  rationale: string;
  feedbackAlert: string | null;
  sizeBreakdown: SizeScoreItem[];
}

export interface OutfitRecord {
  id: number;
  shareCode: string;
  title: string;
  occasion: Occasion;
  creatorName: string;
  topId: number | null;
  bottomId: number | null;
  footwearId: number | null;
  accessoryId: number | null;
  totalPrice: number;
  savesCount: number;
  createdAt: string;
  items?: {
    top: Product | null;
    bottom: Product | null;
    footwear: Product | null;
    accessory: Product | null;
  };
}

export interface CartItem {
  product: Product;
  selectedSize: SizeCode;
  quantity: number;
  recommendedSize?: ApparelSize;
  fitConfidence?: number;
}

export interface OrderItemRecord {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  productBrand: string;
  productCategory: Category;
  productColorHex: string;
  productImageUrl: string;
  selectedSize: SizeCode;
  quantity: number;
  unitPrice: number;
  recommendedSize: string | null;
  fitConfidence: number | null;
  feedbackSubmitted: boolean;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  addressSummary: string;
  couponCode: string | null;
  subtotal: number;
  discount: number;
  total: number;
  status: string;
  createdAt: string;
  items: OrderItemRecord[];
}

export interface InsightsSummary {
  kpis: {
    totalOrders: number;
    totalFeedback: number;
    avgFitConfidence: number;
    returnExchangeRate: number;
    totalSavedOutfits: number;
  };
  mostSavedOutfits: OutfitRecord[];
  topSizingIssues: Array<{
    issue: string;
    count: number;
    percentage: number;
  }>;
  productFitHealth: Array<{
    productId: number;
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
