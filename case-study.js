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

  // Studio hero: subtle scroll parallax, pause shimmer off-screen.
  const heroStage = document.getElementById("hero-stage");
  const heroLayer = heroStage && heroStage.querySelector("[data-hero-parallax]");
  if (heroStage && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => heroStage.classList.toggle("is-offscreen", !e.isIntersecting)).observe(heroStage);
  }
  if (heroLayer && !reduce.matches) {
    let heroRaf = 0;
    const heroFrame = () => {
      heroRaf = 0;
      const r = heroStage.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const p = (vh - r.top) / (vh + r.height);
      const s = Math.max(-1, Math.min(1, (p - 0.5) * 2));
      heroLayer.style.transform = "translate3d(0, " + (-s * 28).toFixed(2) + "px, 0)";
    };
    const heroKick = () => { if (!heroRaf) heroRaf = requestAnimationFrame(heroFrame); };
    window.addEventListener("scroll", heroKick, { passive: true });
    window.addEventListener("resize", heroKick);
    heroKick();
  }

  // Atmospheric motion stage: scroll parallax + pointer depth.
  const stage = document.querySelector("[data-depth-stage]");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (stage && !reduce.matches) {
    const planes = [...stage.querySelectorAll(".cs-plane")].map((el) => ({
      el,
      depth: el.dataset.depth,
      scroll: { anchor: 0, near: 44, mid: 28, far: 12 }[el.dataset.depth] || 0,
      pointer: { anchor: 4, near: 18, mid: 12, far: 8 }[el.dataset.depth] || 0,
      dir: el.dataset.depth === "far" ? -1 : 1,
    }));
    let visible = false, raf = 0;
    let targetPX = 0, targetPY = 0, px = 0, py = 0;
    const progress = () => {
      const r = stage.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const p = (vh - r.top) / (vh + r.height);
      return Math.max(-1, Math.min(1, (p - 0.5) * 2));
    };
    const frame = () => {
      raf = 0;
      if (!visible) return;
      px += (targetPX - px) * 0.08;
      py += (targetPY - py) * 0.08;
      const s = progress();
      for (const pl of planes) {
        const y = -s * pl.scroll + py * pl.pointer * pl.dir;
        const x = px * pl.pointer * pl.dir;
        pl.el.style.transform = "translate3d(calc(-50% + " + x.toFixed(2) + "px), calc(-50% + " + y.toFixed(2) + "px), 0)";
      }
      const settling = Math.abs(targetPX - px) > 0.001 || Math.abs(targetPY - py) > 0.001;
      if (settling) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        stage.classList.toggle("is-live", visible);
        kick();
      }, { rootMargin: "10% 0px" }).observe(stage);
    } else {
      visible = true;
      stage.classList.add("is-live");
    }
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    if (finePointer.matches) {
      stage.addEventListener("pointermove", (ev) => {
        const r = stage.getBoundingClientRect();
        targetPX = ((ev.clientX - r.left) / r.width - 0.5) * 2;
        targetPY = ((ev.clientY - r.top) / r.height - 0.5) * 2;
        kick();
      });
      stage.addEventListener("pointerleave", () => { targetPX = 0; targetPY = 0; kick(); });
    }
    kick();
  }

})();
