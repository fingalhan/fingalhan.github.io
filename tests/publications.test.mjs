import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("representative publications render as fourteen illustrated entries", () => {
  assert.equal((html.match(/class="publication-item"/g) ?? []).length, 14);
  assert.equal((html.match(/assets\/publication-research\.png/g) ?? []).length, 14);
});

test("each publication has its own local WebP cover", async () => {
  const articles = html.match(/<article class="publication-item">[\s\S]*?<\/article>/g);
  const covers = articles.map(article => {
    const source = article.match(/srcset="(assets\/papers\/[^"]+\.webp)"/);
    assert.ok(source, "Missing paper cover");
    return source[1];
  });
  assert.equal(new Set(covers).size, articles.length);
  for (const cover of covers) {
    const data = await readFile(new URL("../" + cover, import.meta.url));
    assert.equal(data.toString("ascii", 8, 12), "WEBP", cover);
  }
});

test("publication years and DOI links are present", () => {
  for (const year of ["2026", "2025", "2024", "2023"]) {
    assert.match(html, new RegExp(`<h3[^>]*>${year} 年</h3>`));
  }

  assert.equal((html.match(/https:\/\/doi\.org\//g) ?? []).length, 14);
});
