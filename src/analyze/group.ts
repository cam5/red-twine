import type { AnalysisOptions, FragmentGroup } from "../model/types.js";
import type { Candidate } from "./candidates.js";

function average(values: number[]): number {
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}

function clamp01(n: number): number {
  const clamped = Math.max(0, Math.min(1, n));
  return Math.round(clamped * 100) / 100;
}

/** The tag shape shared by the most members — representative even when members don't all agree. */
function mostCommonTagShape(members: Candidate[]): string {
  const counts = new Map<string, number>();
  for (const m of members) {
    counts.set(m.tagShape, (counts.get(m.tagShape) ?? 0) + 1);
  }
  let best = members[0].tagShape;
  let bestCount = 0;
  for (const [shape, count] of counts) {
    if (count > bestCount) {
      best = shape;
      bestCount = count;
    }
  }
  return best;
}

/**
 * Confidence is a rough, tunable prior — the point isn't to be precise, it's to separate the
 * "obviously worth a name" cases from the ones that need a human/agent to actually look. A
 * shared author class name is much stronger evidence than tag structure alone, since utility
 * classes are filtered out before grouping (see classNames.ts) — anything left over was written
 * on purpose.
 */
function buildGroup(id: string, matchedBy: "class" | "shape", sharedClasses: string[], members: Candidate[]): FragmentGroup {
  const occurrences = members.length;
  const hasOwnStyling = members.every((m) => m.hasOwnStyling);
  const hasSemanticTag = members.every((m) => m.hasSemanticTag);
  const descendantElementCount = average(members.map((m) => m.descendantElementCount));
  const documentCount = new Set(members.map((m) => m.source)).size;
  const tagShape = mostCommonTagShape(members);
  const distinctTagShapes = new Set(members.map((m) => m.tagShape)).size;
  const reasoning: string[] = [];
  let confidence: number;

  if (matchedBy === "class") {
    confidence = 0.85;
    reasoning.push(`${occurrences} occurrences share the class "${sharedClasses.join(" ")}"`);
    if (distinctTagShapes > 1) {
      confidence -= 0.2;
      reasoning.push(`occurrences don't share one tag structure (${distinctTagShapes} distinct shapes) — likely a generic utility class applied to different kinds of elements rather than one component`);
    }
  } else {
    confidence = 0.45;
    reasoning.push(`${occurrences} occurrences share the same tag structure ("${tagShape}") but no common class name`);
    if (descendantElementCount >= 3) {
      confidence += 0.15;
      reasoning.push(`structurally rich enough that coincidence is unlikely (~${descendantElementCount} descendant elements on average)`);
    } else {
      confidence -= 0.1;
      reasoning.push("low structural complexity — could be coincidental repetition rather than an intentional component");
    }
  }

  if (hasSemanticTag) {
    confidence += 0.05;
    reasoning.push("every occurrence uses a semantic HTML tag");
  }

  if (documentCount > 1) {
    confidence += 0.1;
    reasoning.push(`recurs across ${documentCount} separate documents, not just repetition within one page`);
  }

  return {
    id,
    matchedBy,
    sharedClasses,
    tagShape,
    occurrences,
    selectors: members.map((m) => m.selector),
    sources: members.map((m) => m.source),
    documentCount,
    hasOwnStyling,
    hasSemanticTag,
    descendantElementCount,
    distinctTagShapes,
    confidence: clamp01(confidence),
    reasoning,
  };
}

/**
 * Two passes: group first by shared author class name (strong evidence — utility classes are
 * already filtered out, so anything left was named on purpose), then, only among candidates with
 * no semantic class at all, fall back to grouping by tag structure alone (weaker evidence — two
 * unrelated wrapper divs can easily share a shape by coincidence, which is why bare leaves are
 * excluded and the confidence score leans on structural complexity to compensate).
 */
export function groupCandidates(candidates: Candidate[], options: AnalysisOptions): FragmentGroup[] {
  const withClasses = candidates.filter((c) => c.semanticClasses.length > 0);
  const withoutClasses = candidates.filter((c) => c.semanticClasses.length === 0);

  const classGroups = new Map<string, Candidate[]>();
  for (const c of withClasses) {
    const key = c.semanticClasses.join(" ");
    classGroups.set(key, [...(classGroups.get(key) ?? []), c]);
  }

  const shapeGroups = new Map<string, Candidate[]>();
  for (const c of withoutClasses) {
    if (c.descendantElementCount === 0) continue; // bare leaves are never meaningful shape matches
    shapeGroups.set(c.tagShape, [...(shapeGroups.get(c.tagShape) ?? []), c]);
  }

  const groups: FragmentGroup[] = [];

  for (const [key, members] of classGroups) {
    if (members.length < options.minOccurrences) continue;
    if (new Set(members.map((m) => m.source)).size < options.minDocuments) continue;
    groups.push(buildGroup(`class:${key}`, "class", key.split(" "), members));
  }

  for (const [shape, members] of shapeGroups) {
    if (members.length < options.minOccurrences) continue;
    if (new Set(members.map((m) => m.source)).size < options.minDocuments) continue;
    groups.push(buildGroup(`shape:${shape}`, "shape", [], members));
  }

  return groups.sort((a, b) => b.confidence - a.confidence || b.occurrences - a.occurrences);
}
