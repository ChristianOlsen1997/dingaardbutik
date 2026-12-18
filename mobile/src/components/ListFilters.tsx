import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { productCategories } from "../../../shared/products";
import { theme as t } from "../lib/theme";
import { AppleIcon } from "./AppleIcon";
import { ProductionToggles, useProductionOptions } from "./FarmFilters";
import { Button, Copy, Heading } from "./ui";

const groups = [...new Set(["Kød og æg", ...productCategories.map(item => item.group)])]
  .map(name => ({ name, items: productCategories.filter(item => item.group === name) }));

type Panel = "Filtre" | "Varer";
type Props = {
  offersOnly?: boolean;
  floating?: boolean;
  onOffersChange?: (enabled: boolean) => void;
  categories: string[];
  onChange: (ids: string[]) => void;
  resultLabel?: string;
};

function Check({ checked }: { checked: boolean }) {
  return <View style={[styles.check, checked && styles.checked]}>
    {checked && <Feather name="check" size={14} color={t.cream} />}
  </View>;
}

export function ListFilters({ floating = false, offersOnly, onOffersChange, categories, onChange, resultLabel }: Props) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const production = useProductionOptions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const close = () => setPanel(null);
  const filtered = production.some(option => option.active);
  const picked = categories.length > 0;
  const hasSelection = panel === "Filtre" ? filtered : picked;

  function trigger(label: Panel, active: boolean) {
    return <Pressable accessibilityRole="button" accessibilityLabel={label}
      aria-expanded={panel === label} aria-selected={active}
      onPress={() => { Keyboard.dismiss(); setPanel(label); }}
      style={({ pressed }) => [
        styles.trigger, styles.filterButton, floating && styles.floating,
        active && styles.filterActive, pressed && styles.pressed,
      ]}>
      {label === "Varer" ? <AppleIcon color={t.forest} /> : <Feather name="sliders" size={15} color={t.forest} />}
      <Copy style={styles.label}>{label}</Copy>
      <Feather name="chevron-down" size={14} color={t.forest} />
    </Pressable>;
  }

  return <View pointerEvents="box-none" style={styles.controls}>
    {trigger("Filtre", filtered)}
    {trigger("Varer", picked)}
    {offersOnly !== undefined && onOffersChange && <Pressable accessibilityRole="checkbox" accessibilityLabel="Kun tilbud" aria-checked={offersOnly}
      onPress={() => onOffersChange(!offersOnly)}
      style={({ pressed }) => [styles.trigger, offersOnly && styles.selected, pressed && styles.pressed]}>
      <Check checked={offersOnly} />
      <Copy style={styles.label}>Kun tilbud</Copy>
    </Pressable>}
    <Modal visible={!!panel} transparent animationType={reduced ? "none" : "fade"} onRequestClose={close}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.header}>
            <Heading style={styles.title}>{panel}</Heading>
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Luk" style={styles.close}>
              <Feather name="x" size={21} color={t.forest} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {panel === "Filtre" ? <ProductionToggles options={production} /> : panel === "Varer" && groups.map(group =>
              <View key={group.name} style={styles.group}>
                <Copy accessibilityRole="header" style={styles.optionText}>{group.name}</Copy>
                <View style={styles.controls}>
                  {group.items.map(({ id, label }) => {
                    const checked = categories.includes(id);
                    return <Pressable key={id} accessibilityRole="checkbox" accessibilityLabel={label} aria-checked={checked}
                      onPress={() => onChange(checked ? categories.filter(value => value !== id) : [...categories, id])}
                      style={({ pressed }) => [styles.trigger, checked && styles.selected, pressed && styles.pressed]}>
                      <Check checked={checked} />
                      <Copy style={styles.label}>{label}</Copy>
                    </Pressable>;
                  })}
                </View>
              </View>
            )}
          </ScrollView>
          <View style={styles.footer}>
            <Pressable accessibilityRole="button" disabled={!hasSelection} style={styles.reset}
              onPress={() => panel === "Filtre" ? production.forEach(option => option.set(false)) : onChange([])}>
              <Copy style={[styles.optionText, !hasSelection && styles.inactive]}>Nulstil</Copy>
            </Pressable>
            <View style={{ flex: 1 }}>
              <Button label={resultLabel ? "Vis " + resultLabel : "Færdig"} onPress={close} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  controls: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7 },
  trigger: {
    flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 10, borderWidth: 1, borderColor: t.line, backgroundColor: t.cream,
  },
  filterButton: { backgroundColor: t.paper },
  filterActive: { borderColor: t.forest },
  floating: {
    shadowColor: t.forest, shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4,
  },
  label: { fontFamily: t.bold, fontSize: 13, lineHeight: 18, flexShrink: 1 },
  check: { width: 18, height: 18, borderRadius: 5, borderColor: t.muted, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  checked: { backgroundColor: t.forest, borderColor: t.forest },
  selected: { backgroundColor: t.soft, borderColor: t.forest },
  pressed: { opacity: 0.7 },
  inactive: { opacity: 0.4 },
  overlay: { flex: 1, backgroundColor: "rgba(12, 31, 22, 0.36)", justifyContent: "flex-end" },
  sheet: { maxHeight: "85%", borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: t.paper },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 22, paddingRight: 12, paddingVertical: 12 },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 22, paddingBottom: 16 },
  optionText: { fontFamily: t.bold, flexShrink: 1 },
  group: { gap: 10, paddingBottom: 20 },
  footer: { flexDirection: "row", alignItems: "center", gap: 22, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line, paddingTop: 14, paddingHorizontal: 22 },
  reset: { minHeight: 44, justifyContent: "center" },
});
