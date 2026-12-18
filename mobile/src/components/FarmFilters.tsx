import { Switch, View } from "react-native";
import { useFarms } from "../lib/data";
import { theme as t } from "../lib/theme";
import { Copy } from "./ui";

export function useProductionOptions() {
  const { organicOnly, setOrganicOnly, sprayFreeOnly, setSprayFreeOnly, grassFedOnly, setGrassFedOnly } = useFarms();
  return [
    { label: "Økologisk", active: organicOnly, set: setOrganicOnly },
    { label: "Sprøjtefri", active: sprayFreeOnly, set: setSprayFreeOnly },
    { label: "Græsfodret", active: grassFedOnly, set: setGrassFedOnly },
  ];
}

export function ProductionToggles({ options }: { options: ReturnType<typeof useProductionOptions> }) {
  return <>{options.map(option => (
    <View key={option.label} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 54 }}>
      <Copy style={{ fontFamily: t.bold, flexShrink: 1 }}>{option.label}</Copy>
      <Switch accessibilityLabel={option.label} value={option.active} onValueChange={option.set}
        trackColor={{ false: t.line, true: t.forest }} thumbColor={t.cream} ios_backgroundColor={t.line} />
    </View>
  ))}</>;
}
