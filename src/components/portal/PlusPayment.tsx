import Link from "next/link";
import { changePlan } from "@/app/(portal)/plus-actions";
import { options, upgradePath } from "@/lib/portal/billing";
import type { RecordRow } from "@/lib/portal/billing-core";

export type PaymentStatus = { row?: RecordRow; failed: boolean };

export function PlusPayment({farm,hasPlus,error,payment}:{farm:string;hasPlus:boolean;error:boolean;payment:PaymentStatus}) {
  const config=options();
  const enabled=config.card || config.mobilepay;
  const { row } = payment;
  if (payment.failed) {
    return <p role="alert">Vi kan ikke hente din betalingsstatus lige nu. Prøv igen senere.</p>;
  }
  if(hasPlus && !row) return <p className="portal-plus-availability">Du har allerede Plus-adgang.</p>;
  const until=row?.paid_until?.toLocaleDateString("da-DK",{timeZone:"Europe/Copenhagen"});
  const pending=row?.state==="pending" || row?.state==="starting";
  const method=row?.provider==="card"?"betalingskort":"MobilePay";
  return <form className="plus-payment" action={changePlan.bind(null,farm)}>
    {error && <p role="alert">Handlingen kunne ikke bekræftes. Tjek status, før du prøver igen.</p>}
    {enabled && config.test && <strong>Testbetaling · Ingen penge trækkes</strong>}
    {!row || pending ? <>
      <p>Abonnementet fornyes hver måned. Du kan opsige det her og beholde Plus i den betalte periode.</p>
      {row ? <>
        <button className="portal-button" name="choice" value={row.provider}>Fortsæt med {method}</button>
        <Link href={upgradePath(farm)}>Tjek betalingsstatus</Link>
        {row.provider==="mobilepay" && <p>Afvis anmodningen i MobilePay, hvis du vil skifte betalingsmetode.</p>}
      </> : <>
        {config.mobilepay && <button className="portal-button" name="choice" value="mobilepay">Betal med MobilePay</button>}
        {config.card && <button className={config.mobilepay ? "portal-button secondary" : "portal-button"} name="choice" value="card">Opgrader til Plus</button>}
        {!enabled && <p>Vi åbner snart for betaling. Du kan fortsat bruge din gratis profil.</p>}
      </>}
    </> : <>
      <strong>{row.state==="stopping"?"Abonnementet er opsagt":row.state==="late"?"Afventer betaling":"Plus er aktivt"}</strong>
      <p>Betaling via {method}.{until && row.paid_until!>new Date() && " Plus gælder til "+until+"."}</p>
      {row.state==="late" && <p>Kontakt info@dingaardbutik.dk, hvis du har brug for hjælp med betalingen.</p>}
    </>}
    {row && row.state!=="stopping" && (!pending || (row.remote && row.provider==="card")) && <details>
      <summary>{pending?"Afbryd betaling":"Opsig Plus"}</summary>
      <input type="hidden" name="id" value={row.id}/>
      <input type="hidden" name="confirm" value="yes"/>
      <button className="portal-link-button" name="choice" value="stop">{pending?"Bekræft afbrydelse":"Bekræft opsigelse"}</button>
    </details>}
  </form>;
}
