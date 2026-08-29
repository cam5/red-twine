import { test } from "node:test";
import assert from "node:assert/strict";
import { isUtilityLikeClass, semanticClassTokens } from "./classNames.js";

test("recognizes common Tailwind utility prefixes", () => {
  for (const token of ["bg-blue-500", "px-4", "mt-3.5", "text-sm", "rounded-lg", "flex", "hidden"]) {
    assert.equal(isUtilityLikeClass(token), true, token);
  }
});

test("recognizes responsive/state-prefixed utilities", () => {
  assert.equal(isUtilityLikeClass("md:flex"), true);
  assert.equal(isUtilityLikeClass("hover:bg-blue-500"), true);
});

test("recognizes arbitrary-value utilities", () => {
  assert.equal(isUtilityLikeClass("top-[3px]"), true);
  assert.equal(isUtilityLikeClass("w-[calc(100%-2rem)]"), true);
});

test("does not flag hand-authored BEM-ish names as utility classes", () => {
  for (const token of ["testimonial-card", "nav__item", "btn-primary-cta", "Card"]) {
    assert.equal(isUtilityLikeClass(token), false, token);
  }
});

test("semanticClassTokens drops utility classes, sorts, and dedupes what's left", () => {
  assert.deepEqual(semanticClassTokens("flex testimonial-card px-4 testimonial-card"), ["testimonial-card"]);
});

test("semanticClassTokens returns an empty array for undefined or all-utility class attrs", () => {
  assert.deepEqual(semanticClassTokens(undefined), []);
  assert.deepEqual(semanticClassTokens("flex items-center gap-2"), []);
});
