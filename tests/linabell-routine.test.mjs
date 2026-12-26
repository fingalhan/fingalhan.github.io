import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import * as vm from "node:vm";

const window = {};
for (const file of ["linabell-effects.js", "linabell-model.js"]) {
  const source = await readFile(new URL("../" + file, import.meta.url), "utf8");
  vm.runInNewContext(source, { window }, { filename: file });
}

const { routine, pose, expression, camera, build, seconds } = window.LinaBellModel;
const actions = ["pounce", "heart", "press", "laugh", "snow", "roll"];
const cycle = actions.length * seconds;

// Compare to the same instant at rest so breathing and spontaneous blinks cancel out.
function sample(action, phase = .5) {
  const t = (actions.indexOf(action) + phase) * seconds;
  return {
    scene: pose(t, 0, 0, 0, action, phase),
    rest: pose(t, 0, 0, 0, "", 0),
    effects: expression(action, phase),
  };
}

// Column-major joint matrices: local up, forward and centre are columns 1, 2 and 3.
const height = m => Math.hypot(m[4], m[5], m[6]);

test("the six scenes advance automatically and wrap directly to the first", () => {
  assert.ok(seconds > 0);
  for (const [index, action] of actions.entries()) {
    for (const phase of [0, .5, .999]) {
      const scene = routine((index + phase) * seconds);
      assert.equal(scene.action, action);
      assert.equal(scene.index, index);
      assert.ok(scene.label.trim());
      assert.ok(Math.abs(scene.phase - phase) < 1e-6);
    }
  }
  assert.deepEqual(routine(cycle), routine(0));
});

test("pounce lowers the head and narrows the eyes while both paws push forward", () => {
  const { scene, rest, effects } = sample("pounce");
  assert.ok(effects.frown > .5 && scene.head[9] < rest.head[9]);
  for (const side of [-1, 1]) {
    const paw = "paw" + side;
    assert.ok(scene[paw][13] > scene["arm" + side][13]);
    assert.ok(scene[paw][14] > rest[paw][14]);
    assert.ok(height(scene["eye" + side]) < height(rest["eye" + side]));
  }
});

test("the tilted head and a single raised paw accompany a closed heart trace", () => {
  const { scene, rest, effects } = sample("heart");
  assert.ok(Math.abs(scene.head[1]) > Math.abs(rest.head[1]));
  assert.ok(scene["paw-1"][13] > scene.paw1[13]);
  assert.ok(effects.heart > 0 && effects.heart < 1);
  assert.equal(expression("heart", 0).heart, 0);
  assert.equal(expression("heart", .9).heart, 1);
  assert.deepEqual(window.mascotHeartPoint(0), window.mascotHeartPoint(1));
  assert.ok(window.mascotHeartPoint(.25)[0] < window.mascotHeartPoint(.75)[0]);
  assert.ok(sample("heart", .33).scene["paw-1"][12] < scene["paw-1"][12]);
});

test("press raises two front-facing palms without the pounce squint", () => {
  const { scene, rest, effects } = sample("press");
  assert.equal(effects.frown, 0);
  for (const side of [-1, 1]) {
    const paw = scene["paw" + side];
    assert.ok(paw[13] > scene["arm" + side][13]);
    assert.ok(paw[10] > rest["paw" + side][10]);
  }
});

test("laugh cups the cheeks, closes both eyes into arcs and opens the mouth", () => {
  const { scene, rest } = sample("laugh");
  assert.ok(height(scene.mouth) > height(rest.mouth));
  for (const side of [-1, 1]) {
    const paw = scene["paw" + side];
    assert.ok(paw[13] > scene["arm" + side][13] && side * paw[8] < 0);
    assert.ok(height(scene["eye" + side]) < height(rest["eye" + side]));
    assert.ok(height(scene["closed" + side]) > height(rest["closed" + side]));
  }
});

test("snow starts as the face lifts and lasts into the upside-down peek", () => {
  const { scene, rest, effects } = sample("snow");
  assert.ok(scene.head[9] > rest.head[9]);
  assert.ok(effects.snow > expression("snow", 0).snow);
  assert.equal(expression("snow", 1).snow, expression("roll", 0).snow);
  assert.ok(expression("roll", .5).snow > 0);
  assert.equal(expression("roll", 1).snow, 0);
});

test("roll inverts the whole body and ends upright at the resting pose", () => {
  const { scene } = sample("roll");
  assert.ok(scene.body[5] < 0 && scene.head[13] < scene.leg1[13]);
  const end = sample("roll", 1);
  for (const [part, matrix] of Object.entries(end.rest)) {
    assert.ok(matrix.every((v, i) => Math.abs(end.scene[part][i] - v) < 1e-5), part);
  }
});

test("the projected model fits throughout the routine, including during rotation", () => {
  const { scale, center, tilt, perspective } = camera;
  const parts = Object.entries(build());
  function checkFrame(time, yaw, lookX, lookY) {
    const { action, phase } = routine(time);
    const matrices = pose(time, yaw, lookX, lookY, action, phase);
    for (const [name, { vertices: p }] of parts) {
      const m = matrices[name];
      let bound = 0;
      for (let i = 0; i < p.length; i += 10) {
        const x = p[i], y = p[i+1], z = p[i+2];
        const X = m[0]*x + m[4]*y + m[8]*z + m[12];
        const Y = m[1]*x + m[5]*y + m[9]*z + m[13];
        const Z = m[2]*x + m[6]*y + m[10]*z + m[14];
        const radius = Math.max(Math.abs(X), Math.abs(Y - center - tilt*Z));
        bound = Math.max(bound, scale * radius / (1 - perspective*Z));
      }
      assert.ok(bound < 1, `${action} ${name} at ${time}s, yaw ${yaw}: projected limit ${bound}`);
    }
  }
  for (let step = 0; step < actions.length * 48; step++) {
    const time = seconds * step / 48;
    checkFrame(time, 0, 0, 0);
    checkFrame(time, step * Math.PI / 12, Math.sin(time), Math.cos(time));
  }
  // Later cycles can coincide with the ear twitch at maximum tilt.
  checkFrame(cycle * 9 + seconds * 1.54, 0, 1, 1);
});
