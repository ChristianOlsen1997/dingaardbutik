import { hasOrganicProducts } from "../lib/organic";
import { OrganicBadge } from "./OrganicBadge";
import { farmProductBadges } from "../lib/farm-products";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import MapView from "react-native-maps";
import { FarmMapMarker } from "./FarmMapMarker";
import { router } from "expo-router";
import type { Farm } from "../../../shared/types/farm";
import type { Point } from "../../../shared/discovery";
import { DENMARK_REGION, limitMapCenter, minimumMapZoom, searchRegion, ZOOM_OUT_FACTOR } from "../lib/search-region";
import { Copy } from "./ui";
import { theme as t } from "../lib/theme";
const appleZoomRange = { maxCenterCoordinateDistance: 1_500_000 * ZOOM_OUT_FACTOR, animated: false };

export default function FarmMap({ farms, position, center, overlayHeight = 0, cameraPaused = false, focusRequest = 0 }: { farms: Farm[]; position?: Point; center?: Point; overlayHeight?: number; cameraPaused?: boolean; focusRequest?: number }) {
  const appliedCamera = useRef<{ center?: Point; request: number } | null>(null);
  const ref = useRef<MapView>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapSize, setMapSize] = useState({ width: 0, height: 0 });
  const [selection, setSelection] = useState<{ id: string; farms: Farm[]; center?: Point } | null>(null);
  // MapKit has no setMapBoundaries command here. Correct only an out-of-bounds
  // center after a drag so zoom, heading and normal navigation stay untouched.
  const constrainCamera = useCallback((region: Point) => {
    const target = limitMapCenter(region);
    if (Math.abs(region.latitude - target.latitude) > 0.001 || Math.abs(region.longitude - target.longitude) > 0.001) {
      ref.current?.animateCamera({ center: target }, { duration: 220 });
    }
  }, []);
  const selectedId = selection?.farms === farms && selection?.center === center ? selection?.id : null;
  // One shared handler keeps every unselected marker's props stable on taps.
  const selectFarm = useCallback((id: string) => {
    setSelection(previous => previous?.id === id && previous.farms === farms && previous.center === center
      ? null : { id, farms, center });
  }, [farms, center]);
  const selected = farms.find(f => f.id === selectedId);
  const products = farmProductBadges(selected?.description ?? "");

  useEffect(() => {
    if (cameraPaused || !mapReady || !mapSize.width || !mapSize.height) return;
    // Layout/focus changes alone must never reset a manually positioned map.
    if (appliedCamera.current?.center === center && appliedCamera.current?.request === focusRequest) return;
    const frame = requestAnimationFrame(() => {
      appliedCamera.current = { center, request: focusRequest };
      ref.current?.animateToRegion(center ? searchRegion(limitMapCenter(center)) : DENMARK_REGION, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [center, mapReady, overlayHeight, mapSize.width, mapSize.height, cameraPaused, focusRequest]);
  return <View style={{ flex: 1 }}>
    <MapView
      cameraZoomRange={Platform.OS === "ios" ? appleZoomRange : undefined}
      minZoomLevel={Platform.OS === "android" ? minimumMapZoom(mapSize.width) : undefined}
      onRegionChangeComplete={constrainCamera}
      onLayout={({ nativeEvent: { layout } }) => setMapSize(previous =>
      previous.width === layout.width && previous.height === layout.height ? previous : { width: layout.width, height: layout.height })} onMapReady={() => setMapReady(true)} ref={ref} style={{ flex: 1 }} mapPadding={{ top: overlayHeight, right: 12, bottom: 12, left: 12 }} initialRegion={DENMARK_REGION} showsUserLocation={!!position} showsMyLocationButton={false} moveOnMarkerPress={false}
      onPress={event => { if (event.nativeEvent.action !== "marker-press") setSelection(null); }}>
      {farms.filter(f => f.latitude !== null && f.longitude !== null).map(f => <FarmMapMarker key={f.id} farm={f} selected={selectedId === f.id}
        onSelect={selectFarm} />)}
    </MapView>
    {selected && <View style={{ position: "absolute", bottom: 16, left: 16, right: 16, flexDirection: "row", backgroundColor: t.paper, borderRadius: 14, borderWidth: 1, borderColor: t.line, elevation: 5, shadowColor: t.forest, shadowOpacity: .15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } }}>
      <Pressable accessibilityRole="button" accessibilityLabel={"Se " + selected.name + (hasOrganicProducts(selected) ? ". Økologiske varer" : "") + (products.length ? ". " + products.map(p => p.label).join(", ") : "")}
        onPress={() => router.push({ pathname: "/farm/[id]", params: { id: selected.id } })}
        style={({ pressed }) => ({ flex: 1, padding: 12, flexDirection: "row", alignItems: "center", gap: 10, opacity: pressed ? .65 : 1 })}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Copy style={{ fontFamily: t.bold }}>{selected.name} {hasOrganicProducts(selected) && <OrganicBadge />} →</Copy>
          <Copy style={{ fontSize: 12, color: t.muted }}>{selected.city}</Copy>
        </View>
        {products.length > 0 && <View style={{ flexDirection: "row", flexWrap: "nowrap", flexShrink: 0, width: products.length * 24, gap: 0 }}>
          {products.map(p => <Copy key={p.label} style={{ width: 24, fontSize: 20, lineHeight: 25 }}>{p.emoji}</Copy>)}
        </View>}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Luk valgt gårdbutik" onPress={() => setSelection(null)} style={{ width: 48, alignItems: "center", justifyContent: "center" }}>
        <Copy style={{ fontSize: 24 }}>×</Copy>
      </Pressable>
    </View>}
  </View>;
}
