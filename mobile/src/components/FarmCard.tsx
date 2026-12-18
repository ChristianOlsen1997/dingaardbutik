import { FarmLogo } from "./FarmLogo";
import { OrganicBadge } from "./OrganicBadge";
import { hasOrganicProducts } from "../lib/organic";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import Feather from "@expo/vector-icons/Feather";
import type { AppFarm } from "../lib/data";
import { Copy, Heading } from "./ui";
import { theme as t } from "../lib/theme";
export function FarmCard({ farm, distance, promoted = false }: { farm: AppFarm; distance?: number; promoted?: boolean }) {
  const initials = farm.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  return <Pressable accessibilityRole="button" accessibilityLabel={"Se " + farm.name + (hasOrganicProducts(farm) ? ". Økologisk" : "")} onPress={() => router.push({ pathname: "/farm/[id]", params: { id: farm.id } })}
    style={({ pressed }) => [styles.card, pressed && { opacity: .65 }]}>
    <FarmLogo farm={farm} fallback={
      <View style={styles.symbol} accessible={false}>
        <Copy style={styles.initial}>{initials}</Copy>
      </View>
    } />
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
  initial: { fontFamily: t.heading, fontSize: 20, lineHeight: 26, color: t.forest },
  symbol: { height: 56, width: 56, borderRadius: 14, backgroundColor: t.soft, alignItems: "center", justifyContent: "center" },
  place: { fontSize: 10, lineHeight: 15, letterSpacing: 1.1, textTransform: "uppercase", color: t.muted },
  name: { fontSize: 23, lineHeight: 27, letterSpacing: -.5 },
});
