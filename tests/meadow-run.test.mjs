import assert from "node:assert/strict";
import test from "node:test";
import scene from "../meadow-run.js";

const desktop = scene.layout(1260, 121, 735, -466, 335, false, { x: 562, y: -352 });
const phone = scene.layout(390, 84, 86, -535, 195, true, { x: 308, y: -234 });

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
  const t = scene.firstJump + scene.delay - .1;
  const professor = scene.entrance(desktop, t, false);
  const companion = scene.entrance(desktop, t, true);
  assert.equal(professor.clip, 0);
  assert.ok(professor.tuck > 0 && professor.y < scene.entrance(desktop, 1.85, false).y);
  assert.ok(companion.clip > 0 && companion.dip > .9);
});

test("the runners pass on opposite sides of the copy on narrow screens", () => {
  for (const fraction of [.55, .7, .84]) {
    const pose = scene.entrance(phone, scene.firstJump + fraction * phone.flight, false);
    assert.ok(pose.x > 0 && pose.x < 40);
  }
  for (let t = scene.ride; t < scene.land; t += .02) {
    const seat = scene.entrance(phone, t, true);
    if (seat.y < -105) assert.ok(seat.x > 300 && seat.x < phone.width - 20);
  }
});

for (const lane of [desktop, phone]) {
  test(`both landings blend into the same chase on ${lane.stacked ? "mobile" : "desktop"}`, () => {
    const lastLanding = scene.land;
    const age = scene.end - lastLanding - scene.settle / 2;
    const lap = lane.lap + scene.distance(age) * lane.scale / lane.span;
    for (const second of [false, true]) {
      const time = second ? lastLanding : scene.firstJump + lane.flight;
      const landing = scene.entrance(lane, time, second);
      assert.ok(Math.abs(landing.y - landing.ground) < 1e-8 && landing.run < 1e-8);
      assert.ok(scene.entrance(lane, time + scene.settle / 2, second).dip > .99);
      const exit = scene.entrance(lane, scene.end, second);
      const start = scene.chase(lane, lap, age, second);
      assert.equal(exit.dir, -1);
      for (const key of ["x", "y", "scale", "dir", "phase", "run", "dip", "tuck"]) {
        assert.ok(Math.abs(exit[key] - start[key]) < 1e-8, key);
      }
    }
  });

  test(`the last ink stroke supports the rider from the signature to the grass at ${lane.width}px`, () => {
    assert.deepEqual(scene.stroke(lane, 0), lane.ink);
    const ride = scene.entrance(lane, scene.ride, true);
    assert.equal(ride.x, lane.ink.x);
    assert.equal(ride.clip, 0);
    const midway = scene.entrance(lane, (scene.ride + scene.land) / 2, true);
    assert.equal(midway.sit, 1);
    assert.ok(midway.y < 0 && midway.y > ride.y);
    assert.equal(scene.stroke(lane, 1).x, scene.entrance(lane, scene.land, true).x);
    for (const second of [false, true]) {
      let previous = null;
      for (let frame = 0; frame < scene.end * 60; frame++) {
        const p = scene.entrance(lane, frame / 60, second);
        if (!p) continue;
        assert.ok(p.x > 0 && p.x < lane.width);
        if (previous) assert.ok(Math.hypot(p.x - previous.x, p.y - previous.y) < 42);
        previous = p;
      }
    }
  });
}
