import type { Product } from "@/lib/types";

export interface ProductQueryFilters {
  department?: string | null;
  category?: string | null;
  occasion?: string | null;
  brand?: string | null;
  garmentFit?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  size?: string | null;
  q?: string | null;
  sort?: string | null;
  limit?: number;
  offset?: number;
}

export interface PaginatedProducts {
  items: Product[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export function applyProductFilters(
  products: Product[],
  filters: ProductQueryFilters = {}
): PaginatedProducts {
  let items = [...products];

  if (filters.department && filters.department !== "All") {
    items = items.filter((p) => p.department === filters.department);
  }
  if (filters.category && filters.category !== "All") {
    items = items.filter((p) => p.category === filters.category);
  }
  if (filters.occasion && filters.occasion !== "All") {
    items = items.filter((p) => p.occasion === filters.occasion);
  }
  if (filters.brand && filters.brand !== "All") {
    items = items.filter((p) => p.brand === filters.brand);
  }
  if (filters.garmentFit && filters.garmentFit !== "All") {
    items = items.filter((p) => p.garmentFit === filters.garmentFit);
  }
  if (typeof filters.minPrice === "number" && Number.isFinite(filters.minPrice)) {
    items = items.filter((p) => p.pricePaise >= Math.round(filters.minPrice! * 100));
  }
  if (typeof filters.maxPrice === "number" && Number.isFinite(filters.maxPrice)) {
    items = items.filter((p) => p.pricePaise <= Math.round(filters.maxPrice! * 100));
  }
  if (filters.size && filters.size !== "All") {
    items = items.filter((p) =>
      p.variants.some(
        (v) =>
          v.sizeCode === filters.size &&
          v.availabilityStatus !== "out_of_stock"
      )
    );
  }
  if (filters.q && filters.q.trim()) {
    const q = filters.q.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.color.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.productType.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  switch (filters.sort) {
    case "price_asc":
      items.sort((a, b) => a.pricePaise - b.pricePaise);
      break;
    case "price_desc":
      items.sort((a, b) => b.pricePaise - a.pricePaise);
      break;
    default:
      items.sort((a, b) => a.name.localeCompare(b.name));
  }

  const total = items.length;
  const limit =
    typeof filters.limit === "number" && filters.limit > 0
      ? Math.min(100, Math.floor(filters.limit))
      : total || 50;
  const offset =
    typeof filters.offset === "number" && filters.offset >= 0
      ? Math.floor(filters.offset)
      : 0;
  const paged = items.slice(offset, offset + limit);

  return {
    items: paged,
    total,
    limit,
    offset,
    hasMore: offset + paged.length < total,
  };
}
