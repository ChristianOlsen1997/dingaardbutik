"use client";

import { ShopLogo } from "./ShopLogo";
import shopLogos from "@/data/shop-logos.json";
import { ProductionBadges } from "./ProductionFilters";
import { profileContent } from "../../shared/profile-content";
import { useDirectoryContent } from './DirectoryContent';
import type { DirectoryEntry } from "@/types/locations";
import { LocationGallery } from "./LocationGallery";
import { LocationActions } from "./LocationActions";

function formatPhone(phone: string) {
  return phone.replace(/(\d{2})(?=\d)/g, "$1 ");
}

export function LocationItem({ location: initialLocation, goods, expanded, onExpandedChange, distance, promoted = false }: { location: DirectoryEntry; goods?: string; expanded: boolean; onExpandedChange: (location: DirectoryEntry, expanded: boolean) => void; distance?: number; promoted?: boolean }) {
  const {enrich,profiles} = useDirectoryContent();
  const location = enrich(initialLocation);
  const logo = profiles[location.id]?.logo || (shopLogos as Record<string, { src: string; dark: boolean }>)[location.id];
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
            <span className="location-title-text"><span className="location-name">{location.name}</span><ProductionBadges farm={location} /></span>
          </span>
          {(!isOnline || location.phone) && <span className="location-address">{!isOnline && <>{location.address}<br />{location.postalCode} {location.city}</>}{location.phone && <>{!isOnline && " · "}{formatPhone(location.phone)}</>}</span>}
          {goods && <span className="location-distance">{goods}</span>}
          {promoted && <span className="location-promotion">Plus · prioriteret</span>}
          {distance !== undefined && <span className="location-distance">Ca. {Math.round(distance)} km i luftlinje</span>}
        </span>
        {logo && <ShopLogo src={logo.src} dark={logo.dark} />}
        <span className="expand-icon" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3 8h10" /><path className="vertical" d="M8 3v10" /></svg></span>
      </button>
      <div id={panelId} className="location-details" data-open={expanded} inert={!expanded}>
        <div className="location-details-inner">
          <LocationGallery id={location.id} compact />
          <p className="location-preview-description">{preview}</p>
          <LocationActions location={location} showProfile />
          {isOnline && <p className="travel-note">Se aktuelle leveringsvilkår og udvalg i webshoppen.</p>}
        </div>
      </div>
    </article>
  );
}
