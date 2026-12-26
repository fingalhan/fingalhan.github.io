(() => {
  if (!("IntersectionObserver" in window)) return;

  const poses = {
    smile: "趴着微笑",
    wave: "眨眼挥爪",
    inspect: "举着放大镜",
    read: "捧着书笑",
  };
  const visible = new Set();
  const viewer = document.getElementById("model-viewer");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "bell-peek";
  const invitation = "拍拍我";
  let pose;
  let timer;

  function pick(items, previous) {
    const alternatives = items.filter(item => item !== previous);
    return alternatives.length ? alternatives[Math.floor(Math.random() * alternatives.length)] : previous;
  }

  function changePose() {
    pose = pick(Object.keys(poses), pose);
    button.setAttribute("aria-label", invitation + "，给玲娜贝儿换个表情。她正在" + poses[pose]);
    const face = document.createElement("span");
    face.className = "bell-face";
    face.dataset.pose = pose;
    const bubble = document.createElement("span");
    bubble.className = "bell-bubble";
    bubble.textContent = invitation;
    button.replaceChildren(face, bubble);
  }

  function paused() {
    return document.hidden || viewer.open || !document.documentElement.classList.contains("motion-on");
  }

  function inUse() {
    return button.matches(":focus-visible") || (mouse.matches && button.matches(":hover"));
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (inUse()) return schedule();
      button.classList.add("leaving");
      timer = setTimeout(() => show(!inUse()), 260);
    }, 5500 + Math.random() * 3500);
  }

  function show(move = false) {
    clearTimeout(timer);
    button.classList.remove("leaving");
    if (paused() || !visible.size) {
      button.remove();
      return;
    }
    if (move || !visible.has(button.parentElement)) {
      const next = pick([...visible], button.parentElement);
      next.append(button);
      changePose();
    }
    schedule();
  }

  button.addEventListener("click", () => {
    button.classList.remove("leaving");
    changePose();
    schedule();
  });

  // Observe the actual corner, not the whole card. Filtered papers disappear automatically.
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .75) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    if (!visible.has(button.parentElement)) show();
  }, { rootMargin: "-76px 0px 0px", threshold: .75 });

  for (const card of document.querySelectorAll(".panel, .publication-item, .course-book")) {
    const perch = document.createElement("span");
    perch.className = "bell-perch";
    card.append(perch);
    observer.observe(perch);
  }

  const sync = () => show();
  const settings = new MutationObserver(sync);
  settings.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  settings.observe(viewer, { attributes: true, attributeFilter: ["open"] });
  document.addEventListener("visibilitychange", sync);
})();
