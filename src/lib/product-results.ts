import { availableProducts, productCategoryIds } from "../../shared/assortment";
import { matchesProductQuery } from "../../shared/product-search";
import type { FarmProduct } from "../../shared/products";
import type { searchLocations } from "./location-search";

type Match = ReturnType<typeof searchLocations>["matches"][number];
export type ProductResult = Match & { product: FarmProduct };

export function productResults(matches: Match[], query: string, category: string, offersOnly: boolean): ProductResult[] {
  return matches.flatMap(match => {
    const farm = match.location;
    const context = farm.kind === "webshop" ? farm.name + " online webshop" :
      [farm.name, farm.address, farm.city, farm.postalCode].join(" ");
    const term = query.toLowerCase() === farm.name.toLowerCase() ? "" : query;
    return availableProducts(farm)
      .filter(product => (!offersOnly || product.is_on_offer) &&
        (!category || productCategoryIds(product).includes(category)) &&
        matchesProductQuery(product, term, context))
      .map(product => ({ ...match, product }));
  });
}
