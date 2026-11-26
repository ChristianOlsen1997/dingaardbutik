import { Linking, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Copy, Heading, page } from "../components/ui";
import { theme as t } from "../lib/theme";
import { appPrivacyDate, appPrivacyNotice, appPrivacySections, appPrivacyLinks } from "../../../shared/app-privacy";
export default function Privacy() {
  return <SafeAreaView style={page} edges={["bottom", "left", "right"]}>
    <ScrollView contentContainerStyle={{ padding: 24, gap: 24, paddingBottom: 48 }}>
      <Heading style={{ fontSize: 34, lineHeight: 40 }}>Privatliv i appen</Heading>
      <Copy style={{ color: t.muted }}>Senest opdateret {appPrivacyDate}.</Copy>
      <Copy>{appPrivacyNotice}</Copy>
      {appPrivacySections.map(section => <View key={section.title} style={{ gap: 12 }}>
        <Heading style={{ fontSize: 24, lineHeight: 30 }}>{section.title}</Heading>
        {section.paragraphs.map(paragraph => <Copy key={paragraph}>{paragraph}</Copy>)}
      </View>)}
      <Button label="Kontakt os om privatliv" onPress={() => { void Linking.openURL("mailto:christian@olsenvideo.dk"); }} />
      {appPrivacyLinks.map(link => <Button key={link.url} label={link.label + " ↗"} quiet onPress={() => { void Linking.openURL(link.url); }} />)}
    </ScrollView>
  </SafeAreaView>;
}
