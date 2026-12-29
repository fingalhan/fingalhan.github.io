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
  // Use local wall time, including on days when the UTC offset changes.
  function clockPeriod(now) {
    const hour = now.getHours();
    const day = hour >= 6 && hour < 18;
    const next = new Date(now.getTime());
    if (hour >= 18) next.setDate(next.getDate() + 1);
    next.setHours(day ? 18 : 6, 0, 0, 0);
    return { theme: day ? "day" : "night", until: next.getTime() };
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { currentSeason, resolveSeason, clockPeriod };
    return;
  }

  const key = "garden-season";
  const themeKey = "garden-theme";
  const root = document.documentElement;
  let choice = "auto";
  let override = null;
  try {
    const saved = localStorage.getItem(key);
    if (Object.hasOwn(seasons, saved)) choice = saved;
    // Old plain "day"/"night" values had no expiry. Start those visits on the clock.
    override = JSON.parse(localStorage.getItem(themeKey) || "null");
  } catch { /* Storage may be disabled or contain an older preference. */ }

  function save(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch { /* Keep the selection in memory for this visit. */ }
  }

  let controls, lastMonth, lastBoundary;
  function draw(now = new Date()) {
    const month = now.getMonth() + 1;
    const season = resolveSeason(choice, month);
    const [label, color] = seasons[season];
    const period = clockPeriod(now);
    lastMonth = month;
    lastBoundary = period.until;
    if (override && (override.until !== period.until || !["day", "night"].includes(override.theme))) {
      override = null;
    }
    const theme = override ? override.theme : period.theme;
    const night = theme === "night";
    root.dataset.season = season;
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = night ? "#18192f" : color;
    if (!controls) return;

    const { trigger, items, toggle } = controls;
    toggle.setAttribute("aria-checked", String(night));
    toggle.title = override
      ? "手动模式，" + (period.theme === "day" ? "18:00" : "06:00") + " 恢复自动。点击立即恢复"
      : "跟随本地时间，06:00 日间，18:00 夜间。点击切换到" + (night ? "日间" : "夜间");
    document.getElementById("month-season").textContent = seasons[currentSeason(month)][0];
    document.getElementById("season-name").textContent = label;
    trigger.querySelector("use").setAttribute("href", "#icon-" + season);
    trigger.setAttribute("aria-label", "切换花园季节，当前为" + label + (choice === "auto" ? "（跟随月份）" : ""));
    for (const item of items) item.setAttribute("aria-checked", String(item.value === choice));
  }
  draw();

  function bindPicker({ trigger, items }) {
    const picker = trigger.parentElement;
    const menu = document.getElementById("season-menu");
    function open() {
      menu.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      items.find(item => item.value === choice).focus();
    }
    function close(restoreFocus = false) {
      trigger.setAttribute("aria-expanded", "false");
      menu.hidden = true;
      if (restoreFocus) trigger.focus({ preventScroll: true });
    }

    trigger.addEventListener("click", () => menu.hidden ? open() : close());
    for (const item of items) {
      item.addEventListener("click", () => {
        choice = item.value;
        save(key, choice === "auto" ? null : choice);
        draw();
        close(true);
      });
    }
    picker.addEventListener("keydown", event => {
      if (event.key === "Escape" && !menu.hidden) {
        event.preventDefault();
        close(true);
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      if (menu.hidden) return open();
      if (event.key === "Home") return items[0].focus();
      if (event.key === "End") return items.at(-1).focus();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const index = (items.indexOf(event.target) + step + items.length) % items.length;
      items[index].focus();
    });
    picker.addEventListener("focusout", event => {
      if (event.relatedTarget && !picker.contains(event.relatedTarget)) close();
    });
    document.addEventListener("click", event => {
      if (!menu.hidden && !picker.contains(event.target)) close();
    });
    picker.hidden = false;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.querySelector(".theme-switch");
    controls = {
      trigger: document.getElementById("season"),
      items: Array.from(document.querySelectorAll("#season-menu button")),
      toggle,
    };
    bindPicker(controls);
    draw();
    toggle.addEventListener("click", () => {
      const now = new Date();
      const period = clockPeriod(now);
      const theme = root.dataset.theme === "night" ? "day" : "night";
      override = theme === period.theme ? null : { theme, until: period.until };
      save(themeKey, override && JSON.stringify(override));
      draw(now);
    });
    toggle.hidden = false;

    // Recheck on the minute to pick up clock/time zone changes and midnight.
    let timer;
    function syncClock() {
      clearTimeout(timer);
      if (document.hidden) return;
      const now = new Date();
      if (now.getMonth() + 1 !== lastMonth || clockPeriod(now).until !== lastBoundary) draw(now);
      timer = setTimeout(syncClock, 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
    }
    document.addEventListener("visibilitychange", syncClock);
    window.addEventListener("pageshow", syncClock);
    syncClock();
  });
})();
