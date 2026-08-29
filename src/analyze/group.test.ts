import { test } from "node:test";
import assert from "node:assert/strict";
import { groupCandidates } from "./group.js";
import type { Candidate } from "./candidates.js";
import type { AnalysisOptions } from "../model/types.js";

const OPTIONS: AnalysisOptions = { minOccurrences: 2, shapeDepth: 3, minDocuments: 1 };

function candidate(overrides: Partial<Candidate>): Candidate {
  return {
    selector: "div:nth-child(1)",
    source: "doc",
    tag: "div",
    semanticClasses: [],
    tagShape: "div",
    descendantElementCount: 0,
    hasOwnStyling: false,
    hasSemanticTag: false,
    ...overrides,
  };
}

test("groups candidates that share a semantic class name, with high confidence", () => {
  const members = [1, 2, 3].map((n) =>
    candidate({ selector: `div:nth-child(${n})`, semanticClasses: ["testimonial-card"], tagShape: "div(img,p)", descendantElementCount: 2, hasOwnStyling: true }),
  );

  const groups = groupCandidates(members, OPTIONS);

  assert.equal(groups.length, 1);
  assert.equal(groups[0].matchedBy, "class");
  assert.equal(groups[0].occurrences, 3);
  assert.deepEqual(groups[0].sharedClasses, ["testimonial-card"]);
  assert.ok(groups[0].confidence >= 0.85, `expected high confidence, got ${groups[0].confidence}`);
});

test("falls back to tag-shape grouping only among candidates with no semantic class, at lower confidence", () => {
  const members = [1, 2].map((n) => candidate({ selector: `li:nth-child(${n})`, tag: "li", tagShape: "li(a)", descendantElementCount: 1 }));

  const groups = groupCandidates(members, OPTIONS);

  assert.equal(groups.length, 1);
  assert.equal(groups[0].matchedBy, "shape");
  const classConfidence = 0.85;
  assert.ok(groups[0].confidence < classConfidence, `expected shape-match confidence below a class-match, got ${groups[0].confidence}`);
});

test("does not report a group below the minimum occurrence threshold", () => {
  const members = [candidate({ semanticClasses: ["one-off-banner"] })];

  assert.deepEqual(groupCandidates(members, OPTIONS), []);
});

test("excludes bare leaf elements (no descendants) from shape-only matching", () => {
  const members = [1, 2, 3].map((n) => candidate({ selector: `span:nth-child(${n})`, tag: "span", tagShape: "span", descendantElementCount: 0 }));

  assert.deepEqual(groupCandidates(members, OPTIONS), []);
});

test("a class-matched group's confidence never falls below a shape-matched group's, all else equal", () => {
  const classGroup = groupCandidates(
    [1, 2].map((n) => candidate({ selector: `div:nth-child(${n})`, semanticClasses: ["card"], tagShape: "div(p)", descendantElementCount: 1 })),
    OPTIONS,
  )[0];
  const shapeGroup = groupCandidates(
    [1, 2].map((n) => candidate({ selector: `div:nth-child(${n})`, tagShape: "div(p)", descendantElementCount: 1 })),
    OPTIONS,
  )[0];

  assert.ok(classGroup.confidence > shapeGroup.confidence);
});

test("sorts groups by confidence, highest first", () => {
  const strong = [1, 2].map((n) => candidate({ selector: `div:nth-child(${n})`, semanticClasses: ["card"], tagShape: "div(p)", descendantElementCount: 3, hasSemanticTag: true }));
  const weak = [1, 2].map((n) => candidate({ selector: `li:nth-child(${n})`, tag: "li", tagShape: "li", descendantElementCount: 1 }));

  const groups = groupCandidates([...weak, ...strong], OPTIONS);

  assert.equal(groups[0].matchedBy, "class");
});

test("documentCount reflects the number of distinct sources, not raw occurrence count", () => {
  const members = ["a.html", "a.html", "b.html"].map((source, i) => candidate({ selector: `div:nth-child(${i})`, source, semanticClasses: ["card"] }));

  const groups = groupCandidates(members, OPTIONS);

  assert.equal(groups[0].occurrences, 3);
  assert.equal(groups[0].documentCount, 2);
  assert.deepEqual(groups[0].sources, ["a.html", "a.html", "b.html"]);
});

test("a fragment recurring across separate documents gets a confidence bonus over the same count within one document", () => {
  const acrossDocs = ["a.html", "b.html"].map((source, i) => candidate({ selector: `div:nth-child(${i})`, source, semanticClasses: ["card"] }));
  const withinOneDoc = [1, 2].map((n) => candidate({ selector: `div:nth-child(${n})`, semanticClasses: ["card"] }));

  const acrossGroup = groupCandidates(acrossDocs, OPTIONS)[0];
  const withinGroup = groupCandidates(withinOneDoc, OPTIONS)[0];

  assert.ok(acrossGroup.confidence > withinGroup.confidence);
});

test("--min-documents filters out fragments that don't recur across enough distinct sources", () => {
  const members = [1, 2, 3].map((n) => candidate({ selector: `div:nth-child(${n})`, semanticClasses: ["card"] }));

  const groups = groupCandidates(members, { ...OPTIONS, minDocuments: 2 });

  assert.deepEqual(groups, []);
});

test("distinctTagShapes is 1 and tagShape is accurate when a class-matched group's occurrences all share one structure", () => {
  const members = [1, 2, 3].map((n) => candidate({ selector: `div:nth-child(${n})`, semanticClasses: ["card"], tagShape: "div(img,p)" }));

  const groups = groupCandidates(members, OPTIONS);

  assert.equal(groups[0].distinctTagShapes, 1);
  assert.equal(groups[0].tagShape, "div(img,p)");
});

test("a class shared by structurally different elements (e.g. a generic utility class) is reported with the correct tagShape mix and a confidence penalty", () => {
  // Mirrors a real bug: class="h4" applied to both <h3 class="h4"> and <p class="h4"> elements.
  const members = [
    candidate({ selector: "h3:nth-child(1)", tag: "h3", semanticClasses: ["h4"], tagShape: "h3" }),
    candidate({ selector: "h3:nth-child(2)", tag: "h3", semanticClasses: ["h4"], tagShape: "h3" }),
    candidate({ selector: "p:nth-child(3)", tag: "p", semanticClasses: ["h4"], tagShape: "p" }),
  ];
  const consistent = [1, 2, 3].map((n) => candidate({ selector: `div:nth-child(${n})`, semanticClasses: ["card"], tagShape: "div(img,p)" }));

  const groups = groupCandidates(members, OPTIONS);
  const consistentGroups = groupCandidates(consistent, OPTIONS);

  assert.equal(groups[0].distinctTagShapes, 2);
  assert.equal(groups[0].tagShape, "h3", "should report the most common shape, not just the first member's");
  assert.ok(groups[0].confidence < consistentGroups[0].confidence, "an inconsistent class match should score below a consistent one");
  assert.ok(groups[0].reasoning.some((r) => r.includes("distinct shapes")));
});
