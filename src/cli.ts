#!/usr/bin/env node
import { Command } from "commander";
import { analyzeDocuments, DEFAULT_ANALYSIS_OPTIONS } from "./analyze/analyze.js";
import { resolveInputDocuments } from "./input.js";

const DEFAULT_DELIMITER = "=".repeat(10);

const program = new Command();

program
  .name("red-twine")
  .description(
    "Find which structural fragments recur across a page's (or a set of pages') HTML and carry their own styling — candidates for a named, reusable component instead of one-off utility classes. Prints a JSON report to stdout.",
  )
  .argument("[input]", "a file, a directory (scanned recursively for HTML files), or a glob pattern; reads stdin if omitted")
  .option("--min-occurrences <n>", "minimum recurrence count to report a fragment group", (v) => parseInt(v, 10), DEFAULT_ANALYSIS_OPTIONS.minOccurrences)
  .option(
    "--shape-depth <n>",
    "how many levels deep to compare tag structure when there's no shared class name to match on",
    (v) => parseInt(v, 10),
    DEFAULT_ANALYSIS_OPTIONS.shapeDepth,
  )
  .option("--min-documents <n>", "minimum number of distinct source documents a fragment must appear in to be reported", (v) => parseInt(v, 10), DEFAULT_ANALYSIS_OPTIONS.minDocuments)
  .option("--delimiter <string>", "delimiter separating multiple documents within a single file or stdin", DEFAULT_DELIMITER)
  .action((input: string | undefined, opts) => {
    const documents = resolveInputDocuments(input, opts.delimiter);
    const report = analyzeDocuments(documents, {
      minOccurrences: opts.minOccurrences,
      shapeDepth: opts.shapeDepth,
      minDocuments: opts.minDocuments,
    });
    console.log(JSON.stringify(report, null, 2));
  });

program.parse();
