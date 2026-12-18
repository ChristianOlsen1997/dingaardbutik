import { availableProducts, farmAssortment, productCategoryIds } from "../../../shared/assortment";
import type { findFarms } from "../../../shared/discovery";
import { hasLocalProductPriority } from "../../../shared/product-priority";
import { matchesProductQuery } from "../../../shared/product-search";
import type { FarmProduct } from "../../../shared/products";

type Match = ReturnType<typeof findFarms>[number];
export type ListRow = Match & { product?: FarmProduct };

export function listRows(
  matches: Match[], query: string, categories: string[], productsOnly: boolean, offersOnly: boolean,
): ListRow[] {
  if (!productsOnly && !categories.length) return matches;

  const rows = matches.flatMap<ListRow>(match => {
    const { farm, distance } = match;
    // A shop can carry a category without having uploaded priced products.
    if (!productsOnly && !farmAssortment(farm).some(item => categories.includes(item.id))) return [];

    const promoted = categories.length
      ? categories.some(id => hasLocalProductPriority(farm.premium_status, farm.farm_products, query, distance, id, productsOnly && offersOnly))
      : match.promoted;
    if (!productsOnly) return [{ ...match, promoted }];

    const context = farm.kind === "webshop" ? farm.name + " online webshop" :
      [farm.name, farm.address, farm.city, farm.postal_code].join(" ");
    const term = query.toLowerCase() === farm.name.toLowerCase() ? "" : query;
    return availableProducts(farm)
      .filter(product => (!offersOnly || product.is_on_offer) &&
        (!categories.length || productCategoryIds(product).some(id => categories.includes(id))) &&
        matchesProductQuery(product, term, context))
      .map(product => ({ ...match, promoted, product }));
  });
  // Category selection can change which local Plus shops qualify for priority.
  return categories.length ? rows.sort((a, b) => Number(b.promoted) - Number(a.promoted) ||
    (a.distance ?? 0) - (b.distance ?? 0) || a.farm.name.localeCompare(b.farm.name, "da")) : rows;
}
