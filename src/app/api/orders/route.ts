import { NextRequest, NextResponse, connection } from "next/server";
import { getDb } from "@/lib/db";
import { queryOrders } from "@/lib/queries";

export async function GET() {
  await connection();
  const db = getDb();
  const orders = queryOrders(db);
  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const customerName = String(body.customerName || "").trim();
    const customerEmail = String(body.customerEmail || "").trim();
    const addressSummary = String(body.addressSummary || "").trim();
    const couponCode = body.couponCode
      ? String(body.couponCode).trim().toUpperCase()
      : null;
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerEmail || !addressSummary || items.length === 0) {
      return NextResponse.json(
        { error: "Name, email, address, and at least one cart item are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    let subtotal = 0;
    const verifiedItems: Array<{
      productId: number;
      selectedSize: string;
      quantity: number;
      unitPrice: number;
      recommendedSize: string | null;
      fitConfidence: number | null;
    }> = [];

    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Math.max(1, Number(item.quantity) || 1);
      const selectedSize = String(item.selectedSize || "M");
      const prod = db
        .prepare("SELECT id, price FROM products WHERE id = ?")
        .get(productId) as { id: number; price: number } | undefined;

      if (!prod) {
        return NextResponse.json(
          { error: `Product ${productId} not found.` },
          { status: 404 }
        );
      }

      subtotal += prod.price * quantity;
      verifiedItems.push({
        productId: prod.id,
        selectedSize,
        quantity,
        unitPrice: prod.price,
        recommendedSize: item.recommendedSize
          ? String(item.recommendedSize)
          : null,
        fitConfidence:
          typeof item.fitConfidence === "number" ? item.fitConfidence : null,
      });
    }

    let discount = 0;
    if (couponCode === "OUTFIT15") {
      discount = Math.round(subtotal * 0.15);
    } else if (couponCode === "MYNTRA10") {
      discount = Math.round(subtotal * 0.1);
    }
    const total = Math.max(0, subtotal - discount);
    const orderNumber = `MYN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();

    const res = db
      .prepare(
        `INSERT INTO orders (
          order_number, customer_name, customer_email, address_summary,
          coupon_code, subtotal, discount, total, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        orderNumber,
        customerName,
        customerEmail,
        addressSummary,
        couponCode,
        subtotal,
        discount,
        total,
        "Confirmed",
        now
      );

    const orderId = Number(res.lastInsertRowid);
    const insertItem = db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, selected_size, quantity, unit_price, recommended_size, fit_confidence
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    for (const vi of verifiedItems) {
      insertItem.run(
        orderId,
        vi.productId,
        vi.selectedSize,
        vi.quantity,
        vi.unitPrice,
        vi.recommendedSize,
        vi.fitConfidence
      );
    }

    const orders = queryOrders(db);
    const createdOrder = orders.find((o) => o.id === orderId);

    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to place order." },
      { status: 400 }
    );
  }
}
