import { memo, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Keyboard, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SEARCH_RADIUS_KM } from "../../../../shared/discovery";
import { FarmCard as FarmCardView } from "../../components/FarmCard";
import { ListFilters } from "../../components/ListFilters";
import { ListMode } from "../../components/ListMode";
import { LocationSuggestions } from "../../components/LocationSuggestions";
import { ProductCard as ProductCardView } from "../../components/ProductCard";
import { SearchField } from "../../components/SearchField";
import { Button, Copy, DataStatus, Heading, page } from "../../components/ui";
import { useFarms } from "../../lib/data";
import { listRows, type ListRow } from "../../lib/list-rows";
import { usePosition } from "../../lib/location";
import { useFarmSearch } from "../../lib/search";
import { theme as t } from "../../lib/theme";

const FarmCard = memo(FarmCardView);
const ProductCard = memo(ProductCardView);
const rowKey = (item: ListRow) => item.product ? "product-" + item.product.id : "farm-" + item.farm.id;

function renderRow({ item }: { item: ListRow }) {
  return item.product
    ? <ProductCard {...item} product={item.product} />
    : <FarmCard farm={item.farm} distance={item.distance} promoted={item.promoted} />;
}

export default function FarmList() {
  const { loading, error, filtersActive, clearFilters } = useFarms();
  const [productsOnly, setProductsOnly] = useState(true);
  const [offersOnly, setOffersOnly] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const list = useRef<FlatList<ListRow>>(null);
  const gps = usePosition();
  const { results, center, text, label, suggestions, hint, pending } = useFarmSearch(
    query, gps.position, { mode: productsOnly ? "products" : "nearby", offersOnly },
  );
  const rows = useMemo(() => listRows(results, text, categories, productsOnly, offersOnly),
    [results, text, categories, productsOnly, offersOnly]);
  useEffect(() => { list.current?.scrollToOffset({ offset: 0, animated: false }); }, [rows]);

  const filtered = filtersActive || categories.length > 0 || offersOnly;
  const noun = productsOnly ? (rows.length === 1 ? "vare" : "varer") : (rows.length === 1 ? "gårdbutik" : "gårdbutikker");
  const resultLabel = loading || error || pending ? undefined : rows.length + " " + noun;
  const showSuggestions = focused && suggestions.length > 0;

  function changeMode(value: boolean) {
    Keyboard.dismiss();
    setProductsOnly(value);
    setOffersOnly(false);
  }

  function toggleNearby() {
    Keyboard.dismiss();
    if (center) {
      // Remove only the town or postcode, keeping any product search.
      setQuery(text);
      gps.clear();
    } else {
      void gps.locate();
    }
  }

  return <SafeAreaView style={page} edges={["top", "left", "right"]}>
    <View style={styles.header}>
      <ListMode productsOnly={productsOnly} onChange={changeMode} />
      <View style={styles.searchRow}>
        <View style={styles.field}>
          <SearchField label={productsOnly ? "Søg efter vare" : "Søg efter gårdbutik, vare, by eller postnummer"}
            placeholder={productsOnly ? "Søg efter vare" : "Butik, vare eller by"}
            value={query} onChangeText={setQuery} onFocusChange={setFocused} onSubmit={Keyboard.dismiss} />
        </View>
        <Pressable accessibilityRole="button"
          accessibilityLabel={gps.busy ? "Finder din placering" : center ? "Vis hele Danmark" : productsOnly ? "Find varer nær mig" : "Find gårdbutikker nær mig"}
          accessibilityState={{ disabled: gps.busy }} disabled={gps.busy} onPress={toggleNearby}
          style={({ pressed }) => [styles.nearby, { opacity: gps.busy ? 0.5 : pressed ? 0.7 : 1 }]}>
          <Copy style={styles.nearbyLabel}>{gps.busy ? "Finder dig…" : center ? "Vis hele Danmark" : "Nær mig"}</Copy>
        </Pressable>
      </View>
      <ListFilters offersOnly={productsOnly ? offersOnly : undefined} onOffersChange={setOffersOnly}
        categories={categories} onChange={setCategories} resultLabel={resultLabel} />
      {!!gps.message && <Copy style={styles.note}>{gps.message}</Copy>}
      {hint && <Copy accessibilityLiveRegion="polite" style={styles.note}>{hint}</Copy>}
      {!!resultLabel && <Copy accessibilityLiveRegion="polite" style={styles.note}>
        {resultLabel}{center ? " inden for " + SEARCH_RADIUS_KM + " km fra " + label : ""}
      </Copy>}
    </View>
    <FlatList ref={list} style={styles.list}
      data={loading || error || pending ? [] : rows}
      keyExtractor={rowKey} initialNumToRender={6} maxToRenderPerBatch={6} windowSize={7}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets
      contentContainerStyle={{ paddingBottom: 24 }}
      ListHeaderComponent={<>
        {showSuggestions && <View style={styles.suggestions}>
          <LocationSuggestions suggestions={suggestions} onSelect={setQuery} />
        </View>}
        <DataStatus />
      </>}
      renderItem={renderRow}
      ListEmptyComponent={!loading && !error && !pending ? <View style={styles.empty}>
        <Heading style={styles.emptyTitle}>{productsOnly ? "Ingen varer fundet" : "Ingen gårdbutikker fundet"}</Heading>
        <Copy>{productsOnly && offersOnly ? "Slå Kun tilbud fra for at se varer til normalpris." :
          productsOnly ? "Prøv et andet søgeord, eller se hvilke gårdbutikker der fører varen." :
          "Prøv en anden by, et postnummer eller et bredere søgeord."}</Copy>
        {filtered && <Button label="Fjern filtre" quiet onPress={() => { clearFilters(); setCategories([]); setOffersOnly(false); }} />}
        {(!!query || !!center) && <Button label="Nulstil søgning" quiet onPress={() => { setQuery(""); gps.clear(); }} />}
        {productsOnly && <Button label="Se gårdbutikker" quiet onPress={() => changeMode(false)} />}
      </View> : undefined}
    />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 12, gap: 12 },
  searchRow: { flexDirection: "row", alignItems: "stretch", gap: 8 },
  field: { flex: 1, minWidth: 0 },
  nearby: { minWidth: 86, maxWidth: 104, minHeight: 56, paddingHorizontal: 10, paddingVertical: 8, justifyContent: "center", borderRadius: 8, backgroundColor: t.soft },
  nearbyLabel: { fontFamily: t.bold, fontSize: 13, lineHeight: 18, textAlign: "center" },
  note: { fontSize: 13, lineHeight: 18, color: t.muted },
  list: { flex: 1 },
  suggestions: { paddingHorizontal: 22, paddingBottom: 12 },
  empty: { padding: 22, gap: 14 },
  emptyTitle: { fontSize: 28, lineHeight: 34 },
});
