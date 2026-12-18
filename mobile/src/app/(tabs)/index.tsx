import { farmAssortment } from "../../../../shared/assortment";
import { ListFilters } from "../../components/ListFilters";
import { LocationSuggestions } from "../../components/LocationSuggestions";
import { memo, useMemo, useState } from "react";
import { Image, Keyboard, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import FarmMapView from "../../components/FarmMap";
import { SearchField } from "../../components/SearchField";
import { Copy, Heading, DataStatus, page } from "../../components/ui";
import { useFarms } from "../../lib/data";
import { usePosition } from "../../lib/location";
import { useFarmSearch } from "../../lib/search";
import { theme as t } from "../../lib/theme";

const FarmMap = memo(FarmMapView);

export default function MapScreen() {
  const { loading, error } = useFarms();
  const [searchFocused, setSearchFocused] = useState(false);
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [focusRequest, setFocusRequest] = useState(0);
  const [panelHeight, setPanelHeight] = useState(0);
  const { width } = useWindowDimensions();
  const titleSize = Math.min(32, (width - 62) / 11.5);
  const gps = usePosition();
  const { suggestions, hint, pending, results, center } = useFarmSearch(query, gps.position, { mode: "map", submittedQuery });
  const editing = query !== submittedQuery;
  const changeQuery = (value: string) => {
    setQuery(value);
    if (!value.trim()) setSubmittedQuery("");
  };
  const submitSearch = () => {
    if (pending) return;
    setSearchFocused(false);
    Keyboard.dismiss();
    setSubmittedQuery(query);
    setFocusRequest(value => value + 1);
  };
  const visible = useMemo(() => results.map(r => r.farm).filter(farm =>
    farm.kind === "farm" && farm.latitude !== null && farm.longitude !== null &&
    (!categories.length || farmAssortment(farm).some(item => categories.includes(item.id)))
  ), [results, categories]);
  const resultLabel = visible.length + (visible.length === 1 ? " gårdbutik" : " gårdbutikker");
  return <SafeAreaView style={page} edges={["top", "left", "right"]}>
    <FarmMap farms={loading || error ? [] : visible} center={center} cameraPaused={editing || searchFocused} focusRequest={focusRequest} position={gps.position} overlayHeight={panelHeight + 56} />
    <View onLayout={event => setPanelHeight(Math.round(event.nativeEvent.layout.height))} style={{ position: "absolute", top: 42, left: 14, right: 14, maxHeight: "70%", zIndex: 10, backgroundColor: t.paper, borderRadius: 20, borderWidth: 1, borderColor: t.line, shadowColor: t.forest, shadowOffset: { width: 0, height: 5 }, shadowOpacity: .16, shadowRadius: 14, elevation: 8 }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <Heading numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, fontSize: titleSize, lineHeight: 39 }}>
          Find din gårdbutik
        </Heading>
        <Image source={require("../../../../public/brand-logo.png")} accessible={false} resizeMode="contain"
          style={{ width: titleSize + 4, height: titleSize + 4 }} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "stretch", gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <SearchField label="Søg efter varer eller gårdbutikker på kortet" placeholder="Butik, vare eller by" value={query} onChangeText={changeQuery} onSubmit={submitSearch} onFocusChange={setSearchFocused} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={gps.busy ? "Finder din placering" : center ? "Vis hele Danmark" : "Find gårdbutikker nær mig"}
          accessibilityState={{ disabled: gps.busy }} disabled={gps.busy}
          onPress={() => { setSearchFocused(false); Keyboard.dismiss(); setQuery(""); setSubmittedQuery(""); if (center) gps.clear(); else void gps.locate(); }}
          style={({ pressed }) => ({ width: 104, minHeight: 56, paddingHorizontal: 10, paddingVertical: 8, justifyContent: "center", borderRadius: 8, backgroundColor: t.soft, opacity: gps.busy ? .5 : pressed ? .7 : 1 })}>
          <Copy style={{ fontFamily: t.bold, fontSize: 13, lineHeight: 18, textAlign: "center" }}>{gps.busy ? "Finder dig…" : center ? "Vis hele Danmark" : "Nær mig"}</Copy>
        </Pressable>
      </View>
      <LocationSuggestions suggestions={suggestions} hint={hint} onSelect={changeQuery} />
      {!!gps.message && <Copy style={{ fontSize: 12 }}>{gps.message}</Copy>}
    {loading || error ? <DataStatus /> : <>
      <Copy style={{ fontSize: 12, lineHeight: 18, color: t.muted }}>{editing ? "Tryk Søg for at vise resultaterne på kortet." : resultLabel + " på kortet" + (visible.length === 0 ? " · Prøv en anden søgning." : "")}</Copy>

    </>}
    </ScrollView>
    </View>
    <View pointerEvents="box-none" style={{ position: "absolute", top: 42 + panelHeight + 10, left: 14, right: 14, zIndex: 11 }}>
      <ListFilters categories={categories} onChange={setCategories}
        resultLabel={loading || error ? undefined : resultLabel} floating />
    </View>
  </SafeAreaView>;
}
