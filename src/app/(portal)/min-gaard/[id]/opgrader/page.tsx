import { notFound } from "next/navigation";
import { requireFarm } from "@/lib/portal/auth";
import { PLUS_PLAN } from "@/lib/portal/plans";
import { PortalNav } from "@/components/portal/PortalNav";
import { options, reconcile } from "@/lib/portal/billing";
import { PlusOverview } from "@/components/portal/PlusOverview";

export default async function UpgradePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{payment?:string}> }) {
  const { id } = await params;
  const { client, user } = await requireFarm(id);
  // Refresh payment status before reading the plan, including on return from Checkout.
  const config = options();
  const payment = config.card || config.mobilepay
    ? await reconcile(id).then(row => ({ row, failed: false }), () => ({ row: undefined, failed: true }))
    : { row: undefined, failed: false };
  const [farm, limit, admin] = await Promise.all([
    client.from("farms").select("name").eq("id", id).single(),
    client.rpc("farm_product_limit", { p_farm_id: id }),
    client.rpc("is_portal_admin"),
  ]);
  if (!farm.data && !farm.error) notFound();
  return <>
    <PortalNav email={user.email || ""} admin={admin.data === true} backHref="/min-gaard" />
    <div className="portal-heading portal-products-heading">
      <h1>Mit abonnement</h1>
      {farm.data && <p>{farm.data.name}</p>}
    </div>
    {farm.error || limit.error ? <p role="alert" className="portal-message error">Abonnementet kunne ikke hentes. Genindlæs siden, og prøv igen.</p> : <PlusOverview payment={payment} farm={id} error={(await searchParams).payment==="error"} hasPlus={limit.data === PLUS_PLAN.productLimit} />}
  </>;
}
