// True when the visitor asked their system for less motion. Browser only.
export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
