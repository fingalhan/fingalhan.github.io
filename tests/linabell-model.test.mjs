import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";

const source = await readFile(new URL("../linabell-model.js", import.meta.url), "utf8");
const window = {};
runInNewContext(source, { window });
const { build, pose, camera } = window.LinaBellModel;
const parts = build();

test("each moving part has a matching pose and indexed 3D geometry", () => {
  const rest = pose(0, 0, 0, 0, "", 0);
  for (const [name, { vertices, indices }] of Object.entries(parts)) {
    assert.ok(rest[name] && rest[name].every(Number.isFinite), name);
    assert.equal(vertices.length % 10, 0);
    assert.equal(indices.length % 3, 0);
    assert.ok(vertices.every(Number.isFinite), name);
    assert.ok(indices.every(index => index < vertices.length / 10), name);
  }
});

test("waving moves the paw and a full spin returns to the starting pose", () => {
  const poseAt = (action, phase) => pose(1, 0, 0, 0, action, phase);
  const rest = poseAt("", 0);
  const wave = poseAt("wave", .5);
  assert.notDeepEqual(wave["arm-1"], rest["arm-1"]);
  assert.deepEqual(wave["leg1"], rest["leg1"]);
  assert.ok(poseAt("hop", .39).body[13] > rest.body[13] + .4);
  assert.ok(poseAt("turn", .5).body[0] < -.9);
  const end = poseAt("turn", 1);
  for (const name of Object.keys(rest)) {
    assert.ok(end[name].every((v, i) => Math.abs(v - rest[name][i]) < .00001));
  }
});

test("ears, paws and tail stay in frame during jumps, waves and turns", () => {
  const { scale, center, tilt, perspective } = camera;
  for (const action of ["wave", "turn", "hop"]) {
    for (let step = 0; step < 48; step++) {
      const phase = action === "hop" ? .39 : step / 48;
      const yaw = action === "turn" ? 0 : step * Math.PI / 24;
      const matrices = pose(step * .4, yaw, Math.cos(step), Math.sin(step), action, phase);
      for (const [name, { vertices: p }] of Object.entries(parts)) {
        const m = matrices[name];
        let bound = 0;
        for (let i = 0; i < p.length; i += 10) {
          const x = p[i], y = p[i+1], z = p[i+2];
          const X = m[0]*x + m[4]*y + m[8]*z + m[12];
          const Y = m[1]*x + m[5]*y + m[9]*z + m[13];
          const Z = m[2]*x + m[6]*y + m[10]*z + m[14];
          const distance = Math.max(Math.abs(X), Math.abs(Y - center - tilt*Z));
          bound = Math.max(bound, scale * distance / (1 - perspective*Z));
        }
        assert.ok(bound < 1, `${action} clipped ${name} at step ${step}`);
      }
    }
  }
});
