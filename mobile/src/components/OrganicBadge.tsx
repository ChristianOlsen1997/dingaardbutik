import { Text } from "react-native";
import { theme as t } from "../lib/theme";
/** Directory label for organic products; not an official certification logo. */
export function OrganicBadge() {
  return <Text accessibilityLabel="Økologiske varer" style={{ fontFamily: t.bold, fontSize: 11, lineHeight: 19, letterSpacing: .3, color: t.forest, backgroundColor: t.soft }}> ØKO </Text>;
}
