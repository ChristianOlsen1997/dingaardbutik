"use client";

import { ProductionBadges } from "./ProductionFilters";
import { profileContent } from "../../shared/profile-content";
import { useDirectoryContent } from './DirectoryContent';
import type { DirectoryEntry } from "@/types/locations";
import { LocationGallery } from "./LocationGallery";
import { LocationActions } from "./LocationActions";

function formatPhone(phone: string) {
  return phone.replace(/(\d{2})(?=\d)/g, "$1 ");
}

export function LocationItem({ location: initialLocation, expanded, onExpandedChange, distance }: { location: DirectoryEntry; expanded: boolean; onExpandedChange: (location: DirectoryEntry, expanded: boolean) => void; distance?: number }) {
  const {enrich} = useDirectoryContent();
  const location = enrich(initialLocation);
  const panelId = `location-${location.id}`;
  const isOnline = location.kind === "webshop";
  const intro = profileContent(location).intro.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
  const preview = intro.length > 180 ? intro.slice(0, 177).replace(/\s+\S*$/, "") + "…" : intro;

  return (
    <article className="location-item" data-selected={expanded}>
      <button id={`select-${location.id}`} className="location-summary" type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => {
        const next = !expanded;
        onExpandedChange(location, next);
      }}>
        <span className="location-main">
          <span className="location-title-line">
            <span className="location-name">{location.name}</span><ProductionBadges farm={location} />
          </span>
          {(!isOnline || location.phone) && <span className="location-address">{!isOnline && <>{location.address}<br />{location.postalCode} {location.city}</>}{location.phone && <>{!isOnline && " · "}{formatPhone(location.phone)}</>}</span>}
          {distance !== undefined && <span className="location-distance">Ca. {Math.round(distance)} km i luftlinje</span>}
        </span>
        <span className="expand-icon" aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      <div id={panelId} className="location-details" data-open={expanded} inert={!expanded}>
        <div className="location-details-inner">
          <LocationGallery id={location.id} compact />
          <p className="location-preview-description">{preview}</p>
          {location.openingHoursNote && <p className="travel-note">{location.openingHoursNote} {location.source && <a href={location.source} target="_blank" rel="noreferrer">Se kilden ↗</a>}</p>}
          <LocationActions location={location} showProfile />
          {isOnline && <p className="travel-note">Se aktuelle leveringsvilkår og udvalg i webshoppen.</p>}
        </div>
      </div>
    </article>
  );
}
