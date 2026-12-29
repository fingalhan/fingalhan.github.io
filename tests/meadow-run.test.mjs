import assert from "node:assert/strict";
import test from "node:test";
import scene from "../meadow-run.js";

const desktop = scene.layout(1260, 121, 735, -466, 335, false);
const phone = scene.layout(390, 84, 86, -535, 195, true);

test("the photo opens before the two heads rise in turn and closes after takeoff", () => {
  assert.equal(scene.swing(0), 0);
  assert.equal(scene.entrance(desktop, .8, false), null);
  assert.ok(scene.swing(1.1) > 45);
  assert.ok(scene.entrance(desktop, 1.1, false));
  assert.equal(scene.entrance(desktop, 1.1, true), null);
  for (const second of [false, true]) {
    const peek = scene.entrance(desktop, 1.85, second);
    assert.ok(peek.clip > 0 && peek.clip < desktop.diameter / 2);
    assert.equal(peek.shadow, 0);
  }
  assert.ok(scene.swing(scene.firstJump + scene.delay) > 45);
  assert.equal(scene.swing(scene.end), 0);
});

test("the professor clears the sill while her companion is still crouching", () => {
  const professor = scene.entrance(desktop, 2.52, false);
  const companion = scene.entrance(desktop, 2.52, true);
  assert.equal(professor.clip, 0);
  assert.ok(professor.tuck > 0 && professor.y < scene.entrance(desktop, 1.85, false).y);
  assert.ok(companion.clip > 0 && companion.dip > .9);
});

test("both figures descend beside the copy on narrow screens", () => {
  for (const second of [false, true]) {
    const jump = scene.firstJump + (second ? scene.delay : 0);
    for (const fraction of [.55, .7, .84]) {
      const pose = scene.entrance(phone, jump + fraction * phone.flight, second);
      assert.ok(pose.x > 0 && pose.x < 40);
    }
  }
});

for (const lane of [desktop, phone]) {
  test(`both landings blend into the same chase on ${lane.stacked ? "mobile" : "desktop"}`, () => {
    const lastLanding = scene.firstJump + scene.delay + lane.flight;
    const age = scene.end - lastLanding - scene.settle / 2;
    const lap = lane.lap + scene.distance(age) * lane.scale / lane.span;
    for (const second of [false, true]) {
      const time = lastLanding - (second ? 0 : scene.delay);
      const landing = scene.entrance(lane, time, second);
      assert.ok(Math.abs(landing.y - landing.ground) < 1e-8 && landing.run < 1e-8);
      assert.ok(scene.entrance(lane, time + scene.settle / 2, second).dip > .99);
      const exit = scene.entrance(lane, scene.end, second);
      const start = scene.chase(lane, lap, age, second);
      assert.equal(exit.dir, lane.stacked ? 1 : -1);
      for (const key of ["x", "y", "scale", "dir", "phase", "run", "dip", "tuck"]) {
        assert.ok(Math.abs(exit[key] - start[key]) < 1e-8, key);
      }
    }
  });
}
