import type { OrderRecord } from "@/lib/types";

export interface CheckoutItemInput {
  productId: string;
  variantId: string;
  quantity: number;
  recommendedSize?: string | null;
  fitConfidence?: number | null;
}

export interface CheckoutOrderInput {
  customerName: string;
  customerEmail: string;
  addressSummary: string;
  pincode?: string | null;
  deliveryMethod?: "standard" | "express";
  couponCode?: string | null;
  idempotencyKey?: string | null;
  items: CheckoutItemInput[];
}

export interface OrderRepository {
  readonly sourceName: "demo" | "supabase";
  listUserOrders(): Promise<OrderRecord[]>;
  placeOrder(input: CheckoutOrderInput): Promise<OrderRecord>;
}
