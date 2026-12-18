import { StyleSheet, View } from "react-native";
import { assortmentLabels, type AssortmentFarm } from "../../../shared/assortment";
import { theme as t } from "../lib/theme";
import { Copy, Heading } from "./ui";

export function FarmAssortment({ farm }: { farm: AssortmentFarm }) {
  const labels = assortmentLabels(farm);
  if (!labels.length) return null;
  return <View style={styles.section}>
    <Heading style={styles.title}>Varer</Heading>
    <View style={styles.tags}>
      {labels.map(label => <View key={label} style={styles.tag}>
        <Copy style={styles.label}>{label}</Copy>
      </View>)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  title: { fontSize: 28, lineHeight: 34 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: { paddingVertical: 4, paddingHorizontal: 9, borderRadius: 7, backgroundColor: t.soft, maxWidth: "100%" },
  label: { fontSize: 12, lineHeight: 19 },
});
