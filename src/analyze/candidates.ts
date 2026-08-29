import type { CheerioAPI } from "cheerio";
import type { Element } from "domhandler";
import { semanticClassTokens } from "./classNames.js";
import { descendantElementCount, isSemanticTag, selectorPath, tagShape } from "./shape.js";

export interface Candidate {
  selector: string;
  /** Source document this candidate came from (file path, or e.g. "stdin[0]"). */
  source: string;
  tag: string;
  semanticClasses: string[];
  tagShape: string;
  descendantElementCount: number;
  hasOwnStyling: boolean;
  hasSemanticTag: boolean;
}

/** Non-content subtrees whose internal markup (svg paths, script/style bodies) is noise, not candidate fragments. */
const EXCLUDED_SUBTREE_ROOTS = "svg, script, style, noscript, template";

export function collectCandidates($: CheerioAPI, shapeDepth: number, source: string): Candidate[] {
  const excluded = new Set<Element>();
  $(EXCLUDED_SUBTREE_ROOTS).each((_, node) => {
    const el = node as Element;
    excluded.add(el);
    $(el)
      .find("*")
      .each((_, descendant) => {
        excluded.add(descendant as Element);
      });
  });

  const candidates: Candidate[] = [];

  $("*").each((_, node) => {
    const el = node as Element;
    if (el.type !== "tag") return;
    const tag = el.tagName.toLowerCase();
    if (tag === "html" || tag === "head" || tag === "body") return;
    if (excluded.has(el)) return;

    const $el = $(el);
    candidates.push({
      selector: selectorPath($, el),
      source,
      tag,
      semanticClasses: semanticClassTokens($el.attr("class")),
      tagShape: tagShape($, el, shapeDepth),
      descendantElementCount: descendantElementCount($, el),
      hasOwnStyling: Boolean($el.attr("class") || $el.attr("style") || $el.attr("id")),
      hasSemanticTag: isSemanticTag(tag),
    });
  });

  return candidates;
}
