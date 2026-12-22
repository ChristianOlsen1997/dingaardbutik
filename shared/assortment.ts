import closures from "./farm-closures.json";
import specialties from "./farm-specialties.json";
import reviewed from "./farm-assortments.json";
import { productCategories, type FarmProduct } from "./products";

export type OwnerAssortment = { categories: string[]; specialties: string[] };
export type AssortmentFarm = { owner_assortment?: OwnerAssortment | null; id: string; products?: FarmProduct[]; farm_products?: FarmProduct[] };
const notices: Record<string, string> = closures;
export const closureNotice = (farm: AssortmentFarm) => notices[farm.id];
const details: Record<string, string[]> = specialties;
export const farmSpecialties = (farm: AssortmentFarm) => farm.owner_assortment?.specialties ?? details[farm.id] ?? [];
const records: Record<string, string[]> = reviewed;
export function assortmentForEditor(farm: AssortmentFarm): OwnerAssortment {
  return farm.owner_assortment ?? { categories: records[farm.id] ?? [], specialties: farmSpecialties(farm) };
}

export function parseSpecialties(value: string) {
  const labels = new Map<string, string>();
  for (const part of value.split(/[,;\n]/)) {
    const label = part.trim().replace(/\s+/g, " ");
    if (label) labels.set(label.toLocaleLowerCase("da"), label);
  }
  return [...labels.values()];
}

export const availableProducts = (farm: AssortmentFarm) => (farm.products ?? farm.farm_products ?? []).filter(product => product.is_available);

/** Legacy products may predate the raw-milk category. Only an explicit product name supplies it. */
export function productCategoryIds(product: FarmProduct) {
  const ids = [...product.category_ids];
  if (/\b(?:rå\s*(?:(?:gede|ko|fåre)\s*)?mælk|upasteuriseret\s+(?:(?:gede|ko|fåre)\s*)?mælk)\b/iu.test(product.name)) ids.push("raa-maelk");
  return [...new Set(ids)];
}
export function farmAssortment(farm: AssortmentFarm) {
  const ids = new Set([...assortmentForEditor(farm).categories, ...availableProducts(farm).flatMap(productCategoryIds)]);
  return productCategories.filter(category => ids.has(category.id));
}

/** Keep the same category and specialty names on web and mobile profiles. */
export function assortmentLabels(farm: AssortmentFarm) {
  const extras = farmSpecialties(farm);
  const labels = farmAssortment(farm)
    .filter(category => category.id !== "andre-varer" || !extras.length)
    .map(category => category.label);
  return [...new Set([...labels, ...extras])];
}
