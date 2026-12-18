import {View} from "react-native";
import {Image} from "expo-image";
import {Copy, Heading} from "./ui";
import {theme as t} from "../lib/theme";
import {productImageUrl, productPrice, productPreviousPrice, productQuantity, productCategories, type FarmProduct} from "../../../shared/products";
export function FarmProducts({products}:{products:FarmProduct[]}) {
  const available=products.filter(p=>p.is_available);
  const base=process.env.EXPO_PUBLIC_SUPABASE_URL;
  if(!available.length || !base) return null;
  return <View style={{gap:14}}>
    <Heading style={{fontSize:28,lineHeight:34}}>Produkter</Heading>
    <Copy style={{fontSize:13,lineHeight:20,color:t.muted}}>Priser og udvalg er oplyst af gårdbutikken. Kontakt gården for at bekræfte dagens udvalg.</Copy>
    {available.map(product=><View key={product.id} style={{borderRadius:16,borderWidth:1,borderColor:t.line,overflow:"hidden"}}>
      <Image source={{uri:productImageUrl(base,product)}} accessibilityLabel={product.name} contentFit="cover" style={{width:"100%",aspectRatio:4/3}}/>
      <View style={{padding:18,gap:8}}>
        {product.is_on_offer && <View style={{alignSelf:"flex-start",backgroundColor:t.soft,borderRadius:6,paddingHorizontal:8,paddingVertical:2}}><Copy style={{fontFamily:t.bold,fontSize:11,lineHeight:18}}>Tilbud</Copy></View>}
        <Copy style={{fontFamily:t.bold,fontSize:18}}>{product.name}</Copy>
        <Copy>{productPrice(product)} / {productQuantity(product)}</Copy>
        {productPreviousPrice(product) && <Copy style={{fontSize:12,color:t.muted}}>Før <Copy style={{fontSize:12,color:t.muted,textDecorationLine:"line-through"}}>{productPreviousPrice(product)}</Copy></Copy>}
        <Copy style={{fontSize:12,color:t.muted}}>{product.category_ids.map(id=>productCategories.find(c=>c.id===id)?.label).filter(Boolean).join(" · ")}</Copy>
      </View>
    </View>)}
  </View>;
}
