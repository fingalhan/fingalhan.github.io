import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import MeadowRun from "../meadow-run.js";

const window = { MeadowRun };
runInNewContext(await readFile(new URL("../garden-moles.js", import.meta.url), "utf8"), { window });
const { plan, field, match } = window.GardenMoles;
const faces = Array.from({ length: 12 }, (_, i) => "student" + i);

test("four random turns cover all holes and never show the same student twice", () => {
  const order = new Set();
  for (const roll of [0, .25, .51, .999]) {
    const turns = plan(faces, () => roll);
    assert.equal(turns.length, 4);
    assert.equal(new Set(turns.map(t => t.target)).size, 3);
    assert.equal(new Set(turns.flatMap(t => t.students)).size, 12);
    for (const [i,t] of turns.entries()) {
      assert.equal(t.students.length,3);
      assert.ok(t.students[t.target]);
      if (i) {
        assert.notEqual(t.target, turns[i-1].target);
        assert.ok(t.at - .78 > turns[i-1].at + .57);
      }
    }
    order.add(turns.map(t => t.target).join(""));
  }
  assert.ok(order.size > 1);
});

function yard(width) {
  const mobile = width <= 700;
  const h = mobile ? Math.max(173,Math.min(250,width*.39)) : Math.max(248,Math.min(450,width*.26));
  const z = (mobile ? Math.min(h*.85,width*.49) : h*.88)/232;
  return {width, z, door:width*(mobile ? .30 : .34)+43*z, floor:h*.99-30*z};
}

for (const width of [320,390,700,701,1280,1920]) {
  test("all holes and every strike fit the yard at " + width + "px", () => {
    const layout = yard(width);
    const { holes, stand, s, watch } = field(layout);
    assert.ok(holes[0].x-40*s > watch.x+36*watch.scale);
    for (const [i,hole] of holes.entries()) {
      const p = stand(i);
      assert.ok(p.x+35*s < width && p.y-110*s > 0);
      assert.ok(hole.y+14*s < layout.floor+30*layout.z);
      assert.ok(Math.abs((p.x-hole.x)/s-63-15) < 1);
      assert.ok(Math.abs((p.y-hole.y)/s-22+36) < 1);
    }
  });
}

test("three students pop up, only one gets a bump, and the walk starts where play ended", () => {
  const c = new Proxy({
    drawImage: image => frames.push(image),
  }, { get: (ctx,key) => ctx[key] ?? (() => {}) });
  const frames = [], actors = [];
  const home = {c, joint:(x,y,a,draw)=>draw(), glints(){},
    draw:(pose,second)=>{ actors[Number(second)] = pose; pose.tool?.draw(); }};
  const roll = () => .72;
  const game = match(home,faces,"mallet","bump",roll);
  for (const layout of [yard(1280),yard(390)]) {
    for (const turn of plan(faces,roll)) {
      for (const offset of [-.2,0]) {
        frames.length=0;
        game.play(turn.at+offset,layout);
        assert.deepEqual(frames.filter(image=>faces.includes(image)),[...turn.students]);
        assert.ok(!frames.includes("bump"));
      }
      frames.length=0;
      game.play(turn.at+.16,layout);
      assert.ok(frames.includes("mallet"));
      assert.equal(frames.filter(image=>image==="bump").length,1);
      assert.equal(frames[frames.indexOf("bump")-1],turn.students[turn.target]);
      frames.length=0;
      game.play(turn.at+.35,layout);
      assert.deepEqual(frames.filter(image=>faces.includes(image)),[turn.students[turn.target]]);
    }
    frames.length=0;
    game.play(game.duration,layout);
    assert.equal(frames.length,0);
    for (const second of [false,true]) {
      const start = game.departure(layout,second);
      for (const key of ["x","y","scale","dir"]) {
        assert.ok(Math.abs(actors[Number(second)][key]-start[key]) < 1e-6, key);
      }
    }
  }
});
