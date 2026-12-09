"use client";

import { regions } from "@/data/regions";
import type { DirectoryEntry } from "@/types/locations";
import type { RegionId } from "@/types/regions";
import { LocationSearch } from "@/components/LocationSearch";

export function RegionDirectory({
  regionId,
  onRegionSelect,
  onLocationSelect,
  query,
  onQueryChange,
  selectedId,
  pinnedId,
}: {
  regionId?: RegionId;
  onRegionSelect?: (regionId: RegionId | null) => void;
  onLocationSelect: (entry: DirectoryEntry | null) => void;
  query: string;
  onQueryChange: (query: string) => void;
  selectedId: string | null;
  pinnedId?: string | null;
}) {
  const region = regions.find((item) => item.id === regionId);
  if (regionId && !region) return null;

  return (
    <section className="directory" aria-labelledby="directory-heading">
      <h1 id="directory-heading">{region?.name ?? "Hele Danmark"}</h1>
      <p className="directory-intro">{region?.introduction ?? "Find gårdbutikker og lokale varer i hele Danmark."}</p>
      <LocationSearch showAll onRegionSelect={onRegionSelect} regionId={regionId} onLocationSelect={onLocationSelect} query={query} onQueryChange={onQueryChange} selectedId={selectedId} pinnedId={pinnedId} />
    </section>
  );
}
