import { PuffText } from "@/components/brand/puff-text";
import { ProductCard } from "@/components/cards/product-card";
import { Button, ButtonLink } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { InputField } from "@/components/ui/field";
import { getFeaturedProducts, listProducts } from "@/lib/catalog/queries";

/** Temporary design-system check page. Replaced by the real landing page. */
export default async function Page() {
  const featured = await getFeaturedProducts(4);
  const more = await listProducts({ pageSize: 8, sort: "price-asc" });
  return (
    <div className="shell py-12">
      <PuffText as="h1" text="Rip. Collect. Repeat." animate className="display-xl" />
      <p className="lede mt-6">Singles, sealed product and graded slabs, sleeved and tracked from our binder to yours.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href="/shop" tone="lagoon" size="lg">Shop the binder</ButtonLink>
        <ButtonLink href="/sell" tone="paper" size="lg">Sell your cards</ButtonLink>
        <Button tone="teal">Teal</Button>
        <Button tone="caramel">Caramel</Button>
        <Button tone="berry" size="sm">Remove</Button>
        <Button disabled>Sold out</Button>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Chip>Paper</Chip><Chip tone="aqua">NM</Chip><Chip tone="butter">Last one</Chip><Chip tone="caramel">PSA 10</Chip><Chip tone="leaf">In stock</Chip><Chip tone="berry">Sold out</Chip>
      </div>
      <div className="sticker mt-8 max-w-md p-6"><InputField label="Email" type="email" name="email" placeholder="you@example.com" hint="We reply within a day." /></div>
      <h2 className="display-lg mt-14">Fresh in the binder</h2>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
        {featured.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
        {more.items.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </div>
  );
}
