import type { Point } from "../../../shared/discovery";

// Allow a little room beyond the coasts, including Bornholm and Christiansø.
export const DENMARK_BOUNDS = { south: 54.35, west: 7.7, north: 58, east: 15.45 };
export const DENMARK_REGION = { latitude: 56.15, longitude: 10.55, latitudeDelta: 3.5, longitudeDelta: 4.7 };

export function limitMapCenter({ latitude, longitude }: Point): Point {
  const { south, west, north, east } = DENMARK_BOUNDS;
  return {
    latitude: Math.max(south, Math.min(north, latitude)),
    longitude: Math.max(west, Math.min(east, longitude)),
  };
}

// Extra room at the widest zoom only. Panning limits and the initial view stay unchanged.
export const ZOOM_OUT_FACTOR = 1.15;

// A Mercator world is 256 logical pixels wide at zoom 0. Keep room for the full country.
export function minimumMapZoom(width: number) {
  const span = (DENMARK_BOUNDS.east - DENMARK_BOUNDS.west) * ZOOM_OUT_FACTOR;
  const zoom = Math.log2(Math.max(1, width - 24) * 360 / (256 * span));
  return Math.max(5.5, Math.floor(zoom * 10) / 10);
}

// Focus the searched town and its immediate surroundings; panning still shows all farms.
export const SEARCH_VIEW_METERS = 24000;
export function searchRegion(center: Point) {
  const latitudeDelta = SEARCH_VIEW_METERS / 111320;
  return {
    latitude: center.latitude,
    longitude: center.longitude,
    latitudeDelta,
    longitudeDelta: latitudeDelta / Math.cos(center.latitude * Math.PI / 180),
  };
}
