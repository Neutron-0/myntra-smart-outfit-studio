import type { SupabaseClient } from "@supabase/supabase-js";
import { mapPgProduct, type DbProductRow } from "@/lib/pg-queries";
import type { Product } from "@/lib/types";
import {
  applyProductFilters,
  type PaginatedProducts,
  type ProductQueryFilters,
} from "../domain/filters";
import type { ProductRepository } from "./product-repository";

/**
 * Production PostgreSQL / Supabase repository adapter for catalogue reads.
 * Propagates backend errors explicitly; never falls back to demo records.
 */
export class SupabaseProductRepository implements ProductRepository {
  readonly sourceName = "supabase" as const;

  constructor(private readonly supabase: SupabaseClient) {}

  async listProducts(
    filters: ProductQueryFilters = {}
  ): Promise<PaginatedProducts> {
    let query = this.supabase
      .from("products")
      .select("*, product_images(*), product_variants(*)");

    if (filters.department && filters.department !== "All") {
      query = query.eq("department", filters.department);
    }
    if (filters.category && filters.category !== "All") {
      query = query.eq("category", filters.category);
    }
    if (filters.occasion && filters.occasion !== "All") {
      query = query.eq("occasion", filters.occasion);
    }
    if (filters.brand && filters.brand !== "All") {
      query = query.eq("brand", filters.brand);
    }
    if (filters.garmentFit && filters.garmentFit !== "All") {
      query = query.eq("garment_fit", filters.garmentFit);
    }
    if (typeof filters.minPrice === "number" && Number.isFinite(filters.minPrice)) {
      query = query.gte("price_paise", Math.round(filters.minPrice * 100));
    }
    if (typeof filters.maxPrice === "number" && Number.isFinite(filters.maxPrice)) {
      query = query.lte("price_paise", Math.round(filters.maxPrice * 100));
    }

    switch (filters.sort) {
      case "price_asc":
        query = query.order("price_paise", { ascending: true });
        break;
      case "price_desc":
        query = query.order("price_paise", { ascending: false });
        break;
      default:
        query = query.order("name", { ascending: true });
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Supabase product query failed: ${error.message}`);
    }

    const mapped = ((data ?? []) as DbProductRow[]).map(mapPgProduct);
    return applyProductFilters(mapped, {
      ...filters,
      // Core equality/range filters were already applied in SQL; keep size/search/pagination consistent.
      department: undefined,
      category: undefined,
      occasion: undefined,
      brand: undefined,
      garmentFit: undefined,
      minPrice: undefined,
      maxPrice: undefined,
    });
  }

  async getProductById(id: string): Promise<Product | null> {
    const { data, error } = await this.supabase
      .from("products")
      .select("*, product_images(*), product_variants(*)")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase product lookup failed: ${error.message}`);
    }
    if (!data) return null;
    return mapPgProduct(data as DbProductRow);
  }
}
