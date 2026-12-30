import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import MeadowRun from "../meadow-run.js";

const window = { MeadowRun };
runInNewContext(await readFile(new URL("../garden-play.js",import.meta.url),"utf8"), { window });
const { scene, duration } = window.GardenPlay;

function setup() {
  const actors = [];
  const gradient = { addColorStop() {} };
  const c = new Proxy({
    createRadialGradient: () => gradient, createLinearGradient: () => gradient,
  }, { get: (ctx,key) => ctx[key] ?? (() => {}) });
  const stage = {
    c, draw: (p,second) => { if (p) actors.push({ ...p, second }); },
    joint: (x,y,a,fn) => fn(),
    glints() {},
  };
  const lane = MeadowRun.layout(1260,121,735,-466,335,false,{x:562,y:-352});
  lane.height = 121;
  const { play } = scene(stage);
  function frame(name,t,lap=.41,target) {
    actors.length = 0;
    play(name,lane,t,lap,0,target);
    return { professor:actors.find(p=>!p.second), fox:actors.find(p=>p.second) };
  }
  return { lane, frame };
}

test("the portrait frame drives the entire hinged card and clears its pose on close", () => {
  const classes = new Set();
  const props = new Map();
  const portrait = {
    classList: { toggle(name, on) { if (on) classes.add(name); else classes.delete(name); } },
    style: {
      setProperty(name, value) { props.set(name, value); },
      removeProperty(name) { props.delete(name); },
    },
  };
  const { turnWindow } = scene({}, portrait);
  turnWindow(MeadowRun.swing(2), 335);
  assert.ok(classes.has("window-open"));
  assert.equal(props.get("--swing"), "58deg");
  assert.equal(props.get("--depth"), "1675px");
  assert.ok(props.has("--rim"));
  turnWindow(0);
  assert.equal(classes.has("window-open"), false);
  assert.equal(props.size, 0);
});

test("both runners leave the meadow before changing direction", () => {
  const {lane,frame} = setup();
  for (const edge of [1,2]) {
    const before = frame("run",0,edge-.001);
    const after = frame("run",0,edge%2);
    for (const actor of ["professor","fox"]) {
      assert.equal(before[actor].dir,-after[actor].dir);
      for (const pose of [before[actor],after[actor]]) {
        assert.ok(edge===1 ? pose.x>lane.width+48*lane.scale : pose.x < -48*lane.scale);
        assert.equal(pose.run,1);
      }
    }
  }
});

test("a pounce reaches the pointer and returns to the same stride position", () => {
  const {frame} = setup();
  const run = frame("run",0).fox;
  const target = {x:run.x+94,y:-124};
  const peak = frame("bug",.57,.41,target).fox;
  assert.ok(Math.abs(target.x-peak.x)<25 && peak.y<run.y-60);
  const end = frame("bug",duration.bug,.41,target).fox;
  assert.ok(Math.hypot(end.x-run.x,end.y-run.y)<1e-6);
});
