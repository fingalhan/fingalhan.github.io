// Pick the artwork before the browser parses the page styles.
(function () {
  const seasons = {
    spring: ["春樱", "#fff7fa"],
    summer: ["夏荫", "#f3fbfc"],
    autumn: ["秋叶", "#fff7f0"],
    winter: ["冬雪", "#f4f7ff"],
  };
  function currentSeason(month) {
    return ["winter", "spring", "summer", "autumn"][Math.floor(month % 12 / 3)];
  }
  function resolveSeason(choice, month) {
    return Object.hasOwn(seasons, choice) ? choice : currentSeason(month);
  }
  function resolveTheme(preference, darkSystem) {
    if (preference === "day" || preference === "night") return preference;
    return darkSystem ? "night" : "day";
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { currentSeason, resolveSeason, resolveTheme };
    return;
  }
  const key = "garden-season";
  const themeKey = "garden-theme";
  const darkSystem = matchMedia("(prefers-color-scheme: dark)");
  let choice = "auto";
  let preference;
  try {
    const saved = localStorage.getItem(key);
    if (Object.hasOwn(seasons, saved)) choice = saved;
    preference = localStorage.getItem(themeKey);
  } catch { /* Site storage is optional. */ }

  function draw() {
    const month = new Date().getMonth() + 1;
    const season = resolveSeason(choice, month);
    const [label, color] = seasons[season];
    const theme = resolveTheme(preference, darkSystem.matches);
    const night = theme === "night";
    document.documentElement.dataset.season = season;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = night ? "#18192f" : color;
    const select = document.getElementById("season");
    if (!select) return;
    const toggle = document.querySelector(".theme-switch");
    toggle.setAttribute("aria-checked", String(night));
    toggle.title = night ? "切换到日间模式" : "切换到夜间模式";
    toggle.hidden = false;
    select.value = choice;
    select.options[0].textContent = "跟随月份 · " + seasons[currentSeason(month)][0];
    document.getElementById("season-name").textContent = label;
    document.querySelector(".season-switch use").setAttribute("href", "#icon-" + season);
    select.title = "切换花园季节，当前为" + label + (choice === "auto" ? "（跟随月份）" : "");
    select.parentElement.hidden = false;
  }
  draw();
  document.addEventListener("DOMContentLoaded", () => {
    draw();
    darkSystem.addEventListener("change", draw);
    document.querySelector(".theme-switch").addEventListener("click", () => {
      preference = document.documentElement.dataset.theme === "night" ? "day" : "night";
      draw();
      try { localStorage.setItem(themeKey, preference); } catch { /* Keep this visit's theme. */ }
    });
    document.getElementById("season").addEventListener("change", event => {
      choice = event.target.value;
      draw();
      try {
        if (choice === "auto") localStorage.removeItem(key);
        else localStorage.setItem(key, choice);
      } catch { /* Keep the chosen season for this visit. */ }
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && choice === "auto") draw();
    });
  });
})();
