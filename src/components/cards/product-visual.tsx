import Image from "next/image";
import type { Product } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { CardArt } from "./card-art";

interface ProductVisualProps {
  product: Pick<
    Product,
    "name" | "category" | "element" | "setName" | "cardNumber" | "gradingCompany" | "grade" | "imageUrls"
  >;
  /** next/image sizes hint for the slot this visual fills. */
  sizes?: string;
  priority?: boolean;
  className?: string;
}

/** The listing's first photo when there is one, otherwise generated card art. */
export function ProductVisual({ product, sizes = "(min-width: 1024px) 22vw, 45vw", priority, className }: ProductVisualProps) {
  const photo = product.imageUrls[0];
  if (!photo) return <CardArt product={product} className={className} />;

  return (
    <div className={cn("tcg-card bg-paper overflow-hidden", className)}>
      <Image
        src={photo}
        alt={`Photo of ${product.name}`}
        fill
        sizes={sizes}
        // Next 16 retired the "priority" prop: eager loading plus a high fetch priority is the replacement.
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        className="object-cover"
      />
    </div>
  );
}
