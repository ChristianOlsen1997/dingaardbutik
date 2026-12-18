"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ActionForm, Submit, compressPhoto } from "./Forms";
import { FormSelect } from "./FormSelect";
import { saveProduct } from "@/app/(portal)/product-actions";
import type { FormResult } from "@/app/(portal)/actions";
import { productCategories, type FarmProduct } from "../../../shared/products";

const categoryGroups = [...new Set(productCategories.map(category => category.group))]
  .sort((a, b) => Number(b === "Kød og æg") - Number(a === "Kød og æg"));
const unitOptions = [
  { value: "g", label: "g" },
  { value: "kg", label: "kg" },
  { value: "ml", label: "ml" },
  { value: "l", label: "liter" },
  { value: "stk", label: "stk." },
];

export function ProductForm({ farm, id, product, imageUrl, onClose, onSaved, onSavingChange }: {
  farm: string;
  id: string;
  product?: FarmProduct;
  imageUrl?: string;
  onClose: () => void;
  onSaved: () => void;
  onSavingChange: (saving: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [isOnOffer, setIsOnOffer] = useState(product?.is_on_offer ?? false);
  const [previousPrice, setPreviousPrice] = useState(product?.previous_price_ore != null ? (product.previous_price_ore / 100).toFixed(2).replace(".", ",") : "");
  const [selected, setSelected] = useState<string[]>(product?.category_ids || []);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const imageButtonRef = useRef<HTMLButtonElement>(null);
  const categoriesRef = useRef<HTMLDetailsElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const normalizedQuery = query.trim().toLocaleLowerCase("da");
  const matching = productCategories.filter(category => category.label.toLocaleLowerCase("da").includes(normalizedQuery));
  const chosen = productCategories.filter(category => selected.includes(category.id));
  const categoryLabel = chosen.length ? chosen.map(category => category.label).join(", ") : "Vælg varer, fx gulerødder eller gedemælk";
  const shownImage = preview || imageUrl;

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function save(state: FormResult, form: FormData): Promise<FormResult> {
    const file = form.get("photo");
    if (!(file instanceof File && file.size) && !product) {
      setFileError("Vælg et billede til produktet.");
      imageButtonRef.current?.focus();
      return { error: "Vælg et produktbillede." };
    }
    if (!form.getAll("category").length) {
      if (categoriesRef.current) categoriesRef.current.open = true;
      searchRef.current?.focus();
      return { error: "Vælg mindst én varekategori." };
    }
    onSavingChange(true);
    try {
      if (file instanceof File && file.size) {
        const error = await compressPhoto(form);
        if (error) return error;
      }
      const result = await saveProduct(state, form);
      if (result.success) onSaved();
      return result;
    } catch {
      return { error: "Produktet kunne ikke gemmes. Prøv igen." };
    } finally {
      onSavingChange(false);
    }
  }

  return <ActionForm action={save} successNotice="Produktet er gemt." className="portal-product-form">
    <input type="hidden" name="farm" value={farm} />
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="updated" value={product?.updated_at || ""} />
    <div className="portal-product-basics">
      <div className="portal-product-photo">
        <input ref={inputRef} hidden name="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
          const file = event.currentTarget.files?.[0];
          if (!file) return;
          if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
            event.currentTarget.value = "";
            setPreview(null);
            setFileError("Brug JPG, PNG eller WebP på højst 20 MB.");
            return;
          }
          setFileError("");
          setPreview(URL.createObjectURL(file));
        }} />
        <button ref={imageButtonRef} className="portal-product-photo-button" type="button" onClick={() => inputRef.current?.click()} aria-label={shownImage ? "Skift produktbillede" : "Vælg produktbillede"} title="JPG, PNG eller WebP · højst 20 MB">
          {shownImage ? <Image src={shownImage} alt="" width={72} height={72} unoptimized /> : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="9" cy="9" r="2" /><path d="m3 17 6-5 4 3 4-6 4 8" /></svg>}
          <span>{shownImage ? "Skift" : "Billede +"}</span>
        </button>
      </div>
      <label>Produktnavn<input name="name" defaultValue={product?.name || ""} minLength={2} maxLength={120} required placeholder="Fx friske gulerødder" /></label>
    </div>
    {fileError && <p className="portal-product-file-error" role="alert">{fileError}</p>}
    <div className="portal-product-fields">
      <label>{isOnOffer ? "Tilbudspris (kr.)" : "Pris (kr.)"}<input name="price" inputMode="decimal" defaultValue={product ? (product.price_ore / 100).toFixed(2).replace(".", ",") : ""} pattern="[0-9]+([.,][0-9]{1,2})?" required placeholder="25,00" /></label>
      <label>Mængde<input name="quantity" inputMode="decimal" defaultValue={product ? String(product.quantity).replace(".", ",") : ""} pattern="[0-9]+([.,][0-9]{1,3})?" required placeholder="500" /></label>
      <FormSelect label="Enhed" name="unit" options={unitOptions} defaultValue={product?.unit || "g"} placeholder="Vælg enhed" compact required />
    </div>
    <div className="portal-product-offer-row">
      <label className="portal-check portal-product-offer-check"><input type="checkbox" name="offer" checked={isOnOffer} onChange={event => setIsOnOffer(event.target.checked)} />Tilbud</label>
      {isOnOffer && <label className="portal-product-previous-price">Førpris (kr.) · valgfri<input name="previous_price" inputMode="decimal" value={previousPrice} onChange={event => setPreviousPrice(event.target.value)} pattern="[0-9]+([.,][0-9]{1,2})?" placeholder="Fx 35,00" /></label>}
    </div>
    <details ref={categoriesRef} className="portal-product-categories">
      <summary><span><strong>Varekategorier</strong><small>{categoryLabel}</small></span><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m5 7 5 5 5-5" /></svg></summary>
      <div className="portal-product-category-panel">
        <label className="portal-category-search"><span className="portal-visually-hidden">Søg varekategori</span><input ref={searchRef} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Søg efter en vare…" /></label>
        <p className="portal-product-category-help">Vælg op til 8 varer, så kunderne kan finde produktet.</p>
        <div className="portal-category-groups">{categoryGroups.map(group => <div key={group} hidden={!matching.some(category => category.group === group)}>
          <h4>{group}</h4>
          <div className="portal-category-options">{productCategories.filter(category => category.group === group).map(category => <label className="portal-check" key={category.id} hidden={!matching.includes(category)}>
            <input type="checkbox" name="category" value={category.id} checked={selected.includes(category.id)} disabled={selected.length >= 8 && !selected.includes(category.id)} onChange={event => setSelected(current => event.target.checked ? [...current, category.id] : current.filter(value => value !== category.id))} />
            {category.label}
          </label>)}</div>
        </div>)}</div>
        {!matching.length && <p className="portal-product-category-help">Ingen varer matcher din søgning.</p>}
      </div>
    </details>
    <div className="portal-product-form-footer">
      <label className="portal-check"><input type="checkbox" name="available" defaultChecked={product?.is_available ?? true} />Synlig for kunder</label>
      <div className="portal-product-form-actions">
        <button type="button" className="portal-product-close" onClick={onClose}>Annuller</button>
        <Submit pendingText="Gemmer…">{product ? "Gem ændringer" : "Tilføj produkt"}</Submit>
      </div>
    </div>
  </ActionForm>;
}
