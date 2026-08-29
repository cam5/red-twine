import * as cheerio from "cheerio";
import type { AnalysisOptions, AnalysisReport } from "../model/types.js";
import type { InputDocument } from "../input.js";
import { collectCandidates } from "./candidates.js";
import { groupCandidates } from "./group.js";

export const DEFAULT_ANALYSIS_OPTIONS: AnalysisOptions = {
  minOccurrences: 2,
  shapeDepth: 3,
  minDocuments: 1,
};

/** Analyzes a single HTML document. A thin convenience wrapper around analyzeDocuments. */
export function analyzeHtml(html: string, options: AnalysisOptions = DEFAULT_ANALYSIS_OPTIONS): AnalysisReport {
  return analyzeDocuments([{ source: "input", html }], options);
}

/** Analyzes one or more HTML documents together, noticing fragments that recur within and across them. */
export function analyzeDocuments(documents: InputDocument[], options: AnalysisOptions = DEFAULT_ANALYSIS_OPTIONS): AnalysisReport {
  const candidates = documents.flatMap((doc) => {
    const $ = cheerio.load(doc.html);
    return collectCandidates($, options.shapeDepth, doc.source);
  });
  const groups = groupCandidates(candidates, options);

  return {
    totalElements: candidates.length,
    totalDocuments: documents.length,
    options,
    groups,
  };
}
