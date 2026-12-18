"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { isOrganic, matchesProductionFilters } from "../../shared/production";
import { DirectoryContentProvider, useDirectoryContent } from './DirectoryContent';
import { availableProducts, productCategoryIds } from "../../shared/assortment";
import type { ContentFarm } from '../../shared/content-types';
const Context = createContext<{ productsOnly: boolean; setProductsOnly: (value: boolean) => void; organic: boolean; setOrganic: (value: boolean) => void; sprayFree: boolean; setSprayFree: (value: boolean) => void; grassFed: boolean; setGrassFed: (value: boolean) => void; offersOnly: boolean; setOffersOnly: (value: boolean) => void; productCategory: string; setProductCategory: (value: string) => void } | null>(null);
export function ProductionFilterProvider({ children }: { children: ReactNode }) {
  const [productsOnly, setProductsOnly] = useState(false);
  const [organic, setOrganic] = useState(false);
  const [sprayFree, setSprayFree] = useState(false);
  const [grassFed, setGrassFed] = useState(false);
  const [offersOnly, setOffersOnly] = useState(false);
  const [productCategory, setProductCategory] = useState("");
  return <DirectoryContentProvider><Context.Provider value={{ productsOnly, setProductsOnly, organic, setOrganic, sprayFree, setSprayFree, grassFed, setGrassFed, offersOnly, setOffersOnly, productCategory, setProductCategory }}>{children}</Context.Provider></DirectoryContentProvider>;
}
export function useProductionFilters() {
  const state = useContext(Context);
  const {enrich} = useDirectoryContent();
  const accepts = useCallback((farm: ContentFarm) => {
    if (!state) return true;
    const current = enrich(farm);
    return matchesProductionFilters(current, state) && (!state.productsOnly || availableProducts(current).some(p => (!state.offersOnly || p.is_on_offer === true) && (!state.productCategory || productCategoryIds(p).includes(state.productCategory))));
  }, [enrich, state]);
  if (!state) throw new Error("ProductionFilterProvider is required");
  return { ...state, active: state.productsOnly || state.organic || state.sprayFree || state.grassFed || state.offersOnly || !!state.productCategory, accepts };
}
export function ProductionFilters({ onChange }: { onChange?: () => void }) {
  const { organic, setOrganic, sprayFree, setSprayFree, grassFed, setGrassFed } = useProductionFilters();
  const options = [
    { label: 'Økologisk', checked: organic, set: setOrganic, note: 'Kildebekræftede økologiske varer. Se afgrænsning på profilen.' },
    { label: 'Sprøjtefri', checked: sprayFree, set: setSprayFree, note: 'Sprøjtefri dyrkning. Se hvilke afgrøder, arealer eller foder oplysningen gælder på profilen.' },
    { label: 'Græsfodret', checked: grassFed, set: setGrassFed, note: 'Helt eller delvist græsfodrede varer, eller varer markedsført som græsfodrede. Se afgrænsningen på profilen.' },
  ];
  return <fieldset className="production-filters"><legend>Filtre</legend>
    {options.map(option => <label key={option.label} title={option.note}><span>{option.label}</span><input role="switch" aria-label={option.label} type="checkbox" checked={option.checked} onChange={event => { option.set(event.target.checked); onChange?.(); }} /><span className="filter-switch" aria-hidden="true" /></label>)}
  </fieldset>;
}
export function ProductionBadges({ farm }: { farm: ContentFarm }) {
  const {enrich} = useDirectoryContent();
  return <>{isOrganic(enrich(farm)) && <span className="production-badge" aria-label="Økologisk">ØKO</span>}</>;
}
