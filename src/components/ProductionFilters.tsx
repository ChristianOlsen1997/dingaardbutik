"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { isOrganic, matchesProductionFilters } from "../../shared/production";
import { DirectoryContentProvider, useDirectoryContent } from './DirectoryContent';
import type { ContentFarm } from '../../shared/content-types';
const Context = createContext<{ organic: boolean; setOrganic: (value: boolean) => void; sprayFree: boolean; setSprayFree: (value: boolean) => void; grassFed: boolean; setGrassFed: (value: boolean) => void; rawMilk: boolean; setRawMilk: (value: boolean) => void } | null>(null);
export function ProductionFilterProvider({ children }: { children: ReactNode }) {
  const [organic, setOrganic] = useState(false);
  const [sprayFree, setSprayFree] = useState(false);
  const [grassFed, setGrassFed] = useState(false);
  const [rawMilk, setRawMilk] = useState(false);
  return <DirectoryContentProvider><Context.Provider value={{ organic, setOrganic, sprayFree, setSprayFree, grassFed, setGrassFed, rawMilk, setRawMilk }}>{children}</Context.Provider></DirectoryContentProvider>;
}
export function useProductionFilters() {
  const state = useContext(Context);
  const {enrich} = useDirectoryContent();
  if (!state) throw new Error("ProductionFilterProvider is required");
  return { ...state, active: state.organic || state.sprayFree || state.grassFed || state.rawMilk, accepts: (farm: ContentFarm) => matchesProductionFilters(enrich(farm), state) };
}
export function ProductionFilters({ onChange }: { onChange?: () => void }) {
  const { organic, setOrganic, sprayFree, setSprayFree, grassFed, setGrassFed, rawMilk, setRawMilk } = useProductionFilters();
  const options = [
    { label: 'Økologisk', checked: organic, set: setOrganic, note: 'Kildebekræftede økologiske varer. Se afgrænsning på profilen.' },
    { label: 'Sprøjtefri', checked: sprayFree, set: setSprayFree, note: 'Sprøjtefri dyrkning. Se hvilke afgrøder, arealer eller foder oplysningen gælder på profilen.' },
    { label: 'Græsfodret', checked: grassFed, set: setGrassFed, note: 'Helt eller delvist græsfodrede varer, eller varer markedsført som græsfodrede. Se afgrænsningen på profilen.' },
    { label: 'Rå Mælk', checked: rawMilk, set: setRawMilk, note: 'Steder med salg af rå mælk. Se pris og praktiske oplysninger på profilen.' },
  ];
  return <fieldset className="production-filters"><legend>Filtre</legend>
    {options.map(option => <label key={option.label} title={option.note}><span>{option.label}</span><input role="switch" aria-label={option.label} type="checkbox" checked={option.checked} onChange={event => { option.set(event.target.checked); onChange?.(); }} /><span className="filter-switch" aria-hidden="true" /></label>)}
  </fieldset>;
}
export function ProductionBadges({ farm }: { farm: ContentFarm }) {
  const {enrich} = useDirectoryContent();
  return <>{isOrganic(enrich(farm)) && <span className="production-badge" aria-label="Økologisk">ØKO</span>}</>;
}
