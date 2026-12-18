import { PortalProfileLink } from "@/components/portal/PortalPageLinks";
import { notFound } from "next/navigation";
import { requireFarm } from "@/lib/portal/auth";
import { PortalNav } from "@/components/portal/PortalNav";
import { ProductsEditor } from "@/components/portal/ProductsEditor";
export default async function ProductsPage({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const {client,user}=await requireFarm(id);
  const [farm,products,limit,admin]=await Promise.all([
    client.from("farms").select("name,published").eq("id",id).single(),
    client.from("farm_products").select("*").eq("farm_id",id).order("created_at"),
    client.rpc("farm_product_limit",{p_farm_id:id}),
    client.rpc("is_portal_admin"),
  ]);
  if(!farm.data) notFound();
  return <>
    <PortalNav email={user.email || ""} admin={admin.data===true} backHref={admin.data ? "/admin" : "/min-gaard"}/>
    <div className="portal-heading portal-products-heading">
      <h1>Produkter</h1>
      <div className="portal-address-line"><p>{farm.data.name}</p>{farm.data.published ? <PortalProfileLink farm={id}/> : <span className="portal-tag">Skjult profil</span>}</div>
    </div>
    {products.error || limit.error ? <p role="alert" className="portal-message error">Produkterne kunne ikke hentes. Genindlæs siden.</p> : <ProductsEditor farm={id} products={products.data || []} limit={limit.data || 3} base={process.env.SUPABASE_URL || ""}/>}
  </>;
}
