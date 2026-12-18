import Image from "next/image";
import {productImageUrl, productPrice, productPreviousPrice, productQuantity, productCategories, type FarmProduct} from "../../shared/products";
export function FarmProducts({products,base}:{products:FarmProduct[];base:string}) {
  const available=products.filter(p=>p.is_available);

  return <section className="farm-products" aria-labelledby="farm-products-title">
    <h2 id="farm-products-title">Produkter</h2>
    {!available.length ? <div className="profile-products-empty">Ingen produkter endnu</div> : <>
    <div className="farm-product-grid">{available.map(product=><article key={product.id} id={`vare-${product.id}`}>
      <Image src={productImageUrl(base,product)} alt={product.name} width={600} height={450} sizes="(max-width:650px) 90vw, 360px" unoptimized/>
      <div>{product.is_on_offer && <span className="farm-product-offer">Tilbud</span>}<h3>{product.name}</h3><p className="farm-product-price">{productPrice(product)} <span>/ {productQuantity(product)}</span></p>{productPreviousPrice(product) && <p className="farm-product-before">Før <del>{productPreviousPrice(product)}</del></p>}<p className="farm-product-categories">{product.category_ids.map(id=>productCategories.find(c=>c.id===id)?.label).filter(Boolean).join(" · ")}</p></div>
    </article>)}</div>
    <p>Priser og udvalg er oplyst af gårdbutikken. Kontakt gården for at bekræfte dagens udvalg.</p>
    </>}
  </section>;
}
