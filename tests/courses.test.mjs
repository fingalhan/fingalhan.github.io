import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const script = await readFile(new URL("../courses.js", import.meta.url), "utf8");

test("the two-page book links both undergraduate courses and the graduate course to their lessons", async () => {
  const link = html.match(/<a class="bio-book" href="#teaching"[^>]*>([\s\S]*?)<\/a>/);
  assert.ok(link);
  assert.match(link[1], /class="bio-book-hint">想学知识就点我一下<\/span>/);
  const chapters = html.split('class="course-chapter"').slice(1);
  assert.equal(chapters.length, 2);
  assert.match(chapters[0], /data-level="undergraduate"/);
  assert.match(chapters[1], /data-level="graduate"/);
  for (const [index, name, title] of [
    [0, "media", "数字媒体技术基础"],
    [0, "programming", "程序设计基础"],
    [1, "processing", "数字图像处理算法与应用"],
  ]) {
    const chapter = chapters[index];
    const cover = chapter.match(/<button [^>]*aria-controls[^>]*>[\s\S]+?<\/button>/g)
      .find(button => button.includes('aria-controls="' + name + '-lesson"'));
    assert.ok(cover?.includes(title));
    assert.ok(chapter.includes('data-demo="' + name + '"'));
    for (const id of ["lesson", "art", "range", "value"]) {
      assert.ok(chapter.includes('id="' + name + '-' + id + '"'));
    }
    if (name === "programming") continue;
    const path = cover.match(/src="(assets\/courses\/[^"]+\.webp)"/)[1];
    const image = await readFile(new URL("../" + path, import.meta.url));
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
  }
});

function bookFixture(motion, edition = "garden") {
  let focus;
  function element() {
    const classes = new Set();
    return {
      classList: {
        add: (...names) => names.forEach(name => classes.add(name)),
        contains: name => classes.has(name),
        toggle: (name, on) => on ? classes.add(name) : classes.delete(name),
        remove: name => classes.delete(name),
      },
      focus() { focus = this; },
      addEventListener(type, handle) { this[type] = handle; },
    };
  }
  const courses = [];
  const chapters = [["media", "programming"], ["processing"]].map(names => {
    const chapter = element();
    const cover = element();
    const parts = new Map([[".course-cover", cover]]);
    const figures = names.map(demo => {
      const figure = { ...element(), dataset: { demo } };
      const button = names.length === 1 ? cover : element();
      const lesson = element(), back = element(), title = element();
      lesson.querySelector = selector => ({ ".course-back": back, h4: title })[selector];
      parts.set('[aria-controls="' + demo + '-lesson"]', button);
      parts.set("#" + demo + "-lesson", lesson);
      courses.push({ chapter, button, lesson, figure, back, title });
      return figure;
    });
    chapter.querySelector = selector => parts.get(selector);
    chapter.querySelectorAll = selector => selector === "[data-demo]" ? figures : [];
    return chapter;
  });
  const scrolls = [];
  const book = {
    ...element(), querySelectorAll: () => chapters, contains: () => false,
    scrollIntoView({ block }) { scrolls.push(block); },
  };
  const document = {
    querySelector: () => book,
    querySelectorAll: () => [],
    documentElement: { dataset: { edition }, classList: { contains: () => motion } },
  };
  let finishDelivery;
  class IntersectionObserver {
    constructor(handler) { this.handler = handler; }
    observe() { this.handler([{isIntersecting:true, intersectionRatio:1}]); }
    unobserve() {}
  }
  const window = { IntersectionObserver, bringCourseBook(callback) { finishDelivery = callback; } };
  runInNewContext(script, { document, window, IntersectionObserver });
  return { chapters, courses, focused: () => focus, finishDelivery, scrolls };
}

test("Go opens each demo directly and returns focus to the course name", () => {
  const { courses, focused, finishDelivery, scrolls } = bookFixture(true, "go");
  assert.equal(finishDelivery, undefined);
  for (const course of courses) {
    course.button.click();
    assert.equal(scrolls.shift(), "nearest");
    assert.equal(course.chapter.classList.contains("turning"), false);
    assert.equal(course.lesson.inert, false);
    assert.equal(course.figure.inert, false);
    assert.equal(focused(), course.title);
    course.back.click();
    assert.equal(scrolls.length, 0);
    assert.equal(course.lesson.inert, true);
    assert.equal(course.figure.inert, true);
    assert.equal(focused(), course.button);
  }
});

test("Plus opens its illustrated book without waiting for Pro's delivery", () => {
  const { chapters, courses, finishDelivery, scrolls } = bookFixture(true, "research");
  assert.equal(finishDelivery, undefined);
  assert.ok(chapters[1].classList.contains("opening"));
  courses[1].button.click();
  assert.ok(chapters[0].classList.contains("turning"));
  assert.equal(courses[1].lesson.inert, false);
  assert.equal(scrolls.length, 0);
});

test("finishing the book entrance does not close a lesson the reader already picked", () => {
  const { courses, finishDelivery } = bookFixture(true);
  const programming = courses[1];
  programming.button.click();
  finishDelivery();
  assert.equal(programming.lesson.inert, false);
  assert.equal(programming.figure.inert, false);
});

for (const motion of [true, false]) {
  test("only the current spread is interactive, with motion " + (motion ? "on" : "off"), () => {
    const { chapters, courses, focused, scrolls } = bookFixture(motion);
    for (const [index, selected] of courses.entries()) {
      selected.button.click();
      assert.equal(scrolls.length, 0);
      assert.equal(focused(), selected.title);
      assert.equal(selected.chapter.classList.contains("turning"), motion);
      for (const item of chapters) {
        assert.equal(item.classList.contains("open"), item === selected.chapter);
        assert.equal(item.querySelector(".course-cover").inert, true);
      }
      for (const item of courses) {
        assert.equal(item.lesson.inert, item !== selected);
        assert.equal(item.figure.inert, item !== selected);
      }
      if (index === 1) selected.chapter.keydown({ key: "Escape" });
      else selected.back.click();
      assert.equal(focused(), selected.button);
      for (const item of chapters) assert.equal(item.querySelector(".course-cover").inert, false);
      for (const item of courses) {
        assert.equal(item.lesson.inert, true);
        assert.equal(item.figure.inert, true);
      }
    }
  });
}
