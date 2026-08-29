/**
 * red-twine only sees markup — no computed styles, no browser. Its job stops at "this shape
 * recurs and looks author-intended"; deciding what that's worth (a named Tailwind component vs.
 * leaving it as one-off utility classes) needs real style complexity from something like
 * windtailor, which is out of scope here on purpose (see README).
 */
export interface FragmentGroup {
  /** Stable id derived from the group's signature, e.g. "class:testimonial-card" or "shape:div(img,div(p,span))". */
  id: string;
  /** Matched because every occurrence shares an author-written class name ("class"), or only because their tag structure lines up ("shape", weaker evidence). */
  matchedBy: "class" | "shape";
  /** The class token(s) every occurrence shares. Empty for shape-only matches. */
  sharedClasses: string[];
  /** Structural tag skeleton shared by every occurrence, e.g. "div(img,div(p,span))". */
  tagShape: string;
  occurrences: number;
  /** Best-effort CSS selector for each occurrence, usable directly as e.g. windtailor's --selector. */
  selectors: string[];
  /** True if every occurrence carries a class, inline style, or id — some styling hook of its own, not just a bare structural wrapper. */
  hasOwnStyling: boolean;
  /** True if every occurrence uses a semantic tag (nav, article, button, ...). */
  hasSemanticTag: boolean;
  /** Descendant element count of a representative occurrence — a rough complexity proxy. */
  descendantElementCount: number;
  /** 0-1 rough confidence this is a real, author-intended reusable fragment rather than coincidence. */
  confidence: number;
  reasoning: string[];
}

export interface AnalysisOptions {
  /** Minimum times a shape/class signature must recur to be reported at all. */
  minOccurrences: number;
  /** How many levels deep to compare tag structure when there's no shared class name to match on. */
  shapeDepth: number;
}

export interface AnalysisReport {
  totalElements: number;
  options: AnalysisOptions;
  groups: FragmentGroup[];
}
