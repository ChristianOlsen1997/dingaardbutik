import { Pressable, StyleSheet, View } from "react-native";
import Animated, { cubicBezier, useReducedMotion } from "react-native-reanimated";
import { theme as t } from "../lib/theme";

const easing = cubicBezier(0.77, 0, 0.175, 1);

export function ListMode({ productsOnly, onChange }: { productsOnly: boolean; onChange: (value: boolean) => void }) {
  const reduced = useReducedMotion();
  const transition = { transitionDuration: reduced ? 0 : 200, transitionTimingFunction: easing };
  return <View style={styles.track}>
    <View accessibilityRole="tablist" style={styles.row}>
      <Animated.View pointerEvents="none" style={[styles.indicator, transition, {
        transitionProperty: "transform", transform: [{ translateX: productsOnly ? "100%" : "0%" }],
      }]} />
      {["Gårdbutikker", "Varer"].map((label, index) => {
        const products = index === 1;
        const selected = products === productsOnly;
        return <Pressable key={label} accessibilityRole="tab" aria-selected={selected}
          onPress={() => { if (!selected) onChange(products); }} style={styles.button}>
          <Animated.Text style={[styles.label, transition, {
            transitionProperty: "color", color: selected ? t.cream : t.forest,
          }]}>{label}</Animated.Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  track: { padding: 4, backgroundColor: "#e6e5d9", borderRadius: 12 },
  row: { flexDirection: "row" },
  indicator: { position: "absolute", left: 0, top: 0, bottom: 0, width: "50%", backgroundColor: t.forest, borderRadius: 9 },
  button: { flex: 1, minHeight: 44, paddingVertical: 8, paddingHorizontal: 4, justifyContent: "center", alignItems: "center" },
  label: { fontFamily: t.bold, fontSize: 15, textAlign: "center" },
});
