import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Tabs } from "expo-router";
import { View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { DenmarkIcon } from "../../components/DenmarkIcon";
import { theme as t } from "../../lib/theme";

function TabIcon({ name, focused }: { name: "map" | "sun" | "list"; focused: boolean }) {
  return <View style={{ width: 56, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: focused ? t.forest : "transparent" }}>
    {name === "map" ? <DenmarkIcon color={focused ? t.cream : t.muted} /> : <Feather name={name} color={focused ? t.cream : t.muted} size={20} />}
  </View>;
}
export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: t.forest,
    tabBarInactiveTintColor: t.muted,
    tabBarHideOnKeyboard: true,
    tabBarStyle: {
      height: 66 + Math.max(insets.bottom, 12),
      paddingTop: 6, paddingBottom: Math.max(insets.bottom, 12),
      paddingHorizontal: 12, backgroundColor: t.paper,
      borderTopColor: t.line, borderTopWidth: 1, elevation: 0, shadowOpacity: 0,
    },
    tabBarItemStyle: { minHeight: 52, borderRadius: 12 },
    tabBarLabelStyle: { fontFamily: t.bold, fontSize: 11, marginTop: 3 },
  }}>
    <Tabs.Screen name="index" options={{ title: "Kort", tabBarHideOnKeyboard: false, tabBarIcon: ({ focused }) => <TabIcon name="map" focused={focused} /> }} />
    <Tabs.Screen name="list" options={{ title: "Liste", tabBarIcon: ({ focused }) => <TabIcon name="list" focused={focused} /> }} />
    <Tabs.Screen name="about" options={{ title: "Om", tabBarIcon: ({ focused }) => <TabIcon name="sun" focused={focused} /> }} />
    <Tabs.Screen name="map" options={{ href: null }} />
  </Tabs>;
}
