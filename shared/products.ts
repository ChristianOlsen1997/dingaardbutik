import categories from "./product-categories.json";
export const productCategories: { id: string; label: string; group: string }[] = categories;
export type FarmProduct = {
  id: string; farm_id: string; name: string; price_ore: number;
  quantity: number; unit: "g" | "kg" | "ml" | "l" | "stk";
  image_path: string; category_ids: string[]; is_available: boolean;
  updated_at: string;
  is_on_offer?: boolean; previous_price_ore?: number | null;
};
export function productSearchText(products: FarmProduct[]) {
  return products.filter(p => p.is_available).map(p => [p.name, ...p.category_ids.map(id => categories.find(c => c.id === id)?.label || "")].join(" ")).join(" ");
}
export function productPrice(product: FarmProduct) {
  return formatProductPrice(product.price_ore);
}
function formatProductPrice(priceOre: number) {
  return (priceOre / 100).toLocaleString("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " kr.";
}
export function productPreviousPrice(product: FarmProduct) {
  return product.is_on_offer && typeof product.previous_price_ore === "number" && Number.isInteger(product.previous_price_ore) && product.previous_price_ore > product.price_ore && product.previous_price_ore <= 100000000
    ? formatProductPrice(product.previous_price_ore) : null;
}
export function productQuantity(product: FarmProduct) {
  return Number(product.quantity).toLocaleString("da-DK", {maximumFractionDigits: 3}) + " " + product.unit;
}
export function productImageUrl(base: string, product: FarmProduct) {
  return base.replace(/\/$/, "") + "/storage/v1/object/public/farm-product-images/" + product.image_path;
}
