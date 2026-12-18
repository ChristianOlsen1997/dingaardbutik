import { primaryFarmProduct } from "../lib/farm-products";
import { pinOutline, productPaths } from "../lib/map-pin";
import { memo, useCallback, useEffect, useRef, type ComponentRef } from "react";
import { Platform, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Marker } from "react-native-maps";
import type { Farm } from "../../../shared/types/farm";

export const FarmMapMarker = memo(function FarmMapMarker({ farm, selected, onSelect }: { farm: Farm; selected: boolean; onSelect: (id: string) => void }) {
  const product = primaryFarmProduct(farm.description);
  const marker = useRef<ComponentRef<typeof Marker>>(null);
  const frame = useRef<number | null>(null);
  // Apple's MapKit marker redraw is a no-op. Android snapshots the custom view.
  const redraw = useCallback(() => {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      marker.current?.redraw();
    });
  }, []);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    redraw();
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, [selected, product, redraw]);
  return <Marker ref={marker} identifier={farm.id}
    coordinate={{ latitude: farm.latitude!, longitude: farm.longitude! }}
    accessibilityLabel={farm.name} anchor={{ x: .5, y: 1 }} centerOffset={{ x: 0, y: -20 }}
    zIndex={selected ? 1000 : 0} tracksViewChanges={false} stopPropagation onPress={() => onSelect(farm.id)}>
    <View onLayout={Platform.OS === "android" ? redraw : undefined} collapsable={false} style={{ width: 40, height: 40, alignItems: "center", justifyContent: "flex-end" }}>
      <Svg width={selected ? 40 : 32} height={selected ? 40 : 32} viewBox="0 0 48 48">
        <Path d={pinOutline} fill="#faf8f1" stroke="#173c29" strokeWidth={2.5} />
        <Path d={productPaths[product]} fill={product === "Ukendt" ? "#173c29" : "none"} stroke="#173c29" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  </Marker>;
});
