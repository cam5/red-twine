# red-twine

red-twine reads a page's raw HTML and finds which structural fragments repeat and carry their own styling. It answers one narrow question: **which parts of this markup look like a named, reusable component to whoever wrote it — as opposed to a one-off arrangement of utility classes?**

## Scope, on purpose

red-twine never opens a browser and never looks at computed styles. It only sees markup. That's deliberate — it's a companion to [windtailor](https://github.com/cam5/windtailor), not a replacement for it:

- **red-twine** answers *"does this shape recur, and does it look intentional?"* — cheap, no browser, works on any HTML from anywhere (`curl`, a saved file, a static export).
- **[windtailor](https://github.com/cam5/windtailor)** answers *"what are this one node's real rendered styles?"* — needs a live browser, tells you nothing about repetition across the page.

Deciding what a fragment is actually *worth* (name it as a real component vs. leave it as inline utility classes) usually wants both signals together — recurrence from red-twine, style complexity from windtailor — which is a job for whatever's orchestrating the two (a human, or an agent), not for either tool alone.

## How it decides

For every element in the document (except inside `<svg>`, `<script>`, `<style>`):

1. Split its `class` attribute into "semantic" tokens (hand-authored names like `testimonial-card`) vs. "utility" tokens (Tailwind-style atomic classes like `px-4`, `bg-blue-500`), using a best-effort filter. Utility tokens are dropped — they're assembled fresh per element by design and don't indicate reuse.
2. Group elements that share the same *set* of semantic tokens — that's strong evidence of an author-intended, reusable fragment.
3. Among elements with **no** semantic class at all, fall back to grouping by tag structure alone (`div(img,p)`) — weaker evidence, since two unrelated wrapper `<div>`s can coincidentally share a shape. Confidence leans on structural complexity to compensate, and bare leaf elements (no children) are excluded from this pass entirely.
4. Report only groups that recur at least `--min-occurrences` times (default 2), each with a confidence score, the reasoning behind it, and a best-effort CSS selector per occurrence.

Confidence is a rough, tunable prior, not a verdict — the point is separating "obviously worth a name" from "needs a second look," not producing a single automatic threshold.

## Install

```sh
npm install
npm run build
```

## Use

```sh
red-twine page.html
curl -s https://example.com | red-twine
```

- `[file]` — path to an HTML file. Reads stdin if omitted, so it composes in a pipeline.
- `--min-occurrences <n>` — minimum recurrence count to report a group (default 2).
- `--shape-depth <n>` — how many tag levels deep to compare when there's no shared class name to match on (default 3).

Prints a JSON report to stdout:

```json
{
  "totalElements": 340,
  "options": { "minOccurrences": 2, "shapeDepth": 3 },
  "groups": [
    {
      "id": "class:testimonial-card",
      "matchedBy": "class",
      "sharedClasses": ["testimonial-card"],
      "tagShape": "div(img,p)",
      "occurrences": 3,
      "selectors": ["#main > div:nth-child(4)", "#main > div:nth-child(5)", "#main > div:nth-child(6)"],
      "hasOwnStyling": true,
      "hasSemanticTag": false,
      "descendantElementCount": 2,
      "confidence": 0.9,
      "reasoning": ["3 occurrences share the class \"testimonial-card\""]
    }
  ]
}
```

Each `selectors` entry is usable directly as e.g. windtailor's `--selector` — run windtailor once per group (not once per occurrence) to capture that fragment's real styles.
