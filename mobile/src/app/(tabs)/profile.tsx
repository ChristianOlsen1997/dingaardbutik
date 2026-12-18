import Feather from "@expo/vector-icons/Feather";
import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Copy, Heading, page } from "../../components/ui";
import { theme as t } from "../../lib/theme";

function PortalLink({ signup = false }: { signup?: boolean }) {
  const title = signup ? "Opret gratis profil" : "Log ind på Min Gårdbutik";
  const url = "https://www.dingaardbutik.dk/login?mode=" + (signup ? "signup" : "login");
  return <Pressable accessibilityRole="link" accessibilityLabel={title}
    accessibilityHint="Åbner dingaardbutik.dk i din browser"
    onPress={() => void Linking.openURL(url).catch(() =>
      Alert.alert("Linket kunne ikke åbnes", "Gå til www.dingaardbutik.dk/login i din browser."))}
    style={({ pressed }) => [styles.link, signup && styles.primary, pressed && styles.pressed]}>
    <Copy style={[styles.linkText, signup && styles.light]}>{title}</Copy>
    <Feather name="arrow-up-right" size={17} color={signup ? t.cream : t.forest} />
  </Pressable>;
}

export default function Profile() {
  return <SafeAreaView style={page} edges={["top", "left", "right"]}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.intro}>
        <Copy style={styles.kicker}>FOR PRODUCENTER</Copy>
        <Heading style={styles.title}>Har du en gårdbutik?</Heading>
        <Copy>Vis kunderne, hvad du sælger, og hvornår du har åbent. Din profil vises i appen og på hjemmesiden.</Copy>
      </View>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Heading style={styles.subtitle}>Min Gårdbutik</Heading>
          <Image source={require("../../../../public/producer-illustration.png")} accessible={false}
            resizeMode="contain" style={styles.illustration} />
        </View>
        <Copy>Søg om adgang til din gårdbutik på hjemmesiden, eller opret en ny, hvis den mangler på kortet.</Copy>
        <Copy>Efter godkendelse kan du selv opdatere billeder, åbningstider, varer og priser.</Copy>
        <View style={styles.links}>
          <PortalLink signup />
          <PortalLink />
        </View>
      </View>
      <Copy style={styles.note}>Du kan altid finde gårdbutikker og varer i appen uden en konto.</Copy>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 30, gap: 16 },
  intro: { gap: 8 },
  kicker: { fontSize: 11, letterSpacing: 1.8, fontFamily: t.bold, color: t.muted },
  title: { fontSize: 36, lineHeight: 39 },
  card: { backgroundColor: t.cream, padding: 18, borderRadius: 20, borderWidth: 1, borderColor: t.line, gap: 12 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  subtitle: { flex: 1, fontSize: 26, lineHeight: 31, letterSpacing: -0.5 },
  illustration: { width: 68, height: 62, borderRadius: 12 },
  links: { gap: 8, marginTop: 4 },
  link: { minHeight: 48, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 12,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: t.soft },
  primary: { backgroundColor: t.forest },
  linkText: { flexShrink: 1, textAlign: "center", fontFamily: t.bold, fontSize: 14 },
  light: { color: t.cream },
  pressed: { opacity: 0.76, transform: [{ scale: 0.985 }] },
  note: { color: t.muted, fontSize: 13, lineHeight: 20, textAlign: "center" },
});
