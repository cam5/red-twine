import { test } from "node:test";
import assert from "node:assert/strict";
import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import { descendantElementCount, isSemanticTag, selectorPath, tagShape } from "./shape.js";

test("isSemanticTag recognizes structural HTML5 tags and not generic ones", () => {
  assert.equal(isSemanticTag("nav"), true);
  assert.equal(isSemanticTag("BUTTON"), true);
  assert.equal(isSemanticTag("div"), false);
  assert.equal(isSemanticTag("span"), false);
});

test("tagShape builds a bounded recursive tag skeleton", () => {
  const $ = cheerio.load(`<div id="root"><img><div><p>Hi</p><span>x</span></div></div>`);
  const root = $("#root").get(0) as Element;

  assert.equal(tagShape($, root, 3), "div(img,div(p,span))");
  assert.equal(tagShape($, root, 1), "div(img,div)");
  assert.equal(tagShape($, root, 0), "div");
});

test("descendantElementCount counts all nested elements, not just direct children", () => {
  const $ = cheerio.load(`<div id="root"><img><div><p>Hi</p><span>x</span></div></div>`);
  const root = $("#root").get(0) as Element;

  assert.equal(descendantElementCount($, root), 4); // img, div, p, span
});

test("selectorPath stops climbing once it reaches an ancestor with an id", () => {
  const $ = cheerio.load(`<div id="root"><ul><li><a href="#">One</a></li><li><a href="#">Two</a></li></ul></div>`);
  const secondLi = $("li").eq(1).get(0) as Element;

  assert.equal(selectorPath($, secondLi), "#root > ul:nth-child(1) > li:nth-child(2)");
});

test("selectorPath falls back to nth-child all the way up when nothing has an id", () => {
  const $ = cheerio.load(`<html><body><section><p>x</p><p>y</p></section></body></html>`);
  const secondP = $("p").eq(1).get(0) as Element;

  // cheerio auto-inserts a <head> before <body>, so body is the second child, not the first.
  assert.equal(selectorPath($, secondP), "body:nth-child(2) > section:nth-child(1) > p:nth-child(2)");
});
