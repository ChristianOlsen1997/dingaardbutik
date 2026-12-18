"use client";

import { groupMarkers } from "@/lib/map-markers";
import { searchLocations } from "@/lib/location-search";
import { useDirectoryContent } from './DirectoryContent';
import DenmarkSvg from "@/assets/danmark-regioner.svg";
import { regionIds } from "@/data/regions";
import { useProductionFilters } from "./ProductionFilters";
import { useState, useMemo } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import type { Location, MapPosition } from "@/types/locations";
import type { RegionId } from "@/types/regions";

type DenmarkMapProps = {
  query?: string;
  selectedRegion: RegionId | null;
  allRegionsSelected?: boolean;
  markerPosition: MapPosition | null;
  onSelect: (region: RegionId) => void;
  selectedLocationId: string | null;
  onLocationSelect: (id: string) => void;
};

function isRegionId(value: string | undefined): value is RegionId {
  return regionIds.includes(value as RegionId);
}

function findRegion(target: EventTarget | null, boundary: EventTarget): RegionId | null {
  if (!(target instanceof Element)) return null;
  const group = target.closest<SVGElement>("[data-region]");
  if (!group || !(boundary instanceof Node) || !boundary.contains(group)) return null;
  const value = group.dataset.region;
  return isRegionId(value) ? value : null;
}

export function DenmarkMap({ query = "", allRegionsSelected = false, selectedRegion, markerPosition, onSelect, selectedLocationId, onLocationSelect }: DenmarkMapProps) {
  const { accepts, offersOnly, productCategory } = useProductionFilters();
  const {enrich, locations:currentLocations} = useDirectoryContent();
  const matches = useMemo(() => searchLocations(currentLocations.map(enrich).filter(accepts), query, undefined, productCategory || undefined, offersOnly).matches.map(result => result.location as Location), [currentLocations, enrich, accepts, query, offersOnly, productCategory]);
  const matchingIds = new Set(matches.map(farm => farm.id));
  const groups = useMemo(() => {
    if (selectedRegion) return groupMarkers(matches.filter(farm => farm.region === selectedRegion));
    return allRegionsSelected ? groupMarkers(matches) : [];
  }, [matches, selectedRegion, allRegionsSelected]);
  const layers = regionIds.map(region => ({
    region,
    markers: groups.filter(group => group.locations[0].region === region),
  }));
  const activeRegion = selectedRegion ?? (allRegionsSelected ? "all" : undefined);
  const [openGroup, setOpenGroup] = useState<{ region: RegionId | null; locations: Location[] } | null>(null);
  const selectedLocation = currentLocations.find(location => location.id === selectedLocationId);
  const currentMarkerPosition = selectedLocation?.mapPosition ?? markerPosition;
  const showSelectedMarker = selectedLocation && matchingIds.has(selectedLocation.id) && (!selectedRegion || selectedLocation.region === selectedRegion);
  function selectGroup(members: Location[]) {
    if (members.length === 1) { setOpenGroup(null); onLocationSelect(members[0].id); }
    else if (selectedRegion || allRegionsSelected) setOpenGroup({ region: selectedRegion, locations: members });
  }

  return (
    <div className="map-shell">
      <p className="map-instruction"><span aria-hidden="true">&#8599;</span> {selectedRegion || allRegionsSelected ? "Tryk på en prik · tal viser flere butikker" : "Vælg en region på kortet"}</p>
      <div className="map-layers" data-active-region={activeRegion}>
        <DenmarkSvg
          className="denmark-map"
          onMouseDown={(event: MouseEvent<SVGSVGElement>) => {
            event.preventDefault();
          }}
          onClick={(event: MouseEvent<SVGSVGElement>) => {
            const region = findRegion(event.target, event.currentTarget);
            if (region) onSelect(region);
          }}
          onKeyDown={(event: KeyboardEvent<SVGSVGElement>) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            const region = findRegion(event.target, event.currentTarget);
            if (!region) return;
            event.preventDefault();
            onSelect(region);
          }}
        />
        {/* Keep the groups mounted so they start moving on the same frame as the regions. */}
        <svg className="map-marker-overlay map-shop-markers" viewBox="-6 -5 1012 820" role="group"
          aria-hidden={!activeRegion}
          aria-label={allRegionsSelected ? "Gårdbutikker i hele Danmark" : "Gårdbutikker i den valgte region"}>
          {layers.map(({ region, markers }) => (
            <g key={region} data-region={region} aria-hidden="true">
              {markers.map(group => <circle key={group.locations[0].id} className="map-shop-hit" cx={group.position.x} cy={group.position.y} r="15" onClick={() => selectGroup(group.locations)} />)}
            </g>
          ))}
          {layers.map(({ region, markers }) => (
            <g key={region} data-region={region} className="map-region-markers">
              {markers.map((group) => <g key={group.locations[0].id} className="map-shop-marker" role="button" tabIndex={0} aria-label={group.locations.length === 1 ? `Vis ${group.locations[0].name}, ${group.locations[0].city}` : `Vis ${group.locations.length} gårdbutikker ved ${group.locations[0].city}`} aria-pressed={group.locations.some((location) => selectedLocationId === location.id)} onClick={() => selectGroup(group.locations)} onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectGroup(group.locations); }
              }}>
                <title>{group.locations.map((location) => location.name).join(" · ")}</title>
                <circle className="map-shop-focus" cx={group.position.x} cy={group.position.y} r="13" />
                <circle className="map-shop-dot" cx={group.position.x} cy={group.position.y} r={group.locations.length > 1 ? 9 : 5} />
                {group.locations.length > 1 && <text className="map-cluster-count" x={group.position.x} y={group.position.y} dy=".35em">{group.locations.length}</text>}
              </g>)}
            </g>
          ))}
          {regionIds.map(region => (
            <g key={region} data-region={region} aria-hidden="true">
              {currentMarkerPosition && showSelectedMarker && selectedLocation.region === region && (
                <>
                  <circle className="map-marker-ring" cx={currentMarkerPosition.x} cy={currentMarkerPosition.y} r="15" />
                  <circle className="map-marker-dot" cx={currentMarkerPosition.x} cy={currentMarkerPosition.y} r="8" />
                </>
              )}
            </g>
          ))}
        </svg>
      </div>
      {openGroup && openGroup.region === selectedRegion && openGroup.locations.some(farm => matchingIds.has(farm.id)) && <div className="map-location-picker" role="group" aria-label="Vælg en gårdbutik i området"><div><strong>Gårdbutikker i området</strong><button type="button" onClick={() => setOpenGroup(null)} aria-label="Luk butikker på kortet">×</button></div>{openGroup.locations.filter(farm => matchingIds.has(farm.id)).map((location) => <button key={location.id} type="button" onClick={() => { setOpenGroup(null); onLocationSelect(location.id); }}>{location.name}<span>{location.city}</span></button>)}</div>}
    </div>
  );
}
