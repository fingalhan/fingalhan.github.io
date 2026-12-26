import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const cohorts = [...html.matchAll(/<section class="panel cohort">([\s\S]*?)<\/section>/g)].map(([, group]) => ({
  heading: group.match(/([^<>]+级[博硕]士研究生)<\/h3>/)[1],
  students: [...group.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, entry]) => ({
    name: entry.match(/<h4>([^<]+)<\/h4>/)[1],
    topic: entry.match(/<p>(.+)<\/p>/)[1],
    avatar: entry.match(/src="(assets\/students\/\d+\.webp)"/)[1],
  })),
}));

test("the four cohorts preserve both entries for 俞佳磊", () => {
  assert.deepEqual(cohorts.map(({heading, students}) => [heading, students.length]), [
    ["2026级博士研究生", 2], ["2026级硕士研究生", 3],
    ["2025级硕士研究生", 4], ["2024级硕士研究生", 4],
  ]);
  const yu = cohorts.flatMap(c => c.students.filter(s => s.name === "俞佳磊")
    .map(s => [c.heading, s.topic, s.avatar]));
  assert.deepEqual(yu, [
    ["2026级博士研究生", "样样通，样样松", "assets/students/01.webp"],
    ["2024级硕士研究生", "重复动作计数与动作质量判别（自动转生）", "assets/students/01.webp"],
  ]);
});

test("each student has a local avatar and a topic", async () => {
  const entries = cohorts.flatMap(c => c.students);
  assert.ok(entries.every(s => s.name.trim() && s.topic.trim()));
  assert.equal(new Set(entries.map(s => s.name)).size, 12);
  const images = new Set(entries.map(s => s.avatar));
  assert.equal(images.size, 12);
  for (const path of images) {
    const data = await readFile(new URL("../" + path, import.meta.url));
    assert.equal(data.toString("ascii", 8, 12), "WEBP", path);
  }
});
