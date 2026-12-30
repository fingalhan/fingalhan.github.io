document.querySelector("#year").textContent = new Date().getFullYear();

// Keep section links usable with a keyboard and with a narrow screen.
const header = document.querySelector(".site-header");
const menu = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav-links");
const contactPicker = document.querySelector(".contact-picker");
const closeContact = contactPicker.querySelector(".contact-close");
const links = Array.from(nav.querySelectorAll("a"));
const sections = links.map(link => document.querySelector(link.hash));
const mobile = matchMedia("(max-width: 860px)");

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "收起导航" : "展开导航");
  if (open) nav.querySelector("[aria-current]").focus({ preventScroll: true });
}

menu.hidden = false;
closeContact.hidden = false;
function dismissContact() {
  contactPicker.open = false;
  contactPicker.querySelector("summary").focus({ preventScroll: true });
}
closeContact.addEventListener("click", dismissContact);
contactPicker.addEventListener("focusout", event => {
  if (event.relatedTarget && !contactPicker.contains(event.relatedTarget)) contactPicker.open = false;
});
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
mobile.addEventListener("change", () => setMenu(false));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) setMenu(false);
  if (!contactPicker.contains(event.target)) contactPicker.open = false;
});
header.addEventListener("focusout", event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && contactPicker.open) dismissContact();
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

function bindEmailCopy(container, addressSelector) {
  const button = container.querySelector(".copy-email, .contact-copy");
  const address = container.querySelector(addressSelector);
  const feedback = container.querySelector('[role="status"]');
  const idle = feedback.textContent;
  let timer;
  button.hidden = false;
  button.addEventListener("click", async () => {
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
    clearTimeout(timer);
    timer = setTimeout(() => { feedback.textContent = idle; }, 2000);
  });
}
bindEmailCopy(document.querySelector("#contact"), "a");
bindEmailCopy(contactPicker, ".contact-address");

window.PublicationBrowser.init(updateNav);

// Motion is optional. A saved choice overrides the OS preference.
const motionButton = document.querySelector(".motion-toggle");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const pointer = matchMedia("(hover: hover) and (pointer: fine)");
const cards = document.querySelectorAll(".panel, .portrait");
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

// Each listing has its own button and timers, even if two listings share a portrait.
const students = document.querySelector("#students");
for (const image of students.querySelectorAll(".cohort li > img")) {
  const avatar = document.createElement("button");
  const name = image.parentElement.querySelector("h4").textContent;
  avatar.type = "button";
  avatar.className = "student-avatar";
  avatar.setAttribute("aria-label", `敲一敲${name}的头像`);
  image.draggable = false;
  image.replaceWith(avatar);
  avatar.append(image);

  let swingTimer, bumpTimer;
  avatar.addEventListener("click", event => {
    clearTimeout(swingTimer);
    clearTimeout(bumpTimer);
    if (avatar.classList.contains("has-bump")) {
      avatar.classList.remove("swinging", "has-bump");
      void avatar.offsetWidth; // Restart the animations even on a fast double tap.
    }
    if (motionEnabled) {
      // Swap the cursor for the same mallet, starting at the actual contact point.
      const mouse = event.detail && event.pointerType !== "touch" && pointer.matches;
      avatar.style.setProperty("--mallet-x", mouse ? event.offsetX + "px" : "95%");
      avatar.style.setProperty("--mallet-y", mouse ? event.offsetY + "px" : "0%");
      avatar.classList.add("swinging");
      swingTimer = setTimeout(() => avatar.classList.remove("swinging"), 380);
    }
    avatar.classList.add("has-bump");
    bumpTimer = setTimeout(() => avatar.classList.remove("has-bump"), 3200);
  });
}

mascot.addEventListener("click", () => {
  if (mascot.classList.contains("greet")) return;
  const { edition, theme } = document.documentElement.dataset;
  const greeting = mascot.querySelector(".greeting");
  greeting.textContent = edition === "go" && theme === "night" ? "晚上好呀！" : "你好呀！";
  mascot.classList.add("greet");
  clearTimeout(greetTimer);
  greetTimer = setTimeout(() => {
    mascot.classList.remove("greet");
    greeting.textContent = "";
  }, 2600);
  if (edition !== "garden" || !motionEnabled || !mascot.animate) return;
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
  const isPortrait = card.classList.contains("portrait");
  let bounds;
  let scrollAtEntry;
  let centers;
  let frame;
  card.addEventListener("pointerenter", () => {
    if (!motionEnabled || !pointer.matches || (!isPortrait && document.documentElement.dataset.edition !== "garden")) return;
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
    if (!motionEnabled || !pointer.matches || !bounds || event.target.closest(".topic-preview")) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!motionEnabled) return;
      const x = (event.clientX - bounds.left) / bounds.width;
      const pointerY = event.clientY + window.scrollY - scrollAtEntry;
      const y = (pointerY - bounds.top) / bounds.height;
      // Keep the card still when interacting with the mascot outside its rim.
      if (isPortrait && (event.target.closest(".mascot") ||
          (document.documentElement.dataset.edition === "garden" && Math.hypot(x - .5, y - .5) > .5))) {
        resetCard(card);
        return;
      }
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
    bounds = null;
    resetCard(card);
  });
});
