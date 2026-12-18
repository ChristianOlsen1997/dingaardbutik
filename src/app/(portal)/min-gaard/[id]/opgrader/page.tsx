import { notFound } from "next/navigation";
import { requireFarm } from "@/lib/portal/auth";
import { PLUS_PLAN } from "@/lib/portal/plans";
import { PortalNav } from "@/components/portal/PortalNav";
import { PlusOverview } from "@/components/portal/PlusOverview";

export default async function UpgradePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{payment?:string}> }) {
  const { id } = await params;
  const { client, user } = await requireFarm(id);
  const [farm, limit, admin] = await Promise.all([
    client.from("farms").select("name").eq("id", id).single(),
    client.rpc("farm_product_limit", { p_farm_id: id }),
    client.rpc("is_portal_admin"),
  ]);
  if (!farm.data && !farm.error) notFound();
  return <>
    <PortalNav email={user.email || ""} admin={admin.data === true} backHref={`/min-gaard/${encodeURIComponent(id)}/produkter`} />
    <div className="portal-heading portal-products-heading">
      <h1>{PLUS_PLAN.name}</h1>
      {farm.data && <p>{farm.data.name}</p>}
    </div>
    {farm.error || limit.error ? <p role="alert" className="portal-message error">Abonnementet kunne ikke hentes. Genindlæs siden, og prøv igen.</p> : <PlusOverview farm={id} error={(await searchParams).payment==="error"} hasPlus={limit.data === PLUS_PLAN.productLimit} />}
  </>;
}
