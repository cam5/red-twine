# red-twine

red-twine reads raw HTML — one page, or a whole set of them — and finds which structural fragments repeat and carry their own styling. It answers one narrow question: **which parts of this markup look like a named, reusable component to whoever wrote it — as opposed to a one-off arrangement of utility classes?**

## Scope, on purpose

red-twine never opens a browser and never looks at computed styles. It only sees markup. That's deliberate — it's a companion to [windtailor](https://github.com/cam5/windtailor), not a replacement for it:

- **red-twine** answers *"does this shape recur, and does it look intentional?"* — cheap, no browser, works on any HTML from anywhere (`curl`, a saved file, a static export).
- **[windtailor](https://github.com/cam5/windtailor)** answers *"what are this one node's real rendered styles?"* — needs a live browser, tells you nothing about repetition across the page.

Deciding what a fragment is actually *worth* (name it as a real component vs. leave it as inline utility classes) usually wants both signals together — recurrence from red-twine, style complexity from windtailor — which is a job for whatever's orchestrating the two (a human, or an agent), not for either tool alone.

## How it decides

For every element in a document (except inside `<svg>`, `<script>`, `<style>`):

1. Split its `class` attribute into "semantic" tokens (hand-authored names like `testimonial-card`) vs. "utility" tokens (Tailwind-style atomic classes like `px-4`, `bg-blue-500`), using a best-effort filter. Utility tokens are dropped — they're assembled fresh per element by design and don't indicate reuse.
2. Group elements that share the same *set* of semantic tokens — that's strong evidence of an author-intended, reusable fragment. This grouping happens across every document being analyzed together, not just within one — a fragment that appears once each on five separate pages is exactly the kind of shared component this is meant to surface.
3. Among elements with **no** semantic class at all, fall back to grouping by tag structure alone (`div(img,p)`) — weaker evidence, since two unrelated wrapper `<div>`s can coincidentally share a shape. Confidence leans on structural complexity to compensate, and bare leaf elements (no children) are excluded from this pass entirely.
4. Report only groups that recur at least `--min-occurrences` times (default 2) across at least `--min-documents` distinct documents (default 1), each with a confidence score, the reasoning behind it, and a best-effort CSS selector per occurrence.

Confidence is a rough, tunable prior, not a verdict — the point is separating "obviously worth a name" from "needs a second look," not producing a single automatic threshold. Recurring across separate documents (rather than just within one page) is treated as extra evidence and nudges confidence up.

## Install

```sh
npm install
npm run build
```

## Use

```sh
red-twine page.html
curl -s https://example.com | red-twine

# a whole set of pages at once
red-twine ./exported-site
red-twine "pages/**/*.html"

# multiple pages in one blob, separated by a delimiter (default: ten "=")
cat page-a.html page-b.html | red-twine --delimiter "=========="
```

`[input]` can be:

- a **file** — analyzed on its own (reads stdin if omitted, so it composes in a pipeline)
- a **directory** — scanned recursively for `.html`/`.htm` files, each analyzed as its own document
- a **glob pattern** (anything that isn't an existing file or directory) — resolved, then filtered down to `.html`/`.htm` matches

A single file's contents, or stdin, may also hold several documents concatenated together, separated by `--delimiter` — useful for piping a batch of pages through without writing them to disk first.

Other options:

- `--min-occurrences <n>` — minimum recurrence count to report a group (default 2).
- `--shape-depth <n>` — how many tag levels deep to compare when there's no shared class name to match on (default 3).
- `--min-documents <n>` — minimum number of distinct source documents a fragment must appear in to be reported (default 1).
- `--delimiter <string>` — separator between concatenated documents in a single file or stdin (default `==========`).

Prints a JSON report to stdout:

```json
{
  "totalElements": 340,
  "totalDocuments": 3,
  "options": { "minOccurrences": 2, "shapeDepth": 3, "minDocuments": 1 },
  "groups": [
    {
      "id": "class:testimonial-card",
      "matchedBy": "class",
      "sharedClasses": ["testimonial-card"],
      "tagShape": "div(img,p)",
      "occurrences": 3,
      "selectors": ["#main > div:nth-child(4)", "#main > div:nth-child(5)", "#main > div:nth-child(6)"],
      "sources": ["pages/a.html", "pages/b.html", "pages/c.html"],
      "documentCount": 3,
      "hasOwnStyling": true,
      "hasSemanticTag": false,
      "descendantElementCount": 2,
      "confidence": 0.95,
      "reasoning": [
        "3 occurrences share the class \"testimonial-card\"",
        "recurs across 3 separate documents, not just repetition within one page"
      ]
    }
  ]
}
```

Each `selectors` entry is usable directly as e.g. windtailor's `--selector` — run windtailor once per group (not once per occurrence) to capture that fragment's real styles. `sources` is index-aligned with `selectors`, naming which document each occurrence came from (a file path, or `stdin`/`stdin[0]`, `stdin[1]`, ... when the input was split on the delimiter).
