import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { importCatalogueToSupabase } from "../lib/catalogue/importer";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envLocalPath);
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: npx tsx src/scripts/import-catalogue.ts <path-to-json>");
    process.exit(1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY."
    );
    process.exit(1);
  }

  const resolved = path.resolve(process.cwd(), filePath);
  const raw = JSON.parse(fs.readFileSync(resolved, "utf-8"));
  if (!Array.isArray(raw)) {
    console.error("Catalogue JSON must be an array of product records.");
    process.exit(1);
  }

  const normalized = raw.map((item) => {
    if (
      item &&
      typeof item === "object" &&
      !("source" in item) &&
      !("images" in item) &&
      "imageUrl" in item
    ) {
      const rec = item as Record<string, unknown>;
      const licence =
        typeof rec.licenceInfo === "string"
          ? rec.licenceInfo
          : "Unsplash License (Demo Fixture)";
      return {
        ...rec,
        source: {
          provider:
            typeof rec.sourceProvider === "string"
              ? rec.sourceProvider
              : "demo-unsplash",
          providerProductId: String(rec.externalId ?? rec.slug ?? ""),
          sourceUrl: (rec.sourceUrl as string | null) ?? null,
          licenceTerms: licence,
          verificationStatus: rec.isDemo ? "demo_only" : "verified",
        },
        images: [
          {
            imageUrl: String(rec.imageUrl),
            altText: String(rec.altText ?? rec.name ?? "Product image"),
            isPrimary: true,
            sourceUrl: (rec.sourceUrl as string | null) ?? null,
            licenceInfo: licence,
            attribution: "Unsplash",
            verified: !rec.isDemo,
          },
        ],
      };
    }
    return item;
  });

  const supabaseAdmin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const summary = await importCatalogueToSupabase(supabaseAdmin, normalized);
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
