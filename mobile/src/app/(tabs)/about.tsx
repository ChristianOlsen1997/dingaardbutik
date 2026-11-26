import Feather from "@expo/vector-icons/Feather";
import { router } from "expo-router";
import { Image, ScrollView, View, Linking, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Copy, Heading, page } from "../../components/ui";
import { theme as t } from "../../lib/theme";
function InstagramLink({ name, url }: { name: string; url: string }) {
  return <Pressable accessibilityRole="link" accessibilityLabel={"Se " + name + " på Instagram"} onPress={() => { void Linking.openURL(url).catch(() => Alert.alert("Linket kunne ikke åbnes", "Prøv igen om lidt.")); }}
    style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 7, minHeight: 44, alignSelf: "flex-start", opacity: pressed ? .6 : 1 })}>
    <Feather name="instagram" size={18} color={t.forest} /><Copy style={{ fontFamily: t.bold, fontSize: 13 }}>Instagram ↗</Copy>
  </Pressable>;
}
export default function About() {
  return <SafeAreaView style={page} edges={["top", "left", "right"]}><ScrollView contentContainerStyle={{ padding: 24, gap: 24, paddingBottom: 50 }}>
    <Copy style={{ fontSize: 11, letterSpacing: 2 }}>OM DIN GÅRDBUTIK</Copy>
    <Heading>Hvem står bag Din Gårdbutik?</Heading>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
      <Image source={require("../../../assets/christian.webp")} accessibilityLabel="Christian, medstifter af Din Gårdbutik" style={{ width: 112, height: 146, borderRadius: 8 }} />
      <View style={{ gap: 8, flex: 1 }}>
        <Heading style={{ fontSize: 27, lineHeight: 32 }}>Christian</Heading>
        <Copy style={{ color: t.muted }}>Medstifter og udvikler af appen</Copy>
        <InstagramLink name="Christian" url="https://www.instagram.com/christian.o444/" />
      </View>
    </View>
    <Copy>Jeg hedder Christian, og jeg startede Din Gårdbutik sammen med Sebastian Behnke, fordi jeg synes, det skal være langt lettere at finde og støtte de danske producenter, der virkelig går op i deres råvarer.</Copy>
    <Copy>Gennem mit arbejde med video og lokale fødevareproducenter har jeg mødt mange mennesker, der lægger enormt meget tid og energi i at skabe gode råvarer, passe ordentligt på deres dyr og drive deres gård på en måde, de selv kan stå inde for.</Copy>
    <Copy>Hvis vi gerne vil have, at den slags producenter også findes i fremtiden, er vi nødt til faktisk at støtte dem ved at købe deres produkter.</Copy>
    <Copy>Din Gårdbutik er derfor skabt som et sted, hvor du nemt kan opdage gårdbutikker og lokale producenter i hele Danmark, se hvad de tilbyder og lære mere om menneskene bag maden.</Copy>
    <Copy>For jo lettere det bliver at finde og handle hos de lokale producenter, desto større er chancen for, at de stadig er her i fremtiden.</Copy>
    <Copy style={{ fontFamily: t.bold, fontSize: 18, lineHeight: 29 }}>Køb lokalt. Kend din producent. Støt dem, der laver din mad.</Copy>
    <View style={{ gap: 24, borderTopWidth: 1, borderColor: t.line, paddingTop: 28, marginTop: 4 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
        <Image source={require("../../../../public/sebastian-behnke-gaard.jpg")} accessibilityLabel="Sebastian Behnke ved en lokal æggebod" style={{ width: 112, height: 146, borderRadius: 8 }} />
        <View style={{ gap: 8, flex: 1 }}>
          <Heading style={{ fontSize: 27, lineHeight: 32 }}>Sebastian Behnke</Heading>
          <Copy style={{ color: t.muted }}>Medstifter · Personlig træner og coach</Copy>
          <InstagramLink name="Sebastian" url="https://www.instagram.com/sebastianbehnke/" />
        </View>
      </View>
      <Copy>Jeg ønsker at gøre det nemmere for dig at finde og støtte de små lokale og online producenter og gårdbutikker rundt omkring i hele Danmark.</Copy>
      <Copy>For mig handler det om mere end bare at købe æg, oksekød og nogle grøntsager direkte fra kilden. Det handler om selv at vælge, hvem vi lægger vores penge hos. Om at støtte mennesker, der har valgt at gå en anden vej end masseproduktion. Mennesker, der brænder for deres fag, for kvalitet, for deres dyr, deres jord og de råvarer, de producerer.</Copy>
      <Copy>Jeg tror på, at vi som borgere har mere indflydelse, end vi nogle gange går og tror. Hver gang vi handler, træffer vi et valg om, hvad vi gerne vil støtte, og hvad vi gerne vil se mere af i fremtiden.</Copy>
      <Copy>Jeg tror på værdien i at vide, hvor maden kommer fra. At møde mennesket bag håndværket. Give dem hånden og sige “TAK”. At støtte en lokal familie frem for endnu en stor kæde. Og at få mere rigtig mad af god kvalitet ind i hverdagen.</Copy>
      <Copy>Derfor var jeg med til at starte Din Gårdbutik. Mit håb er, at listen med tiden kan blive en platform, der hjælper endnu flere med at opdage de små steder, der allerede findes lige i nærheden af, hvor de bor.</Copy>
      <Copy>For jo flere vi er, der bruger og støtter dem, jo større mulighed er der for, at de også findes om 10, 20 og 30 år. Og flere gårdbutikker vil forhåbentligt dukke op.</Copy>
      <Copy style={{ fontFamily: t.bold, fontSize: 18, lineHeight: 29 }}>Det er en fremtid, jeg ønsker for mine børn. Frihed til at vælge.</Copy>
      <Copy>Det synes jeg er værd at støtte, og det stopper jeg aldrig med at tale højt om.</Copy>
      <Copy>Tak fordi du læser med her, og tak for din støtte. Mojn.</Copy>
    </View>
    <Button label="Foreslå en butik eller en rettelse" onPress={() => { void Linking.openURL("https://www.dingaardbutik.dk/kontakt"); }} quiet />
    <Copy style={{ fontSize: 12, color: t.muted }}>Placering bruges kun, når du vælger nær mig, og gemmes ikke af appen. Afstande er i luftlinje. Postnummercentre: GeoNames, CC BY 4.0. Browserkort: OpenStreetMap.</Copy>
    <Button label="Privatlivspolitik" onPress={() => router.push("/privacy")} quiet />
  </ScrollView></SafeAreaView>;
}
