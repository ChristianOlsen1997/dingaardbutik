import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Tabs } from "expo-router";
import { StyleSheet, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { AppleIcon } from "../../components/AppleIcon";
import { DenmarkIcon } from "../../components/DenmarkIcon";
import { theme as t } from "../../lib/theme";

const tabHeight = 54;
const sidePadding = 12;

function TabDividers() {
  return <View pointerEvents="none" style={styles.dividers}>
    <View style={styles.spacer} />
    <View style={styles.divider} />
    <View style={styles.spacer} />
    <View style={styles.divider} />
    <View style={styles.spacer} />
    <View style={styles.divider} />
    <View style={styles.spacer} />
  </View>;
}

function TabIcon({ name, focused }: { name: "map" | "sun" | "apple" | "user"; focused: boolean }) {
  const color = focused ? t.cream : t.muted;
  return <View style={{ width: 50, height: 27, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: focused ? t.forest : "transparent" }}>
    {name === "map" ? <DenmarkIcon color={color} size={23} /> : name === "apple" ? (
      <AppleIcon color={color} size={23} />
    ) : <Feather name={name} color={color} size={19} />}
  </View>;
}
export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 6);
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: t.forest,
    tabBarInactiveTintColor: t.muted,
    tabBarHideOnKeyboard: true,
    tabBarBackground: TabDividers,
    tabBarStyle: {
      height: tabHeight + bottom,
      paddingTop: 3, paddingBottom: bottom,
      paddingHorizontal: sidePadding, backgroundColor: t.paper,
      borderTopColor: "rgba(23,60,41,0.15)", borderTopWidth: StyleSheet.hairlineWidth, elevation: 0, shadowOpacity: 0,
    },
    tabBarItemStyle: { minHeight: 48, borderRadius: 12 },
    tabBarLabelStyle: { fontFamily: t.bold, fontSize: 11, marginTop: 1 },
  }}>
    <Tabs.Screen name="index" options={{ title: "Kort", tabBarHideOnKeyboard: false, tabBarIcon: ({ focused }) => <TabIcon name="map" focused={focused} /> }} />
    <Tabs.Screen name="list" options={{ title: "Varer", tabBarIcon: ({ focused }) => <TabIcon name="apple" focused={focused} /> }} />
    <Tabs.Screen name="profile" options={{ title: "Profil", tabBarIcon: ({ focused }) => <TabIcon name="user" focused={focused} /> }} />
    <Tabs.Screen name="about" options={{ title: "Om", tabBarIcon: ({ focused }) => <TabIcon name="sun" focused={focused} /> }} />
    <Tabs.Screen name="map" options={{ href: null }} />
  </Tabs>;
}

const styles = StyleSheet.create({
  dividers: { height: tabHeight, marginHorizontal: sidePadding, flexDirection: "row", alignItems: "center" },
  spacer: { flex: 1 },
  divider: { height: 24, width: StyleSheet.hairlineWidth, backgroundColor: "rgba(23,60,41,0.18)" },
});
