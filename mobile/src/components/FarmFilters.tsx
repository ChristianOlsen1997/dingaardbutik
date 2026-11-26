import { useState } from "react";
import { Pressable, Switch, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { useFarms } from "../lib/data";
import { theme as t } from "../lib/theme";
import { Copy } from "./ui";

export function FarmFilters() {
  const [expanded, setExpanded] = useState(false);
  const { organicOnly, setOrganicOnly } = useFarms();
  const options = [
    { label: "Økologisk", active: organicOnly, set: setOrganicOnly },
  ];
  const count = Number(organicOnly);
  return <View pointerEvents="box-none" style={{ gap: 6, alignItems: "flex-start" }}>
    <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Filtre" accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)}
        style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 10, borderRadius: 10, backgroundColor: count ? "rgba(23,60,41,.88)" : "rgba(250,248,241,.88)", borderWidth: 1, borderColor: t.line, shadowColor: t.forest, shadowOffset: { width: 0, height: 2 }, shadowOpacity: .12, shadowRadius: 6, elevation: 4, opacity: pressed ? .7 : 1 })}>
        <Feather name="sliders" size={16} color={count ? t.cream : t.forest} />
        <Copy style={{ fontFamily: t.bold, fontSize: 13, color: count ? t.cream : t.forest }}>Filtre{count ? " · " + count : ""}</Copy>
        <Feather name={expanded ? "chevron-up" : "chevron-down"} size={14} color={count ? t.cream : t.forest} />
      </Pressable>
      {options.filter(option => option.active).map(option => <Pressable key={option.label} accessibilityRole="button" accessibilityLabel={"Fjern filter: " + option.label} onPress={() => option.set(false)}
        style={({ pressed }) => ({ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, borderRadius: 10, backgroundColor: "rgba(250,248,241,.88)", opacity: pressed ? .6 : 1 })}>
        <Copy style={{ fontSize: 12 }}>{option.label}</Copy><Feather name="x" size={14} color={t.forest} />
      </Pressable>)}
    </View>
    {expanded && <View style={{ borderRadius: 10, overflow: "hidden", backgroundColor: "rgba(250,248,241,.94)", borderWidth: 1, borderColor: t.line }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44, paddingHorizontal: 10 }}>
        <Copy style={{ fontFamily: t.bold, fontSize: 14, lineHeight: 20, includeFontPadding: false }}>Økologisk</Copy>
        <Switch style={{ alignSelf: "center" }} accessibilityLabel="Økologisk" value={organicOnly} onValueChange={setOrganicOnly}
          trackColor={{ false: t.line, true: t.forest }} thumbColor={t.cream} ios_backgroundColor={t.line} />
      </View>
    </View>}
  </View>;
}
