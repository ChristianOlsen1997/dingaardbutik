"use client";
import { useState } from "react";
import type { FarmContent, ProductionClaim } from "../../../shared/content-types";

const options = [
  { id: "organic", label: "Økologisk", requirement: "Vælg kun, hvis I sælger varer, der må markedsføres som økologiske. Beskriv hvilke varer og deres økologikontrol eller certificering. Økologisk er ikke automatisk sprøjtefri: visse sprøjtemidler er tilladt i økologisk produktion.", placeholder: "Hvilke varer er økologiske, og hvilken økologikontrol eller certificering gælder?" },
  { id: "grass_fed", label: "Græsfodret", requirement: "Vælg, hvis I sælger kød eller mælk fra helt eller delvist græsfodrede dyr. Beskriv hvilke dyr og varer det gælder, samt fodring om vinteren og eventuelt korn eller kraftfoder. Skriv kun 100 % græsfodret, hvis I kan dokumentere det.", placeholder: "Hvilke dyr og varer? Hvad får dyrene at spise gennem året, herunder eventuelt korn eller kraftfoder?" },
  { id: "spray_free", label: "Sprøjtefri", requirement: "Vælg kun for dyrkning uden sprøjtemidler/pesticider, også uden midler tilladt i økologi. Beskriv hvilke afgrøder, arealer eller foder oplysningen gælder. Økologi alene er ikke nok.", placeholder: "Hvilke afgrøder, arealer eller foder dyrkes uden sprøjtemidler? Gælder det hele produktionen eller kun bestemte varer?" },
] as const;

function ProductionField({ option, claim }: { option: typeof options[number]; claim: ProductionClaim | null }) {
  const [checked, setChecked] = useState(claim?.status === "source-confirmed");
  return <div className="portal-production-field" data-selected={checked}>
    <label className="portal-production-toggle">
      <input type="checkbox" name={option.id} checked={checked} onChange={event => setChecked(event.target.checked)} aria-describedby={option.id + "-requirement"} />
      <span>{option.label}</span>
    </label>
    <p id={option.id + "-requirement"} className="portal-production-requirement">{option.requirement}</p>
    <div hidden={!checked}>
      <label className="portal-production-note">Uddybning på profilen
        <textarea name={option.id + "_note"} defaultValue={claim?.note || ""} required={checked} minLength={checked ? 20 : undefined} maxLength={1500} rows={3} placeholder={option.placeholder} />
      </label>
    </div>
  </div>;
}

export function ProductionFields({ production }: { production: FarmContent["production"] }) {
  return <div className="portal-production-fields">
    <h3>Filtre og produktion</h3>
    <p className="portal-help">Sæt kryds ved det, der gælder for jeres varer. Eksisterende oplysninger er udfyldt. Jeres uddybning vises på profilen i både app og hjemmeside — skriv tydeligt, hvis kun en del af udvalget er omfattet.</p>
    <div className="portal-production-options">{options.map(option => <ProductionField key={option.id} option={option} claim={production[option.id]} />)}</div>
    <a className="portal-production-source" href="https://www.foedevarestyrelsen.dk/kost-og-foedevarer/alt-om-mad/gaa-efter-maerkningen/oekologi" target="_blank" rel="noreferrer">Om økologi og sprøjtemidler hos Fødevarestyrelsen ↗</a>
  </div>;
}
