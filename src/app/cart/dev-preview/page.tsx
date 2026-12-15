import { AddToCart } from "@/components/cart/add-to-cart";
import { sampleProducts } from "@/data/sample-products";

/** TEMPORARY: visual check of AddToCart. Deleted before hand-off. */
export default function Preview() {
  return (
    <div className="shell flex flex-col gap-8 py-10">
      <h1 className="display-md">AddToCart preview</h1>
      {sampleProducts.map((product) => (
        <div key={product.id} data-product={product.slug} className="sticker p-5">
          <p className="mb-3 font-bold">
            {product.name} · available {product.available} · {product.category}
          </p>
          <AddToCart product={product} />
        </div>
      ))}
    </div>
  );
}
