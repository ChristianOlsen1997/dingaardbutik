"use client";

import Image from "next/image";
import Link from "next/link";
import { PLUS_PLAN } from "@/lib/portal/plans";
import { useRef, useState } from "react";
import { ProductForm } from "./ProductForm";
import { ActionForm, Submit } from "./Forms";
import { removeProduct } from "@/app/(portal)/product-actions";
import type { FormResult } from "@/app/(portal)/actions";
import { productImageUrl, productPrice, productPreviousPrice, productQuantity, type FarmProduct } from "../../../shared/products";

type Editor = { kind: "new" | "edit"; id: string } | null;

export function ProductsEditor({ farm, products, limit, base }: { farm: string; products: FarmProduct[]; limit: number; base: string }) {
  const [editor, setEditor] = useState<Editor>(null);
  const [busy, setBusy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const selectedProduct = editor?.kind === "edit" ? products.find(product => product.id === editor.id) : undefined;
  const activeEditor = editor?.kind === "new" || selectedProduct ? editor : null;
  const hasSpace = products.length < limit;

  function openEditor(next: Editor) {
    if (busy) return;
    setEditor(next);
    headingRef.current?.focus();
  }
  function newProduct() {
    if (hasSpace) openEditor({ kind: "new", id: crypto.randomUUID() });
  }
  function saved() {
    setEditor(null);
  }
  async function remove(state: FormResult, form: FormData): Promise<FormResult> {
    setBusy(true);
    try {
      const result = await removeProduct(state, form);
      if (result.success) {
        setEditor(null);
      }
      return result;
    } catch {
      return { error: "Produktet kunne ikke slettes. Prøv igen." };
    } finally {
      setBusy(false);
    }
  }

  return <div className="portal-products-workspace">
    <section className="portal-card portal-products-editor portal-product-composer" aria-labelledby="product-editor-heading" aria-busy={busy}>
      <div className="portal-products-panel-heading">
        <h2 id="product-editor-heading" ref={headingRef} tabIndex={-1}>{activeEditor ? selectedProduct ? "Redigér produkt" : "Nyt produkt" : "Tilføj produkt"}</h2>
        {selectedProduct && hasSpace && <button className="portal-product-new-link" type="button" disabled={busy} onClick={newProduct}>＋ Nyt produkt</button>}
      </div>
      {activeEditor ? <fieldset disabled={busy}>
        <ProductForm key={activeEditor.id + (selectedProduct?.updated_at || "new")} farm={farm} id={activeEditor.id} product={selectedProduct} imageUrl={selectedProduct ? productImageUrl(base, selectedProduct) : undefined} onClose={() => openEditor(null)} onSaved={saved} onSavingChange={setBusy} />
        {selectedProduct && <details className="portal-delete" key={selectedProduct.id}>
          <summary>Slet produkt</summary>
          <ActionForm action={remove} successNotice="Produktet er slettet.">
            <input type="hidden" name="farm" value={farm} />
            <input type="hidden" name="id" value={selectedProduct.id} />
            <input type="hidden" name="updated" value={selectedProduct.updated_at} />
            <label className="portal-check"><input type="checkbox" name="confirmed" required />Slet produktet og dets billede permanent</label>
            <Submit className="secondary">Slet produkt</Submit>
          </ActionForm>
        </details>}
      </fieldset> : <div className="portal-product-start">
        <p>{hasSpace ? "Opret et nyt produkt, eller vælg Redigér i oversigten." : "Alle produktpladser er brugt. Vælg et produkt i oversigten for at redigere det."}</p>
        {hasSpace && <button className="portal-button" type="button" disabled={busy} onClick={newProduct}><span aria-hidden="true">＋</span> Tilføj produkt</button>}
      </div>}
    </section>
    <aside className="portal-card portal-products-editor portal-product-overview" aria-label="Produktoberblik">
      <div className="portal-products-panel-heading"><h2>Produkter</h2><span className="portal-products-count">{products.length} / {limit}</span></div>
      {products.length ? <div className="portal-product-list">{products.map(product => <button key={product.id} className="portal-product-select-row" type="button" disabled={busy} aria-pressed={selectedProduct?.id === product.id} aria-controls="product-editor-heading" aria-label={"Redigér " + product.name} onClick={() => openEditor({ kind: "edit", id: product.id })}>
        <Image src={productImageUrl(base, product)} alt="" width={40} height={40} unoptimized />
        <span className="portal-product-row-info"><span className="portal-product-row-title"><strong>{product.name}</strong>{product.is_on_offer && <span className="portal-offer-badge">Tilbud</span>}</span><small>{productPrice(product)} / {productQuantity(product)}{productPreviousPrice(product) && <> · Før <del>{productPreviousPrice(product)}</del></>}{!product.is_available ? " · Skjult" : ""}</small></span>
        <span className="portal-product-row-action">Redigér</span>
      </button>)}</div> : <p className="portal-product-empty">Ingen produkter endnu.</p>}
      <div className="portal-products-plan">
        <span>{limit === PLUS_PLAN.productLimit ? `Plus · ${limit} produkter` : `Med Plus kan du vise op til ${PLUS_PLAN.productLimit} produkter.`}</span>
        <Link href={`/min-gaard/${encodeURIComponent(farm)}/opgrader`} className="portal-link-button portal-upgrade-link">
          {limit === PLUS_PLAN.productLimit ? "Dit Plus" : "Opgrader til Plus"}<span aria-hidden="true">↗</span>
        </Link>
      </div>
    </aside>
  </div>;
}
