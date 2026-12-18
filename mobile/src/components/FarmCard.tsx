import { OrganicBadge } from "./OrganicBadge";
import { hasOrganicProducts } from "../lib/organic";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import Feather from "@expo/vector-icons/Feather";
import type { AppFarm } from "../lib/data";
import { Copy, Heading } from "./ui";
import { theme as t } from "../lib/theme";
export function FarmCard({ farm, distance, promoted = false }: { farm: AppFarm; distance?: number; promoted?: boolean }) {
  const cover = [...(farm.farm_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0];
  return <Pressable accessibilityRole="button" accessibilityLabel={"Se " + farm.name + (hasOrganicProducts(farm) ? ". Økologisk" : "")} onPress={() => router.push({ pathname: "/farm/[id]", params: { id: farm.id } })}
    style={({ pressed }) => [styles.card, pressed && { opacity: .65 }]}>
    {cover ? <Image source={cover.thumbnail_source ?? cover.local_source ?? { uri: cover.url }} accessibilityLabel={cover.alt_text} style={styles.symbol} /> : <View style={styles.symbol}><Feather name={farm.kind === "webshop" ? "globe" : "home"} size={23} color={t.forest} /></View>}
    <View style={{ flex: 1, gap: 5 }}>
      <Copy style={styles.place}>{farm.city ? farm.postal_code + " " + farm.city : "ONLINEBUTIK"}{distance !== undefined ? " · " + distance.toFixed(1) + " km" : ""}</Copy>
      {promoted && <Copy style={{fontSize:11,lineHeight:16,color:t.muted}}>Plus · prioriteret</Copy>}
      <Heading style={styles.name}>{farm.name} {hasOrganicProducts(farm) && <OrganicBadge />}</Heading>
      <Copy numberOfLines={2} style={{ fontSize: 13, lineHeight: 20, color: t.muted }}>{farm.description}</Copy>
    </View>
    <Feather name="arrow-up-right" size={18} color={t.forest} />
  </Pressable>;
}
const styles = StyleSheet.create({
  card: { marginHorizontal: 22, paddingVertical: 22, borderTopWidth: 1, borderColor: t.line, flexDirection: "row", gap: 15, alignItems: "flex-start" },
  symbol: { height: 48, width: 48, borderRadius: 14, backgroundColor: t.soft, alignItems: "center", justifyContent: "center" },
  place: { fontSize: 10, lineHeight: 15, letterSpacing: 1.1, textTransform: "uppercase", color: t.muted },
  name: { fontSize: 23, lineHeight: 27, letterSpacing: -.5 },
});
