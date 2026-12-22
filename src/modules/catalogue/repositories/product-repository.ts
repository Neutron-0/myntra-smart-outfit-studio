import type { Product } from "@/lib/types";
import type { PaginatedProducts, ProductQueryFilters } from "../domain/filters";

export interface ProductRepository {
  readonly sourceName: "demo" | "supabase";
  listProducts(filters?: ProductQueryFilters): Promise<PaginatedProducts>;
  getProductById(id: string): Promise<Product | null>;
}
