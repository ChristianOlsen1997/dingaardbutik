import type { MetadataRoute } from "next";
import { regions } from "@/data/regions";
import { siteUrl } from "@/data/site";
import { locations } from "@/data/locations";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl}/` },
    { url: `${siteUrl}/app` },
    { url: `${siteUrl}/privatliv` },
    { url: `${siteUrl}/kontakt` },
    ...regions.map((region) => ({ url: `${siteUrl}/gaardbutikker/${region.id}` })),
    ...locations.map((farm) => ({ url: `${siteUrl}/gaardbutik/${farm.id}` })),
  ];
}
