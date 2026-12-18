"use client";

import { productCategories } from "../../shared/products";
import { Dropdown } from "./Dropdown";
import { useProductionFilters } from "./ProductionFilters";
import styles from "./LocationSearch.module.css";

const options = [
  { value: "", label: "Alle varer" },
  ...[...productCategories]
    .sort((a, b) => Number(b.group === "Kød og æg") - Number(a.group === "Kød og æg"))
    .map(category => ({ value: category.id, label: category.label, group: category.group })),
];

export function ProductSelect({ onChange }: { onChange: () => void }) {
  const { productsOnly, productCategory, setProductCategory, offersOnly, setOffersOnly } = useProductionFilters();
  return <div className={styles.productControls}>
    <div className={styles.productPicker}>
      <Dropdown id="directory-product" label="Varer" hideLabel compact options={options} value={productCategory}
        onChange={value => { setProductCategory(value); onChange(); }} />
    </div>
    {productsOnly && <label className={styles.offerToggle}>
      <span>Kun tilbud</span>
      <input type="checkbox" role="switch" aria-label="Kun tilbud" checked={offersOnly}
        onChange={event => { setOffersOnly(event.target.checked); onChange(); }} />
      <span className="filter-switch" aria-hidden="true" />
    </label>}
  </div>;
}
