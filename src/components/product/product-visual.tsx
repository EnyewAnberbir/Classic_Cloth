import Image from "next/image";
import type { ColorOption, Product, Silhouette } from "@/lib/types";
import { GarmentArt } from "./garment-art";

/** The photo for a colourway, falling back to the product's first photo. */
export function photoFor(product: Pick<Product, "images">, color?: ColorOption | null) {
  return color?.image ?? product.images[0] ?? null;
}

/**
 * Product photography when it exists, drawn garment art otherwise.
 * Fills its parent, which must be positioned and sized.
 */
export function ProductVisual({
  src,
  alt,
  silhouette,
  pairSilhouette,
  hex,
  pairHex,
  idPrefix,
  sizes,
  preload,
  className = "",
}: {
  src: string | null | undefined;
  alt: string;
  silhouette: Silhouette;
  pairSilhouette?: Silhouette | null;
  hex: string;
  pairHex?: string;
  idPrefix: string;
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        loading={preload ? "eager" : undefined}
        fetchPriority={preload ? "high" : undefined}
        className={`photo object-contain ${className}`}
      />
    );
  }
  return (
    <div className={`absolute inset-0 grid place-items-center ${className}`}>
      <GarmentArt
        idPrefix={idPrefix}
        silhouette={silhouette}
        pairSilhouette={pairSilhouette}
        color={hex}
        pairColor={pairHex}
        className="h-full w-full"
      />
    </div>
  );
}
