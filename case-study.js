/* King Digital Inc. — Process-Driven Case Study Template behavior.
   Runs only on <body class="page-case-study">. app.js is unchanged. */
(() => {
  const body = document.body;
  if (!body || !body.classList.contains("page-case-study")) return;

  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Hero entrance: masked title lines + deck/meta fades.
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add("is-loaded")));
  // Safety: never leave the hero hidden if animation frames are throttled.
  window.setTimeout(() => body.classList.add("is-loaded"), 1200);

  // Scroll reveals, once-only.
  const items = [...document.querySelectorAll(".cs-reveal")];
  const showAll = () => items.forEach((n) => n.classList.add("is-in"));
  if (items.length && !reduce.matches && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    // Very tall elements use threshold 0 so they always trigger.
    const ioTall = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-in");
        ioTall.unobserve(e.target);
      }
    }, { threshold: 0, rootMargin: "0px 0px -6% 0px" });
    items.forEach((n) => {
      const tall = n.getBoundingClientRect().height > window.innerHeight * 3;
      (tall ? ioTall : io).observe(n);
    });
    // Keyboard users tabbing into a not-yet-revealed block should see it.
    body.addEventListener("focusin", (ev) => {
      const host = ev.target.closest && ev.target.closest(".cs-reveal");
      if (host) host.classList.add("is-in");
    });
    reduce.addEventListener?.("change", () => { if (reduce.matches) showAll(); });
  } else {
    showAll();
  }

  // Short crossfade while the theme switches.
  const themeBtn = document.getElementById("theme-btn");
  themeBtn?.addEventListener("click", () => {
    if (reduce.matches) return;
    root.classList.add("cs-theme-anim");
    clearTimeout(window.__csThemeT);
    window.__csThemeT = setTimeout(() => root.classList.remove("cs-theme-anim"), 360);
  });

  // Earlier / Later switch on surface-shift plates.
  document.querySelectorAll(".cs-surface-shift-plate").forEach((plate) => {
    const buttons = [...plate.querySelectorAll(".cs-switch button")];
    const stage = plate.querySelector(".cs-shift-stage .cs-mini");
    const status = plate.querySelector(".cs-switch-status");
    const stageLabel = stage && stage.querySelector(".cs-mini-label");
    const stageHexes = stage ? [...stage.querySelectorAll(".cs-mini-hex")] : [];
    plate.classList.add("js-shift-ready");
    const set = (value, focusBtn) => {
      if (value !== "earlier" && value !== "later") return;
      plate.dataset.state = value;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.set === value)));
      if (stage) stage.dataset.version = value;
      if (stageLabel && stageLabel.dataset[value]) stageLabel.textContent = stageLabel.dataset[value];
      stageHexes.forEach((hex) => { if (hex.dataset[value]) hex.textContent = hex.dataset[value]; });
      if (status) status.textContent = status.dataset[value] || "";
      if (focusBtn) focusBtn.focus();
    };
    buttons.forEach((btn, idx) => {
      btn.addEventListener("click", () => set(btn.dataset.set));
      btn.addEventListener("keydown", (ev) => {
        let next = null;
        if (ev.key === "ArrowRight" || ev.key === "ArrowDown") next = buttons[(idx + 1) % buttons.length];
        if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") next = buttons[(idx - 1 + buttons.length) % buttons.length];
        if (ev.key === "Home") next = buttons[0];
        if (ev.key === "End") next = buttons[buttons.length - 1];
        if (!next) return;
        ev.preventDefault();
        set(next.dataset.set, next);
      });
    });
    set(plate.dataset.state || "later");
  });
})();
