import { useRef, useState, type ComponentRef } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { AppFarmImage } from "../lib/data";
import { Copy } from "./ui";
import { theme as t } from "../lib/theme";

export function FarmGallery({ images, onGalleryTouch }: { images: AppFarmImage[]; onGalleryTouch?: () => void }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const current = Math.min(index, Math.max(0, images.length - 1));
  const go = (next: number) => {
    const target = Math.max(0, Math.min(images.length - 1, next));
    scroll.current?.scrollTo({ x: target * width, animated: false });
    setIndex(target);
  };
  return <View style={{ gap: 8 }} onLayout={event => {
    const nextWidth = event.nativeEvent.layout.width;
    setWidth(nextWidth);
    scroll.current?.scrollTo({ x: current * nextWidth, animated: false });
  }}>
    {images.length === 0 ? <View style={{ aspectRatio: 4 / 3, borderRadius: 10, backgroundColor: t.soft, alignItems: "center", justifyContent: "center", gap: 10 }}>
      <Feather name="image" size={28} color={t.muted} />
      <Copy style={{ color: t.muted }}>Billeder på vej</Copy>
    </View> : <>
      <View style={{ borderRadius: 10, overflow: "hidden", backgroundColor: t.soft }}
        onStartShouldSetResponderCapture={() => {
          if (images.length > 1) onGalleryTouch?.();
          return false;
        }}>
        {width > 0 && <ScrollView ref={scroll} horizontal pagingEnabled directionalLockEnabled showsHorizontalScrollIndicator={false}
          scrollEnabled={images.length > 1}
          onScroll={event => setIndex(Math.max(0, Math.min(images.length - 1, Math.round(event.nativeEvent.contentOffset.x / width))))}
          scrollEventThrottle={32} style={{ height: width * .75 }}>
          {images.map(image => <Image key={image.id} source={image.local_source ?? { uri: image.url }} accessibilityLabel={image.alt_text || "Billede fra gårdbutikken"}
            resizeMode="cover" style={{ width, height: width * .75, borderRadius: 10 }} />)}
        </ScrollView>}
      </View>
      {images.length > 1 && <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        {([-1, 1] as const).map(direction => {
          const disabled = direction === -1 ? current === 0 : current === images.length - 1;
          return <View key={direction} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            {direction === 1 && <Copy accessibilityLiveRegion="polite" style={{ color: t.muted, fontSize: 12 }}>{current + 1} / {images.length}</Copy>}
            <Pressable accessibilityRole="button" accessibilityLabel={direction === -1 ? "Forrige billede" : "Næste billede"}
              disabled={disabled} accessibilityState={{ disabled }} onPress={() => go(current + direction)}
              style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: t.soft, alignItems: "center", justifyContent: "center", opacity: disabled ? .35 : pressed ? .65 : 1 })}>
              <Feather name={direction === -1 ? "chevron-left" : "chevron-right"} size={22} color={t.forest} />
            </Pressable>
          </View>;
        })}
      </View>}
    </>}
  </View>;
}
