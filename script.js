const year = document.querySelector("#year");
if (year) {
  year.textContent = new Date().getFullYear();
}

const links = Array.from(document.querySelectorAll(".nav-links a"));
const sections = links
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

const observer = new IntersectionObserver(
  (entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (!visible) {
      return;
    }

    links.forEach((link) => {
      link.classList.toggle(
        "active",
        link.getAttribute("href") === `#${visible.target.id}`,
      );
    });
  },
  {
    rootMargin: "-28% 0px -58% 0px",
    threshold: [0.1, 0.2, 0.4, 0.6],
  },
);

sections.forEach((section) => observer.observe(section));

const wordCloud = document.querySelector(".word-cloud");
const canUsePointerMotion = window.matchMedia(
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
).matches;

if (wordCloud && canUsePointerMotion && window.WordCloudMotion) {
  wordCloud.dataset.motion = "ready";
  const words = Array.from(wordCloud.querySelectorAll(".word"));
  let wordCenters = [];
  let pointer = { x: 0, y: 0 };
  let animationFrame = 0;

  const cacheWordCenters = () => {
    wordCenters = words.map((word) => {
      const bounds = word.getBoundingClientRect();
      return {
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2,
      };
    });
  };

  const renderWordMotion = () => {
    words.forEach((word, index) => {
      const motion = window.WordCloudMotion.getMagneticTransform(
        wordCenters[index],
        pointer,
      );

      word.style.setProperty("--word-x", `${motion.x.toFixed(2)}px`);
      word.style.setProperty("--word-y", `${motion.y.toFixed(2)}px`);
      word.style.setProperty("--word-scale", motion.scale.toFixed(3));
    });
    animationFrame = 0;
  };

  wordCloud.addEventListener("pointerenter", cacheWordCenters);
  wordCloud.addEventListener("pointermove", (event) => {
    pointer = { x: event.clientX, y: event.clientY };
    if (!animationFrame) {
      animationFrame = window.requestAnimationFrame(renderWordMotion);
    }
  });
  wordCloud.addEventListener("pointerleave", () => {
    window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    words.forEach((word) => {
      word.style.removeProperty("--word-x");
      word.style.removeProperty("--word-y");
      word.style.removeProperty("--word-scale");
    });
  });
}

const publicationList = document.querySelector("#publication-list");
const morePublicationsButton = document.querySelector(".more-publications");

if (publicationList && morePublicationsButton && window.PublicationReveal) {
  const publicationItems = Array.from(
    publicationList.querySelectorAll(".publication-item"),
  );
  const publicationYears = Array.from(
    publicationList.querySelectorAll(".publication-year"),
  );
  let revealClicks = 0;

  const updateVisiblePublications = () => {
    const visibleCount =
      window.PublicationReveal.getVisiblePublicationCount(
        publicationItems.length,
        revealClicks,
      );

    publicationItems.forEach((item, index) => {
      item.hidden = index >= visibleCount;
    });

    publicationYears.forEach((year) => {
      year.hidden = !year.querySelector(".publication-item:not([hidden])");
    });

    morePublicationsButton.hidden = visibleCount >= publicationItems.length;
  };

  morePublicationsButton.addEventListener("click", () => {
    revealClicks += 1;
    updateVisiblePublications();
  });

  updateVisiblePublications();
}
