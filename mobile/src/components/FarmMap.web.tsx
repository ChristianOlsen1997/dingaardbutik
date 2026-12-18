import { hasOrganicProducts } from "../lib/organic";
import { farmPinUrl } from "../lib/map-pin";
import { farmProductBadges } from "../lib/farm-products";
import { useEffect, useRef } from "react";
import L from "leaflet";
import { DENMARK_BOUNDS, limitMapCenter, minimumMapZoom, SEARCH_VIEW_METERS } from "../lib/search-region";
import "leaflet/dist/leaflet.css";
import { router } from "expo-router";
import type { Farm } from "../../../shared/types/farm";
import type { Point } from "../../../shared/discovery";
export default function FarmMap({ farms, position, center, overlayHeight = 0, cameraPaused = false, focusRequest = 0 }: { farms: Farm[]; position?: Point; center?: Point; overlayHeight?: number; cameraPaused?: boolean; focusRequest?: number }) {
  const appliedCamera = useRef<{ center?: Point; request: number } | null>(null);
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  useEffect(() => {
    if (!element.current) return;
    const instance = L.map(element.current, { zoomControl: false, zoomSnap: 0.1, maxBoundsViscosity: 1, bounceAtZoomLimits: false }).setView([56.1, 10.5], 6);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 18, noWrap: true }).addTo(instance);
    L.control.zoom({ position: "bottomright" }).addTo(instance);
    instance.on("click", () => instance.closePopup());
    map.current = instance;
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(element.current);
    return () => { observer.disconnect(); instance.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const { south, west, north, east } = DENMARK_BOUNDS;
    const updateBounds = () => {
      const { x, y } = instance.getSize();
      instance.setMinZoom(minimumMapZoom(Math.min(x, Math.max(x / 2, y - overlayHeight))));
      // Leave space behind the search panel so northern markers remain reachable.
      const top = instance.project([north, east]).subtract([0, overlayHeight + 32]);
      instance.setMaxBounds(L.latLngBounds([south, west], instance.unproject(top)));
    };
    updateBounds();
    instance.on("zoomend resize", updateBounds);
    return () => { instance.off("zoomend resize", updateBounds); };
  }, [overlayHeight]);
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const group = L.layerGroup().addTo(instance);
    farms.forEach(f => {
      if (f.latitude === null || f.longitude === null) return;
      const iconUrl = farmPinUrl(f.description);
      const icon = L.icon({ iconUrl, iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] });
      const selectedIcon = L.icon({ iconUrl, iconSize: [40, 40], iconAnchor: [20, 40], popupAnchor: [0, -40] });
      const button = document.createElement("button");
      const details = document.createElement("span");
      details.style.cssText = "flex:1;min-width:0;text-align:left";
      const name = document.createElement("span");
      name.textContent = f.name + " ";
      if (hasOrganicProducts(f)) {
        const organic = document.createElement("span");
        organic.textContent = "ØKO";
        organic.setAttribute("aria-label", "Økologiske varer");
        organic.style.cssText = "display:inline-block;font-size:11px;line-height:19px;padding:0 4px;border-radius:4px;background:#e8eddf;color:#173c29;vertical-align:middle";
        name.appendChild(organic);
      }
      name.append(" →");
      const city = document.createElement("span");
      city.textContent = f.city ?? "";
      city.style.cssText = "display:block;font-size:12px;font-weight:400;margin-top:3px";
      details.append(name, city);
      button.appendChild(details);
      const products = farmProductBadges(f.description);
      if (products.length) {
        const badges = document.createElement("span");
        badges.textContent = products.map(p => p.emoji).join("  ");
        badges.setAttribute("aria-label", products.map(p => p.label).join(", "));
        badges.style.cssText = "flex-shrink:0;white-space:nowrap;font-size:20px;line-height:25px;text-align:center";
        button.appendChild(badges);
      }
      button.style.cssText = "font:600 15px sans-serif;color:#173c29;background:#faf8f1;border:0;padding:12px;cursor:pointer;display:flex;align-items:center;gap:10px;width:100%";
      L.DomEvent.disableClickPropagation(button);
      button.addEventListener("click", () => router.push({ pathname: "/farm/[id]", params: { id: f.id } }));
      const marker = L.marker([f.latitude, f.longitude], { icon, title: f.name, alt: f.name, bubblingMouseEvents: false }).bindPopup(button, { autoPan: false, closeOnClick: false }).addTo(group);
      // Keep explicit repeat-click deselection.
      marker.off("click");
      marker.on("click", () => marker.togglePopup());
      marker.getElement()?.setAttribute("data-farm-id", f.id);
      marker.getElement()?.setAttribute("aria-label", f.name);
      marker.on("popupopen", () => { marker.setZIndexOffset(1000); marker.setIcon(selectedIcon); });
      marker.on("popupclose", () => { marker.setZIndexOffset(0); marker.setIcon(icon); });
    });
    if (position) { L.circleMarker([position.latitude, position.longitude], { radius: 8, color: "#3976db" }).addTo(group); }
    return () => { group.remove(); };
  }, [farms, position]);
  useEffect(() => {
    if (cameraPaused || (appliedCamera.current?.center === center && appliedCamera.current?.request === focusRequest)) return;
    appliedCamera.current = { center, request: focusRequest };
    const target = center && limitMapCenter(center);
    map.current?.fitBounds(target ? L.latLng(target.latitude, target.longitude).toBounds(SEARCH_VIEW_METERS)
      : [[54.55, 8.05], [57.8, 12.85]], {
      animate: false, paddingTopLeft: [12, overlayHeight + 12], paddingBottomRight: [12, 12],
    });
  }, [center, overlayHeight, cameraPaused, focusRequest]);
  return <div ref={element} aria-label="Kort over gårdbutikker" style={{ flex: 1, minHeight: 160, width: "100%", zIndex: 0 }} />;
}
