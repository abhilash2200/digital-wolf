/**
 * Two faint vertical hairlines just outside the content column (desktop),
 * running through the closing CTA band and the footer so they read as one
 * frame. Decorative.
 */
export function FrameLines() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] hidden lg:block">
      <div className="container-dw relative h-full">
        <span className="absolute inset-y-0 left-[calc(var(--gutter-x)-32px)] w-px bg-white/[0.08]" />
        <span className="absolute inset-y-0 right-[calc(var(--gutter-x)-32px)] w-px bg-white/[0.08]" />
      </div>
    </div>
  );
}
