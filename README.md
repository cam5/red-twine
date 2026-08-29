# red-twine

red-twine reads raw HTML. HTML is the code that gives a document its structure. red-twine can read one document, or many documents together.

red-twine looks for structural fragments in the HTML. A structural fragment is a repeated piece of markup, such as a card or a button block. red-twine looks for fragments that repeat and that carry their own styling.

red-twine answers one question. Did the person who wrote this markup mean it as a named, reusable component? Or is it just a one-off group of utility classes? A utility class is a small, single-purpose CSS class, such as `px-4` or `bg-blue-500`. Developers often combine several utility classes on one element instead of giving that element a name.

## Scope, on purpose

red-twine never opens a browser. red-twine never looks at computed styles. A computed style is the final, rendered look of an element, after the browser applies all CSS rules to it. red-twine only reads markup — the raw HTML tags and attributes.

This narrow scope is deliberate. red-twine is a companion tool to [windtailor](https://github.com/cam5/windtailor). windtailor is a separate tool. Together, the two tools answer two different questions:

- **red-twine** answers this question: does this shape repeat, and does it look intentional? red-twine is cheap to run. It needs no browser. It works on HTML from any source — a `curl` command, a saved file, or a static export of a website.
- **[windtailor](https://github.com/cam5/windtailor)** answers this question: what are the real, rendered styles of this one element? windtailor needs a live browser. windtailor does not tell you whether a shape repeats across a document.

To decide if a fragment is worth naming as a real component, you need both signals together: the recurrence signal from red-twine, and the style-complexity signal from windtailor. A human, or an agent, must combine these two signals. Neither tool makes this decision alone.

## How it decides

red-twine checks every element in a document. red-twine skips elements inside `<svg>`, `<script>`, and `<style>` tags. For every other element, red-twine follows four steps.

1. red-twine splits the element's `class` attribute into two groups of tokens. A token is one class name. The first group holds semantic tokens — hand-written names such as `testimonial-card`. The second group holds utility tokens — small, single-purpose classes such as `px-4` or `bg-blue-500`. red-twine uses a best-effort filter to sort tokens into these two groups, then drops the utility tokens. Utility tokens do not show reuse, because developers assemble them fresh on each element by design.
2. red-twine groups elements that share the same set of semantic tokens. This is strong evidence of an author-intended, reusable fragment. red-twine groups elements across every document in the analysis, not only within one document. For example, a fragment might appear once on each of five separate documents. red-twine still treats this as one shared component, because five separate uses show a real pattern.
3. Among elements with **no** semantic class at all, red-twine falls back to grouping by tag structure alone, such as `div(img,p)`. This is weaker evidence, because two unrelated wrapper `<div>` elements can share the same shape by coincidence. To balance this weaker evidence, red-twine gives more confidence to structurally complex shapes. red-twine also excludes bare leaf elements from this step. A bare leaf element is an element with no children.
   A shared class name does not always mean a shared structure. Some semantic class names are generic, hand-written utility classes, such as a typography class applied to both a heading and a paragraph. When red-twine finds several different tag structures under one shared class, it lowers the confidence score for that group, since a real reusable component usually has one consistent structure.
4. red-twine reports a group only when it meets two conditions: the group must recur at least `--min-occurrences` times (default: 2), and the group must appear across at least `--min-documents` separate documents (default: 1). For each reported group, red-twine gives a confidence score, the reasoning behind that score, and a best-effort CSS selector for each occurrence. A CSS selector is a short piece of code that points to one element in a document.

A confidence score is a rough, tunable estimate, not a final verdict. The score helps you separate fragments that clearly deserve a name from fragments that need a second look. When a fragment recurs across separate documents, and not only within one document, red-twine treats this as extra evidence. This extra evidence raises the confidence score.

## Install

Run these two commands in your project folder.

```sh
npm install
npm run build
```

## Use

Run red-twine from the command line. Here are some examples.

```sh
red-twine page.html
curl -s https://example.com | red-twine

# a whole set of pages at once
red-twine ./exported-site
red-twine "pages/**/*.html"

# multiple pages in one blob, separated by a delimiter (default: ten "=")
cat page-a.html page-b.html | red-twine --delimiter "=========="
```

The `[input]` argument accepts three kinds of values.

- A **file**. red-twine analyzes the file as one document. If you give no `[input]` argument, red-twine reads from stdin instead. Stdin is the standard input stream, so this lets you pipe HTML into red-twine from another command.
- A **directory**. red-twine scans the directory, and every subfolder inside it, for files ending in `.html` or `.htm`. red-twine analyzes each matching file as its own document.
- A **glob pattern**. A glob pattern is a filename pattern that uses wildcards, such as `pages/**/*.html`. red-twine treats the `[input]` value as a glob pattern when that value is not an existing file or directory. red-twine resolves the pattern, then keeps only the `.html` and `.htm` matches.

A single file, or stdin, can also hold several documents joined together. Separate each document with the `--delimiter` value. This lets you pipe a batch of documents into red-twine without saving each one to disk first.

### Options

- `--min-occurrences <n>` — the minimum number of times a group must recur before red-twine reports it (default: 2).
- `--shape-depth <n>` — how many tag levels deep red-twine compares, when no shared class name exists to match on (default: 3).
- `--min-documents <n>` — the minimum number of separate documents a fragment must appear in before red-twine reports it (default: 1).
- `--delimiter <string>` — the separator between joined documents in a single file or in stdin (default: `==========`).

### Output

red-twine prints a JSON report to stdout.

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
      "distinctTagShapes": 1,
      "confidence": 0.95,
      "reasoning": [
        "3 occurrences share the class \"testimonial-card\"",
        "recurs across 3 separate documents, not just repetition within one page"
      ]
    }
  ]
}
```

The report has these top-level fields.

- `totalElements` — the total number of elements red-twine checked.
- `totalDocuments` — the total number of documents red-twine analyzed.
- `options` — the option values red-twine used for this run.
- `groups` — the list of reported fragments.

Each entry in `groups` describes one fragment, and has these fields.

- `id` — a short label for the group.
- `matchedBy` — how red-twine matched the group: by shared classes, or by shape.
- `sharedClasses` — the semantic class names shared by every occurrence, when red-twine matched by class.
- `tagShape` — the tag structure shared by every occurrence, such as `div(img,p)`.
- `occurrences` — the number of times the fragment appears.
- `selectors` — one CSS selector for each occurrence.
- `sources` — the document that each occurrence came from.
- `documentCount` — the number of separate documents the fragment appears in.
- `hasOwnStyling` — whether the fragment carries its own styling.
- `hasSemanticTag` — whether the fragment uses a semantic HTML tag.
- `descendantElementCount` — the number of elements nested inside the fragment, at any depth, not only its direct children.
- `distinctTagShapes` — the number of different tag structures found among the occurrences. A value of 1 means every occurrence has the same structure. A value above 1, for a class match, is a warning sign: it usually means the shared class is a generic utility class, not one true component.
- `confidence` — the confidence score for this group.
- `reasoning` — a plain-language explanation of the score.

The `selectors` list and the `sources` list are index-aligned. This means the selector at position 1 and the source at position 1 describe the same occurrence, and the same is true at every other position.

You can use each `selectors` entry directly — for example, pass it to windtailor's `--selector` option. Run windtailor once per group, not once per occurrence, to capture that fragment's real styles.

Each entry in `sources` names the document that one occurrence came from. This is usually a file path. When the input came from stdin and used the delimiter, the entry is `stdin` for a single document, or `stdin[0]`, `stdin[1]`, and so on, for multiple documents.
