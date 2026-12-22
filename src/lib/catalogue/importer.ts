import type { SupabaseClient } from "@supabase/supabase-js";
import {
  normalizeCategory,
  normalizeOccasion,
  RawCatalogueProductSchema,
  type ValidatedCatalogueProduct,
} from "./schema";

export interface RejectedCatalogueRecord {
  index: number;
  externalId: string;
  reasons: string[];
}

export interface BatchValidationResult {
  valid: ValidatedCatalogueProduct[];
  rejected: RejectedCatalogueRecord[];
}

export function validateAndNormalizeCatalogueBatch(
  rawRecords: unknown[]
): BatchValidationResult {
  const valid: ValidatedCatalogueProduct[] = [];
  const rejected: RejectedCatalogueRecord[] = [];
  const seenSourceKeys = new Set<string>();
  const seenSlugs = new Set<string>();

  rawRecords.forEach((raw, index) => {
    const extId =
      typeof raw === "object" && raw !== null && "externalId" in raw
        ? String((raw as { externalId: unknown }).externalId)
        : `row-${index}`;

    const parsed = RawCatalogueProductSchema.safeParse(raw);
    if (!parsed.success) {
      rejected.push({
        index,
        externalId: extId,
        reasons: parsed.error.issues.map(
          (i) => `${i.path.join(".") || "root"}: ${i.message}`
        ),
      });
      return;
    }

    const record = parsed.data;
    const cat = normalizeCategory(record.category);
    const occ = normalizeOccasion(record.occasion);
    const reasons: string[] = [];

    if (!cat) reasons.push(`Unsupported category: ${record.category}`);
    if (!occ) reasons.push(`Unsupported occasion: ${record.occasion}`);

    // Ensure at least one image has verified provenance or explicit demo/licence metadata
    const hasValidImage = record.images.some(
      (img) => Boolean(img.licenceInfo) && Boolean(img.imageUrl)
    );
    if (!hasValidImage) {
      reasons.push("Missing image provenance/licence metadata");
    }

    // Check duplicate source identity or slug within batch
    const sourceKey = `${record.source.provider}:${record.source.providerProductId}`;
    if (seenSourceKeys.has(sourceKey)) {
      reasons.push(`Duplicate source identity in batch: ${sourceKey}`);
    }
    if (seenSlugs.has(record.slug)) {
      reasons.push(`Duplicate slug in batch: ${record.slug}`);
    }

    // Variant uniqueness check
    const sizeSet = new Set<string>();
    for (const v of record.variants) {
      if (sizeSet.has(v.sizeCode)) {
        reasons.push(`Duplicate variant sizeCode: ${v.sizeCode}`);
      }
      sizeSet.add(v.sizeCode);
    }

    if (reasons.length > 0 || !cat || !occ) {
      rejected.push({ index, externalId: record.externalId, reasons });
      return;
    }

    seenSourceKeys.add(sourceKey);
    seenSlugs.add(record.slug);

    valid.push({
      ...record,
      category: cat,
      occasion: occ,
    });
  });

  return { valid, rejected };
}

export interface CatalogueImportSummary {
  totalReceived: number;
  importedCount: number;
  rejectedCount: number;
  rejected: RejectedCatalogueRecord[];
  timestamp: string;
}

export async function importCatalogueToSupabase(
  supabaseAdmin: SupabaseClient,
  rawRecords: unknown[]
): Promise<CatalogueImportSummary> {
  const { valid, rejected } = validateAndNormalizeCatalogueBatch(rawRecords);
  const now = new Date().toISOString();
  let importedCount = 0;

  for (const item of valid) {
    // 1. Upsert catalogue_sources
    const { data: sourceRow, error: sourceErr } = await supabaseAdmin
      .from("catalogue_sources")
      .upsert(
        {
          provider: item.source.provider,
          provider_product_id: item.source.providerProductId,
          source_url: item.source.sourceUrl ?? null,
          licence_terms: item.source.licenceTerms,
          verification_status: item.source.verificationStatus,
          last_synced_at: now,
        },
        { onConflict: "provider,provider_product_id" }
      )
      .select("id")
      .single();

    if (sourceErr || !sourceRow) {
      rejected.push({
        index: -1,
        externalId: item.externalId,
        reasons: [`Source upsert failed: ${sourceErr?.message ?? "unknown"}`],
      });
      continue;
    }

    // 2. Upsert product
    const { data: productRow, error: prodErr } = await supabaseAdmin
      .from("products")
      .upsert(
        {
          slug: item.slug,
          external_id: item.externalId,
          source_id: sourceRow.id,
          name: item.name,
          brand: item.brand,
          department: item.department,
          category: item.category,
          product_type: item.productType,
          occasion: item.occasion,
          description: item.description,
          color: item.color,
          color_hex: item.colorHex,
          fabric: item.fabric,
          garment_fit: item.garmentFit,
          price_paise: item.pricePaise,
          mrp_paise: item.mrpPaise,
          currency: item.currency,
          source_url: item.sourceUrl ?? null,
          tags: item.tags,
          is_demo: item.isDemo,
          last_verified_at: now,
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();

    if (prodErr || !productRow) {
      rejected.push({
        index: -1,
        externalId: item.externalId,
        reasons: [`Product upsert failed: ${prodErr?.message ?? "unknown"}`],
      });
      continue;
    }

    // 3. Replace images idempotently (fail explicitly if DB error occurs)
    const { error: deleteImgErr } = await supabaseAdmin
      .from("product_images")
      .delete()
      .eq("product_id", productRow.id);
    if (deleteImgErr) {
      rejected.push({
        index: -1,
        externalId: item.externalId,
        reasons: [`Image cleanup failed: ${deleteImgErr.message}`],
      });
      continue;
    }

    const { error: insertImgErr } = await supabaseAdmin
      .from("product_images")
      .insert(
        item.images.map((img, idx) => ({
          product_id: productRow.id,
          image_url: img.imageUrl,
          alt_text: img.altText,
          is_primary: idx === 0 ? true : img.isPrimary,
          source_url: img.sourceUrl ?? null,
          licence_info: img.licenceInfo,
          attribution: img.attribution ?? null,
          verified: img.verified,
        }))
      );
    if (insertImgErr) {
      rejected.push({
        index: -1,
        externalId: item.externalId,
        reasons: [`Image insert failed: ${insertImgErr.message}`],
      });
      continue;
    }

    // 4. Upsert variants idempotently
    let variantFailed = false;
    for (const v of item.variants) {
      const { error: varErr } = await supabaseAdmin
        .from("product_variants")
        .upsert(
          {
            product_id: productRow.id,
            size_code: v.sizeCode,
            availability_status: v.availabilityStatus,
            stock_qty: v.stockQty ?? null,
            chest_cm: v.chestCm ?? null,
            waist_cm: v.waistCm ?? null,
            length_cm: v.lengthCm ?? null,
            shoulder_cm: v.shoulderCm ?? null,
            size_chart_source: v.sizeChartSource ?? null,
            last_verified_at: now,
          },
          { onConflict: "product_id,size_code" }
        );
      if (varErr) {
        rejected.push({
          index: -1,
          externalId: item.externalId,
          reasons: [`Variant upsert failed (${v.sizeCode}): ${varErr.message}`],
        });
        variantFailed = true;
        break;
      }
    }
    if (variantFailed) continue;

    importedCount++;
  }

  return {
    totalReceived: rawRecords.length,
    importedCount,
    rejectedCount: rejected.length,
    rejected,
    timestamp: now,
  };
}
