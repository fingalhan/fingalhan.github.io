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

test("local daylight starts at 06:00 and ends at 18:00, including New Year's Eve", () => {
  for (const [hour, minute, theme, date, nextHour] of [
    [0, 0, "night", 31, 6], [5, 59, "night", 31, 6],
    [6, 0, "day", 31, 18], [17, 59, "day", 31, 18],
    [18, 0, "night", 32, 6], [23, 59, "night", 32, 6],
  ]) {
    const period = seasons.clockPeriod(new Date(2026, 11, 31, hour, minute));
    assert.equal(period.theme, theme);
    assert.equal(period.until, new Date(2026, 11, date, nextHour).getTime());
  }
});

const gardenScript = await readFile(new URL("../garden.js", import.meta.url), "utf8");
function loadGarden(values = new Map(), start = new Date(2026, 4, 31, 12)) {
  let now = start, timer, focused;
  class Clock extends Date {
    constructor(timestamp = now.getTime()) { super(timestamp); }
  }
  const storage = {
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  const element = () => ({
    addEventListener(type, callback) { this[type] = callback; },
    setAttribute(key, value) { this[key] = value; },
    focus() { focused = this; },
  });
  const items = ["auto", "spring", "summer", "autumn", "winter"].map(value => ({ ...element(), value }));
  const picker = { ...element(), contains: target => items.includes(target) };
  const toggle = element(), menu = { hidden: true }, meta = {}, data = {};
  const trigger = { ...element(), parentElement: picker, querySelector: element };
  const document = {
    ...element(),
    documentElement: { dataset: data },
    getElementById: id => ({ season: trigger, "season-menu": menu }[id] || element()),
    querySelector: selector => selector === ".theme-switch" ? toggle : meta,
    querySelectorAll: () => items,
  };
  runInNewContext(gardenScript, {
    document, window: element(), localStorage: storage, Date: Clock,
    setTimeout(callback, delay) { timer = { callback, delay }; },
    clearTimeout() { timer = undefined; },
  });
  const initialTheme = data.theme;
  document.DOMContentLoaded();
  return {
    trigger, toggle, picker, menu, items, data, meta, initialTheme, document,
    focus: () => focused, delay: () => timer?.delay,
    advance(time) { now = time; timer?.callback(); },
  };
}

test("a page left open tracks both boundaries and follows the month at midnight", () => {
  const page = loadGarden(new Map(), new Date(2026, 4, 31, 17, 59, 59, 750));
  assert.equal(page.initialTheme, "day");
  assert.equal(page.delay(), 250);
  page.advance(new Date(2026, 4, 31, 18));
  assert.equal(page.toggle["aria-checked"], "true");
  assert.equal(page.data.season, "spring");
  page.advance(new Date(2026, 5, 1));
  assert.equal(page.data.season, "summer");
  assert.equal(page.data.theme, "night");
  page.document.hidden = true;
  page.document.visibilitychange();
  assert.equal(page.delay(), undefined);
  page.advance(new Date(2026, 5, 1, 6));
  page.document.hidden = false;
  page.document.visibilitychange();
  assert.equal(page.data.theme, "day");
  assert.equal(page.delay(), 60000);
});

test("manual themes last only to the next boundary and never overwrite the season", () => {
  const values = new Map([["garden-theme", "night"]]);
  const page = loadGarden(values);
  assert.equal(page.initialTheme, "day");
  page.toggle.click();
  const nightColor = page.meta.content;
  for (const item of page.items.slice(1)) {
    item.click();
    assert.equal(page.data.season, item.value);
    assert.equal(page.data.theme, "night");
    assert.equal(page.meta.content, nightColor);
  }
  const restored = loadGarden(values);
  assert.equal(restored.initialTheme, "night");
  assert.equal(restored.data.season, "winter");
  restored.advance(new Date(2026, 4, 31, 18));
  assert.match(restored.toggle.title, /跟随本地时间/);
  restored.advance(new Date(2026, 5, 1, 6));
  assert.equal(restored.data.theme, "day");
  assert.equal(restored.data.season, "winter");
  assert.notEqual(restored.meta.content, nightColor);
  assert.equal(loadGarden(values, new Date(2026, 5, 1, 9)).initialTheme, "day");
});

test("the second click immediately restores automatic switching, even when storage is blocked", () => {
  const blocked = () => { throw new Error("Storage disabled"); };
  const { toggle, data, advance } = loadGarden({ get: blocked, set: blocked, delete: blocked });
  toggle.click();
  assert.equal(data.theme, "night");
  toggle.click();
  assert.equal(data.theme, "day");
  advance(new Date(2026, 4, 31, 18));
  assert.equal(data.theme, "night");
});

test("season menu supports keyboard navigation, selection, outside click and Escape", () => {
  const { trigger, menu, items, picker, focus, data, document } = loadGarden();
  const press = key => picker.keydown({ target: focus(), key, preventDefault() {} });
  trigger.click();
  assert.equal(trigger["aria-expanded"], "true");
  assert.equal(focus(), items[0]);
  press("ArrowUp");
  assert.equal(focus(), items[4]);
  press("Home");
  press("ArrowDown");
  press("ArrowDown");
  focus().click();
  assert.equal(data.season, "summer");
  assert.deepEqual(items.filter(item => item["aria-checked"] === "true"), [items[2]]);
  assert.equal(focus(), trigger);
  assert.equal(menu.hidden, true);
  trigger.click();
  assert.equal(focus(), items[2]);
  press("End");
  press("Escape");
  assert.equal(data.season, "summer");
  assert.equal(focus(), trigger);
  trigger.click();
  document.click({ target: {} });
  assert.equal(menu.hidden, true);
  items[0].click();
  assert.equal(data.season, "spring");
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
