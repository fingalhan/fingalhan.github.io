document.querySelector("#year").textContent = new Date().getFullYear();

// Keep section links usable with a keyboard and with a narrow screen.
const header = document.querySelector(".site-header");
const menu = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav-links");
const links = Array.from(nav.querySelectorAll("a"));
const sections = links.map(link => document.querySelector(link.hash));
const mobile = matchMedia("(max-width: 860px)");

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "收起导航" : "展开导航");
  if (open) nav.querySelector("[aria-current]").focus({ preventScroll: true });
}

menu.hidden = false;
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
mobile.addEventListener("change", () => setMenu(false));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) setMenu(false);
});
header.addEventListener("focusout", event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});

// Sections sharing a row prefer the anchor that brought the reader there.
function updateNav() {
  const top = header.offsetHeight + 30;
  // Use layout positions so a card's hover tilt cannot change the active link.
  const positions = sections.map(section => section.offsetTop - window.scrollY);
  const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const target = links.findIndex(link => link.hash === location.hash);
  let active = 0;

  positions.forEach((position, i) => {
    if (position <= top && position > positions[active]) active = i;
  });
  // The book can fit in full before the footer comes into view.
  const last = sections.length - 1;
  const bookInView = positions[last] <= window.innerHeight / 4 &&
    positions[last] + sections[last].offsetHeight <= window.innerHeight;
  if (bottom || bookInView) active = last;
  if (target >= 0 && (positions[active] === positions[target] ||
      (bottom && positions[target] >= 0 && positions[target] < window.innerHeight))) {
    active = target;
  }
  links.forEach((link, i) => {
    if (i === active && !link.hasAttribute("aria-current")) link.setAttribute("aria-current", "location");
    if (i !== active) link.removeAttribute("aria-current");
  });
}

window.addEventListener("scroll", updateNav, { passive: true });
window.addEventListener("resize", updateNav);
window.addEventListener("hashchange", updateNav);
window.addEventListener("pageshow", updateNav);

const copyButton = document.querySelector(".copy-email");
const feedback = document.querySelector(".copy-feedback");
const address = document.querySelector("#contact a");
let feedbackTimer;

copyButton.hidden = false;
copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(address.textContent.trim());
    feedback.textContent = "邮箱已复制";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(address);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = "请手动复制";
  }
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { feedback.textContent = ""; }, 2000);
});

// Derive the year controls from the publication list so new years need no JS changes.
const filter = document.querySelector(".year-filter");
const years = Array.from(document.querySelectorAll(".publication-year"));
const items = Array.from(document.querySelectorAll(".publication-item"));
const more = document.querySelector(".more-publications");
let revealClicks = 0;
let selectedYear = null;

function showPapers() {
  const limit = window.PublicationReveal.getVisiblePublicationCount(items.length, revealClicks);
  items.forEach((item, index) => {
    item.hidden = selectedYear ? !selectedYear.contains(item) : index >= limit;
  });
  years.forEach(year => {
    year.hidden = !year.querySelector(".publication-item:not([hidden])");
  });
  more.hidden = Boolean(selectedYear) || limit >= items.length;
  updateNav();
}

for (const year of [null, ...years]) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = year ? year.querySelector("h3").textContent.replace("年", "").trim() : "全部";
  button.setAttribute("aria-pressed", String(!year));
  button.setAttribute("aria-controls", "publication-list");
  button.addEventListener("click", () => {
    filter.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    selectedYear = year;
    showPapers();
  });
  filter.append(button);
}
filter.hidden = false;
more.addEventListener("click", () => {
  const firstNew = items.find(item => item.hidden);
  revealClicks++;
  showPapers();
  if (more.hidden || more.matches(":focus-visible")) {
    firstNew?.querySelector("a").focus({ preventScroll: true });
  }
});
showPapers();

// Motion is optional. A saved choice overrides the OS preference.
const motionButton = document.querySelector(".motion-toggle");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const pointer = matchMedia("(hover: hover) and (pointer: fine)");
const cards = document.querySelectorAll(".panel, .publication-item");
const words = Array.from(document.querySelectorAll(".word"));
const petals = document.querySelector(".petals");
const mascot = document.querySelector(".mascot");
let motionEnabled;
let savedMotion;
let greetTimer;

