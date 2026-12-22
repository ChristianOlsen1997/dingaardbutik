"use client";

import { useState } from "react";
import { parseSpecialties, type OwnerAssortment } from "../../../shared/assortment";
import { productCategories } from "../../../shared/products";
import styles from "./AssortmentFields.module.css";

const groups = [...new Set(productCategories.map(c => c.group))];
const lower = (value: string) => value.toLocaleLowerCase("da");

export function AssortmentFields({ initial, automatic }: {
  initial: OwnerAssortment;
  automatic: string[];
}) {
  const [selected, setSelected] = useState(initial.categories);
  const [custom, setCustom] = useState(initial.specialties.join("\n"));
  const [query, setQuery] = useState("");
  const extras = parseSpecialties(custom);
  const active = productCategories.filter(c => automatic.includes(c.id));
  const labels = productCategories.filter(c => selected.includes(c.id) || automatic.includes(c.id))
    .filter(c => c.id !== "andre-varer" || !extras.length).map(c => c.label);
  const preview = [...new Map([...extras, ...labels].map(label => [lower(label), label])).values()];
  const matches = productCategories.filter(c => lower(c.label + " " + c.group).includes(lower(query.trim())));

  return <section className="portal-production-fields" aria-labelledby="assortment-heading">
    <h3 id="assortment-heading">Varer i gårdbutikken</h3>
    <p className="portal-help">Vælg de varer, I sælger. Fjern flueben ved varer, I ikke længere har. Kunder kan finde jer via varefiltrene.</p>
    <details className={styles.picker}>
      <summary>Vælg varer ({selected.length} valgt)</summary>
      <label>Søg i varelisten
        <input type="search" value={query} placeholder="Fx æg eller honning"
          onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }}
          onChange={e => setQuery(e.target.value)} />
      </label>
      {groups.map(group => <fieldset key={group} hidden={!matches.some(c => c.group === group)}>
        <legend>{group}</legend>
        <div className="portal-category-options">
          {productCategories.filter(c => c.group === group).map(c =>
            <label key={c.id} hidden={!matches.includes(c)} className="portal-check">
              <input type="checkbox" name="assortmentCategory" value={c.id}
                checked={selected.includes(c.id)}
                onChange={e => setSelected(e.target.checked ? [...selected, c.id] : selected.filter(id => id !== c.id))} />
              {c.label}
            </label>)}
        </div>
      </fieldset>)}
      {!matches.length && <p>Ingen match. Skriv varen under “Andre varer”.</p>}
    </details>
    <label>Andre varer
      <textarea name="assortmentCustom" value={custom} rows={3} maxLength={3000}
        placeholder={"Fx vagtelæg\nHavtornsirup"} onChange={e => setCustom(e.target.value)} />
      <span className="portal-help">Skriv én vare pr. linje eller adskil med komma. Højst 40 varer med 60 tegn hver.</span>
    </label>
    {active.length > 0 && <p className="portal-help">Fra aktive produkter vises automatisk {active.map(c => c.label).join(", ")}. Redigér produkterne for at ændre disse varer.</p>}
    <div className={styles.preview}>
      <strong>Varer på profilen</strong>
      {preview.length ? <ul>{preview.map(label => <li key={label}>{label}</li>)}</ul> : <p>Der vises ingen varer.</p>}
    </div>
  </section>;
}
