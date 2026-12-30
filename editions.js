// Both editions share the actual articles, filter controls and open lesson.
// A new page load always starts with the research notebook.
(() => {
  const root = document.documentElement;
  const switcher = document.querySelector(".edition-switch");
  const options = [...switcher.querySelectorAll("[data-version]")];
  const team = document.getElementById("students");
  const avatars = team.querySelectorAll(".student-avatar");
  const paw = document.querySelector(".garden-paw");
  const head = document.querySelector(".site-header");

  function render() {
    const garden = root.dataset.edition === "garden";
    for (const button of options) {
      button.setAttribute("aria-pressed", String(button.dataset.version === root.dataset.edition));
    }
    team.classList.toggle("mallet-ready", garden);
    for (const avatar of avatars) {
      avatar.inert = !garden;
      avatar.classList.remove("swinging", "has-bump");
    }
  }

  // Keep a visible article or section in place when the two layouts differ in height.
  function switchTo(version) {
    if (version === root.dataset.edition) return;
    const top = head.getBoundingClientRect().bottom;
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    const marker = [...document.querySelectorAll(
      "#bio, #research, .papers-heading, .publication-item, #students .section-heading, .cohort, #teaching, .site-footer"
    )].find(el => {
      const rect = el.getBoundingClientRect();
      return rect.height && rect.bottom > top && rect.top < window.innerHeight;
    });
    const start = marker?.getBoundingClientRect().top;
    const y = window.scrollY;
    root.dataset.edition = version;
    render();
    let next = y;
    if (atEnd) next = root.scrollHeight;
    else if (marker && y > 0) next += marker.getBoundingClientRect().top - start;
    window.scrollTo({top:next, behavior:"instant"});
    if (root.classList.contains("motion-on")) {
      const page = document.querySelector("main");
      page.animate?.([{ opacity:.65 }, { opacity:1 }], { duration:360, easing:"ease-out" });
    }
  }

  for (const button of options) {
    button.addEventListener("click", () => switchTo(button.dataset.version));
  }
  paw.addEventListener("click", () => {
    switchTo("garden");
    options.find(button => button.dataset.version === "garden").focus({ preventScroll:true });
  });
  render();
  switcher.hidden = false;
})();
