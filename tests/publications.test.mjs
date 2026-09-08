import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("representative publications render as fourteen illustrated entries", () => {
  assert.equal((html.match(/class="publication-item"/g) ?? []).length, 14);
  assert.equal((html.match(/assets\/publication-research\.png/g) ?? []).length, 14);
});

test("publication years and DOI links are present", () => {
  for (const year of ["2026", "2025", "2024", "2023"]) {
    assert.match(html, new RegExp(`<h3[^>]*>${year} 年</h3>`));
  }

  assert.equal((html.match(/https:\/\/doi\.org\//g) ?? []).length, 14);
});
