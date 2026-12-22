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

  const supabaseAdmin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const summary = await importCatalogueToSupabase(supabaseAdmin, raw);
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
