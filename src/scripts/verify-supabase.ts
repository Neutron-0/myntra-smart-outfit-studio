import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envLocalPath);
}

function requireEnv(name: string): string {
  const val = process.env[name]?.trim();
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

async function main() {
  const supabaseUrl = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const anonKey = requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  const serviceKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log("1. Checking catalogue tables & RPCs...");
  const { data: products, error: prodErr } = await admin
    .from("products")
    .select("id, name, price_paise")
    .limit(5);
  if (prodErr) throw new Error(`products query failed: ${prodErr.message}`);
  if (!products || products.length === 0) {
    throw new Error(
      "products table is empty. Run: npx tsx src/scripts/import-catalogue.ts src/data/catalogue/products.json"
    );
  }
  console.log(`   OK: Found ${products.length}+ products in PostgreSQL.`);

  const { data: variants, error: varErr } = await admin
    .from("product_variants")
    .select("id, product_id, size_code, stock_qty, availability_status")
    .eq("availability_status", "in_stock")
    .gt("stock_qty", 1)
    .limit(1);
  if (varErr || !variants || variants.length === 0) {
    throw new Error(
      `No in_stock variant with stock_qty > 1 found: ${varErr?.message ?? "empty"}`
    );
  }
  const targetVariant = variants[0];
  const originalStock = targetVariant.stock_qty as number;

  const { data: insights, error: insErr } = await admin.rpc(
    "get_store_insights_detailed"
  );
  if (insErr) {
    throw new Error(`get_store_insights_detailed RPC failed: ${insErr.message}`);
  }
  console.log("   OK: get_store_insights_detailed() RPC reachable.", Boolean(insights));

  // Create 2 temporary test users
  const ts = Date.now();
  const emailA = `rls-user-a-${ts}@example.com`;
  const emailB = `rls-user-b-${ts}@example.com`;
  const password = `TestPass!${ts}`;

  const { data: userARes, error: errA } = await admin.auth.admin.createUser({
    email: emailA,
    password,
    email_confirm: true,
  });
  if (errA || !userARes.user) {
    throw new Error(`Failed creating User A: ${errA?.message}`);
  }
  const { data: userBRes, error: errB } = await admin.auth.admin.createUser({
    email: emailB,
    password,
    email_confirm: true,
  });
  if (errB || !userBRes.user) {
    throw new Error(`Failed creating User B: ${errB?.message}`);
  }
  const userAId = userARes.user.id;
  const userBId = userBRes.user.id;

  try {
    const clientA = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const clientB = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    await clientA.auth.signInWithPassword({ email: emailA, password });
    await clientB.auth.signInWithPassword({ email: emailB, password });

    console.log("2. Testing Idempotency & Checkout RPC (place_order_tx)...");
    const idemKey = `verify-idem-${ts}`;
    const orderPayload = {
      p_customer_name: "Verify User A",
      p_customer_email: emailA,
      p_address_summary: "42 Verification Lane, Bengaluru 560001",
      p_coupon_code: "OUTFIT15",
      p_items: [
        {
          productId: targetVariant.product_id,
          variantId: targetVariant.id,
          quantity: 1,
          recommendedSize: targetVariant.size_code,
          fitConfidence: 85,
        },
      ],
      p_pincode: "560001",
      p_delivery_method: "standard",
      p_idempotency_key: idemKey,
    };

    const { data: orderId1, error: ordErr1 } = await clientA.rpc(
      "place_order_tx",
      orderPayload
    );
    if (ordErr1 || !orderId1) {
      throw new Error(`place_order_tx #1 failed: ${ordErr1?.message}`);
    }

    const { data: orderId2, error: ordErr2 } = await clientA.rpc(
      "place_order_tx",
      orderPayload
    );
    if (ordErr2 || orderId2 !== orderId1) {
      throw new Error(
        `Idempotency failed: expected ${orderId1}, got ${orderId2} (${ordErr2?.message})`
      );
    }
    console.log(`   OK: Idempotent replay returned same orderId (${orderId1}).`);

    console.log("3. Testing Duplicate Variant Aggregation & Concurrency Lock...");
    // Set stock to exactly 2 for deterministic concurrency test
    await admin
      .from("product_variants")
      .update({ stock_qty: 2, availability_status: "in_stock" })
      .eq("id", targetVariant.id);

    // Duplicate variant lines summing to 3 (> 2) must be rejected
    const { error: dupErr } = await clientA.rpc("place_order_tx", {
      ...orderPayload,
      p_idempotency_key: `verify-dup-${ts}`,
      p_items: [
        { productId: targetVariant.product_id, variantId: targetVariant.id, quantity: 2 },
        { productId: targetVariant.product_id, variantId: targetVariant.id, quantity: 1 },
      ],
    });
    if (!dupErr) {
      throw new Error("Duplicate variant oversell was NOT rejected!");
    }
    console.log(`   OK: Duplicate variant oversell rejected (${dupErr.message}).`);

    // Concurrent checkouts for 2 units each against stock=2 -> exactly 1 succeeds, 1 fails
    const [c1, c2] = await Promise.all([
      clientA.rpc("place_order_tx", {
        ...orderPayload,
        p_idempotency_key: `verify-conc-1-${ts}`,
        p_items: [{ productId: targetVariant.product_id, variantId: targetVariant.id, quantity: 2 }],
      }),
      clientB.rpc("place_order_tx", {
        ...orderPayload,
        p_customer_name: "Verify User B",
        p_customer_email: emailB,
        p_idempotency_key: `verify-conc-2-${ts}`,
        p_items: [{ productId: targetVariant.product_id, variantId: targetVariant.id, quantity: 2 }],
      }),
    ]);
    const successes = [c1, c2].filter((r) => !r.error).length;
    if (successes !== 1) {
      throw new Error(`Expected exactly 1 concurrent winner, got ${successes}`);
    }
    console.log("   OK: Concurrent FOR UPDATE lock allowed exactly 1 winner.");

    console.log("4. Testing Cross-User RLS Isolation...");
    await clientA
      .from("wishlists")
      .insert({ user_id: userAId, product_id: targetVariant.product_id });

    const { data: bOrders } = await clientB
      .from("orders")
      .select("id")
      .eq("id", orderId1);
    if (bOrders && bOrders.length > 0) {
      throw new Error("RLS VIOLATION: User B could read User A's order!");
    }

    const { data: bWishlists } = await clientB
      .from("wishlists")
      .select("id")
      .eq("user_id", userAId);
    if (bWishlists && bWishlists.length > 0) {
      throw new Error("RLS VIOLATION: User B could read User A's wishlist!");
    }

    const { error: crossFbErr } = await clientB.from("fit_feedback").insert({
      user_id: userBId,
      order_id: orderId1,
      order_item_id: orderId1,
      product_id: targetVariant.product_id,
      variant_id: targetVariant.id,
      selected_size: targetVariant.size_code,
      fit_rating: "Runs Small",
      outcome: "Exchange",
      return_reason: "Size Too Tight",
    });
    if (!crossFbErr) {
      throw new Error("RLS VIOLATION: User B inserted feedback for User A's order!");
    }
    console.log("   OK: Cross-user RLS isolation verified on orders, wishlists, and fit_feedback.");
  } finally {
    // Cleanup temporary orders, stock, and users
    await admin
      .from("product_variants")
      .update({ stock_qty: originalStock, availability_status: "in_stock" })
      .eq("id", targetVariant.id);
    await admin.from("orders").delete().in("user_id", [userAId, userBId]);
    await admin.auth.admin.deleteUser(userAId);
    await admin.auth.admin.deleteUser(userBId);
  }

  console.log("\nALL LIVE SUPABASE CHECKS PASSED.");
}

main().catch((err) => {
  console.error("\nLIVE SUPABASE VERIFICATION FAILED:", err);
  process.exit(1);
});
