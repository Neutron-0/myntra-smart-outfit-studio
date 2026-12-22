import { z } from "zod";

export const CategoryEnum = z.enum(["Tops", "Bottoms", "Footwear", "Accessories"]);
export const DepartmentEnum = z.enum(["Men", "Women", "Unisex"]);
export const OccasionEnum = z.enum(["Casual", "Ethnic", "Party", "Office"]);
export const GarmentFitEnum = z.enum(["Slim", "Regular", "Relaxed", "Oversized"]);
export const SizeCodeEnum = z.enum(["S", "M", "L", "XL", "Free Size"]);
export const AvailabilityStatusEnum = z.enum([
  "in_stock",
  "out_of_stock",
  "unknown",
]);

export const CatalogueSourceInputSchema = z.object({
  provider: z.string().min(2).max(80),
  providerProductId: z.string().min(1).max(120),
  sourceUrl: z.string().url().nullable().optional(),
  licenceTerms: z.string().min(3).max(200),
  verificationStatus: z.enum(["verified", "unverified", "demo_only"]),
});

export const ProductImageInputSchema = z.object({
  imageUrl: z.string().url(),
  altText: z.string().min(2).max(200),
  isPrimary: z.boolean().default(false),
  sourceUrl: z.string().url().nullable().optional(),
  licenceInfo: z.string().min(3).max(200),
  attribution: z.string().max(200).nullable().optional(),
  verified: z.boolean().default(false),
});

export const ProductVariantInputSchema = z.object({
  sizeCode: SizeCodeEnum,
  availabilityStatus: AvailabilityStatusEnum,
  stockQty: z.number().int().min(0).nullable().optional(),
  chestCm: z.number().positive().max(200).nullable().optional(),
  waistCm: z.number().positive().max(200).nullable().optional(),
  lengthCm: z.number().positive().max(250).nullable().optional(),
  shoulderCm: z.number().positive().max(100).nullable().optional(),
  sizeChartSource: z.string().max(200).nullable().optional(),
});

export const RawCatalogueProductSchema = z
  .object({
    slug: z
      .string()
      .min(3)
      .max(120)
      .regex(/^[a-z0-9-]+$/, "slug must be lowercase kebab-case"),
    externalId: z.string().min(1).max(120),
    name: z.string().min(2).max(180),
    brand: z.string().min(1).max(80),
    department: DepartmentEnum.optional().default("Unisex"),
    category: z.string().min(2),
    productType: z.string().min(2).max(80),
    occasion: z.string().min(2),
    description: z.string().min(5).max(1000),
    color: z.string().min(2).max(60),
    colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color"),
    fabric: z.string().min(2).max(100),
    garmentFit: GarmentFitEnum,
    pricePaise: z.number().int().nonnegative(),
    mrpPaise: z.number().int().nonnegative(),
    currency: z.literal("INR"),
    sourceUrl: z.string().url().nullable().optional(),
    tags: z.array(z.string().min(1)).default([]),
    isDemo: z.boolean().default(false),
    source: CatalogueSourceInputSchema,
    images: z.array(ProductImageInputSchema).min(1),
    variants: z.array(ProductVariantInputSchema).min(1),
  })
  .refine((data) => data.mrpPaise >= data.pricePaise, {
    message: "mrpPaise must be greater than or equal to pricePaise",
    path: ["mrpPaise"],
  });

export type ValidatedCatalogueProduct = z.infer<typeof RawCatalogueProductSchema>;

export function normalizeCategory(
  raw: string
): z.infer<typeof CategoryEnum> | null {
  const v = raw.trim().toLowerCase();
  if (["top", "tops", "shirt", "shirts", "kurta", "kurtas", "t-shirt", "tshirt"].includes(v)) {
    return "Tops";
  }
  if (["bottom", "bottoms", "jeans", "trouser", "trousers", "chinos", "joggers"].includes(v)) {
    return "Bottoms";
  }
  if (["footwear", "shoes", "sneakers", "loafers", "boots", "mojari"].includes(v)) {
    return "Footwear";
  }
  if (["accessory", "accessories", "watch", "watches", "belt", "sunglasses", "bag"].includes(v)) {
    return "Accessories";
  }
  return null;
}

export function normalizeOccasion(
  raw: string
): z.infer<typeof OccasionEnum> | null {
  const v = raw.trim().toLowerCase();
  if (v === "casual") return "Casual";
  if (v === "ethnic" || v === "festive") return "Ethnic";
  if (v === "party" || v === "evening") return "Party";
  if (v === "office" || v === "formal" || v === "workwear") return "Office";
  return null;
}
