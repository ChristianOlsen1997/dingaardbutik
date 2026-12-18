import Feather from "@expo/vector-icons/Feather";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { productImageUrl, productPreviousPrice, productPrice, productQuantity, type FarmProduct } from "../../../shared/products";
import type { ListRow } from "../lib/list-rows";
import { theme as t } from "../lib/theme";
import { FarmLogo } from "./FarmLogo";
import { Copy, Heading } from "./ui";

export function ProductCard({ farm, product, distance, promoted }: ListRow & { product: FarmProduct }) {
  const place = farm.kind === "webshop" ? "Webshop" : farm.city;
  const km = distance === undefined ? null : distance.toFixed(1).replace(".", ",") + " km";
  return <Pressable accessibilityRole="button" accessibilityHint="Åbner gårdbutikkens profil"
    onPress={() => router.push({ pathname: "/farm/[id]", params: { id: farm.id } })}
    style={({ pressed }) => [styles.card, pressed && { opacity: 0.65 }]}>
    <ProductSummary farm={farm} product={product} promoted={promoted} caption={[farm.name, place, km].filter(Boolean).join(" · ")} />
    <Feather name="arrow-up-right" size={18} color={t.forest} />
  </Pressable>;
}

export function ProductSummary({ farm, product, caption, compact = false, promoted = false }: {
  farm?: ListRow["farm"];
  product: FarmProduct;
  caption: string;
  compact?: boolean;
  promoted?: boolean;
}) {
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const previous = productPreviousPrice(product);
  const photoStyle = [styles.photo, compact && styles.thumbnail];
  return <>
    <View>
      {base && product.image_path
        ? <Image source={{ uri: productImageUrl(base, product) }} accessibilityLabel={product.name} contentFit={compact ? "contain" : "cover"} style={photoStyle} />
        : <View style={photoStyle}><Feather name="shopping-bag" size={23} color={t.forest} /></View>}
      {farm && <FarmLogo farm={farm} small />}
    </View>
    <View style={styles.details}>
      {product.is_on_offer && <Copy style={styles.offer}>Tilbud</Copy>}
      <Heading style={[styles.name, compact && styles.compactName]}>{product.name}</Heading>
      <View style={styles.priceRow}>
        <Copy style={styles.price}>{productPrice(product)} / {productQuantity(product)}</Copy>
        {!!previous && <Copy style={styles.previous}>Før {previous}</Copy>}
      </View>
      {!!caption && <Copy style={styles.caption}>{caption}</Copy>}
      {promoted && <Copy style={styles.caption}>Plus · prioriteret</Copy>}
    </View>
  </>;
}

const styles = StyleSheet.create({
  thumbnail: { width: 64, height: 64, borderRadius: 9, backgroundColor: "white" },
  compactName: { fontSize: 18, lineHeight: 22 },
  card: { marginHorizontal: 22, paddingVertical: 16, borderTopWidth: 1, borderColor: t.line, flexDirection: "row", alignItems: "center", gap: 14 },
  photo: { width: 76, height: 76, borderRadius: 10, backgroundColor: t.cream, alignItems: "center", justifyContent: "center" },
  details: { flex: 1, gap: 5 },
  name: { fontSize: 20, lineHeight: 24, letterSpacing: -0.4 },
  priceRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 },
  price: { fontFamily: t.bold, fontSize: 14, lineHeight: 20 },
  previous: { color: t.muted, fontSize: 12, lineHeight: 18, textDecorationLine: "line-through" },
  caption: { color: t.muted, fontSize: 13, lineHeight: 18 },
  offer: { alignSelf: "flex-start", backgroundColor: t.forest, color: t.cream, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 5, fontFamily: t.bold, fontSize: 11, lineHeight: 16 },
});
