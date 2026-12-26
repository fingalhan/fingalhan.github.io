import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";

const source = await readFile(new URL("../linabell-peek.js", import.meta.url), "utf8");

function fixture(random = 0) {
  const perches = [], timers = new Set(), viewer = {};
  let intersect, button, motion = true;
  const root = { classList: { contains: name => motion && name === "motion-on" } };
  const document = {
    documentElement: root,
    getElementById: () => viewer,
    querySelectorAll: () => Array.from({ length: 3 }, () => ({ append() {} })),
    addEventListener(type, listener) { this[type] = listener; },
    createElement(tag) {
      if (tag === "button") return button = {
        classList: { add() {}, remove() {} },
        matches: () => false,
        setAttribute(name, value) { this[name] = value; },
        addEventListener: document.addEventListener,
        replaceChildren(face, bubble) { this.pose = face.dataset.pose; this.bubble = bubble; },
        remove() { this.parentElement = null; },
      };
      return { dataset: {}, append(child) { child.parentElement = this; } };
    },
  };
  class IntersectionObserver {
    constructor(fn) { intersect = fn; }
    observe(target) { perches.push(target); }
  }
  class MutationObserver {
    constructor(fn) { this.observe = target => { target.changed = fn; }; }
  }
  runInNewContext(source, {
    document, window: { IntersectionObserver }, IntersectionObserver, MutationObserver,
    matchMedia: () => ({ matches: false }), Math: { floor: Math.floor, random: () => random },
    setTimeout(fn) { timers.add(fn); return fn; },
    clearTimeout: fn => timers.delete(fn),
  });
  return {
    button, perches, timers,
    visible(...ratios) { intersect(ratios.map((intersectionRatio, i) => ({ target: perches[i], intersectionRatio }))); },
    tick() {
      assert.equal(timers.size, 1);
      const [fn] = timers;
      timers.delete(fn);
      fn();
    },
    pause: {
      motion(off) { motion = !off; root.changed(); },
      tab(hidden) { document.hidden = hidden; document.visibilitychange(); },
      model(open) { viewer.open = open; viewer.changed(); },
    },
  };
}

test("random moves use only visible corners and leave filtered cards immediately", () => {
  for (const [random, first, next] of [[0, 0, 2], [.99, 2, 0]]) {
    const { visible, perches, button, tick, timers } = fixture(random);
    visible(1, .5, 1);
    assert.equal(button.parentElement, perches[first]);
    tick(); // Start leaving.
    tick(); // Arrive on another card.
    assert.equal(button.parentElement, perches[next]);
    visible(0, 1, 0);
    assert.equal(button.parentElement, perches[1]);
    visible(0, 0, 0);
    assert.equal(button.parentElement, null);
    assert.equal(timers.size, 0);
  }
});

test("the clickable invitation stays with each pose and moves with the character", () => {
  const { visible, button, tick } = fixture();
  visible(1, 1, 0);
  const check = () => {
    assert.equal(button.bubble.className, "bell-bubble");
    assert.equal(button.bubble.textContent, "拍拍我");
    assert.match(button["aria-label"], /^拍拍我/);
  };
  check();
  button.click();
  check();
  tick();
  tick();
  check();
});

test("clicking changes the expression and accessible name without moving", () => {
  const { visible, button, timers } = fixture();
  visible(1, 1, 1);
  const { parentElement, pose, "aria-label": label } = button;
  button.click();
  assert.equal(button.parentElement, parentElement);
  assert.notEqual(button.pose, pose);
  assert.notEqual(button["aria-label"], label);
  assert.equal(timers.size, 1);
});

for (const reason of ["motion", "tab", "model"]) {
  test("a pending move stops and resumes with the current visible card: " + reason, () => {
    const { visible, button, perches, tick, timers, pause } = fixture();
    visible(1, 0, 1);
    tick();
    pause[reason](true);
    assert.equal(button.parentElement, null);
    assert.equal(timers.size, 0);
    visible(0, 1, 0);
    assert.equal(button.parentElement, null);
    pause[reason](false);
    assert.equal(button.parentElement, perches[1]);
    assert.equal(timers.size, 1);
  });
}
