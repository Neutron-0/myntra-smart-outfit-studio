import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";
import type { Product } from "@/lib/types";
import {
  applyProductFilters,
  type PaginatedProducts,
  type ProductQueryFilters,
} from "../domain/filters";
import type { ProductRepository } from "./product-repository";

/**
 * Explicit demonstration adapter backed by bundled seed JSON.
 * Never used as a silent fallback when Supabase mode is active.
 */
export class DemoProductRepository implements ProductRepository {
  readonly sourceName = "demo" as const;
  private readonly products: Product[];

  constructor(products: Product[] = DEV_PREVIEW_CATALOGUE) {
    this.products = products;
  }

  async listProducts(
    filters: ProductQueryFilters = {}
  ): Promise<PaginatedProducts> {
    return applyProductFilters(this.products, filters);
  }

  async getProductById(id: string): Promise<Product | null> {
    return (
      this.products.find((p) => p.id === id || p.slug === id) ?? null
    );
  }
}
