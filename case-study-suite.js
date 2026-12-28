/* King Digital Inc. — Varsity 7-App Suite Edition Switcher.
   Runs only on <body class="page-varsity-suite">. case-study.js and app.js are unchanged.
   Progressive enhancement: the markup ships as seven stacked panels. This script
   turns the tab strip into a tablist and only then adds .cs-suite-ready, so a
   failed or missing script leaves all seven editions readable. */
(() => {
  const body = document.body;
  if (!body || !body.classList.contains("page-varsity-suite")) return;

  const SAY = {
    "gifted": "Gifted, Stage 1, Grades 2–3",
    "hspt": "HSPT, Stage 2, Edition 01",
    "isee": "ISEE, Stage 2, Edition 02",
    "ssat": "SSAT, Stage 2, Edition 03",
    "shsat": "SHSAT, Stage 2, Edition 04",
    "tachs": "TACHS, Stage 2, Edition 05",
    "senior-season": "Senior Season, Stage 3, Senior Year"
  };

  document.querySelectorAll(".cs-suite-switcher").forEach((root) => {
    const tablist = root.querySelector(".cs-suite-tabs");
    const tabs = [...root.querySelectorAll(".cs-suite-tab")];
    const panels = [...root.querySelectorAll(".cs-suite-panel")];
    const status = root.querySelector("[data-suite-status]");
    if (!tablist || tabs.length !== 7 || panels.length !== 7) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const panelFor = (key) => panels.find((p) => p.dataset.edition === key);

    tablist.setAttribute("role", "tablist");
    tablist.setAttribute("aria-label", "Editions");
    tabs.forEach((tab) => {
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "ed-panel-" + tab.dataset.edition);
    });
    panels.forEach((panel) => {
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", "ed-tab-" + panel.dataset.edition);
    });

    let current = null;
    const select = (key, opts) => {
      const focus = opts && opts.focus;
      const announce = !opts || opts.announce !== false;
      const panel = panelFor(key);
      if (!panel) return;
      const changed = key !== current;
      current = key;
      root.dataset.edition = key;
      tabs.forEach((tab) => {
        const on = tab.dataset.edition === key;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        if (on && focus) tab.focus({ preventScroll: true });
      });
      panels.forEach((p) => {
        const on = p === panel;
        p.hidden = !on;
        if (!on) p.classList.remove("is-entering");
      });
      if (changed && announce && !reduce.matches) {
        panel.classList.remove("is-entering");
        void panel.offsetWidth;
        panel.classList.add("is-entering");
      }
      if (announce && status) status.textContent = SAY[key] || key;
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab.dataset.edition));
      tab.addEventListener("keydown", (ev) => {
        let n = null;
        if (ev.key === "ArrowRight") n = (i + 1) % tabs.length;
        else if (ev.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
        else if (ev.key === "Home") n = 0;
        else if (ev.key === "End") n = tabs.length - 1;
        else if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          select(tab.dataset.edition);
          return;
        }
        if (n === null) return;
        ev.preventDefault();
        select(tabs[n].dataset.edition, { focus: true });
      });
    });

    select(root.dataset.edition || "hspt", { announce: false });
    root.classList.add("cs-suite-ready");
  });
})();
