import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveInputDocuments } from "./input.js";

function withTempDir(fn: (dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), "red-twine-test-"));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("directory mode scans recursively and only picks up .html/.htm files", () => {
  withTempDir((dir) => {
    mkdirSync(join(dir, "nested"));
    writeFileSync(join(dir, "a.html"), "<div>a</div>");
    writeFileSync(join(dir, "nested", "b.htm"), "<div>b</div>");
    writeFileSync(join(dir, "notes.txt"), "not html");

    const docs = resolveInputDocuments(dir, "==========");

    assert.equal(docs.length, 2);
    assert.ok(docs.every((d) => d.source.endsWith(".html") || d.source.endsWith(".htm")));
  });
});

test("glob mode resolves a pattern and filters non-HTML matches", () => {
  withTempDir((dir) => {
    writeFileSync(join(dir, "a.html"), "<div>a</div>");
    writeFileSync(join(dir, "b.html"), "<div>b</div>");
    writeFileSync(join(dir, "c.css"), "body{}");

    const docs = resolveInputDocuments(join(dir, "*"), "==========");

    assert.equal(docs.length, 2);
  });
});

test("glob mode throws a clear error when nothing matches", () => {
  withTempDir((dir) => {
    assert.throws(() => resolveInputDocuments(join(dir, "*.html"), "=========="), /No HTML files found/);
  });
});

test("a single file with no delimiter present produces one document named after the file", () => {
  withTempDir((dir) => {
    const file = join(dir, "page.html");
    writeFileSync(file, "<div>hi</div>");

    const docs = resolveInputDocuments(file, "==========");

    assert.deepEqual(docs, [{ source: file, html: "<div>hi</div>" }]);
  });
});

test("a single file split on the delimiter produces indexed documents", () => {
  withTempDir((dir) => {
    const file = join(dir, "pages.html");
    writeFileSync(file, "<div>one</div>\n==========\n<div>two</div>");

    const docs = resolveInputDocuments(file, "==========");

    assert.equal(docs.length, 2);
    assert.equal(docs[0].source, `${file}[0]`);
    assert.equal(docs[0].html, "<div>one</div>");
    assert.equal(docs[1].source, `${file}[1]`);
    assert.equal(docs[1].html, "<div>two</div>");
  });
});

test("a custom delimiter is respected", () => {
  withTempDir((dir) => {
    const file = join(dir, "pages.html");
    writeFileSync(file, "<div>one</div>\n---\n<div>two</div>");

    const docs = resolveInputDocuments(file, "---");

    assert.equal(docs.length, 2);
  });
});
