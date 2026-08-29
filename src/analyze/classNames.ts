/**
 * Best-effort split between "author-written, semantic" class tokens (BEM-ish names like
 * "testimonial-card", CSS-module-ish hashes, plain hand-written names) and "utility-generated"
 * tokens (Tailwind and similar atomic-CSS frameworks). Only semantic tokens are strong evidence
 * of an intentionally-named, reusable fragment — a shared "bg-blue-500 flex p-4" tells you
 * nothing about reuse, since it's assembled fresh per element by design.
 *
 * This is a heuristic, not a parser — false positives/negatives are expected on unusual naming
 * conventions. It only needs to be right often enough to bias grouping toward real components.
 */

const RESPONSIVE_OR_STATE_PREFIX = /^(?:sm|md|lg|xl|2xl|dark|hover|focus|focus-visible|active|disabled|visited|first|last|odd|even|group-hover|group-focus|peer-hover|peer-focus|motion-safe|motion-reduce|print):/;

const UTILITY_BARE_WORDS = new Set([
  "flex",
  "grid",
  "inline",
  "block",
  "hidden",
  "absolute",
  "relative",
  "fixed",
  "sticky",
  "static",
  "container",
  "truncate",
  "italic",
  "underline",
  "uppercase",
  "lowercase",
  "capitalize",
  "border",
  "rounded",
  "shadow",
]);

const UTILITY_PREFIXES = [
  "m-",
  "mt-",
  "mr-",
  "mb-",
  "ml-",
  "mx-",
  "my-",
  "p-",
  "pt-",
  "pr-",
  "pb-",
  "pl-",
  "px-",
  "py-",
  "w-",
  "h-",
  "min-w-",
  "min-h-",
  "max-w-",
  "max-h-",
  "top-",
  "right-",
  "bottom-",
  "left-",
  "inset-",
  "gap-",
  "space-",
  "text-",
  "bg-",
  "border-",
  "rounded-",
  "shadow-",
  "opacity-",
  "z-",
  "font-",
  "leading-",
  "tracking-",
  "justify-",
  "items-",
  "content-",
  "self-",
  "order-",
  "col-",
  "row-",
  "flex-",
  "grow-",
  "shrink-",
  "overflow-",
  "cursor-",
  "select-",
  "transition-",
  "duration-",
  "ease-",
  "scale-",
  "rotate-",
  "translate-",
  "skew-",
  "origin-",
  "outline-",
  "ring-",
  "divide-",
  "from-",
  "via-",
  "to-",
  "aspect-",
  "object-",
  "place-",
];

/** True for a class token that looks like it came from an atomic/utility CSS framework rather than being hand-authored for this fragment. */
export function isUtilityLikeClass(token: string): boolean {
  const bare = token.replace(RESPONSIVE_OR_STATE_PREFIX, "");
  if (UTILITY_BARE_WORDS.has(bare)) return true;
  if (UTILITY_PREFIXES.some((prefix) => bare.startsWith(prefix))) return true;
  // Arbitrary-value utilities, e.g. "top-[3px]" or "w-[calc(100%-2rem)]".
  if (/\[.+\]$/.test(bare)) return true;
  return false;
}

/** Splits a raw class attribute into sorted, de-duplicated semantic tokens (utility-like tokens dropped). */
export function semanticClassTokens(classAttr: string | undefined): string[] {
  if (!classAttr) return [];
  const tokens = classAttr.trim().split(/\s+/).filter(Boolean);
  const semantic = tokens.filter((token) => !isUtilityLikeClass(token));
  return [...new Set(semantic)].sort();
}
