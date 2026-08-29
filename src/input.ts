import { existsSync, readFileSync, statSync } from "node:fs";
import { extname } from "node:path";
import fg from "fast-glob";

export interface InputDocument {
  /** File path this document came from, or e.g. "stdin" / "stdin[0]" for piped/delimited input. */
  source: string;
  html: string;
}

const HTML_EXTENSIONS = new Set([".html", ".htm"]);

/** Splits raw text on a literal delimiter, trimming and dropping empty chunks. */
function splitByDelimiter(text: string, delimiter: string): string[] {
  return text
    .split(delimiter)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0);
}

/** A single blob of text (a file's contents, or stdin) may hold one document or several delimiter-separated ones. */
function documentsFromText(baseSource: string, text: string, delimiter: string): InputDocument[] {
  const chunks = splitByDelimiter(text, delimiter);
  if (chunks.length <= 1) {
    return [{ source: baseSource, html: chunks[0] ?? text }];
  }
  return chunks.map((html, i) => ({ source: `${baseSource}[${i}]`, html }));
}

function readFiles(paths: string[]): InputDocument[] {
  return paths.map((path) => ({ source: path, html: readFileSync(path, "utf8") }));
}

/**
 * Resolves the CLI's positional input argument (plus stdin, when omitted) into one or more
 * documents to analyze. `input` may be a directory (scanned recursively for HTML files), a glob
 * pattern (resolved and filtered to HTML files), or a single file — in which case, like stdin, its
 * contents are split on `delimiter` since one file can hold several delimiter-separated pages.
 */
export function resolveInputDocuments(input: string | undefined, delimiter: string): InputDocument[] {
  if (input === undefined) {
    const stdin = readFileSync(0, "utf8");
    return documentsFromText("stdin", stdin, delimiter);
  }

  if (existsSync(input) && statSync(input).isDirectory()) {
    const files = fg.sync(`${input}/**/*.{html,htm}`, { onlyFiles: true, caseSensitiveMatch: false }).sort();
    return readFiles(files);
  }

  if (existsSync(input) && statSync(input).isFile()) {
    return documentsFromText(input, readFileSync(input, "utf8"), delimiter);
  }

  const matches = fg.sync(input, { onlyFiles: true }).filter((path) => HTML_EXTENSIONS.has(extname(path).toLowerCase()));
  if (matches.length === 0) {
    throw new Error(`No HTML files found for "${input}"`);
  }
  return readFiles(matches.sort());
}
