import { SmartImage } from "@/components/SmartImage";

/**
 * Card media for a model: its photo, or, when it has none yet (e.g. a newly published data-pack model),
 * the brand logo centred on a white tile. Never a stock photo of some other vehicle.
 * Fills its parent: give the parent a size (e.g. aspect-[16/10]) and `relative`.
 */
export function ModelThumb({
  image,
  brandLogo,
  brandName,
  alt,
  sizes,
  priority = false,
  className = "",
}: {
  image: string;
  brandLogo?: string | null;
  brandName: string;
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
    <span className="absolute inset-0 flex items-center justify-center bg-white" data-thumb="logo">
      {brandLogo ? (
        <span className="relative h-1/2 w-1/2">
          <SmartImage src={brandLogo} alt={`${brandName} logo`} fill logo sizes="160px" className="object-contain" />
        </span>
      ) : (
        <span className="font-display font-extrabold text-xl text-slate-700">{brandName}</span>
      )}
      <span className="sr-only">{alt}: photos coming soon</span>
    </span>
  );
}
