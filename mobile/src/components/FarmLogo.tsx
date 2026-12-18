import { useState, type ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import { farmLogo } from "../../../src/lib/farm-logo";
import type { AppFarm } from "../lib/data";
import { theme as t } from "../lib/theme";

// Bundle the same files as the website, including logos not yet deployed there.
const assets = require.context("../../../public/images/shop-logos", false, /\.(png|jpe?g|webp)$/);
const keys = new Set(assets.keys());

export function FarmLogo({ farm, small, fallback = null }: {
  farm: AppFarm;
  small?: boolean;
  fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState<string>();
  const logo = farmLogo(farm.id, failed === farm.logo_path ? null : farm.logo_path, process.env.EXPO_PUBLIC_SUPABASE_URL ?? "");
  if (!logo || failed === logo.src) return fallback;
  const key = logo.src.replace(/^\/images\/shop-logos\//, "./");
  const remote = logo.src.startsWith("https://");
  if (!remote && !keys.has(key)) return fallback;
  return <View style={[styles.tile, logo.dark && styles.dark, small && styles.badge]}>
    <Image source={remote ? { uri: logo.src } : assets(key)} resizeMode="contain" accessible={false}
      style={styles.logo} onError={() => setFailed(remote ? farm.logo_path ?? logo.src : logo.src)} />
  </View>;
}

const styles = StyleSheet.create({
  tile: {
    width: 56, height: 56, padding: 4, borderRadius: 14, overflow: "hidden", backgroundColor: "white",
    borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(23,60,41,0.16)",
  },
  dark: { backgroundColor: t.forest },
  badge: {
    position: "absolute", bottom: -4, right: -4, width: 32, height: 32, padding: 2,
    borderRadius: 10, borderWidth: 2, borderColor: t.paper,
  },
  logo: { width: "100%", height: "100%" },
});
