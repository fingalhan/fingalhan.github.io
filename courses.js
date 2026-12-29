(() => {
  const book = document.querySelector(".course-book");
  const chapters = [...book.querySelectorAll(".course-chapter")];
  const right = chapters[1];
  const motion = () => document.documentElement.classList.contains("motion-on");

  // Keep both faces mounted during the rotation. Only the visible spread is interactive.
  function turn(chapter, open, focus = true) {
    right.classList.remove("opening");
    for (const item of chapters) {
      const selected = item === chapter;
      item.classList.toggle("raised", selected);
      item.classList.toggle("turning", selected && motion());
      item.classList.toggle("open", selected && open);
      item.querySelector(".course-cover").inert = open;
      item.querySelector(".course-figure").inert = !(selected && open);
      item.querySelector(".course-lesson").inert = !(selected && open);
    }
    if (focus) {
      const target = chapter.querySelector(open ? ".course-lesson h4" : ".course-cover");
      target.focus({ preventScroll: true });
    }
  }

  for (const chapter of chapters) {
    chapter.querySelector(".course-cover").addEventListener("click", () => turn(chapter, true));
    chapter.querySelector(".course-back").addEventListener("click", () => turn(chapter, false));
    chapter.addEventListener("keydown", event => {
      if (event.key === "Escape" && chapter.classList.contains("open")) turn(chapter, false);
    });
    chapter.addEventListener("transitionend", event => {
      if (event.target.classList.contains("course-sheet")) chapter.classList.remove("turning");
    });
  }

  // Wait for anchor scrolling to bring the book into view before opening the first leaf.
  function showContents() {
    const open = book.querySelector(".open");
    if (open) return turn(open, false, false);
    if (!motion()) return;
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
      if (motion() && window.bringCourseBook && !book.querySelector(".open")) {
        window.bringCourseBook(showContents);
      } else showContents();
    }, { threshold: .25 });
    observer.observe(book);
    for (const link of document.querySelectorAll('a[href="#teaching"]')) {
      link.addEventListener("click", () => {
        observer.unobserve(book);
        observer.observe(book);
      });
    }
    book.addEventListener("click", () => observer.unobserve(book));
  }
})();
