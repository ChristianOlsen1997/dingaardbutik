import Image from "next/image";
import Link from "next/link";
import { productImageUrl, productPreviousPrice, productPrice, productQuantity } from "../../shared/products";
import type { ProductResult } from "@/lib/product-results";
import styles from "./ProductResults.module.css";

export function ProductResults({ items, selectedId, imageBase }: {
  items: ProductResult[];
  selectedId: string | null;
  imageBase: (id: string) => string;
}) {
  return items.map(({ location, product, distance, promoted }, index) => {
    const previous = productPreviousPrice(product);
    return <Link key={product.id} className={styles.item} data-selected={selectedId === location.id}
      id={items[index - 1]?.location.id !== location.id ? `select-${location.id}` : undefined}
      href={location.kind === "webshop" ? location.website : `/gaardbutik/${location.id}#vare-${product.id}`}>
      <Image src={productImageUrl(imageBase(location.id), product)} width={180} height={180} alt="" unoptimized />
      <div>
        {product.is_on_offer && <span className={styles.offer}>Tilbud</span>}
        <h3>{product.name}</h3>
        <p><strong>{productPrice(product)}</strong> / {productQuantity(product)}</p>
        {previous && <small>Før <del>{previous}</del></small>}
        <p className={styles.shop}>{location.name} · {location.kind === "webshop" ? "Webshop" : location.city}
          {distance !== undefined && <> · {Math.round(distance)} km</>}
          {promoted && <> · Plus · prioriteret</>}
        </p>
      </div>
      <span aria-hidden="true">↗</span>
    </Link>;
  });
}
