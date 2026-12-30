(() => {
  const book = document.querySelector(".course-book");
  const chapters = [...book.querySelectorAll(".course-chapter")];
  const right = chapters[1];
  const root = document.documentElement;
  const motion = () => root.dataset.edition !== "go" && root.classList.contains("motion-on");
  const courses = chapters.flatMap(chapter => [...chapter.querySelectorAll("[data-demo]")].map(figure => {
    const id = figure.dataset.demo + "-lesson";
    const button = chapter.querySelector('[aria-controls="' + id + '"]');
    return { chapter, figure, button, lesson: chapter.querySelector("#" + id) };
  }));
  let current;

  // Keep both faces mounted during the rotation. Only the visible spread is interactive.
  function turn(course, open, focus = true) {
    current = open ? course : null;
    right.classList.remove("opening");
    for (const item of chapters) {
      const selected = item === course.chapter;
      item.classList.toggle("raised", selected);
      item.classList.toggle("turning", selected && motion());
      item.classList.toggle("open", selected && open);
      item.querySelector(".course-cover").inert = open;
    }
    for (const item of courses) {
      item.figure.inert = item !== current;
      item.lesson.inert = item !== current;
    }
    if (focus) {
      const target = open ? course.lesson.querySelector("h4") : course.button;
      target.focus({ preventScroll: true });
      // In Go, the stacked demo can extend below the former directory.
      if (open && root.dataset.edition === "go") book.scrollIntoView({ block: "nearest" });
    }
  }

  for (const course of courses) {
    course.button.addEventListener("click", () => turn(course, true));
    course.lesson.querySelector(".course-back").addEventListener("click", () => turn(course, false));
  }
  for (const chapter of chapters) {
    chapter.addEventListener("keydown", event => {
      if (event.key === "Escape" && current?.chapter === chapter) turn(current, false);
    });
    chapter.addEventListener("transitionend", event => {
      if (event.target.classList.contains("course-sheet")) chapter.classList.remove("turning");
    });
  }

  // Wait for anchor scrolling to bring the book into view before opening the first leaf.
  function showContents() {
    if (current || !motion() || book.contains(document.activeElement)) return;
    chapters[0].classList.remove("raised");
    right.classList.add("raised", "opening");
  }
  function finishOpening(event) {
    if (event.animationName === "open-book") right.classList.remove("opening");
  }
  right.addEventListener("animationend", finishOpening);
  right.addEventListener("animationcancel", finishOpening);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < .25) return;
      observer.unobserve(book);
      if (root.dataset.edition === "garden" && motion() && window.bringCourseBook && !current) {
        window.bringCourseBook(showContents);
      } else showContents();
    }, { threshold: .25 });
    observer.observe(book);
    for (const link of document.querySelectorAll('a[href="#teaching"]')) {
      link.addEventListener("click", () => {
        if (current) turn(current, false, false);
        observer.unobserve(book);
        observer.observe(book);
      });
    }
    book.addEventListener("click", () => observer.unobserve(book));
  }
})();
