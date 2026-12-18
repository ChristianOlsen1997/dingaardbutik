import { FarmAssortment } from "../../components/FarmAssortment";
import { FarmProducts } from "../../components/FarmProducts";
import { useMemo, useState } from "react";
import Feather from "@expo/vector-icons/Feather";
import Svg, { Path } from "react-native-svg";
import { profileContent } from "../../../../shared/profile-content";
import { productionDetails } from "../../../../shared/production";
import { hasOrganicProducts } from "../../lib/organic";
import { OrganicBadge } from "../../components/OrganicBadge";
import { FarmGallery } from "../../components/FarmGallery";
import { ScrollView, View, Alert, Linking, PanResponder, Platform, Pressable, StyleSheet } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Copy, Heading, Button, DataStatus, page } from "../../components/ui";
import { useProfileView } from "../../lib/useProfileView";
import { useFarms } from "../../lib/data";
import { theme as t } from "../../lib/theme";
const methodIcons: Record<string, string> = {
  "grass-fed": "M3 20h18M7 20C7 16 5 12 2 9c5 1 8 4 9 11M11 16C10 10 12 6 16 3c-1 4-2 7-1 11M14 20c0-5 3-9 8-11-3 4-4 7-4 11",
  "spray-free": "M5 21h14M12 21v-6M12 15C6 15 3 12 3 7c6 0 9 3 9 8ZM12 12c0-6 3-9 9-9 0 6-3 9-9 9Z",
  organic: "M3 21 14 10M6 18C2 12 5 6 12 5c4-.5 6-1 8-3 1 10-1 19-11 17",
};

const days = ["Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag", "Søndag"];
// iOS handles the interactive pop natively. Elsewhere only claim deliberate
// horizontal swipes that start outside the photo carousel.
function createProfileSwipe() {
  if (Platform.OS === "ios") return;
  let blocked = false;
  const { panHandlers } = PanResponder.create({
    onStartShouldSetPanResponderCapture: event => {
      blocked = event.nativeEvent.touches.length !== 1;
      return false;
    },
    onMoveShouldSetPanResponderCapture: (_, { dx, dy, numberActiveTouches }) => {
      if (numberActiveTouches !== 1 || Math.abs(dy) > 12 || dx < -12) blocked = true;
      return !blocked && dx > 14 && dx > 2 * Math.abs(dy);
    },
    onPanResponderRelease: (_, { dx, dy, vx }) => {
      if (blocked || dx < 2 * Math.abs(dy) || vx < -0.2) return;
      if ((dx > 72 || (dx > 32 && vx > 0.6)) && router.canGoBack()) router.back();
    },
  });
  return { panHandlers, onGalleryTouch: () => { blocked = true; } };
}

