import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockState = {
  configured: true,
  user: null as { id: string; email: string } | null,
  rpcResult: { data: "00000000-0000-0000-0000-000000000999", error: null as { message: string } | null },
  feedbackInsertError: null as { code?: string; message: string } | null,
  orderItemExists: true,
};

function createMockSupabase() {
  return {
    auth: {
      getUser: vi.fn(async () => ({ data: { user: mockState.user } })),
    },
    rpc: vi.fn(async () => mockState.rpcResult),
    from: vi.fn((table: string) => {
      const chain: Record<string, unknown> = {};
      chain.select = vi.fn(() => chain);
      chain.eq = vi.fn(() => chain);
      chain.order = vi.fn(async () => ({ data: [], error: null }));
      chain.maybeSingle = vi.fn(async () => {
        if (table === "order_items") {
          return mockState.orderItemExists
            ? {
                data: {
                  id: "item-1",
                  order_id: "ord-1",
                  product_id: "11111111-1111-4111-8111-111111111111",
                  variant_id: "22222222-2222-4222-8222-222222222222",
                },
                error: null,
              }
            : { data: null, error: { message: "not found" } };
        }
        return { data: null, error: null };
      });
      chain.insert = vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(async () => {
            if (table === "fit_feedback") {
              return mockState.feedbackInsertError
                ? { data: null, error: mockState.feedbackInsertError }
                : { data: { id: "fb-1" }, error: null };
            }
            return { data: { id: "row-1" }, error: null };
          }),
        })),
      }));
      return chain;
    }),
  };
}

vi.mock("next/server", async () => {
  const actual = await vi.importActual<typeof import("next/server")>("next/server");
  return {
    ...actual,
    connection: vi.fn(async () => undefined),
  };
});

vi.mock("@/lib/supabase/server", () => ({
  isSupabaseConfigured: () => mockState.configured,
  createSupabaseServerClient: async () => createMockSupabase(),
}));

import { GET as getProducts } from "@/app/api/products/route";
import { GET as getOrders, POST as postOrders } from "@/app/api/orders/route";
import { POST as postOutfits } from "@/app/api/outfits/route";
import { POST as postFeedback } from "@/app/api/feedback/route";
import { POST as postSizeAdvisor } from "@/app/api/size-advisor/route";

describe("API Routes (Mocked Supabase Integration)", () => {
  beforeEach(() => {
    mockState.configured = true;
    mockState.user = null;
    mockState.rpcResult = {
      data: "00000000-0000-0000-0000-000000000999",
      error: null,
    };
    mockState.feedbackInsertError = null;
    mockState.orderItemExists = true;
  });

  it("returns 503 when Supabase is not configured", async () => {
    mockState.configured = false;
    const res = await getProducts(new NextRequest("http://localhost/api/products"));
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("SERVICE_UNAVAILABLE");
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("blocks unauthenticated requests with 401 on protected endpoints", async () => {
    const resOrders = await getOrders();
    expect(resOrders.status).toBe(401);

    const resPostOrder = await postOrders(
      new NextRequest("http://localhost/api/orders", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(resPostOrder.status).toBe(401);

    const resOutfit = await postOutfits(
      new NextRequest("http://localhost/api/outfits", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(resOutfit.status).toBe(401);

    const resFeedback = await postFeedback(
      new NextRequest("http://localhost/api/feedback", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(resFeedback.status).toBe(401);

    const resSaveProfile = await postSizeAdvisor(
      new NextRequest("http://localhost/api/size-advisor", {
        method: "POST",
        body: JSON.stringify({
          heightCm: 175,
          weightKg: 70,
          preferredFit: "Regular",
          saveProfile: true,
        }),
      })
    );
    expect(resSaveProfile.status).toBe(401);
  });

  it("rejects malformed checkout payload with 400", async () => {
    mockState.user = { id: "user-1", email: "test@example.com" };
    const res = await postOrders(
      new NextRequest("http://localhost/api/orders", {
        method: "POST",
        body: JSON.stringify({
          customerName: "A",
          customerEmail: "not-an-email",
          addressSummary: "hi",
          items: [],
        }),
      })
    );
    expect(res.status).toBe(400);
  });

  it("rolls back and returns 400 if place_order_tx RPC fails (e.g. out of stock / bad coupon)", async () => {
    mockState.user = { id: "user-1", email: "test@example.com" };
    mockState.rpcResult = {
      data: null as unknown as string,
      error: { message: "Variant M is out of stock" },
    };

    const res = await postOrders(
      new NextRequest("http://localhost/api/orders", {
        method: "POST",
        body: JSON.stringify({
          customerName: "Aarav Sharma",
          customerEmail: "aarav@example.com",
          addressSummary: "Koramangala 4th Block, Bengaluru",
          couponCode: "OUTFIT15",
          items: [
            {
              productId: "11111111-1111-4111-8111-111111111111",
              variantId: "22222222-2222-4222-8222-222222222222",
              quantity: 1,
            },
          ],
        }),
      })
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("BAD_REQUEST");
    expect(json.error.message).toContain("out of stock");
  });

  it("returns 409 Conflict on duplicate fit feedback for same order item", async () => {
    mockState.user = { id: "user-1", email: "test@example.com" };
    mockState.feedbackInsertError = { code: "23505", message: "duplicate key" };

    const res = await postFeedback(
      new NextRequest("http://localhost/api/feedback", {
        method: "POST",
        body: JSON.stringify({
          orderId: "33333333-3333-4333-8333-333333333333",
          orderItemId: "44444444-4444-4444-8444-444444444444",
          productId: "11111111-1111-4111-8111-111111111111",
          variantId: "22222222-2222-4222-8222-222222222222",
          selectedSize: "M",
          fitRating: "Perfect Fit",
          outcome: "Keep",
          returnReason: "None - Keeping It",
        }),
      })
    );
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("CONFLICT");
  });

  it("rejects feedback with mismatched productId/variantId with 403 Forbidden", async () => {
    mockState.user = { id: "user-1", email: "test@example.com" };
    const res = await postFeedback(
      new NextRequest("http://localhost/api/feedback", {
        method: "POST",
        body: JSON.stringify({
          orderId: "33333333-3333-4333-8333-333333333333",
          orderItemId: "44444444-4444-4444-8444-444444444444",
          productId: "99999999-9999-4999-8999-999999999999",
          variantId: "22222222-2222-4222-8222-222222222222",
          selectedSize: "M",
          fitRating: "Perfect Fit",
          outcome: "Keep",
          returnReason: "None - Keeping It",
        }),
      })
    );
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("FORBIDDEN");
  });
});
