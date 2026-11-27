"use client";

import { ProductionBadges } from "./ProductionFilters";
import { descriptionFor, productionNotes } from "../../shared/production";
import type { DirectoryEntry } from "@/types/locations";
import { LocationGallery } from "./LocationGallery";
import { LocationActions } from "./LocationActions";

function formatPhone(phone: string) {
  return phone.replace(/(\d{2})(?=\d)/g, "$1 ");
}

export function LocationItem({ location, expanded, onExpandedChange, distance }: { location: DirectoryEntry; expanded: boolean; onExpandedChange: (location: DirectoryEntry, expanded: boolean) => void; distance?: number }) {
  const panelId = `location-${location.id}`;
  const isOnline = location.kind === "webshop";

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
          <p className="location-preview-description">{descriptionFor(location)}</p>
          {productionNotes(location).map((info, index) => <p className="travel-note" key={index}>{info.note} {info.source_url && <a href={info.source_url} target="_blank" rel="noreferrer">Se producentens oplysninger ↗</a>}</p>)}
          {location.openingHoursNote && <p className="travel-note">{location.openingHoursNote} {location.source && <a href={location.source} target="_blank" rel="noreferrer">Se kilden ↗</a>}</p>}
          <LocationActions location={location} showProfile />
          {isOnline && <p className="travel-note">Se aktuelle leveringsvilkår og udvalg i webshoppen.</p>}
        </div>
      </div>
    </article>
  );
}
