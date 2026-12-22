import type { Product } from "./types";

export interface MyntraRedirectTarget {
  url: string;
  mode: "product" | "search";
  label: string;
  disclaimer: string;
}

function isOfficialMyntraUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return host === "myntra.com" || host.endsWith(".myntra.com");
  } catch {
    return false;
  }
}

export function buildMyntraSearchUrl(input: {
  name: string;
  brand?: string;
  color?: string;
  productType?: string;
  department?: string;
}): string {
  const parts = [
    input.department && input.department !== "Unisex" ? input.department : "",
    input.color ?? "",
    input.productType || input.name,
  ]
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .trim()
    .replace(/\s+/g, "-");

  const slug = parts || "fashion";
  return `https://www.myntra.com/${encodeURIComponent(slug)}`;
}

export function getMyntraRedirectTarget(
  product: Pick<
    Product,
    "name" | "brand" | "color" | "productType" | "department" | "sourceUrl" | "isDemo"
  >
): MyntraRedirectTarget {
  if (!product.isDemo && product.sourceUrl && isOfficialMyntraUrl(product.sourceUrl)) {
    return {
      url: product.sourceUrl,
      mode: "product",
      label: "Buy on Myntra",
      disclaimer:
        "Opens the verified Myntra product page so you can complete cart & payment directly on Myntra.",
    };
  }

  return {
    url: buildMyntraSearchUrl({
      name: product.name,
      brand: product.brand,
      color: product.color,
      productType: product.productType,
      department: product.department,
    }),
    mode: "search",
    label: "Find & Pay on Myntra",
    disclaimer:
      "Myntra has no public cart/checkout API. Demo items open matching Myntra search results so you can pick your item and pay on Myntra.",
  };
}
