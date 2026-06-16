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
