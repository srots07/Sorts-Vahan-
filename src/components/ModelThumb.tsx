import { SmartImage } from "@/components/SmartImage";
import { BodySilhouette } from "@/components/BodySilhouette";

/**
 * Card media for a model: its photo, or, when it has none yet (e.g. a newly published data-pack model),
 * the brand logo centred on a white tile, or a neutral body-type silhouette if no logo is available.
 * Never a stock photo of some other vehicle.
 */
export function ModelThumb({
  image,
  brandLogo,
  brandName,
  bodyType,
  type,
  alt,
  sizes,
  priority = false,
  className = "",
}: {
  image: string;
  brandLogo?: string | null;
  brandName: string;
  bodyType?: string;
  type?: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS";
  alt: string;
  sizes: string;
  priority?: boolean;
  /** Extra classes for the photo (e.g. hover zoom). */
  className?: string;
}) {
  if (image) {
    return (
      <SmartImage
        src={image}
        alt={alt}
        fill
        sizes={sizes}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        className={`object-cover ${className}`}
      />
    );
  }
  return (
    <span className="absolute inset-0 flex flex-col items-center justify-center bg-white gap-1.5 p-6" data-thumb="logo">
      {brandLogo ? (
        <span className="relative h-[55%] w-[55%] max-h-28 max-w-40">
          <SmartImage src={brandLogo} alt={`${brandName} logo`} fill logo sizes="160px" className="object-contain" />
        </span>
      ) : (
        <>
          <BodySilhouette bodyType={bodyType} type={type} className="w-24 h-12 text-slate-300" />
          <span className="font-display font-extrabold text-sm text-slate-600">{brandName}</span>
        </>
      )}
      <span className="sr-only">{alt}: photos coming soon</span>
    </span>
  );
}
