#!/usr/bin/env node
import { Command } from "commander";
import { readFileSync } from "node:fs";
import { analyzeHtml, DEFAULT_ANALYSIS_OPTIONS } from "./analyze/analyze.js";

const program = new Command();

program
  .name("red-twine")
  .description(
    "Find which structural fragments in a page's HTML recur and carry their own styling — candidates for a named, reusable component instead of one-off utility classes. Prints a JSON report to stdout.",
  )
  .argument("[file]", "path to an HTML file to analyze; reads stdin if omitted")
  .option("--min-occurrences <n>", "minimum recurrence count to report a fragment group", (v) => parseInt(v, 10), DEFAULT_ANALYSIS_OPTIONS.minOccurrences)
  .option(
    "--shape-depth <n>",
    "how many levels deep to compare tag structure when there's no shared class name to match on",
    (v) => parseInt(v, 10),
    DEFAULT_ANALYSIS_OPTIONS.shapeDepth,
  )
  .action((file: string | undefined, opts) => {
    const html = readFileSync(file ?? 0, "utf8");
    const report = analyzeHtml(html, { minOccurrences: opts.minOccurrences, shapeDepth: opts.shapeDepth });
    console.log(JSON.stringify(report, null, 2));
  });

program.parse();
