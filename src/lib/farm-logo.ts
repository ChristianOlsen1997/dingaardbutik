import shopLogos from "@/data/shop-logos.json";
export type FarmLogo = { src: string; dark: boolean };
export function farmLogo(id: string, path: string | null | undefined, base: string): FarmLogo | undefined {
  if (path?.startsWith(id + "/") && /^[a-z0-9-]+\/[a-f0-9-]+\.webp$/.test(path) && base) {
    return {src: base.replace(/\/$/, "") + "/storage/v1/object/public/farm-logos/" + path, dark: false};
  }
  return (shopLogos as Record<string, FarmLogo>)[id];
}
