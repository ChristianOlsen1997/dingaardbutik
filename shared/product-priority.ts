import { productCategoryIds } from "./assortment";
import type { FarmProduct } from "./products";
import { matchesProductQuery } from "./product-search";

/** Paid priority applies only to matching, available products inside the local radius. */
export function hasLocalProductPriority(premium: boolean | undefined, products: FarmProduct[] | undefined, query: string, distance: number | undefined, category?: string, offersOnly = false): boolean {
  if (!premium || distance === undefined || !Number.isFinite(distance) || distance > 50 || (!query.trim() && !category)) return false;
  return (products || []).some(product => product.is_available && (!offersOnly || product.is_on_offer === true) && (!category || productCategoryIds(product).includes(category)) && matchesProductQuery(product, query));
}
