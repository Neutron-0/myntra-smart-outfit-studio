import rawProducts from "@/data/catalogue/products.json";
import { validateCatalogueProduct } from "./catalogue-quality";
import type { Category, Department, GarmentFit, Occasion, Product, ProductVariant } from "./types";

interface RawBundleItem {
  id: string;
  slug: string;
  externalId: string;
  name: string;
  brand: string;
  department: Department;
  category: Category;
  productType: string;
  occasion: Occasion;
  pricePaise: number;
  mrpPaise: number;
  currency: "INR";
  color: string;
  colorHex: string;
  fabric: string;
  garmentFit: GarmentFit;
  variants: ProductVariant[];
  imageUrl: string;
  altText: string;
  licenceInfo: string;
  tags: string[];
  description: string;
  isDemo: boolean;
  sourceProvider: string;
  sourceUrl: string | null;
  lastVerifiedAt: string | null;
}

const mappedCatalogue: Product[] = (rawProducts as RawBundleItem[]).map((item) => ({
  id: item.id,
  slug: item.slug,
  externalId: item.externalId,
  name: item.name,
  brand: item.brand,
  department: item.department,
  category: item.category,
  productType: item.productType,
  occasion: item.occasion,
  pricePaise: item.pricePaise,
  mrpPaise: item.mrpPaise,
  price: Math.round(item.pricePaise / 100),
  mrp: Math.round(item.mrpPaise / 100),
  currency: item.currency,
  color: item.color,
  colorHex: item.colorHex,
  fabric: item.fabric,
  garmentFit: item.garmentFit,
  sizes: item.variants
    .filter((v) => v.availabilityStatus !== "out_of_stock")
    .map((v) => v.sizeCode),
  variants: item.variants,
  images: [
    {
      id: `img-${item.externalId}`,
      imageUrl: item.imageUrl,
      altText: item.altText,
      isPrimary: true,
      sourceUrl: item.sourceUrl,
      licenceInfo: item.licenceInfo,
      attribution: "Unsplash",
      verified: false,
    },
  ],
  imageUrl: item.imageUrl,
  tags: item.tags,
  description: item.description,
  isDemo: item.isDemo,
  sourceProvider: item.sourceProvider,
  sourceUrl: item.sourceUrl,
  lastVerifiedAt: item.lastVerifiedAt,
}));

/**
 * Bundled demonstration catalogue (24 Men/Women/Unisex items), filtered through
 * the catalogue quality validator so invalid records are never exposed as purchasable.
 */
export const DEV_PREVIEW_CATALOGUE: Product[] = mappedCatalogue.filter(
  (p) => validateCatalogueProduct(p).purchasable
);