export default function Detail() {
  const swipe = useMemo(() => createProfileSwipe(), []);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { farms, loading, error } = useFarms();
  const [expandedHoursFor, setExpandedHoursFor] = useState<string | null>(null);
  const hoursExpanded = expandedHoursFor === id;
  const farm = farms.find(f => f.id === id);
  useProfileView(loading || error ? undefined : farm?.id);
  async function open(url: string) {
    try { await Linking.openURL(url); } catch { Alert.alert("Linket kunne ikke åbnes", "Prøv igen fra din telefon eller browser."); }
  }
  if (loading || error) return <View style={page}><DataStatus /></View>;
  if (!farm) return <View style={[page, { padding: 24, gap: 18 }]}><Heading>Butikken findes ikke</Heading><Button label="Til oversigten" onPress={() => router.replace("/")} /></View>;
  const methods = productionDetails(farm);
  const content = profileContent(farm);
  const address = [farm.address, farm.postal_code, farm.city].filter(Boolean).join(", ");
  const destination = farm.id === "den-lille-mark" ? `${farm.latitude},${farm.longitude}` : address;
  const images = [...(farm.farm_images ?? [])].sort((a,b) => a.sort_order - b.sort_order);
  const profile = <ScrollView style={page} contentContainerStyle={{ padding: 24, paddingBottom: 50, gap: 22 }}>
    <Heading>{farm.name} {hasOrganicProducts(farm) && <OrganicBadge />}</Heading>
    <FarmGallery key={farm.id} images={images} onGalleryTouch={swipe?.onGalleryTouch} />
    <View style={{ gap: 14 }}>
      <Copy style={{ fontFamily: t.bold, fontSize: 17, lineHeight: 27 }}>{content.intro}</Copy>
      {content.paragraphs.map((paragraph, i) => <Copy key={i} style={{ fontSize: 15, lineHeight: 25, color: "#626b65" }}>{paragraph}</Copy>)}
    </View>
    <FarmProducts products={farm.farm_products || []} />
    <FarmAssortment farm={farm} />
    {methods.length > 0 && <View style={styles.methods}>
      {methods.map(method => (
        <View key={method.id} style={styles.method}>
          <View style={styles.icon}>
            <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={t.forest} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
              <Path d={methodIcons[method.id]} />
            </Svg>
          </View>
          <View style={styles.text}>
            <Copy accessibilityRole="header" style={styles.label}>{method.label}</Copy>
            {!!method.note && <Copy style={styles.note}>{method.note}</Copy>}
            {method.id === "spray-free" && <Copy style={styles.disclaimer}>
              Baseret på producentoplysninger. Kan gælde dele af produktionen og er ikke en garanti fra Din Gårdbutik.
            </Copy>}
            {!!method.source_url && <Pressable accessibilityRole="link" onPress={() => open(method.source_url!)}
              hitSlop={6} style={({ pressed }) => [styles.source, pressed && { opacity: 0.6 }]}>
              <Copy style={styles.link}>Læs hos producenten</Copy>
              <Feather name="arrow-up-right" color={t.forest} size={14} />
            </Pressable>}
          </View>
        </View>
      ))}
    </View>}
    {!!address && <View style={{ padding: 20, backgroundColor: t.soft, borderRadius: 16, gap: 12 }}>
      <Copy style={{ fontFamily: t.bold, textAlign: "center" }}>Adresse</Copy><Copy style={{ textAlign: "center" }}>{farm.address}{"\n"}{[farm.postal_code, farm.city].filter(Boolean).join(" ")}</Copy>
      <Button label="Vis vej" onPress={() => open(Platform.OS === "ios" ? "https://maps.apple.com/?daddr=" + encodeURIComponent(destination) : "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(destination))} />
    </View>}
    <View style={{ gap: 10 }}>
      {!!farm.phone && <Button label={"Ring · " + farm.phone} onPress={() => open("tel:" + (farm.phone!.startsWith("+") ? farm.phone : "+45" + farm.phone))} quiet />}
      {!!farm.website_url && <Button label="Besøg hjemmeside ↗" onPress={() => open(farm.website_url!)} quiet />}
      {!!farm.facebook_url && <Button label="Se på Facebook ↗" onPress={() => open(farm.facebook_url!)} quiet />}
    </View>
    <View style={{ gap: 12, borderTopWidth: 1, borderColor: t.line, paddingTop: 24 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Åbningstider" accessibilityState={{ expanded: hoursExpanded }}
        onPress={() => setExpandedHoursFor(hoursExpanded ? null : id)}
        style={({ pressed }) => ({ minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16, opacity: pressed ? .65 : 1 })}>
        <Copy style={{ fontFamily: t.heading, fontSize: 28, lineHeight: 34 }}>Åbningstider</Copy>
        <Feather name={hoursExpanded ? "chevron-up" : "chevron-down"} size={22} color={t.forest} />
      </Pressable>
      {hoursExpanded && <View style={{ gap: 12 }}>
      {farm.farm_opening_hours?.length ? days.map((day, i) => {
        const hours = farm.farm_opening_hours?.find(h => h.weekday === i + 1);
        const value = !hours ? "Ikke oplyst" : hours.status === "closed" ? "Lukket" : hours.status === "appointment" ? "Efter aftale" : hours.status === "all_day" ? "Døgnåbent" : hours.periods.map(p => p.opens + "–" + p.closes).join(", ");
        return <View key={day} style={{ flexDirection: "row", justifyContent: "space-between", gap: 16 }}><Copy>{day}</Copy><Copy style={{ flexShrink: 1, textAlign: "right" }}>{value}</Copy></View>;
      }) : !farm.opening_hours_note ? <Copy>Vi har endnu ikke registreret åbningstider for dette sted.</Copy> : null}
      {!!farm.opening_hours_note && <Copy>{farm.opening_hours_note}</Copy>}
      {(!!farm.farm_opening_hours?.length || !!farm.opening_hours_note) && !!farm.opening_hours_source_name && <Copy style={{ color: t.muted, fontSize: 13 }}>
        Ifølge {farm.opening_hours_source_name}{farm.opening_hours_checked_at ? " · Kontrolleret " + farm.opening_hours_checked_at.split("-").reverse().join(".") : ""}
      </Copy>}
      {(!!farm.farm_opening_hours?.length || !!farm.opening_hours_note) && !!farm.opening_hours_source_url && /^https?:\/\//.test(farm.opening_hours_source_url) &&
        <Button label="Se kilden til åbningstider ↗" onPress={() => open(farm.opening_hours_source_url!)} quiet />}
      <Copy style={{ color: t.muted, fontSize: 13 }}>Kontakt butikken før dit besøg for at bekræfte åbningstider og udvalg.</Copy>
      </View>}
    </View>
  </ScrollView>;
  return swipe ? <View style={page} {...swipe.panHandlers}>{profile}</View> : profile;
}

const styles = StyleSheet.create({
  methods: { padding: 16, gap: 18, backgroundColor: "#dfeadb", borderRadius: 18 },
  method: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: t.cream },
  text: { flex: 1, gap: 5 },
  label: { fontFamily: t.bold, fontSize: 16, lineHeight: 22 },
  note: { fontSize: 14, lineHeight: 21, color: t.muted },
  disclaimer: { fontSize: 12, lineHeight: 18, color: t.muted },
  source: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 32, alignSelf: "flex-start" },
  link: { fontFamily: t.bold, fontSize: 13, lineHeight: 19, flexShrink: 1 },
});
