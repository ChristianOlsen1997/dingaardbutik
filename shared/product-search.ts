import { availableProducts, closureNotice, farmAssortment, farmSpecialties, productCategoryIds, type AssortmentFarm } from "./assortment";
import { productCategories, type FarmProduct } from "./products";

const normalize = (text: string) => text.toLocaleLowerCase("da").replaceAll("æ", "ae").replaceAll("ø", "oe").replaceAll("å", "aa").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const aliases: Record<string, string[]> = {
  gulerodder: ["gulerod", "gulerødder"], kartofler: ["kartoffel"], tomater: ["tomat"], agurker: ["agurk"],
  aebler: ["æble"], paerer: ["pære"], oksekoed: ["kalvekød", "bøffer", "bøf"], svinekoed: ["grisekød", "svin", "gris", "bacon"],
  lam: ["lammekød"], gedekoed: ["kidkød"], kylling: ["kyllinger", "kyllingekød"], "andet-fjerkrae": ["ænder", "and", "gås", "gæs", "kalkun"],
  vildt: ["vildtkød"], aeg: ["frilandsæg", "græsæg"], paalaeg: ["pølser", "spegepølse", "spegepølser", "charcuteri", "charcuterie"],
  ost: ["oste", "gedeost", "gedeoste", "fåreost"], is: ["gelato"], broed: ["bagværk"], marmelade: ["syltetøj"],
  saft: ["saft", "most", "æblemost"], "raa-maelk": ["råmælk", "upasteuriseret mælk"],
};
const groupIds = (group: string) => productCategories.filter(c => c.group === group).map(c => c.id);
const phrases: { phrase: string; ids: string[]; extra?: string[] }[] = [
  ...productCategories.flatMap(c => [c.label, ...(aliases[c.id] || [])].map(label => ({ phrase: normalize(label), ids: [c.id] }))),
  ...["rå gedemælk", "rå komælk", "rå fåremælk"].map((label, index) => ({ phrase: normalize(label), ids: ["raa-maelk"], extra: [["gedemaelk", "komaelk", "faaremaelk"][index]] })),
  { phrase: "koed", ids: [...groupIds("Kød og æg").filter(id => id !== "aeg"), "koed"] },
  { phrase: "fjerkrae", ids: ["kylling", "andet-fjerkrae"] },
  { phrase: "maelk", ids: ["komaelk", "gedemaelk", "faaremaelk", "raa-maelk"] },
  { phrase: "groentsager", ids: groupIds("Grøntsager") }, { phrase: "groent", ids: groupIds("Grøntsager") },
  { phrase: "frugt", ids: groupIds("Frugt og bær") }, { phrase: "baer", ids: ["jordbaer", "baer"] },
].sort((a, b) => b.phrase.length - a.phrase.length);
const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function productQuery(query: string) {
  let rest = normalize(query).trim().replace(/\s+/g, " ");
  const requirements: string[][] = [];
  for (const item of phrases) {
    if (!rest.includes(item.phrase)) continue;
    const pattern = new RegExp(`(?<![a-z0-9])${escapeRegex(item.phrase)}(?![a-z0-9])`, "g");
    if (!pattern.test(rest)) continue;
    requirements.push(item.ids);
    if (item.extra) requirements.push(item.extra);
    rest = rest.replace(pattern, " ");
  }
  return { requirements, words: rest.trim().split(/\s+/).filter(Boolean) };
}
const textHas = (text: string, word: string) => text.includes(word) || (word === "cph" && text.includes("copenhagen"));
const categoryPatterns = new Map(productCategories.map(category => [
  category.id,
  new RegExp(`(?<![a-z0-9])${escapeRegex(normalize(category.label))}(?![a-z0-9])`),
]));
function matchesCategories(ids: string[], text: string, requirements: string[][]) {
  return requirements.every(options => options.some(id =>
    ids.includes(id) || (id !== "andre-varer" && categoryPatterns.get(id)?.test(text))
  ));
}
export function matchesProductQuery(product: FarmProduct, query: string, context = "") {
  const { requirements, words } = productQuery(query);
  const ids = productCategoryIds(product);
  const text = normalize([product.name, ...productCategories.filter(c => ids.includes(c.id)).map(c => c.label)].join(" "));
  return matchesCategories(ids, text, requirements) && words.every(word => textHas(text + " " + normalize(context), word));
}
export type SearchableFarm = AssortmentFarm & { name: string; description: string; editorial?: { intro: string; paragraphs: string[] }; city?: string | null; address?: string | null; postalCode?: string; postal_code?: string | null; kind?: string };
// The same terms are tested against every farm in a search.
export function createFarmMatcher(query: string, offersOnly = false, category?: string) {
  const term = normalize(query.trim());
  const { requirements, words } = productQuery(query);
  return (farm: SearchableFarm) => {
    if (closureNotice(farm)) return false;
    if (!term && !offersOnly && !category) return true;
    const identity = [farm.name, farm.address, farm.city, farm.postalCode ?? farm.postal_code, farm.kind === "webshop" ? "online webshop" : ""].join(" ");
    if (category && !farmAssortment(farm).some(item => item.id === category)) return false;
    if (term === normalize(farm.name)) return !offersOnly || availableProducts(farm).some(p => p.is_on_offer === true && (!category || productCategoryIds(p).includes(category)));
    if (offersOnly) {
      // Category, search words and offer flag must belong to the SAME available product.
      return availableProducts(farm).some(product => product.is_on_offer === true && (!category || productCategoryIds(product).includes(category)) && matchesProductQuery(product, query, identity));
    }
    const categories = farmAssortment(farm);
    const text = normalize([identity, farm.editorial?.intro ?? farm.description, ...(farm.editorial?.paragraphs || []), ...categories.map(c => c.label), ...farmSpecialties(farm), ...availableProducts(farm).map(p => p.name)].join(" "));
    const ids = categories.map(c => c.id);
    // Some shops sell meat outside the named categories, e.g. bison or rabbit.
    if (farmSpecialties(farm).some(label => label.toLowerCase().endsWith("kød"))) ids.push("koed");
    // Historical descriptions can mention goods the owner has removed.
    const goods = farm.owner_assortment
      ? normalize([...farmSpecialties(farm), ...availableProducts(farm).map(p => p.name)].join(" "))
      : text;
    return matchesCategories(ids, goods, requirements) && words.every(word => textHas(text, word));
  };
}

export function matchesFarmQuery(farm: SearchableFarm, query: string, offersOnly = false, category?: string) {
  return createFarmMatcher(query, offersOnly, category)(farm);
}
export function productSuggestions(query: string) {
  const term = normalize(query).trim();
  if (term.length < 2) return [];
  const exact = productCategories.find(category => normalize(category.label) === term);
  if (exact) return [exact];
  const related = phrases.find(item => item.phrase === term)?.ids ?? [];
  return productCategories.filter(category =>
    related.includes(category.id) ||
    [category.label, ...(aliases[category.id] || [])].some(label =>
      normalize(label).startsWith(term) || normalize(label).split(" ").some(word => word.startsWith(term))
    )
  ).slice(0, 5);
}
