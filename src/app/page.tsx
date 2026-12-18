"use client";

import { ProductionFilterProvider, useProductionFilters } from "@/components/ProductionFilters";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useDirectoryContent } from "@/components/DirectoryContent";
import { DenmarkMap } from "@/components/DenmarkMap";
import { Header } from "@/components/Header";
import { RegionDirectory } from "@/components/RegionDirectory";
import { LocationSearch } from "@/components/LocationSearch";
import { SiteFooter } from "@/components/SiteFooter";
import type { DirectoryEntry } from "@/types/locations";
import type { RegionId } from "@/types/regions";

export default function Home() { return <ProductionFilterProvider><HomeContent /></ProductionFilterProvider>; }
function HomeContent() {
  const filters = useProductionFilters();
  const {locations} = useDirectoryContent();
  const [allRegionsSelected, setAllRegionsSelected] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<RegionId | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<DirectoryEntry | null>(null);
  const [pinnedLocationId, setPinnedLocationId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const markerPosition = selectedLocation && selectedLocation.kind !== "webshop" ? selectedLocation.mapPosition : null;
  const searching = query.trim().length > 0;

  function selectFromList(location: DirectoryEntry | null) {
    setSelectedLocation(location);
    if (!location) setPinnedLocationId(null);
  }

  function selectRegion(region: RegionId | null) {
    setPinnedLocationId(null);
    setAllRegionsSelected(region === null);
    setSelectedRegion(region);
    setSelectedLocation(null);
  }

  return (
    <>
      <div id="top" className="page-frame">
        <Header />
        <main id="find-gaardbutik" className="finder" data-selected={selectedRegion !== null || allRegionsSelected} data-searching={searching} data-filtering={filters.active}>
          <div className="content-column">
            {(selectedRegion || allRegionsSelected) ? <RegionDirectory
                key={selectedRegion ?? "all"}
                regionId={selectedRegion ?? undefined}
                onRegionSelect={selectRegion}
                onLocationSelect={selectFromList} pinnedId={pinnedLocationId}
                query={query}
                onQueryChange={setQuery}
                selectedId={selectedLocation?.id ?? null}
              /> : (
              <section className="introduction" aria-labelledby="intro-heading">
                <h1 id="intro-heading"><span>Find din</span><span>gårdbutik</span></h1>
                <p>Find gårdbutikker i Danmark, der sælger lokale varer direkte fra gården.</p>
                <LocationSearch onRegionSelect={selectRegion} onLocationSelect={selectFromList} pinnedId={pinnedLocationId} query={query} onQueryChange={setQuery} selectedId={selectedLocation?.id ?? null} />
              </section>
            )}
          </div>
          <div id="kort" className="map-column">
            <DenmarkMap
              query={query}
              selectedRegion={selectedRegion}
              allRegionsSelected={allRegionsSelected || (!selectedRegion && (filters.active || searching))}
              markerPosition={markerPosition}
              selectedLocationId={selectedLocation?.id ?? null}
              onLocationSelect={(id) => {
                if (selectedLocation?.id === id) {
                  setSelectedLocation(null);
                  setPinnedLocationId(null);
                  return;
                }
                setPinnedLocationId(id);
                setSelectedLocation(locations.find((location) => location.id === id) ?? null);
                requestAnimationFrame(() => {
                  const button = document.getElementById(`select-${id}`);
                  button?.scrollIntoView({ behavior: "instant", block: "center" });
                  button?.focus({ preventScroll: true });
                });
              }}
              onSelect={selectRegion}
            />
          </div>
        </main>
        <section className="producer-invitation" aria-labelledby="producer-heading">
          <Image
            className="producer-illustration"
            src="/producer-illustration.png"
            alt="Illustration af lokale råvarer, en gård og mennesker, der finder vej til gårdbutikker"
            width={1174}
            height={1080}
            sizes="(max-width: 760px) 92vw, (max-width: 1200px) 42vw, 520px"
          />
          <div className="producer-copy">
            <p className="eyebrow">Til gårdbutikker og producenter</p>
            <h2 id="producer-heading">Opret eller styr din gårdbutiks profil</h2>
            <p>Vis kunderne, hvad de kan købe hos dig. Tilføj billeder, varer og priser, og hold dine kontaktoplysninger opdateret på hjemmesiden og i appen.</p>
            <Link className="producer-cta" href="/login">
              Opret gratis profil <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
        <SiteFooter />
      </div>
    </>
  );
}
