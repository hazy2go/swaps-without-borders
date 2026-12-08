/**
 * The mark: a ballot tick-box whose border is broken at two corners (no
 * borders), with the X stamped through it.
 */
export function LogoMark({ size = 28, box = "currentColor", x = "#cf3324" }: { size?: number; box?: string; x?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M3 11V3h8M21 3h8v8M29 21v8h-8M11 29H3v-8" fill="none" stroke={box} strokeWidth="3" strokeLinecap="square" />
      <path d="M9.5 9.5l13 13M22.5 9.5l-13 13" stroke={x} strokeWidth="4.2" strokeLinecap="round" />
    </svg>
  );
}

export function XMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d="M4.5 4.5l15 15M19.5 4.5l-15 15" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
