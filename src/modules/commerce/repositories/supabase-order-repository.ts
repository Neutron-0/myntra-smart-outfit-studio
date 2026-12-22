import type { SupabaseClient } from "@supabase/supabase-js";
import { queryPgUserOrders } from "@/lib/pg-queries";
import type { OrderRecord } from "@/lib/types";
import type {
  CheckoutOrderInput,
  OrderRepository,
} from "./order-repository";

export class SupabaseOrderRepository implements OrderRepository {
  readonly sourceName = "supabase" as const;

  constructor(private readonly supabase: SupabaseClient) {}

  async listUserOrders(): Promise<OrderRecord[]> {
    return queryPgUserOrders(this.supabase);
  }

  async placeOrder(input: CheckoutOrderInput): Promise<OrderRecord> {
    const { data: orderId, error: rpcError } = await this.supabase.rpc(
      "place_order_tx",
      {
        p_customer_name: input.customerName,
        p_customer_email: input.customerEmail,
        p_address_summary: input.addressSummary,
        p_coupon_code: input.couponCode ?? null,
        p_items: input.items,
        p_pincode: input.pincode ?? null,
        p_delivery_method: input.deliveryMethod ?? "standard",
        ...(input.idempotencyKey
          ? { p_idempotency_key: input.idempotencyKey }
          : {}),
      }
    );

    if (rpcError || !orderId) {
      throw new Error(rpcError?.message ?? "Order transaction failed.");
    }

    const orders = await this.listUserOrders();
    const created = orders.find((o) => o.id === String(orderId));
    if (!created) {
      throw new Error("Order transaction succeeded but order could not be reloaded.");
    }
    return created;
  }
}
