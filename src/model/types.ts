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
  /** Structural tag skeleton of the most common occurrence, e.g. "div(img,div(p,span))" — for class matches, occurrences aren't guaranteed to share one shape (see distinctTagShapes). */
  tagShape: string;
  occurrences: number;
  /** Best-effort CSS selector for each occurrence, usable directly as e.g. windtailor's --selector. */
  selectors: string[];
  /** Source document each occurrence came from (file path, or e.g. "stdin[0]"), index-aligned with selectors. */
  sources: string[];
  /** Number of distinct source documents this fragment appears in — recurring across separate pages is stronger evidence than repeating within one. */
  documentCount: number;
  /** True if every occurrence carries a class, inline style, or id — some styling hook of its own, not just a bare structural wrapper. */
  hasOwnStyling: boolean;
  /** True if every occurrence uses a semantic tag (nav, article, button, ...). */
  hasSemanticTag: boolean;
  /** Descendant element count of a representative occurrence — a rough complexity proxy. */
  descendantElementCount: number;
  /** Number of distinct tag shapes among occurrences. 1 means every occurrence shares one structure; >1 for a class match means the shared class name is applied to structurally different elements (e.g. a generic utility class), which weakens the case for a single reusable component. */
  distinctTagShapes: number;
  /** 0-1 rough confidence this is a real, author-intended reusable fragment rather than coincidence. */
  confidence: number;
  reasoning: string[];
}

export interface AnalysisOptions {
  /** Minimum times a shape/class signature must recur to be reported at all. */
  minOccurrences: number;
  /** How many levels deep to compare tag structure when there's no shared class name to match on. */
  shapeDepth: number;
  /** Minimum number of distinct source documents a fragment must appear in to be reported at all. */
  minDocuments: number;
}

export interface AnalysisReport {
  totalElements: number;
  /** Number of distinct source documents analyzed. */
  totalDocuments: number;
  options: AnalysisOptions;
  groups: FragmentGroup[];
}
