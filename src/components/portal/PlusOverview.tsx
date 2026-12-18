import { PlusPayment } from "./PlusPayment";
import { PLUS_PLAN } from "@/lib/portal/plans";

export function PlusOverview({ farm, error, hasPlus }: { farm:string; error:boolean; hasPlus: boolean }) {
  return <section className="portal-card portal-plus-card" aria-labelledby="plus-benefits-title">
    <div className="portal-plus-benefits">
      <h2 id="plus-benefits-title">Vis mere af din gårdbutik</h2>
      <p>Flere varer på hylderne. Mere plads til at fortælle jeres historie.</p>
      <dl className="portal-plus-features">
        <div><dt>{PLUS_PLAN.productLimit} produkter</dt><dd>Vis dit udvalg med billeder, priser og varekategorier.</dd></div>
        <div><dt>{PLUS_PLAN.imageLimit} billeder</dt><dd>Giv kunderne et indblik i gården og butikken.</dd></div>
        <div><dt>Prioritering i lokale produktsøgninger</dt><dd>Dine produkter vises først blandt relevante resultater i nærheden.</dd></div>
        <div><dt>Statistik <span className="portal-plus-soon">Kommer snart</span></dt><dd>Følg interessen for din gårdbutik og dine produkter.</dd></div>
      </dl>
    </div>
    <div className="portal-plus-summary">
      <span className="portal-plus-label">{PLUS_PLAN.name}</span>
      <p className="portal-plus-price"><strong>{PLUS_PLAN.monthlyPriceDkk}<span> kr.</span></strong><span>pr. måned inkl. moms</span></p>
      <p className="portal-plus-included">Pr. gårdbutik. Alle fordelene fra Gratis er med, og du beholder din nuværende profil.</p>
      <PlusPayment farm={farm} hasPlus={hasPlus} error={error} />
    </div>
  </section>;
}
