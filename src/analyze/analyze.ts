import * as cheerio from "cheerio";
import type { AnalysisOptions, AnalysisReport } from "../model/types.js";
import { collectCandidates } from "./candidates.js";
import { groupCandidates } from "./group.js";

export const DEFAULT_ANALYSIS_OPTIONS: AnalysisOptions = {
  minOccurrences: 2,
  shapeDepth: 3,
};

export function analyzeHtml(html: string, options: AnalysisOptions = DEFAULT_ANALYSIS_OPTIONS): AnalysisReport {
  const $ = cheerio.load(html);
  const candidates = collectCandidates($, options.shapeDepth);
  const groups = groupCandidates(candidates, options);

  return {
    totalElements: candidates.length,
    options,
    groups,
  };
}
