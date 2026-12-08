"use client";

import { regions } from "@/data/regions";
import type { DirectoryEntry } from "@/types/locations";
import type { RegionId } from "@/types/regions";
import { LocationSearch } from "@/components/LocationSearch";

export function RegionDirectory({
  regionId,
  onReset,
  onRegionSelect,
  onLocationSelect,
  query,
  onQueryChange,
  selectedId,
  pinnedId,
}: {
  regionId: RegionId;
  onReset: () => void;
  onRegionSelect?: (regionId: RegionId) => void;
  onLocationSelect: (entry: DirectoryEntry | null) => void;
  query: string;
  onQueryChange: (query: string) => void;
  selectedId: string | null;
  pinnedId?: string | null;
}) {
  const region = regions.find((item) => item.id === regionId);
  if (!region) return null;

  return (
    <section className="directory" aria-labelledby="directory-heading">
      <button className="back-button" type="button" onClick={onReset}><span aria-hidden="true">←</span> Hele Danmark</button>
      <h1 id="directory-heading">{region.name}</h1>
      <p className="directory-intro">{region.introduction}</p>
      <LocationSearch onRegionSelect={onRegionSelect} regionId={regionId} onLocationSelect={onLocationSelect} query={query} onQueryChange={onQueryChange} selectedId={selectedId} pinnedId={pinnedId} />
    </section>
  );
}
