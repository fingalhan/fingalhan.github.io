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
    get scrollHeight() { return this.dataset.edition === "garden" ? 3500 : 3100; },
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
      const top = (root.dataset.edition === "garden" ? 900 : 760) - window.scrollY;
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

test("each fresh visit opens in research mode; garden-only actions follow the switch", () => {
  const {root, options, avatar, team, section, page} = setup();
  assert.equal(root.dataset.edition, "research");
  assert.equal(avatar.inert, true);
  const before = section.getBoundingClientRect().top;
  options[1].click();
  assert.equal(root.dataset.edition, "garden");
  assert.equal(team["mallet-ready"], true);
  assert.equal(avatar.inert, false);
  assert.ok(page.animated);
  assert.equal(section.getBoundingClientRect().top, before);
  assert.equal(setup().root.dataset.edition, "research");
  options[0].click();
  assert.deepEqual(root.dataset,{ edition:"research", season:"winter", theme:"night" });
  assert.equal(team["mallet-ready"], false);
  assert.equal(section.getBoundingClientRect().top, before);
  assert.deepEqual(options.map(button=>button["aria-pressed"]), ["true","false"]);
});

test("the paw keeps the footer in view and respects disabled motion", () => {
  const {root, paw, page, window, options} = setup({motion:false, y:2300});
  paw.click();
  assert.equal(root.dataset.edition, "garden");
  assert.equal(window.scrollY + window.innerHeight, root.scrollHeight);
  assert.equal(options[1].focused, true);
  assert.ok(!page.animated);
});
