import { View } from "react-native";
import { farmAssortment, type AssortmentFarm } from "../../../shared/assortment";
import { Copy, Heading } from "./ui";
import { theme as t } from "../lib/theme";
export function FarmAssortment({ farm }: { farm: AssortmentFarm }) {
  const categories = farmAssortment(farm);
  if (!categories.length) return null;
  return <View style={{gap:12}}>
    <Heading style={{fontSize:28,lineHeight:34}}>Varer</Heading>
    <View style={{flexDirection:"row",flexWrap:"wrap",gap:6}}>{categories.map(category => <View key={category.id} style={{paddingVertical:4,paddingHorizontal:9,borderRadius:7,backgroundColor:t.soft}}><Copy style={{fontSize:12,lineHeight:19}}>{category.label}</Copy></View>)}</View>
  </View>;
}
