"use client";

import { useState } from "react";
import { Dropdown } from "@/components/Dropdown";

export type ClaimableFarm = { id: string; name: string; city: string | null };

export function FarmPicker({ farms, defaultValue = "", onCreateNew }: { farms: ClaimableFarm[]; defaultValue?: string; onCreateNew?: () => void }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(farms.some(farm => farm.id === defaultValue) ? defaultValue : "");
  const matching = farms.filter(farm => (farm.name + " " + (farm.city || "")).toLocaleLowerCase("da").includes(query.trim().toLocaleLowerCase("da")));
  return <div className="portal-farm-picker">
    <label>Find din gårdbutik
      <input type="search" value={query} onChange={event => { setQuery(event.target.value); setSelected(""); }} placeholder="Søg på navn eller by" autoComplete="off" />
    </label>
    <Dropdown label="Vælg gårdbutik" name="farm" value={selected} onChange={setSelected} required placeholder="Vælg din gårdbutik"
      options={matching.map(farm => ({ value: farm.id, label: farm.name + (farm.city ? " · " + farm.city : "") }))} />
    <p className="portal-help">{matching.length ? "Mangler din gårdbutik? " : "Ingen gårdbutikker matcher. "}{onCreateNew ? <button type="button" className="portal-text-button" onClick={onCreateNew}>Opret en ny gårdbutik</button> : <a href="mailto:info@dingaardbutik.dk">Skriv til os</a>}</p>
  </div>;
}

export function FarmChoice({ value, onChange }: { value: "new" | "existing"; onChange: (value: "new" | "existing") => void }) {
  return <div className="portal-farm-choice" role="group" aria-label="Din gårdbutik">
    <label><input type="radio" name="farmType" value="new" checked={value === "new"} onChange={() => onChange("new")} />Opret ny gårdbutik</label>
    <label><input type="radio" name="farmType" value="existing" checked={value === "existing"} onChange={() => onChange("existing")} />Find eksisterende</label>
  </div>;
}
