import { router } from "expo-router";
import { Keyboard, Pressable, View } from "react-native";
import { Copy } from "./ui";
import { theme as t } from "../lib/theme";

export function LocationSuggestions({ suggestions, hint, onSelect }: {
  suggestions: { code: string; name: string; value?: string; farmId?: string }[];
  hint?: string;
  onSelect: (value: string) => void;
}) {
  if (!hint && suggestions.length === 0) return null;
  return <View style={{ gap: 8 }}>
    {!!hint && <Copy accessibilityLiveRegion="polite" style={{ fontSize: 12, lineHeight: 18, color: t.muted }}>{hint}</Copy>}
    {suggestions.length > 0 && <View style={{ backgroundColor: t.cream, borderWidth: 1, borderColor: t.line, borderRadius: 8, overflow: "hidden" }}>
      {suggestions.map((area, index) => <Pressable key={area.farmId ?? area.value ?? area.code} accessibilityRole="button"
        accessibilityLabel={[area.code, area.name].filter(Boolean).join(" ")}
        onPress={() => { Keyboard.dismiss(); if (area.farmId) router.push({ pathname: "/farm/[id]", params: { id: area.farmId } }); else onSelect(area.value ?? area.code); }}
        style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, paddingVertical: 10, justifyContent: "center", backgroundColor: pressed ? t.soft : t.cream, borderTopWidth: index ? 1 : 0, borderTopColor: t.line })}>
        <Copy style={{ fontSize: 14 }}>{area.code} {area.name}</Copy>
      </Pressable>)}
    </View>}
  </View>;
}
