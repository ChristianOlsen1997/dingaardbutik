import type { Point } from "../../../shared/discovery";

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
