import { Platform, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Fraunces_500Medium } from "@expo-google-fonts/fraunces/500Medium";
import { DMSans_400Regular } from "@expo-google-fonts/dm-sans/400Regular";
import { DMSans_600SemiBold } from "@expo-google-fonts/dm-sans/600SemiBold";
import { FarmProvider } from "../lib/data";
import { theme as t } from "../lib/theme";
// A profile opened from a link also needs a screen to return to.
export const unstable_settings = { anchor: "(tabs)" };

export default function RootLayout() {
  const [loaded, error] = useFonts({ Fraunces: Fraunces_500Medium, DMSans: DMSans_400Regular, DMSansBold: DMSans_600SemiBold });
  if (!loaded && !error) return null;
  return <FarmProvider><View style={{ flex: 1, backgroundColor: "#e4e9dc" }}><View style={{ flex: 1, width: "100%", maxWidth: Platform.OS === "web" ? 540 : undefined, alignSelf: "center" }}><StatusBar style="dark" /><Stack screenOptions={{ contentStyle: { backgroundColor: t.paper }, headerStyle: { backgroundColor: t.paper }, headerTintColor: t.forest, headerShadowVisible: false }}>
    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    <Stack.Screen name="privacy" options={{ title: "Privatliv", headerBackTitle: "Tilbage" }} />
    <Stack.Screen name="farm/[id]" options={{
      title: "Gårdbutik", headerBackTitle: "Tilbage",
      gestureEnabled: true, gestureDirection: "horizontal", fullScreenGestureEnabled: true,
    }} />
  </Stack></View></View></FarmProvider>;
}
