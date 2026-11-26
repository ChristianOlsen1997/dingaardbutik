import { useRef, useState, type ComponentRef } from "react";
import { Pressable, TextInput, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { theme as t } from "../lib/theme";
export function SearchField({ value, onChangeText, onSubmit, onFocusChange, placeholder = "by/postnr/gårdbutik", label = "Søg efter gårdbutik, by eller postnummer" }: {
  value: string; onChangeText: (value: string) => void; onSubmit?: () => void; onFocusChange?: (focused: boolean) => void; label?: string; placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  return <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 15, paddingRight: 5, gap: 10, backgroundColor: t.cream, borderWidth: 1, borderColor: focused ? t.forest : t.line, borderRadius: 8 }}>
    {onSubmit ? <Pressable accessibilityRole="button" accessibilityLabel="Søg" onPress={onSubmit} hitSlop={12}>
      <Feather name="search" size={19} color={t.muted} />
    </Pressable> : <Feather name="search" size={19} color={t.muted} />}
    <TextInput ref={input} accessibilityLabel={label} placeholder={placeholder} placeholderTextColor={t.muted}
      onFocus={() => { setFocused(true); onFocusChange?.(true); }} onBlur={() => { setFocused(false); onFocusChange?.(false); }} value={value} onChangeText={onChangeText} autoCorrect={false} returnKeyType="search" onSubmitEditing={onSubmit}
      style={{ outlineWidth: 0, flex: 1, minWidth: 0, minHeight: 54, fontFamily: t.body, fontSize: 16, color: t.forest }} />
    {value.length > 0 && <Pressable accessibilityRole="button" accessibilityLabel="Ryd søgning"
      onPress={() => { onChangeText(""); input.current?.focus(); }}
      style={({ pressed }) => ({ width: 44, height: 44, justifyContent: "center", alignItems: "center", borderRadius: 22, backgroundColor: pressed ? t.soft : "transparent" })}>
      <Feather name="x" size={20} color={t.forest} />
    </Pressable>}
  </View>;
}
