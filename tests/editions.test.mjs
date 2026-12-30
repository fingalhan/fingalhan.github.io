import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const source = await readFile(new URL("../editions.js", import.meta.url), "utf8");

function setup({ motion = true, y = 650 } = {}) {
  const root = {
    dataset: { edition: html.match(/<html [^>]*data-edition="(.*?)"/)[1], season: "winter", theme: "night" },
    classList: { contains: name => motion && name === "motion-on" },
    get scrollHeight() { return { go:2700, research:3100, garden:3500 }[this.dataset.edition]; },
  };
  const target = () => ({
    addEventListener(event, fn) { this[event] = fn; },
    setAttribute(key, value) { this[key] = value; },
    focus() { this.focused = true; },
  });
  const options = [...html.matchAll(/data-version="([^"]+)"/g)].map(([,version]) => ({
    ...target(), dataset: {version},
  }));
  const paw = target();
  const team = { classList: { toggle(name, on) { team[name] = on; } }, querySelectorAll: () => [avatar] };
  const avatar = { classList: { remove() {} } };
  const section = {
    getBoundingClientRect() {
      const top = { go:720, research:760, garden:900 }[root.dataset.edition] - window.scrollY;
      return { top, height:300, bottom:top+300 };
    },
  };
  const window = { scrollY:y, innerHeight:800, scrollTo({top}) { this.scrollY = Math.min(top, root.scrollHeight-800); } };
  const page = { animate() { this.animated = true; } };
  const elements = {
    ".edition-switch": { querySelectorAll: () => options },
    ".garden-paw": paw,
    ".site-header": { getBoundingClientRect: () => ({ bottom:70 }) },
    main:page,
  };
  const document = {
    documentElement:root, getElementById:() => team,
    querySelector: key => elements[key], querySelectorAll: () => [section],
  };
  runInNewContext(source, { window, document });
  return { root, options, avatar, section, window, page, team, paw };
}

test("Go is selected on each new visit, with Plus and Pro available in order", () => {
  const {root, options} = setup();
  assert.equal(root.dataset.edition, "go");
  assert.deepEqual(options.map(b => b.dataset.version), ["go", "research", "garden"]);
  assert.deepEqual(options.map(b => b["aria-pressed"]), ["true", "false", "false"]);
  assert.deepEqual([...html.matchAll(/data-version="\w+"[^>]*>.*?<\/svg>(\w+)<\/button>/g)].map(m => m[1]), ["Go","Plus","Pro"]);
  options[2].click();
  assert.equal(setup().root.dataset.edition, "go");
});

test("switching editions retains reading position, season and theme, with mallets only in Pro", () => {
  const {root, options, avatar, team, section, page} = setup();
  assert.equal(avatar.inert, true);
  const before = section.getBoundingClientRect().top;
  for (const i of [1, 2, 0, 2, 1, 0]) {
    options[i].click();
    assert.deepEqual(root.dataset, { edition:options[i].dataset.version, season:"winter", theme:"night" });
    assert.equal(team["mallet-ready"], i === 2);
    assert.equal(avatar.inert, i !== 2);
    assert.equal(section.getBoundingClientRect().top, before);
    assert.deepEqual(options.map(b => b["aria-pressed"]), options.map((_, j) => String(j === i)));
  }
  assert.ok(page.animated);
});

test("the paw keeps the footer in view and respects disabled motion", () => {
  const {root, paw, page, window, options} = setup({motion:false, y:1900});
  paw.click();
  assert.equal(root.dataset.edition, "garden");
  assert.equal(window.scrollY + window.innerHeight, root.scrollHeight);
  assert.equal(options[2].focused, true);
  assert.ok(!page.animated);
});
