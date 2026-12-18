import type { MetadataRoute } from "next";
import { regions } from "@/data/regions";
import { siteUrl } from "@/data/site";
import { locations } from "@/data/locations";

import { readPublicProfiles } from "@/lib/read-public-profiles";
import { mergePublicLocations } from "@/lib/public-profiles";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const snapshot = await readPublicProfiles().catch(() => ({}));
  const currentLocations = mergePublicLocations(locations,snapshot);
  return [
    { url: `${siteUrl}/` },
    { url: `${siteUrl}/app` },
    { url: `${siteUrl}/om` },
    { url: `${siteUrl}/privatliv` },
    { url: `${siteUrl}/kontakt` },
    ...regions.map((region) => ({ url: `${siteUrl}/gaardbutikker/${region.id}` })),
    ...currentLocations.map((farm) => ({ url: `${siteUrl}/gaardbutik/${farm.id}` })),
  ];
}