for (let i = 0; i < 12; i++) {
  const petal = document.createElement("i");
  petal.className = "petal";
  petal.style.left = (i * 8 + 4) + "%";
  petal.style.animationDelay = -(i * 4.7) + "s";
  petal.style.animationDuration = (11 + (i * 3) % 7) + "s";
  petals.append(petal);
}

function resetCard(card) {
  card.classList.remove("lit");
  if (card.id === "research") {
    words.forEach(word => {
      word.style.removeProperty("--word-x");
      word.style.removeProperty("--word-y");
      word.style.removeProperty("--word-scale");
    });
  }
}

function applyMotion() {
  motionEnabled = savedMotion ? savedMotion === "on" : !reduced.matches;
  document.documentElement.classList.toggle("motion-off", !motionEnabled);
  document.documentElement.classList.toggle("motion-on", motionEnabled);
  motionButton.setAttribute("aria-pressed", String(motionEnabled));
  motionButton.title = motionEnabled ? "关闭页面动效" : "开启页面动效";
  if (!motionEnabled) {
    cards.forEach(resetCard);
    mascot.querySelectorAll(".twinkle").forEach(star => star.remove());
  }
}

try { savedMotion = localStorage.getItem("page-motion"); } catch { /* Storage can be blocked. */ }
motionButton.hidden = false;
motionButton.addEventListener("click", () => {
  savedMotion = motionEnabled ? "off" : "on";
  applyMotion();
  try { localStorage.setItem("page-motion", savedMotion); } catch { /* Keep the session setting. */ }
});
reduced.addEventListener("change", applyMotion);
applyMotion();

mascot.addEventListener("click", () => {
  if (mascot.classList.contains("greet")) return;
  mascot.classList.add("greet");
  clearTimeout(greetTimer);
  greetTimer = setTimeout(() => mascot.classList.remove("greet"), 2600);
  if (!motionEnabled || !mascot.animate) return;
  for (let i = 0; i < 10; i++) {
    const star = document.createElement("i");
    star.className = "twinkle";
    star.style.top = "45%";
    star.style.left = "50%";
    star.style.backgroundColor = ["#ff85a8", "#ffc960", "#b78cee"][i % 3];
    mascot.append(star);
    const angle = (i / 10) * Math.PI * 2;
    const dx = Math.cos(angle) * 850;
    const dy = Math.sin(angle) * 750;
    const effect = star.animate([
      { transform: "scale(0)", opacity: 0 },
      { transform: `translate(${dx * .72}%, ${dy * .72}%) scale(1.25)`, opacity: 1, offset: .48 },
      { transform: `translate(${dx}%, ${dy}%) scale(.6)`, opacity: 0 }
    ], { duration: 1000, easing: "ease-out" });
    effect.onfinish = () => star.remove();
  }
});

// Cache the resting geometry, otherwise a tilted surface feeds back into the pointer position.
cards.forEach(card => {
  let bounds;
  let scrollAtEntry;
  let centers;
  let frame;
  card.addEventListener("pointerenter", () => {
    if (!motionEnabled || !pointer.matches) return;
    bounds = card.getBoundingClientRect();
    scrollAtEntry = window.scrollY;
    if (card.id === "research") {
      centers = words.map(word => {
        const box = word.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      });
    }
  });
  card.addEventListener("pointermove", event => {
    if (!motionEnabled || !pointer.matches || !bounds) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!motionEnabled) return;
      const x = (event.clientX - bounds.left) / bounds.width;
      const pointerY = event.clientY + window.scrollY - scrollAtEntry;
      const y = (pointerY - bounds.top) / bounds.height;
      card.style.setProperty("--x", x * 100 + "%");
      card.style.setProperty("--y", y * 100 + "%");
      card.style.setProperty("--rx", (0.5 - y) * 4 + "deg");
      card.style.setProperty("--ry", (x - 0.5) * (bounds.width > 750 ? 1.5 : 4) + "deg");
      card.classList.add("lit");
      if (!centers) return;
      words.forEach((word, index) => {
        const motion = window.WordCloudMotion.getMagneticTransform(
          centers[index], { x: event.clientX, y: pointerY },
        );
        word.style.setProperty("--word-x", motion.x * .45 + "px");
        word.style.setProperty("--word-y", motion.y * .45 + "px");
        word.style.setProperty("--word-scale", motion.scale);
      });
    });
  });
  card.addEventListener("pointerleave", () => {
    cancelAnimationFrame(frame);
    resetCard(card);
  });
});
