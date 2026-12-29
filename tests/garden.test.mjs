import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import seasons from "../garden.js";
import publications from "../publications.js";

const page = await readFile(new URL("../index.html", import.meta.url), "utf8");
const groups = [...page.matchAll(/<section class="publication-year" aria-labelledby="([^"]+)">([\s\S]+?)<\/section>/g)];
const years = groups.map(([,id]) => publications.groupYear({
  id: "",
  getAttribute(key) { assert.equal(key, "aria-labelledby"); return id; },
}));
const papers = groups.flatMap(([,id,group],i) =>
  [...group.matchAll(/data-topics="([^"]+)"/g)].map(([,topics]) =>
    ({year:years[i],topics:topics.split(" ")})));
const count = (topic,year) => publications.matchingIndices(papers,topic,year).length;

test("automatic seasons follow the calendar and manual settings take priority", () => {
  const all = Array.from({length:12}, (_,i) => seasons.resolveSeason("auto",i+1));
  assert.deepEqual(all, ["winter","winter","spring","spring","spring","summer","summer","summer","autumn","autumn","autumn","winter"]);
  assert.equal(seasons.resolveSeason("spring",12),"spring");
  assert.equal(seasons.resolveSeason("bogus",12),"winter");
});

test("day and night use the system appearance until a valid choice is stored", () => {
  assert.equal(seasons.resolveTheme(null, true), "night");
  assert.equal(seasons.resolveTheme(undefined, false), "day");
  assert.equal(seasons.resolveTheme("unknown", false), "day");
  assert.equal(seasons.resolveTheme("day", true), "day");
  assert.equal(seasons.resolveTheme("night", false), "night");
});

const gardenScript = await readFile(new URL("../garden.js", import.meta.url), "utf8");
function loadGarden(storage, dark = false) {
  const events = { addEventListener(type, callback) { this[type] = callback; } };
  const toggle = { ...events, setAttribute(key, value) { this[key] = value; } };
  const select = { ...events, options: [{}], parentElement: {} };
  const system = { ...events, matches: dark };
  const meta = {};
  const data = {};
  let ready = false;
  const document = {
    ...events,
    documentElement: { dataset: data },
    getElementById(id) { return ready ? (id === "season" ? select : {}) : null; },
    querySelector(selector) {
      if (selector === ".theme-switch") return toggle;
      if (selector.startsWith("meta")) return meta;
      return { setAttribute() {} };
    },
  };
  runInNewContext(gardenScript, { document, localStorage: storage, matchMedia: () => system });
  const initialTheme = data.theme;
  ready = true;
  document.DOMContentLoaded();
  return { toggle, select, system, data, meta, initialTheme };
}

test("theme and season persist independently and are applied before the controls load", () => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  const { toggle, select, system, data, meta } = loadGarden(storage);
  system.matches = true;
  system.change();
  assert.equal(toggle["aria-checked"], "true");
  toggle.click();
  assert.equal(data.theme, "day");
  system.matches = false;
  system.change();
  toggle.click();
  const nightColor = meta.content;
  for (const value of ["spring", "summer", "autumn", "winter"]) {
    select.change({ target: { value } });
    assert.equal(data.season, value);
    assert.equal(data.theme, "night");
    assert.equal(meta.content, nightColor);
  }
  const restored = loadGarden(storage);
  assert.equal(restored.initialTheme, "night");
  assert.equal(restored.data.season, "winter");
  restored.toggle.click();
  assert.equal(restored.toggle["aria-checked"], "false");
  assert.equal(restored.data.season, "winter");
  assert.notEqual(restored.meta.content, nightColor);
  assert.equal(loadGarden(storage, true).initialTheme, "day");
});

test("blocking browser storage still allows a theme change for the current visit", () => {
  const blocked = () => { throw new Error("Storage disabled"); };
  const { toggle, data, system } = loadGarden({ getItem: blocked, setItem: blocked });
  toggle.click();
  system.change();
  assert.equal(data.theme, "night");
  assert.equal(toggle["aria-checked"], "true");
});

test("all seasonal artwork and footer images are local WebP files", async () => {
  for (const name of ["summer","autumn","winter","campus"]) {
    const data = await readFile(new URL("../assets/garden/"+name+".webp", import.meta.url));
    assert.equal(data.toString("ascii",8,12),"WEBP");
    assert.ok(data.byteLength < 250000);
  }
});

test("year keys come from the labelled headings, not the section IDs", () => {
  assert.deepEqual(years,["2026","2025","2024","2023"]);
  assert.deepEqual(years.map(year => count("",year)),[3,1,4,6]);
});

test("topic and year filters intersect, with no unrelated fallback papers", () => {
  assert.equal(count(),14);
  assert.equal(count("change"),1);
  assert.equal(count("change","2026"),1);
  assert.equal(count("change","2025"),0);
  assert.equal(count("incremental"),0);
  assert.equal(count("watermark"),4);
  assert.equal(count("watermark","2024"),2);
  assert.equal(count("multi","2023"),2);
  assert.equal(count("pose"),1);
  const keys = new Set([...page.matchAll(/data-topic="([^"]+)"/g)].map(m=>m[1]));
  assert.equal(keys.size,8);
  assert.ok(papers.every(p => p.topics.every(key => keys.has(key))));
});

test("each publication keeps its source DOI and highlights the professor", () => {
  assert.equal((page.match(/<strong>(Wang H|王晗)<\/strong>/g) ?? []).length,14);
  const links = [...page.matchAll(/href="https:\/\/doi.org\/([^"]+)" [^>]*title="DOI: ([^"]+)"/g)];
  assert.equal(links.length,14);
  for (const [,url,caption] of links) assert.equal(url,caption);
});
