import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";

const source = await readFile(new URL("../course-demos.js", import.meta.url), "utf8");

function fixture(demo, value) {
  const frames = [], layers = [];
  function createCanvas() {
    // Capture draw commands only. Reading back local images must never be required.
    const draws = [];
    const ctx = {
      drawImage(...args) { draws.push(args); },
      fillRect() {}, strokeRect() {},
    };
    return ctx.canvas = { width: 880, height: 440, getContext: () => ctx, draws };
  }
  const canvas = createCanvas();
  const chapter = { dataset: { demo }, querySelector: () => canvas };
  const art = { complete: true, naturalWidth: 880 };
  const range = { value, setAttribute() {}, addEventListener(name, fn) { this[name] = fn; } };
  const output = {};
  const document = {
    querySelectorAll: () => [chapter],
    getElementById: id => ({ art, range, value: output })[id.slice(demo.length + 1)],
    createElement() {
      const layer = createCanvas();
      layers.push(layer);
      return layer;
    },
  };
  runInNewContext(source, { window: {}, document, requestAnimationFrame: fn => frames.push(fn) });
  function render(...values) {
    canvas.draws.length = 0;
    for (const next of values) {
      range.value = String(next);
      range.input();
    }
    assert.equal(frames.length, 1);
    frames.shift()();
    return canvas.draws.at(-1);
  }
  return { canvas, layers, output, render, art, range };
}

test("pixel size changes are batched and 1 px restores the original artwork", () => {
  const { render, art, canvas, output } = fixture("media", "8");
  const initial = render();
  assert.equal(output.value, "8 px");
  assert.deepEqual(initial.slice(1, 5), [0, 0, 110, 55]);
  assert.equal(canvas.getContext().imageSmoothingEnabled, false);
  assert.ok(render(12, 18, 24)[3] < initial[3]);
  assert.equal(output.value, "24 px");
  assert.equal(render(1)[0], art);
});

test("edge share grows from the right, reusing the result even at the endpoints", () => {
  const { render, art, layers, output } = fixture("processing", "55");
  assert.equal(layers.length, 0);
  const [edges, ...crop] = render();
  assert.notEqual(edges, art);
  assert.equal(output.value, "55%");
  assert.deepEqual(crop, [396, 0, 484, 440, 396, 0, 484, 440]);
  const work = layers.map(layer => layer.draws.length);
  assert.equal(render(0)[0], art);
  assert.equal(render(100)[0], edges);
  assert.deepEqual(layers.map(layer => layer.draws.length), work);
});

test("missing Canvas support leaves the illustration and disables the slider", () => {
  const { render, canvas, range } = fixture("media", "8");
  canvas.getContext = () => null;
  render();
  assert.ok(canvas.hidden && range.disabled);
});

test("each programming loop adds one evenly spaced petal and reports the turn angle", () => {
  const art = {
    parentElement: { setAttribute(name, text) { this[name] = text; } },
    replaceChildren(...petals) { this.petals = petals; },
  };
  const range = { value: "5", setAttribute() {}, addEventListener(name, fn) { this[name] = fn; } };
  const angle = {}, output = {};
  const document = {
    querySelectorAll: () => [{ dataset: { demo: "programming" } }],
    getElementById: id => ({ art, range, value: output, angle })[id.slice("programming-".length)],
    createElement: () => ({ style: {} }),
  };
  runInNewContext(source, { window: {}, document });
  assert.equal(art.petals.length, 5);
  assert.equal(angle.textContent, "360° ÷ 5 = 72°");
  for (const n of [3, 12, 7]) {
    range.value = String(n);
    range.input();
    assert.equal(art.petals.length, n);
    assert.equal(output.value, n + " 次");
    assert.ok(art.parentElement["aria-label"].includes(n + "片花瓣"));
    art.petals.forEach((petal, i) => assert.equal(petal.style.transform, "rotate(" + i * (360 / n) + "deg)"));
  }
  assert.equal(angle.textContent, "360° ÷ 7 ≈ 51.4°");
});
