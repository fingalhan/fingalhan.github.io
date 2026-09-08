import assert from "node:assert/strict";
import test from "node:test";

import motion from "../word-cloud-motion.js";

const { getMagneticTransform } = motion;

test("a nearby pointer attracts and enlarges a word", () => {
  const motion = getMagneticTransform(
    { x: 100, y: 100 },
    { x: 160, y: 100 },
  );

  assert.ok(motion.x > 0);
  assert.equal(motion.y, 0);
  assert.ok(motion.scale > 1);
});

test("a distant pointer leaves a word in its resting position", () => {
  assert.deepEqual(
    getMagneticTransform({ x: 100, y: 100 }, { x: 400, y: 400 }),
    { x: 0, y: 0, scale: 1 },
  );
});
