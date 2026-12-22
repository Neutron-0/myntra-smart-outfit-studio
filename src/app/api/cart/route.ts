import { NextRequest, NextResponse, connection } from "next/server";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { mapPgProduct } from "@/lib/pg-queries";
import { CartSyncRequestSchema } from "@/lib/validation";

async function getOrCreateCartId(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string
): Promise<string> {
  const { data: existing } = await supabase
    .from("carts")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing?.id) return String(existing.id);

  const { data: created, error } = await supabase
    .from("carts")
    .insert({ user_id: userId, updated_at: new Date().toISOString() })
    .select("id")
    .single();

  if (error || !created?.id) {
    throw new Error(error?.message ?? "Unable to initialize user cart.");
  }
  return String(created.id);
}

export async function GET() {
  await connection();
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "PostgreSQL cart is not configured." },
      { status: 503 }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to load cart." },
        { status: 401 }
      );
    }

    const cartId = await getOrCreateCartId(supabase, user.id);
    const { data, error } = await supabase
      .from("cart_items")
      .select(
        "variant_id, quantity, product:products(*, product_images(*), product_variants(*))"
      )
      .eq("cart_id", cartId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const items = ((data ?? []) as Array<Record<string, unknown>>)
      .map((row) => {
        const rawProduct = row.product as Parameters<typeof mapPgProduct>[0] | null;
        if (!rawProduct) return null;
        const product = mapPgProduct(rawProduct);
        const variantId = String(row.variant_id);
        const variant = product.variants.find((v) => v.id === variantId);
        if (!variant) return null;
        return {
          product,
          variantId,
          selectedSize: variant.sizeCode,
          quantity: Number(row.quantity),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return NextResponse.json({ items });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load cart." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "PostgreSQL cart is not configured." },
      { status: 503 }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to sync cart." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = CartSyncRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid cart sync payload.", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const cartId = await getOrCreateCartId(supabase, user.id);

    await supabase.from("cart_items").delete().eq("cart_id", cartId);

    if (parsed.data.items.length > 0) {
      const { error: insertErr } = await supabase.from("cart_items").insert(
        parsed.data.items.map((item) => ({
          cart_id: cartId,
          product_id: item.productId,
          variant_id: item.variantId,
          quantity: item.quantity,
        }))
      );
      if (insertErr) {
        return NextResponse.json({ error: insertErr.message }, { status: 400 });
      }
    }

    await supabase
      .from("carts")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", cartId);

    return NextResponse.json({ ok: true, count: parsed.data.items.length });
  } catch {
    return NextResponse.json(
      { error: "Unable to sync cart." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "PostgreSQL cart is not configured." },
      { status: 503 }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to clear cart." },
        { status: 401 }
      );
    }

    const cartId = await getOrCreateCartId(supabase, user.id);
    await supabase.from("cart_items").delete().eq("cart_id", cartId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to clear cart." },
      { status: 500 }
    );
  }
}
