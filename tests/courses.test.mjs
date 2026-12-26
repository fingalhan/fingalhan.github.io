import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const script = await readFile(new URL("../courses.js", import.meta.url), "utf8");

test("the illustrated book links both cover titles to the matching lessons", async () => {
  const link = html.match(/<a class="bio-book" href="#teaching"[^>]*>([\s\S]*?)<\/a>/);
  assert.ok(link);
  assert.match(link[1], /class="bio-book-hint">想学知识就点我一下<\/span>/);
  const chapters = html.split('class="course-chapter"').slice(1);
  assert.equal(chapters.length, 2);
  for (const [index, name, title] of [
    [0, "media", "数字媒体技术基础"],
    [1, "processing", "数字图像处理算法与应用"],
  ]) {
    const chapter = chapters[index];
    const cover = chapter.match(/<button [^>]*course-cover[^>]*>[\s\S]+?<\/button>/)[0];
    assert.ok(cover.includes(title));
    assert.ok(cover.includes('aria-controls="' + name + '-lesson"'));
    for (const id of ["lesson", "art", "range", "value"]) {
      assert.ok(chapter.includes('id="' + name + '-' + id + '"'));
    }
    const path = cover.match(/src="(assets\/courses\/[^"]+\.webp)"/)[1];
    const image = await readFile(new URL("../" + path, import.meta.url));
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
  }
});

function bookFixture(motion) {
  let focus;
  function element() {
    const classes = new Set();
    return {
      classList: {
        contains: name => classes.has(name),
        toggle: (name, on) => on ? classes.add(name) : classes.delete(name),
        remove: name => classes.delete(name),
      },
      focus() { focus = this; },
      addEventListener(type, handle) { this[type] = handle; },
    };
  }
  const chapters = [0, 1].map(() => {
    const chapter = element();
    const parts = new Map();
    chapter.querySelector = name => {
      if (!parts.has(name)) parts.set(name, element());
      return parts.get(name);
    };
    return chapter;
  });
  const document = {
    querySelector: () => ({ querySelectorAll: () => chapters }),
    documentElement: { classList: { contains: () => motion } },
  };
  runInNewContext(script, { document, window: {} });
  return { chapters, focused: () => focus };
}

for (const motion of [true, false]) {
  test("only the current spread is interactive, with motion " + (motion ? "on" : "off"), () => {
    const { chapters, focused } = bookFixture(motion);
    for (const [index, selected] of chapters.entries()) {
      const cover = selected.querySelector(".course-cover");
      cover.click();
      assert.equal(focused(), selected.querySelector(".course-lesson h4"));
      assert.equal(selected.classList.contains("turning"), motion);
      for (const item of chapters) {
        assert.equal(item.classList.contains("open"), item === selected);
        assert.equal(item.querySelector(".course-cover").inert, true);
        assert.equal(item.querySelector(".course-lesson").inert, item !== selected);
        assert.equal(item.querySelector(".course-figure").inert, item !== selected);
      }
      if (index) selected.keydown({ key: "Escape" });
      else selected.querySelector(".course-back").click();
      assert.equal(focused(), cover);
      for (const item of chapters) {
        assert.equal(item.querySelector(".course-cover").inert, false);
        assert.equal(item.querySelector(".course-lesson").inert, true);
      }
    }
  });
}
