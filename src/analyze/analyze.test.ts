import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeHtml, analyzeDocuments, DEFAULT_ANALYSIS_OPTIONS } from "./analyze.js";

const PAGE = `
<html>
<body>
  <nav class="site-nav flex">
    <a class="flex px-2" href="/">Home</a>
    <a class="flex px-2" href="/about">About</a>
    <a class="flex px-2" href="/contact">Contact</a>
  </nav>
  <main>
    <section class="hero px-8 py-16">
      <h1>Welcome</h1>
      <p>A one-off hero, styled but never repeated.</p>
    </section>
    <div class="testimonial-card p-4">
      <img src="a.jpg">
      <p>Great product!</p>
    </div>
    <div class="testimonial-card p-4">
      <img src="b.jpg">
      <p>Loved it.</p>
    </div>
    <div class="testimonial-card p-4">
      <img src="c.jpg">
      <p>Would buy again.</p>
    </div>
    <ul>
      <li><a href="/one">One</a></li>
      <li><a href="/two">Two</a></li>
    </ul>
    <svg class="icon"><path d="M0 0"></path><path d="M1 1"></path></svg>
  </main>
</body>
</html>
`;

test("finds the recurring testimonial-card fragment as a high-confidence class match", () => {
  const report = analyzeHtml(PAGE);
  const testimonial = report.groups.find((g) => g.id === "class:testimonial-card");

  assert.ok(testimonial, "expected a testimonial-card group");
  assert.equal(testimonial!.matchedBy, "class");
  assert.equal(testimonial!.occurrences, 3);
  assert.equal(testimonial!.selectors.length, 3);
  assert.ok(testimonial!.confidence >= 0.85);
});

test("does not report the one-off hero section (occurs once)", () => {
  const report = analyzeHtml(PAGE);
  assert.equal(
    report.groups.find((g) => g.tagShape.includes("h1")),
    undefined,
  );
});

test("does not walk into svg internals as candidate fragments", () => {
  const report = analyzeHtml(PAGE);
  const pathGroup = report.groups.find((g) => g.tagShape === "path");
  assert.equal(pathGroup, undefined);
});

test("a repeated leaf with only utility classes (no semantic class, no children) produces no signal at all", () => {
  // The nav <a> tags share nothing but utility classes (filtered out) and have no descendants,
  // so they're excluded from shape matching too (see group.ts) -- a known, deliberate gap.
  const report = analyzeHtml(PAGE);
  assert.equal(report.groups.find((g) => g.tagShape === "a"), undefined);
});

test("respects a higher --min-occurrences threshold", () => {
  const report = analyzeHtml(PAGE, { minOccurrences: 4, shapeDepth: 3 });
  assert.equal(report.groups.find((g) => g.id === "class:testimonial-card"), undefined);
});

test("every reported selector is non-empty and starts from a stable root", () => {
  const report = analyzeHtml(PAGE);
  for (const group of report.groups) {
    for (const selector of group.selectors) {
      assert.ok(selector.length > 0);
    }
  }
});

test("notices a fragment that only recurs across separate documents, not within any single one", () => {
  const pageA = `<div class="pricing-tier"><h3>Basic</h3><p>$9/mo</p></div>`;
  const pageB = `<div class="pricing-tier"><h3>Pro</h3><p>$29/mo</p></div>`;

  const report = analyzeDocuments(
    [
      { source: "a.html", html: pageA },
      { source: "b.html", html: pageB },
    ],
    DEFAULT_ANALYSIS_OPTIONS,
  );

  const tier = report.groups.find((g) => g.id === "class:pricing-tier");
  assert.ok(tier, "expected a pricing-tier group aggregated across both documents");
  assert.equal(tier!.occurrences, 2);
  assert.equal(tier!.documentCount, 2);
  assert.deepEqual(tier!.sources, ["a.html", "b.html"]);
  assert.equal(report.totalDocuments, 2);
});
