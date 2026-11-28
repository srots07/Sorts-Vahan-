/**
 * Hover lift + subtle CSS perspective tilt (max 6°) + image zoom 1.04. Server component: the tilt itself is
 * applied by the single delegated listener in <PageEnhancers/> via [data-tilt], and the image
 * zoom by the .card-lift/.card-media CSS — so cards add no client JS.
 */
export function TiltCard({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div data-tilt className={`card-lift ${className}`}>
      {children}
    </div>
  );
}
