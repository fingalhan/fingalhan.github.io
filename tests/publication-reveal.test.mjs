import assert from "node:assert/strict";
import test from "node:test";

import reveal from "../publication-reveal.js";

const { getVisiblePublicationCount } = reveal;

test("shows five publications initially", () => {
  assert.equal(getVisiblePublicationCount(14, 0), 5);
});

test("reveals five more publications per click", () => {
  assert.equal(getVisiblePublicationCount(14, 1), 10);
  assert.equal(getVisiblePublicationCount(14, 2), 14);
});

test("never reveals more publications than exist", () => {
  assert.equal(getVisiblePublicationCount(3, 0), 3);
  assert.equal(getVisiblePublicationCount(14, 10), 14);
});
