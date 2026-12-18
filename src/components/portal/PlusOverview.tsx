import { PlusPayment, type PaymentStatus } from "./PlusPayment";
import { PLUS_PLAN } from "@/lib/portal/plans";

type Props = { farm: string; error: boolean; hasPlus: boolean; payment: PaymentStatus };

export function PlusOverview({ farm, error, hasPlus, payment }: Props) {
  const upgrading = !hasPlus && !payment.failed && !payment.row;
  return (
    <section className="portal-card portal-plus-card" aria-labelledby="current-plan">
      <div className="portal-plus-benefits">
        <span className="portal-current-label">Dit nuværende abonnement</span>
        <h2 id="current-plan">{hasPlus ? PLUS_PLAN.label : "Gratis"}</h2>
        <p className="portal-plus-price">
          <strong>{hasPlus ? PLUS_PLAN.monthlyPriceDkk : 0}<span> kr.</span></strong>
          <span>pr. måned{hasPlus && " inkl. moms"}</span>
        </p>
        <ul className="portal-plan-list">
          <li>Profil på hjemmesiden og i appen</li>
          <li>Op til {hasPlus ? PLUS_PLAN.productLimit : 3} produkter med billeder og priser</li>
          <li>Op til {hasPlus ? PLUS_PLAN.imageLimit : 4} billeder af gårdbutikken</li>
          <li>Redigér selv tekst, kontaktinfo og filtre</li>
          {hasPlus && <li>Prioritering i lokale produktsøgninger</li>}
        </ul>
      </div>
      <div className="portal-plus-summary">
        {upgrading ? (
          <>
            <h2>Opgrader til Plus</h2>
            <p className="portal-plus-price">
              <strong>{PLUS_PLAN.monthlyPriceDkk}<span> kr.</span></strong>
              <span>pr. måned inkl. moms</span>
            </p>
            <ul className="portal-plan-list">
              <li>Alle fordelene fra Gratis</li>
              <li>Op til {PLUS_PLAN.productLimit} produkter med billeder og priser</li>
              <li>Op til {PLUS_PLAN.imageLimit} billeder af gårdbutikken</li>
              <li>Prioritering i lokale produktsøgninger</li>
              <li>Statistik <span className="portal-plus-soon">Kommer snart</span></li>
            </ul>
          </>
        ) : <h2>Betaling og abonnement</h2>}
        <PlusPayment farm={farm} hasPlus={hasPlus} error={error} payment={payment} />
      </div>
    </section>
  );
}