import closures from "./farm-closures.json";
import specialties from "./farm-specialties.json";
import reviewed from "./farm-assortments.json";
import { productCategories, type FarmProduct } from "./products";

export type AssortmentFarm = { id: string; products?: FarmProduct[]; farm_products?: FarmProduct[] };
const notices: Record<string, string> = closures;
export const closureNotice = (farm: AssortmentFarm) => notices[farm.id];
const details: Record<string, string[]> = specialties;
export const farmSpecialties = (farm: AssortmentFarm) => details[farm.id] ?? [];
const records: Record<string, string[]> = reviewed;
export const availableProducts = (farm: AssortmentFarm) => (farm.products ?? farm.farm_products ?? []).filter(product => product.is_available);

/** Legacy products may predate the raw-milk category. Only an explicit product name supplies it. */
export function productCategoryIds(product: FarmProduct) {
  const ids = [...product.category_ids];
  if (/\b(?:rå\s*(?:(?:gede|ko|fåre)\s*)?mælk|upasteuriseret\s+(?:(?:gede|ko|fåre)\s*)?mælk)\b/iu.test(product.name)) ids.push("raa-maelk");
  return [...new Set(ids)];
}
export function farmAssortment(farm: AssortmentFarm) {
  const ids = new Set([...(records[farm.id] || []), ...availableProducts(farm).flatMap(productCategoryIds)]);
  return productCategories.filter(category => ids.has(category.id));
}
