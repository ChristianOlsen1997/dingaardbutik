import { Image, View } from "react-native";

export function AppleIcon({ color, size = 19 }: { color: string; size?: number }) {
  // The apple sits slightly left of center on a transparent 16:9 canvas.
  return <View style={{ width: Math.round(size * 0.8), height: size, alignItems: "center" }}>
    <Image source={require("../../../public/images/portal/products-apple.png")}
      accessible={false} resizeMode="contain"
      style={{ height: size, width: size * 16 / 9, tintColor: color, transform: [{ translateX: size * 0.07 }] }} />
  </View>;
}
