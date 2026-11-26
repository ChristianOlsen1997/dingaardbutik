import { primaryFarmProduct } from "./farm-products";
export const pinOutline = "M24 43C21 39 9 28 9 18a15 15 0 0 1 30 0c0 10-12 21-15 25Z";
export const productPaths = {
  "Kød": "M17 14c3-4 8-3 11-1 4 2 5 6 3 10-2 4-6 5-8 3-2-2-3-2-6-3-4-1-4-6 0-9Z M26 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z",
  "Æg": "M24 10.5C20.8 10.5 17.5 17.2 17.5 21C17.5 25 20.1 27.5 24 27.5C27.9 27.5 30.5 25 30.5 21C30.5 17.2 27.2 10.5 24 10.5Z",
  "Frugt": "M24 15c-5-4-10-1-9 5 1 6 5 9 9 7 4 2 8-1 9-7 1-6-4-9-9-5Z M24 15v-4 M24 12c0-4 5-5 7-4-1 3-3 5-7 4Z",
  "Grøntsager": "M27 15c3 1 5 3 4 5-2 4-8 7-15 10 2-7 5-13 8-15 1-1 2-1 3 0Z M28 15l1-6 M29 16l6-3 M27 14l-3-4 M22 19l3 2 M19 24l2 1",
  "Ukendt": "M28 18a4 4 0 1 0-8 0 4 4 0 1 0 8 0Z",
} as const;
export function farmPinSvg(product: keyof typeof productPaths) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><path d="' + pinOutline + '" fill="#faf8f1" stroke="#173c29" stroke-width="2.5"/><path d="' + productPaths[product] + '" fill="' + (product === "Ukendt" ? "#173c29" : "none") + '" stroke="#173c29" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
const urls = Object.fromEntries(Object.keys(productPaths).map(key => [key, "data:image/svg+xml;charset=utf-8," + encodeURIComponent(farmPinSvg(key as keyof typeof productPaths))]));
export function farmPinUrl(description: string) { return urls[primaryFarmProduct(description)]; }
