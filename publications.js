(function () {
  // Return indices, preserving the original order within each year.
  function matchingIndices(papers, topic, year) {
    const found = [];
    papers.forEach((paper, index) => {
      if ((!topic || paper.topics.includes(topic)) && (!year || paper.year === year)) found.push(index);
    });
    return found;
  }

  function groupYear(group) {
    return group.getAttribute("aria-labelledby").replace(/^publications-/, "");
  }

  function init(updateNav) {
    const filter = document.querySelector(".year-filter");
    const groups = Array.from(document.querySelectorAll(".publication-year"));
    const items = Array.from(document.querySelectorAll(".publication-item"));
    const entries = items.map(item => ({
      year: groupYear(item.closest(".publication-year")),
      topics: item.querySelector("[data-topics]").dataset.topics.split(" "),
    }));
    const more = document.querySelector(".more-publications");
    const topicPreview = document.querySelector(".topic-preview");
    const overviewLink = document.querySelector("#topic-link");
    const summary = document.querySelector(".topic-summary");
    const empty = document.querySelector("#no-results");
    const clear = document.querySelector("#clear-topic");
    const directionButtons = new Map();
    const yearButtons = new Map();
    let year = "", topic = "", revealClicks = 0;
    let expanded = false;

    function showPapers() {
      const matching = matchingIndices(entries, topic, year);
      const limit = topic || year || expanded ? matching.length :
        window.PublicationReveal.getVisiblePublicationCount(matching.length, revealClicks);
      const visible = new Set(matching.slice(0, limit));
      items.forEach((item, index) => { item.hidden = !visible.has(index); });
      groups.forEach(group => { group.hidden = !group.querySelector(".publication-item:not([hidden])"); });
      more.hidden = limit >= matching.length;
      yearButtons.forEach((button, key) => button.setAttribute("aria-pressed", String(key === year)));
      directionButtons.forEach((button, key) => button.setAttribute("aria-pressed", String(key === topic)));
      const label = topic ? directionButtons.get(topic).textContent.trim() : "";
      const count = matchingIndices(entries, topic, "").length;
      summary.hidden = !topic;
      summary.querySelector("span").textContent = topic ? label + " · " + matching.length + " 篇" : "";
      empty.hidden = matching.length > 0;
      if (!matching.length) {
        empty.querySelector("p").textContent = (year ? year + " 年" : "本页") + "暂未收录「" + label + "」方向的代表论文。";
        empty.querySelector("button").textContent = count ? "查看该方向全部年份" : "查看全部论文";
      }
      overviewLink.querySelector("span").textContent = topic
        ? (count ? "查看相关论文（" + count + "）" : "暂未收录，查看全部论文")
        : "浏览全部论文（" + count + "）";
      updateNav();
    }

    function chooseTopic(next) {
      topic = next;
      year = "";
      revealClicks = 0;
      expanded = false;
      window.ResearchArt.render(topicPreview, topic || "all");
      showPapers();
    }
    function focusResults() {
      document.querySelector("#papers-title").focus({ preventScroll: true });
    }

    for (const item of document.querySelectorAll(".word-cloud .word")) {
      const key = item.dataset.topic;
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-controls", "topic-caption publication-list");
      button.append(...item.childNodes);
      item.append(button);
      directionButtons.set(key, button);
      button.addEventListener("click", () => chooseTopic(key === topic ? "" : key));
    }
    const yearKeys = groups.map(groupYear);
    for (const key of ["", ...yearKeys]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = key || "全部";
      button.setAttribute("aria-controls", "publication-list");
      button.addEventListener("click", () => {
        year = key;
        expanded = !key;
        revealClicks = 0;
        showPapers();
      });
      filter.append(button);
      yearButtons.set(key, button);
    }
    overviewLink.addEventListener("click", showAllYears);
    clear.addEventListener("click", () => {
      topic = "";
      expanded = true;
      window.ResearchArt.render(topicPreview, "all");
      showPapers();
      focusResults();
    });
    function showAllYears() {
      if (topic && !matchingIndices(entries, topic, "").length) {
        topic = "";
        window.ResearchArt.render(topicPreview, "all");
      }
      year = "";
      expanded = true;
      showPapers();
      focusResults();
    }
    empty.querySelector("button").addEventListener("click", showAllYears);
    more.addEventListener("click", () => {
      const firstNew = items.find(item => item.hidden);
      revealClicks++;
      showPapers();
      if (more.hidden || more.matches(":focus-visible")) {
        firstNew?.querySelector(".publication-meta a").focus({ preventScroll: true });
      }
    });
    filter.hidden = topicPreview.hidden = false;
    document.getElementById("papers-title").tabIndex = -1;
    document.getElementById("topic-caption").setAttribute("aria-live", "polite");
    chooseTopic("");
    bindIllustrations(items);
  }

  function bindIllustrations(items) {
    const dialog = document.getElementById("paper-viewer");
    if (!dialog.showModal) return;
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    for (const item of items) {
      const picture = item.querySelector("picture");
      const title = item.querySelector("h4").textContent;
      const button = document.createElement("button");
      button.className = "paper-zoom";
      button.type = "button";
      button.setAttribute("aria-haspopup", "dialog");
      button.setAttribute("aria-label", "放大论文插画，" + title);
      picture.replaceWith(button);
      button.append(picture);
      button.addEventListener("click", () => {
        const img = picture.querySelector("img");
        dialog.querySelector("img").src = img.currentSrc || img.src;
        dialog.querySelector("#paper-title").textContent = title;
        dialog.querySelector("a").href = item.querySelector(".publication-meta a").href;
        dialog.showModal();
      });
    }
  }

  if (typeof window !== "undefined") window.PublicationBrowser = { init };
  if (typeof module !== "undefined") module.exports = { matchingIndices, groupYear };
})();
