import { ActivityIndicator, Pressable, StyleSheet, Text, View, type TextProps, type ViewStyle } from "react-native";
import { theme as t } from "../lib/theme";
import { useFarms } from "../lib/data";
export function Copy({ style, ...props }: TextProps) { return <Text {...props} style={[s.copy, style]} />; }
export function Heading({ style, ...props }: TextProps) { return <Text accessibilityRole="header" {...props} style={[s.heading, style]} />; }
export function Button({ label, onPress, quiet = false, disabled = false }: { label: string; onPress: () => void; quiet?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.button, quiet && s.quiet, { opacity: disabled ? .5 : pressed ? .7 : 1 }]}>
    <Copy style={{ color: quiet ? t.forest : t.cream, fontFamily: t.bold, textAlign: "center" }}>{label}</Copy>
  </Pressable>;
}
export function DataStatus() {
  const { loading, error, reload } = useFarms();
  if (loading) return <View style={s.state}><ActivityIndicator color={t.forest} /><Copy>Henter gårdbutikker…</Copy></View>;
  if (error) return <View style={s.state}><Heading style={{ fontSize: 26 }}>Vi kunne ikke hente butikkerne</Heading><Copy>{error}</Copy><Button label="Prøv igen" onPress={reload} /></View>;
  return null;
}
export const page: ViewStyle = { flex: 1, backgroundColor: t.paper };
export const s = StyleSheet.create({
  copy: { fontFamily: t.body, fontSize: 15, lineHeight: 23, color: t.forest },
  heading: { fontFamily: t.heading, fontSize: 42, lineHeight: 46, letterSpacing: -1.2, color: t.forest },
  button: { minHeight: 48, paddingHorizontal: 20, paddingVertical: 12, backgroundColor: t.forest, borderRadius: 12, justifyContent: "center" },
  quiet: { backgroundColor: t.soft },
  state: { padding: 24, gap: 16 },
});
