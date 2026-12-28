(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const header = document.querySelector(".site-header");
  const menuBtn = document.getElementById("menu-btn");
  const themeBtn = document.getElementById("theme-btn");
  const sheet = document.getElementById("menu-sheet");
  const main = document.getElementById("main");
  const footer = document.querySelector(".site-footer");
  const field = document.querySelector(".crown-field");
  const preview = document.querySelector(".menu-preview");
  const hero = document.getElementById("home");
  const title = document.querySelector(".page-home .h1");
  const pills = [...document.querySelectorAll(".work-index a")];
  const brand = document.querySelector(".brand");
  const MORPH_MS = 520;

  function reduced() {
    return reduce.matches;
  }

  function isHome() {
    return location.pathname === "/" || location.pathname === "/index.html";
  }

  function currentTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function storedTheme() {
    try {
      return localStorage.getItem("kd-theme") === "light" ? "light" : "dark";
    } catch (e) {
      return currentTheme();
    }
  }

  function applyTheme(theme) {
    const next = theme === "light" ? "light" : "dark";
    const bg = next === "light" ? "#F5F8FF" : "#070910";
    root.setAttribute("data-theme", next);
    root.style.backgroundColor = bg;
    root.style.colorScheme = next;
    if (document.body) {
      document.body.style.backgroundColor = bg;
      document.body.style.colorScheme = next;
    }
    try { localStorage.setItem("kd-theme", next); } catch (e) {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next === "light" ? "#F5F8FF" : "#070910");
    let scheme = document.querySelector('meta[name="color-scheme"]');
    if (!scheme) {
      scheme = document.createElement("meta");
      scheme.setAttribute("name", "color-scheme");
      document.head.appendChild(scheme);
    }
    scheme.setAttribute("content", next);
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", next === "light" ? "true" : "false");
      themeBtn.setAttribute("aria-label", next === "light" ? "Switch to dark theme" : "Switch to light theme");
    }
  }
  applyTheme(storedTheme());
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      applyTheme(currentTheme() === "light" ? "dark" : "light");
    });
  }
  window.addEventListener("pageshow", () => {
    applyTheme(storedTheme());
  });
  window.addEventListener("storage", (event) => {
    if (event.key === "kd-theme") applyTheme(storedTheme());
  });

  function startHero() {
    if (title) title.classList.add("is-in");
  }
  if (document.fonts && document.fonts.ready) {
    Promise.race([
      document.fonts.ready,
      new Promise((resolve) => window.setTimeout(resolve, 300)),
    ]).then(startHero);
  } else {
    startHero();
  }

  const reveals = [...document.querySelectorAll(".reveal")];
  if (reveals.length) {
    const revealIo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        revealIo.unobserve(entry.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach((node) => revealIo.observe(node));
  }

  let pillLayout = [];
  let headerEdge = { rest: 64, scrolled: 64 };
  let activeIndex = -1;
  let lastFade = "";
  let viewH = window.innerHeight;
  let layoutW = window.innerWidth;
  let layoutH = window.innerHeight;
  let headerScrolled = false;
  let pressedPill = null;
  let scrollIdle = 0;
  const parallaxNodes = [...document.querySelectorAll("[data-parallax]")];

  function cacheHomeLayout() {
    const y = window.scrollY;
    viewH = window.innerHeight;
    pillLayout = pills.map((pill) => {
      const rect = pill.getBoundingClientRect();
      const top = rect.top + y;
      return { pill, top, height: rect.height, mid: top + rect.height / 2, opacity: "" };
    });
    if (header) {
      const wasScrolled = header.classList.contains("is-scrolled");
      header.classList.remove("is-scrolled");
      headerEdge.rest = header.getBoundingClientRect().bottom;
      header.classList.add("is-scrolled");
      headerEdge.scrolled = header.getBoundingClientRect().bottom;
      header.classList.toggle("is-scrolled", wasScrolled);
      headerScrolled = wasScrolled;
    }
  }

  function updateHeroFade() {
    if (!title) return;
    if (reduced()) {
      title.style.opacity = "1";
      title.style.transform = "translate3d(0, 0, 0)";
      title.style.visibility = "visible";
      title.style.pointerEvents = "";
      lastFade = "";
      return;
    }
    const fade = Math.min(1, Math.max(0, window.scrollY / 100));
    const next = fade.toFixed(3);
    if (next === lastFade) return;
    lastFade = next;
    title.style.opacity = String((1 - fade).toFixed(3));
    title.style.transform = `translate3d(0, ${(-fade * 22).toFixed(2)}px, 0)`;
    title.style.visibility = fade >= 1 ? "hidden" : "visible";
    title.style.pointerEvents = fade >= 0.98 ? "none" : "";
  }

  function sizeHomeRunway() {
    const runway = document.querySelector(".pill-runway");
    if (!runway || !pills.length) return;
    runway.style.height = "0px";
    const last = pills[pills.length - 1];
    const rect = last.getBoundingClientRect();
    const lastCenter = rect.top + window.scrollY + rect.height / 2;
    const focusY = viewH * 0.5;
    const needed = Math.max(0, lastCenter - focusY);
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - viewH);
    const extra = Math.max(24, Math.ceil(needed - maxScroll));
    runway.style.height = `${extra}px`;
    const mobileHome = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    if (!mobileHome) return;
    const first = pills[0];
    const firstTop = first.getBoundingClientRect().top + window.scrollY;
    let headerBottom = headerEdge.scrolled || 72;
    if (header) {
      const wasScrolled = header.classList.contains("is-scrolled");
      header.classList.add("is-scrolled");
      headerBottom = header.getBoundingClientRect().bottom;
      header.classList.toggle("is-scrolled", wasScrolled);
    }
    const allowed = Math.max(0, firstTop - headerBottom - 16);
    const scrollAfter = Math.max(0, document.documentElement.scrollHeight - viewH);
    if (scrollAfter > allowed) {
      runway.style.height = `${Math.max(0, extra - (scrollAfter - allowed))}px`;
    }
  }

  function updatePills() {
    if (!pillLayout.length) return;
    const y = window.scrollY;
    const vh = viewH;
    const center = y + vh * 0.5;
    const band = Math.max(48, vh * 0.12);
    const headerBottom = headerScrolled ? headerEdge.scrolled : headerEdge.rest;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < pillLayout.length; i += 1) {
      const dist = Math.abs(pillLayout[i].mid - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    const focusIndex = bestDist <= band ? best : -1;
    if (focusIndex !== activeIndex) {
      if (activeIndex >= 0 && pillLayout[activeIndex]) pillLayout[activeIndex].pill.classList.remove("is-focus");
      if (focusIndex >= 0) pillLayout[focusIndex].pill.classList.add("is-focus");
      activeIndex = focusIndex;
    }
    let topVisible = -1;
    for (let i = 0; i < pillLayout.length; i += 1) {
      const item = pillLayout[i];
      const top = item.top - y;
      const bottom = top + item.height;
      item.nextOpacity = 1;
      if (bottom <= headerBottom + 2) {
        /* keep chips fully readable even under the header */
      } else if (topVisible < 0) topVisible = i;
    }
    for (let i = 0; i < pillLayout.length; i += 1) {
      if (pillLayout[i].opacity !== "1.00") {
        pillLayout[i].opacity = "1.00";
        pillLayout[i].pill.style.opacity = "1";
      }
    }
  }

  let ticking = false;
  function updateScroll() {
    ticking = false;
    if (reduced()) {
      for (let i = 0; i < parallaxNodes.length; i += 1) parallaxNodes[i].style.setProperty("--py", "0px");
      syncHeader();
      updateHeroFade();
      updatePills();
      return;
    }
    const y = window.scrollY;
    const vh = viewH || 1;
    for (let i = 0; i < parallaxNodes.length; i += 1) {
      const node = parallaxNodes[i];
      const item = node.__kdBox;
      if (!item) continue;
      const progress = (item.top - y + item.height / 2) / vh;
      const py = Math.max(-14, Math.min(14, (0.5 - progress) * 28));
      node.style.setProperty("--py", `${py.toFixed(2)}px`);
    }
    syncHeader();
    updateHeroFade();
    updatePills();
  }

  function cacheParallax() {
    const y = window.scrollY;
    parallaxNodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      node.__kdBox = { top: rect.top + y, height: rect.height };
    });
  }

  window.addEventListener("scroll", () => {
    document.body.classList.add("is-scrolling");
    window.clearTimeout(scrollIdle);
    scrollIdle = window.setTimeout(() => document.body.classList.remove("is-scrolling"), 160);
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScroll);
    }
  }, { passive: true });
  let layoutTick = 0;
  function scheduleHomeLayout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const coarse = window.matchMedia("(pointer: coarse)").matches || w < 768;
    if (coarse && w === layoutW && Math.abs(h - layoutH) < 160) return;
    layoutW = w;
    layoutH = h;
    if (layoutTick) return;
    layoutTick = requestAnimationFrame(() => {
      layoutTick = 0;
      viewH = window.innerHeight;
      sizeHomeRunway();
      cacheHomeLayout();
      cacheParallax();
      updateScroll();
      if (document.body.classList.contains("menu-open")) morphCrown();
    });
  }
  window.addEventListener("resize", scheduleHomeLayout, { passive: true });
  window.addEventListener("orientationchange", scheduleHomeLayout, { passive: true });

  function syncHeader() {
    if (!header) return;
    const next = window.scrollY >= 40;
    if (next === headerScrolled) return;
    headerScrolled = next;
    header.classList.toggle("is-scrolled", next);
  }

  function setPresence() {
    if (!field) return;
    const menuLive = document.body.classList.contains("menu-open") || document.body.classList.contains("menu-morphing");
    const home = document.body.classList.contains("page-home");
    const visible = home || menuLive;
    field.classList.toggle("is-paused", !visible || document.hidden);
  }
  if (field) {
    document.addEventListener("visibilitychange", setPresence);
  }
  sizeHomeRunway();
  cacheHomeLayout();
  cacheParallax();
  updateScroll();
  setPresence();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      sizeHomeRunway();
      cacheHomeLayout();
      cacheParallax();
      updateScroll();
    });
  }

  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    document.querySelectorAll(".work-index a.is-pressed").forEach((node) => node.classList.remove("is-pressed"));
    pressedPill = null;
    if (sheet && !sheet.hidden) closeMenu(false);
  });

  const menuNav = sheet ? sheet.querySelector("nav") : null;
  const menuLinks = menuNav ? [...menuNav.querySelectorAll("a")] : [];
  let menuScrub = null;
  let suppressMenuClick = false;
  let menuBoxes = [];

  function cacheMenuBoxes() {
    menuBoxes = menuLinks.map((link) => {
      const rect = link.getBoundingClientRect();
      return { link, top: rect.top };
    });
  }

  function menuLinkAt(y) {
    if (!menuBoxes.length) cacheMenuBoxes();
    if (!menuBoxes.length) return null;
    let chosen = menuBoxes[0].link;
    for (let i = 0; i < menuBoxes.length; i += 1) {
      if (y >= menuBoxes[i].top) chosen = menuBoxes[i].link;
    }
    return chosen;
  }

  function setMenuScrub(link) {
    if (!menuNav || !link) return;
    menuNav.classList.add("is-scrubbing");
    menuLinks.forEach((item) => item.classList.toggle("is-scrub", item === link));
  }

  function clearMenuScrub() {
    if (!menuNav) return;
    menuNav.classList.remove("is-scrubbing");
    menuLinks.forEach((item) => item.classList.remove("is-scrub"));
  }

  function beginMenuScrub(x, y) {
    cacheMenuBoxes();
    menuScrub = { x, y, dragged: false };
    suppressMenuClick = false;
    setMenuScrub(menuLinkAt(y));
  }

  function moveMenuScrub(x, y) {
    if (!menuScrub) return;
    const dx = x - menuScrub.x;
    const dy = y - menuScrub.y;
    if (Math.hypot(dx, dy) > 10) menuScrub.dragged = true;
    if (!menuScrub.dragged || Math.abs(dy) >= Math.abs(dx)) setMenuScrub(menuLinkAt(y));
  }

  function endMenuScrub() {
    const dragged = !!(menuScrub && menuScrub.dragged);
    const link = menuNav ? menuNav.querySelector("a.is-scrub") : null;
    menuScrub = null;
    if (dragged && link) {
      suppressMenuClick = true;
      clearMenuScrub();
      const url = internalDestination(link);
      if (url) beginFadeNavigation(url);
      else location.assign(link.href);
      return;
    }
    clearMenuScrub();
  }

  if (menuNav) {
    menuNav.addEventListener("touchstart", (event) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      beginMenuScrub(touch.clientX, touch.clientY);
    }, { passive: true });
    menuNav.addEventListener("touchmove", (event) => {
      if (!menuScrub || event.touches.length !== 1) return;
      const touch = event.touches[0];
      moveMenuScrub(touch.clientX, touch.clientY);
      if (menuScrub.dragged) event.preventDefault();
    }, { passive: false });
    menuNav.addEventListener("touchend", endMenuScrub, { passive: true });
    menuNav.addEventListener("touchcancel", () => {
      menuScrub = null;
      suppressMenuClick = false;
      clearMenuScrub();
    }, { passive: true });
    menuNav.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "touch" || event.button !== 0) return;
      beginMenuScrub(event.clientX, event.clientY);
      menuScrub.pointerId = event.pointerId;
      menuScrub.captured = false;
    });
    menuNav.addEventListener("pointermove", (event) => {
      if (!menuScrub || event.pointerType === "touch") return;
      moveMenuScrub(event.clientX, event.clientY);
      if (!menuScrub || menuScrub.captured) return;
      const dx = event.clientX - menuScrub.x;
      const dy = event.clientY - menuScrub.y;
      if (Math.hypot(dx, dy) > 8) {
        menuNav.setPointerCapture(event.pointerId);
        menuScrub.captured = true;
      }
    });
    menuNav.addEventListener("pointerup", (event) => {
      if (event.pointerType === "touch") return;
      endMenuScrub();
    });
    menuNav.addEventListener("pointercancel", (event) => {
      if (event.pointerType === "touch") return;
      menuScrub = null;
      clearMenuScrub();
    });
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link) return;
    if (suppressMenuClick && link.closest(".menu-sheet nav")) {
      suppressMenuClick = false;
      event.preventDefault();
      event.stopPropagation();
    }
  });

  function resetCrownField() {
    if (!field) return;
    field.style.top = "";
    field.style.left = "";
    field.style.width = "";
    field.style.height = "";
    field.style.right = "";
    field.style.bottom = "";
    field.style.borderRadius = "";
  }

  function morphCrown() {
    if (!field) return;
    field.style.top = "0px";
    field.style.left = "0px";
    field.style.width = "100%";
    field.style.height = "100%";
    field.style.right = "auto";
    field.style.bottom = "auto";
    field.style.borderRadius = "0px";
  }

  let lastFocus = null;
  function focusables() {
    const nodes = [menuBtn, ...sheet.querySelectorAll("a, button")];
    return nodes.filter((node) => node && !node.hasAttribute("disabled"));
  }

  function openMenu() {
    if (!sheet || !menuBtn) return;
    lastFocus = document.activeElement;
    sheet.hidden = false;
    document.body.classList.remove("is-previewing");
    document.body.classList.add("menu-open", "menu-morphing");
    void sheet.offsetWidth;
    sheet.classList.add("is-open");
    menuBtn.setAttribute("aria-expanded", "true");
    menuBtn.setAttribute("aria-label", "Close menu");
    document.body.style.overflow = "hidden";
    if (main) main.inert = true;
    if (footer) footer.inert = true;
    sheet.scrollTop = 0;
    setPresence();
    requestAnimationFrame(() => {
      morphCrown();
      window.setTimeout(() => {
        document.body.classList.remove("menu-morphing");
        setPresence();
      }, reduced() ? 0 : MORPH_MS);
    });
    const first = sheet.querySelector("nav a");
    if (first) first.focus({ preventScroll: true });
    cacheMenuBoxes();
  }

  function closeMenu(restore) {
    if (!sheet || !menuBtn || sheet.hidden) return;
    document.body.classList.add("menu-morphing");
    morphCrown();
    sheet.classList.remove("is-open");
    document.body.classList.remove("menu-open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open menu");
    document.body.style.overflow = "";
    if (main) main.inert = false;
    if (footer) footer.inert = false;
    const done = () => {
      sheet.hidden = true;
      document.body.classList.remove("menu-morphing");
      resetCrownField();
      setPresence();
    };
    if (reduced()) done();
    else window.setTimeout(done, MORPH_MS);
    clearMenuScrub();
    menuScrub = null;
    suppressMenuClick = false;
    if (restore !== false && lastFocus) lastFocus.focus();
  }

  if (menuBtn && sheet) {
    menuBtn.addEventListener("click", () => {
      if (menuBtn.getAttribute("aria-expanded") === "true") closeMenu(true);
      else openMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (sheet.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
        menuBtn.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      event.preventDefault();
      const index = items.indexOf(document.activeElement);
      if (event.shiftKey) {
        const next = index <= 0 ? items[items.length - 1] : items[index - 1];
        next.focus();
      } else {
        const next = index === -1 || index === items.length - 1 ? items[0] : items[index + 1];
        next.focus();
      }
    });
  }

  const copyBtn = document.getElementById("copy-email");
  const live = document.getElementById("copy-live");
  const emailLink = document.getElementById("email-link");
  if (copyBtn && live) {
    let timer = 0;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("hello@kingdigitalinc.com");
        copyBtn.textContent = "Copied ✓";
        live.textContent = "Email copied";
      } catch {
        if (emailLink) {
          const range = document.createRange();
          range.selectNodeContents(emailLink);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
        live.textContent = "Select and copy the email address";
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        copyBtn.textContent = "Copy email";
        live.textContent = "";
      }, 2000);
    });
  }

  const filterPills = [...document.querySelectorAll(".filter-pill")];
  const workRows = [...document.querySelectorAll(".work-row")];
  function applyFilter(filter) {
    filterPills.forEach((pill) => {
      const active = pill.dataset.filter === filter;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", active ? "true" : "false");
    });
    workRows.forEach((row) => {
      const tags = (row.dataset.filters || "").split(/\s+/);
      row.hidden = filter !== "all" && !tags.includes(filter);
    });
  }
  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => applyFilter(pill.dataset.filter || "all"));
  });
  if (location.hash === "#studio") applyFilter("studio");

  const pillPreview = document.getElementById("pill-preview");
  const hoverMq = window.matchMedia("(hover: hover) and (pointer: fine)");
  const previews = {
    sce: {
      kicker: "Client Work",
      name: "SCE.com",
      summary: "The residential account experience on SCE.com, designed for Southern California Edison and the 15M customers it serves.",
      deliverables: "Residential Account Experience · Design System 1.8",
    },
    varsity: {
      kicker: "Owned Product",
      name: "Varsity",
      summary: "Varsity is an independent iOS exam-prep suite from King Digital Inc.",
      deliverables: "App Interfaces · Visual Design · Motion",
    },
    "type-and-grid": {
      kicker: "Studio Apps",
      name: "Type & Grid",
      summary: "Type & Grid is a daily word puzzle game on iOS: a crossword you spell on a letter wheel.",
      deliverables: "Game Interface · Visual Design · Motion",
    },
    "ccd-04": {
      kicker: "Studio Apps",
      name: "CCD 04",
      summary: "CCD 04 is a camera app on iOS that brings back the color and grain of a 2004 digicam.",
      deliverables: "Camera Interface · Color · Visual Design",
    },
    bowmark: {
      kicker: "Studio Apps",
      name: "Bowmark",
      summary: "Bowmark is a clutter-free birthday wishlist and gift registry on iOS.",
      deliverables: "App Interface · Visual Design",
    },
    dropframe: {
      kicker: "Studio Apps",
      name: "Dropframe",
      summary: "Dropframe is a photo cutout and travel-scene app on iOS.",
      deliverables: "App Interface · Visual Design · Motion",
    },
    "all-work": {
      kicker: "Case Studies",
      name: "All Work",
      summary: "King Digital is a Los Angeles studio for visual, interface, and motion design, including design systems.",
      deliverables: "Client work and studio apps",
      wash: ["79, 98, 255", "10, 12, 18"],
    },
  };
  previews.sce.wash = ["79, 98, 255", "18, 42, 92"];
  previews.varsity.wash = ["255, 122, 48", "28, 16, 12"];
  previews["type-and-grid"].wash = ["232, 196, 92", "28, 22, 12"];
  previews["ccd-04"].wash = ["214, 122, 72", "32, 18, 14"];
  previews.bowmark.wash = ["232, 112, 148", "32, 14, 22"];
  previews.dropframe.wash = ["72, 168, 196", "10, 24, 32"];

  function hidePreview() {
    document.body.classList.remove("is-previewing");
    document.body.removeAttribute("data-preview-key");
  }

  function washFor(key) {
    const pair = (previews[key] && previews[key].wash) || ["79, 98, 255", "10, 12, 18"];
    if (currentTheme() === "light") {
      return `radial-gradient(circle at 72% 48%, rgba(${pair[0]}, 0.28), rgba(237, 242, 255, 0.92) 62%), #F5F8FF`;
    }
    return `radial-gradient(circle at 72% 48%, rgba(${pair[0]}, 0.42), rgba(${pair[1]}, 0.96) 62%), #070910`;
  }

  function showPreview(pill) {
    if (!pillPreview || !hoverMq.matches || window.matchMedia("(pointer: coarse)").matches) return;
    const key = pill.dataset.preview;
    const data = previews[key];
    if (!data) return;
    pillPreview.querySelector(".pill-preview-kicker").textContent = data.kicker;
    pillPreview.querySelector("h2").textContent = data.name;
    pillPreview.querySelector(".pill-preview-summary").textContent = data.summary;
    pillPreview.querySelector(".pill-preview-deliverables").textContent = data.deliverables;
    document.body.dataset.previewKey = key;
    document.body.style.setProperty("--preview-wash", washFor(key));
    document.body.classList.add("is-previewing");
  }

  if (pillPreview && pills.length) {
    pills.forEach((pill) => {
      pill.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "mouse") showPreview(pill);
      });
      pill.addEventListener("focus", () => showPreview(pill));
      pill.addEventListener("blur", (event) => {
        if (!event.relatedTarget || !event.relatedTarget.closest(".work-index")) hidePreview();
      });
    });
    document.querySelector(".work-index")?.addEventListener("mouseleave", hidePreview);
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const key = document.body.dataset.previewKey;
      if (key && document.body.classList.contains("is-previewing")) {
        document.body.style.setProperty("--preview-wash", washFor(key));
      }
    });
  }

  reduce.addEventListener("change", updateScroll);

  const FADE_OUT_MS = 360;
  const FADE_IN_MS = 520;
  let fadeNavigating = false;
  let fadeTimer = 0;
  let fadeSafety = 0;
  let enterReadyTimer = 0;
  let enterHoldTimer = 0;

  function revealPageContent() {
    fadeNavigating = false;
    window.clearTimeout(fadeTimer);
    window.clearTimeout(fadeSafety);
    window.clearTimeout(enterReadyTimer);
    window.clearTimeout(enterHoldTimer);
    root.classList.add("kd-instant", "kd-ready");
    root.classList.remove("kd-leaving", "kd-enter", "kd-menu-leave");
    window.setTimeout(() => root.classList.remove("kd-instant"), 0);
  }

  function fadeTargetsReady() {
    return Boolean(document.getElementById("main") || document.querySelector(".site-footer"));
  }

  function isBackForward() {
    const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    return Boolean(nav && nav.type === "back_forward");
  }

  function startEnterFade() {
    if (reduced() || isBackForward()) {
      revealPageContent();
      return;
    }
    if (!root.classList.contains("kd-enter") || root.classList.contains("kd-leaving")) {
      if (root.classList.contains("kd-leaving")) revealPageContent();
      return;
    }
    if (root.classList.contains("kd-ready")) {
      window.setTimeout(() => {
        if (!root.classList.contains("kd-leaving")) root.classList.remove("kd-enter");
      }, FADE_IN_MS + 240);
      return;
    }
    root.classList.remove("kd-instant");
    void root.offsetWidth;

    function armReady() {
      requestAnimationFrame(() => {
        enterHoldTimer = window.setTimeout(() => {
          requestAnimationFrame(() => {
            if (root.classList.contains("kd-leaving")) return;
            root.classList.add("kd-ready");
            enterReadyTimer = window.setTimeout(() => {
              if (!root.classList.contains("kd-leaving")) root.classList.remove("kd-enter");
            }, FADE_IN_MS + 80);
          });
        }, 50);
      });
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", armReady, { once: true });
    } else {
      armReady();
    }
  }

  function internalDestination(link) {
    if (!link || link.hasAttribute("download")) return null;
    const target = (link.getAttribute("target") || "").trim();
    if (target && target !== "_self") return null;
    const raw = link.getAttribute("href") || "";
    if (!raw || raw.startsWith("mailto:") || raw.startsWith("tel:") || raw.startsWith("javascript:")) return null;
    let url;
    try { url = new URL(link.href, location.href); } catch (e) { return null; }
    if (url.origin !== location.origin) return null;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return null;
    if (url.href === location.href) return null;
    return url;
  }

  function beginFadeNavigation(url) {
    if (!url) return;
    if (reduced() || !fadeTargetsReady()) {
      window.location.href = url.href;
      return;
    }
    if (fadeNavigating) return;
    fadeNavigating = true;
    window.clearTimeout(fadeTimer);
    window.clearTimeout(fadeSafety);
    window.clearTimeout(enterReadyTimer);
    window.clearTimeout(enterHoldTimer);
    root.classList.remove("kd-enter", "kd-ready", "kd-instant");
    if (sheet && sheet.classList.contains("is-open")) root.classList.add("kd-menu-leave");
    else root.classList.remove("kd-menu-leave");
    root.classList.add("kd-leaving");
    fadeTimer = window.setTimeout(() => {
      window.location.href = url.href;
    }, FADE_OUT_MS);
    fadeSafety = window.setTimeout(() => {
      if (document.visibilityState === "visible" && root.classList.contains("kd-leaving")) {
        revealPageContent();
      }
    }, 1600);
  }

  startEnterFade();

  window.addEventListener("pageshow", (event) => {
    if (event.persisted || isBackForward()) {
      revealPageContent();
      return;
    }
    if (root.classList.contains("kd-leaving") && !fadeNavigating) revealPageContent();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && root.classList.contains("kd-leaving") && !fadeNavigating) {
      revealPageContent();
    }
  });

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || reduced() || fadeNavigating) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const link = event.target.closest("a[href]");
    const url = internalDestination(link);
    if (!url || !fadeTargetsReady()) return;
    event.preventDefault();
    beginFadeNavigation(url);
  });
})();
