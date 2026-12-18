import { availableProducts, farmAssortment, productCategoryIds } from "../../shared/assortment";
import { matchesProductQuery, productQuery, productSuggestions } from "../../shared/product-search";
import { normalize } from "@/lib/location-search";
import type { DirectoryEntry } from "@/types/locations";
import styles from "./ProductHints.module.css";

export function ProductHints({ query, productQuery: term, onChoose }: {
  query: string;
  productQuery: string;
  onChoose: (value: string) => void;
}) {
  const text = query.trim().replace(/\s+/g, " ");
  const needle = normalize(term.trim());
  const suggestions = productSuggestions(term).filter(item => normalize(item.label) !== needle);
  if (!suggestions.length) return null;

  // Area matching normalizes Danish letters. Keep the original town spelling.
  const words = text.split(" ");
  const count = needle.split(/\s+/).length;
  const first = normalize(text).startsWith(needle) ? 0 : words.length - count;
  function choose(label: string) {
    const next = [...words];
    next.splice(first, count, label);
    onChoose(next.join(" "));
  }
  return <div className={styles.hints} role="group" aria-label="Vareforslag">
    {suggestions.map(item => <button key={item.id} type="button" onClick={() => choose(item.label)}>{item.label}</button>)}
  </div>;
}

export function matchingGoods(farm: DirectoryEntry, term: string, category: string, offersOnly: boolean) {
  if (!term && !category && !offersOnly) return;
  const products = availableProducts(farm).filter(product =>
    (!offersOnly || product.is_on_offer) &&
    (!category || productCategoryIds(product).includes(category)) &&
    matchesProductQuery(product, term)
  );
  if (products.length) {
    return (offersOnly ? "På tilbud · " : "") + products.slice(0, 3).map(p => p.name).join(" · ");
  }
  if (offersOnly) return;
  const { requirements } = productQuery(term);
  const labels = farmAssortment(farm).filter(item =>
    item.id === category || requirements.some(ids => ids.includes(item.id))
  ).map(item => item.label);
  return labels.slice(0, 4).join(" · ");
}
