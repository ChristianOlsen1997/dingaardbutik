import { assortmentLabels, type AssortmentFarm } from "../../shared/assortment";

export function FarmAssortment({ farm, profile = false }: { farm: AssortmentFarm; profile?: boolean }) {
  const items = assortmentLabels(farm);
  const list = items.length > 0 && <ul>{items.map(label => <li key={label}>{label}</li>)}</ul>;

  if (!profile) {
    return list ? <section className="farm-assortment" aria-label="Varer"><h3>Varer</h3>{list}</section> : null;
  }

  return (
    <section className="farm-assortment profile-assortment" aria-label="Varer">
      <h2>Varer i gårdbutikken</h2>
      <div className="assortment-body">
        {list}
        <p>{items.length
          ? "Udvalget kan variere med sæsonen. Kontakt gårdbutikken, hvis du leder efter en bestemt vare."
          : "Vi har endnu ikke fået bekræftet udvalget. Spørg gårdbutikken, hvad du kan købe lige nu."}</p>
      </div>
    </section>
  );
}
