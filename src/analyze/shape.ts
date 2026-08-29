import type { Cheerio, CheerioAPI } from "cheerio";
import type { Element } from "domhandler";

const SEMANTIC_TAGS = new Set(["nav", "header", "footer", "main", "article", "aside", "section", "button", "form", "table", "figure", "figcaption", "blockquote"]);

export function isSemanticTag(tagName: string): boolean {
  return SEMANTIC_TAGS.has(tagName.toLowerCase());
}

/** Recursive tag skeleton (e.g. "div(img,div(p,span))"), bounded so it stays component-sized instead of matching whole-page structure. */
export function tagShape($: CheerioAPI, el: Element, depth: number): string {
  const tag = el.tagName.toLowerCase();
  if (depth <= 0) return tag;
  const children = $(el)
    .children()
    .toArray() as Element[];
  if (children.length === 0) return tag;
  return `${tag}(${children.map((child) => tagShape($, child, depth - 1)).join(",")})`;
}

export function descendantElementCount($: CheerioAPI, el: Element): number {
  return $(el).find("*").length;
}

/** Best-effort CSS selector path from the document root — usable directly as e.g. windtailor's --selector. */
export function selectorPath($: CheerioAPI, el: Element): string {
  const parts: string[] = [];
  let current: Element | null = el;

  while (current) {
    const tag = current.tagName.toLowerCase();
    if (tag === "html") break;

    const $current: Cheerio<Element> = $(current);
    const id = $current.attr("id");
    if (id) {
      parts.unshift(`#${id}`);
      break;
    }

    const index = $current.index() + 1;
    parts.unshift(`${tag}:nth-child(${index})`);

    const parent: Element | undefined = $current.parent().get(0);
    current = parent && parent.type === "tag" ? parent : null;
  }

  return parts.join(" > ");
}
