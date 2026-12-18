import { FarmFilters } from "../../components/FarmFilters";
import { LocationSuggestions } from "../../components/LocationSuggestions";
import { useState } from "react";
import { FlatList, Pressable, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FarmCard } from "../../components/FarmCard";
import { SearchField } from "../../components/SearchField";
import { Button, Copy, Heading, DataStatus, page } from "../../components/ui";
import { useFarms } from "../../lib/data";
import { usePosition } from "../../lib/location";
import { useFarmSearch } from "../../lib/search";
import { theme as t } from "../../lib/theme";
import { SEARCH_RADIUS_KM } from "../../../../shared/discovery";

export default function FarmList() {
  const { loading, error, filtersActive, clearFilters } = useFarms();
  const [query, setQuery] = useState("");
  const { width } = useWindowDimensions();
  const gps = usePosition();
  const { results, center, label, suggestions, hint, pending } = useFarmSearch(query, gps.position);
  return <SafeAreaView style={page} edges={["top", "left", "right"]}>
    <View style={{ padding: 22, gap: 16 }}>
        <Heading numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: Math.min(32, (width - 44) / 11.5), lineHeight: 39 }}>Find din gårdbutik 🌱</Heading>
      <View style={{ flexDirection: "row", alignItems: "stretch", gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <SearchField label="Søg efter vare, gårdbutik, by eller postnummer" placeholder="Vare, by eller gårdbutik" value={query} onChangeText={setQuery} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={gps.busy ? "Finder din placering" : center ? "Vis hele Danmark" : "Find gårdbutikker nær mig"}
          accessibilityState={{ disabled: gps.busy }} disabled={gps.busy}
          onPress={() => { setQuery(""); if (center) gps.clear(); else void gps.locate(); }}
          style={({ pressed }) => ({ width: 104, minHeight: 56, paddingHorizontal: 10, paddingVertical: 8, justifyContent: "center", borderRadius: 8, backgroundColor: t.soft, opacity: gps.busy ? .5 : pressed ? .7 : 1 })}>
          <Copy style={{ fontFamily: t.bold, fontSize: 13, lineHeight: 18, textAlign: "center" }}>{gps.busy ? "Finder dig…" : center ? "Vis hele Danmark" : "Nær mig"}</Copy>
        </Pressable>
      </View>
        <FarmFilters />
      <LocationSuggestions suggestions={suggestions} hint={hint} onSelect={setQuery} />
      {!!gps.message && <Copy style={{ fontSize: 12 }}>{gps.message}</Copy>}
        {center && !pending && <Copy style={{ fontSize: 12, color: t.muted }}>Inden for {SEARCH_RADIUS_KM} km fra {label}.</Copy>}
        {!loading && !error && !pending && <Copy style={{ fontSize: 12, color: t.muted }}>{results.length} {results.length === 1 ? "sted" : "steder"}</Copy>}
        <DataStatus />
      </View>
    <FlatList style={{ flex: 1 }}
      data={loading || error ? [] : results}
      keyExtractor={item => item.farm.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 24 }}
      renderItem={({ item }) => <FarmCard farm={item.farm} distance={item.distance} promoted={item.promoted} />}
      ListEmptyComponent={!loading && !error && !pending ? <View style={{ padding: 22, gap: 14 }}>
        <Heading style={{ fontSize: 28, lineHeight: 34 }}>Ingen steder fundet</Heading>
        <Copy>{filtersActive ? "Ingen steder matcher både din søgning og dine filtre. Prøv at fjerne filteret eller søge et andet sted." : "Prøv en anden by, et postnummer eller et bredere søgeord."}</Copy>
        {filtersActive && <Button label="Fjern filtre" quiet onPress={clearFilters} />}
        <Button label="Nulstil søgning" quiet onPress={() => { setQuery(""); gps.clear(); }} />
      </View> : undefined}
    />
  </SafeAreaView>;
}
