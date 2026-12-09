import { useState } from "react";
import { Pressable, Switch, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { useFarms } from "../lib/data";
import { theme as t } from "../lib/theme";
import { Copy } from "./ui";

export function FarmFilters() {
  const [expanded, setExpanded] = useState(false);
  const { organicOnly, setOrganicOnly, sprayFreeOnly, setSprayFreeOnly, grassFedOnly, setGrassFedOnly, rawMilkOnly, setRawMilkOnly } = useFarms();
  const options = [
    { label: "Økologisk", active: organicOnly, set: setOrganicOnly },
    { label: "Sprøjtefri", active: sprayFreeOnly, set: setSprayFreeOnly },
    { label: "Græsfodret", active: grassFedOnly, set: setGrassFedOnly },
    { label: "Rå Mælk", active: rawMilkOnly, set: setRawMilkOnly },
  ];
  const count = options.filter(option => option.active).length;
  return <View pointerEvents="box-none" style={{ gap: 4, alignItems: "flex-start" }}>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-start", flexWrap: "wrap", gap: 4 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Filtre" accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)}
        style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 10, borderRadius: 10, backgroundColor: count ? "rgba(23,60,41,.88)" : "rgba(250,248,241,.88)", borderWidth: 1, borderColor: t.line, shadowColor: t.forest, shadowOffset: { width: 0, height: 2 }, shadowOpacity: .12, shadowRadius: 6, elevation: 4, opacity: pressed ? .7 : 1 })}>
        <Feather name="sliders" size={16} color={count ? t.cream : t.forest} />
        <Copy style={{ fontFamily: t.bold, fontSize: 13, color: count ? t.cream : t.forest }}>Filtre</Copy>
        <Feather name={expanded ? "chevron-up" : "chevron-down"} size={14} color={count ? t.cream : t.forest} />
      </Pressable>

    </View>
    {expanded && <View style={{ alignItems: "flex-start", borderRadius: 10, overflow: "hidden", backgroundColor: "rgba(250,248,241,.94)", borderWidth: 1, borderColor: t.line }}>
      {options.map(option => <View key={option.label} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4, width: 148, minHeight: 44, paddingHorizontal: 8 }}>
        <Copy style={{ fontFamily: t.bold, fontSize: 13, lineHeight: 18, includeFontPadding: false }}>{option.label}</Copy>
        <Switch style={{ alignSelf: "center" }} accessibilityLabel={option.label} value={option.active} onValueChange={option.set}
          trackColor={{ false: t.line, true: t.forest }} thumbColor={t.cream} ios_backgroundColor={t.line} />
      </View>)}
    </View>}
  </View>;
}
