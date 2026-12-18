import { StyleSheet, View } from "react-native";
import { productCategories, type FarmProduct } from "../../../shared/products";
import { theme as t } from "../lib/theme";
import { ProductSummary } from "./ProductCard";
import { Heading } from "./ui";

export function FarmProducts({ products }: { products: FarmProduct[] }) {
  const available = products.filter(product => product.is_available);
  if (!available.length) return null;
  return <View style={styles.section}>
    <Heading style={styles.title}>Produkter</Heading>
    {available.map(product => (
      <View key={product.id} style={styles.row}>
        <ProductSummary compact product={product}
          caption={product.category_ids.map(id => productCategories.find(c => c.id === id)?.label).filter(Boolean).join(" · ")} />
      </View>
    ))}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  title: { fontSize: 28, lineHeight: 34 },
  row: {
    flexDirection: "row", alignItems: "center", gap: 14, padding: 12, borderRadius: 15,
    backgroundColor: t.cream, borderColor: t.line, borderWidth: StyleSheet.hairlineWidth,
  },
});
