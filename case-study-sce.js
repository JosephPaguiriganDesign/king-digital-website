/* SCE.com case study: Anatomy of a Page layer toggles and One system, many pages motion */
(function () {
  "use strict";
  if (!document.body || !document.body.classList.contains("page-sce")) return;

  // Swipe row: Home and End move the row itself, not the page.
  (function () {
    var track = document.querySelector(".cs-sce-family-track");
    if (!track) return;
    track.addEventListener("keydown", function (e) {
      if (e.key !== "Home" && e.key !== "End") return;
      if (track.scrollWidth <= track.clientWidth) return;
      e.preventDefault();
      var left = e.key === "Home" ? 0 : track.scrollWidth - track.clientWidth;
      track.scrollTo({ left: left, behavior: "auto" });
    });
  })();
  document.documentElement.classList.add("sce-js");

  var root = document.querySelector(".cs-sce-anatomy");
  if (!root) return;
  var group = root.querySelector(".cs-sce-layers");
  if (!group) return;
  var buttons = Array.prototype.slice.call(group.querySelectorAll("button[data-layer]"));
  var live = root.querySelector(".cs-sce-live");
  var stages = Array.prototype.slice.call(root.querySelectorAll(".cs-sce-stage"));
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var ORDER = ["grid", "type", "parts"];
  var on = { grid: false, type: false, parts: false };

  function liveText() {
    var list = ORDER.filter(function (k) { return on[k]; });
    if (!list.length) return "Showing: the page";
    if (list.length === 1) return "Showing: " + list[0];
    if (list.length === 2) return "Showing: " + list[0] + " and " + list[1];
    return "Showing: grid, type and parts";
  }

  function setLayer(layer, show, animate) {
    stages.forEach(function (stage) {
      var el = stage.querySelector('.cs-sce-layer[data-layer="' + layer + '"]');
      if (!el) return;
      window.clearTimeout(el._sceTimer);
      el.classList.remove("is-drawing", "is-leaving");
      if (show) {
        el.classList.add("is-on");
        if (animate && !reduce.matches) {
          void el.offsetWidth;
          el.classList.add("is-drawing");
          el._sceTimer = window.setTimeout(function () { el.classList.remove("is-drawing"); }, 460);
        }
      } else if (el.classList.contains("is-on")) {
        if (animate && !reduce.matches) {
          el.classList.add("is-leaving");
          el.classList.remove("is-on");
          el._sceTimer = window.setTimeout(function () { el.classList.remove("is-leaving"); }, 160);
        } else {
          el.classList.remove("is-on");
        }
      }
    });
  }

  function render(animate) {
    var none = !on.grid && !on.type && !on.parts;
    buttons.forEach(function (b) {
      var k = b.getAttribute("data-layer");
      b.setAttribute("aria-pressed", k === "page" ? (none ? "true" : "false") : (on[k] ? "true" : "false"));
    });
    ORDER.forEach(function (k) { setLayer(k, on[k], animate); });
  }

  function press(k, announce) {
    if (k === "page") {
      on.grid = on.type = on.parts = false;
    } else if (ORDER.indexOf(k) >= 0) {
      on[k] = !on[k];
    }
    render(true);
    if (announce && live) live.textContent = liveText();
  }

  buttons.forEach(function (b) {
    b.addEventListener("click", function () { press(b.getAttribute("data-layer"), true); });
  });

  // Deep link: ?layer=grid,type preselects layers without announcing.
  try {
    var q = new URLSearchParams(window.location.search).get("layer");
    if (q) q.split(",").forEach(function (k) { if (ORDER.indexOf(k) >= 0) on[k] = true; });
  } catch (e) {}
  render(false);

  // First time the stage enters view, the layers that are on draw in once.
  if ("IntersectionObserver" in window && !reduce.matches) {
    var played = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (played || !en.isIntersecting) return;
        played = true;
        io.disconnect();
        ORDER.forEach(function (k) { if (on[k]) setLayer(k, true, true); });
      });
    }, { threshold: 0.3 });
    stages.forEach(function (s) { io.observe(s); });
  }

  // One system, many pages: rails draw in, then labels; tiles stagger, then the band rule.
  var motion = Array.prototype.slice.call(document.querySelectorAll(".cs-sce-motion"));
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.length && "IntersectionObserver" in window && !reduceMotion.matches) {
    var mio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        mio.unobserve(en.target);
      });
    }, { threshold: 0.25 });
    motion.forEach(function (el) { mio.observe(el); });
    // Once close-up B has been revealed, mark it settled after its animations finish (or after 2s),
    // so the final state no longer depends on animation playback.
    (function () {
      var cb = document.getElementById("system-sidebar");
      if (!cb) return;
      var settle = function () {
        if (!cb.classList.contains("is-in") || cb.classList.contains("sce-settled")) return;
        var done = function () { cb.classList.add("sce-settled"); };
        if (cb.getAnimations) {
          var anims = cb.getAnimations({ subtree: true }).filter(function (a) { return a.playState !== "finished"; });
          if (anims.length) { Promise.all(anims.map(function (a) { return a.finished.catch(function () {}); })).then(done); }
          else done();
        } else done();
        window.setTimeout(done, 2000);
      };
      new MutationObserver(settle).observe(cb, { attributes: true, attributeFilter: ["class"] });
      settle();
    })();
    // Fallback: if the observer never fires for an element that is on screen (or has been scrolled past),
    // reveal it anyway so rails, brackets and labels never stay hidden.
    var sceFallback = function () {
      motion.forEach(function (el) {
        if (el.classList.contains("is-in")) return;
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in");
      });
    };
    window.setTimeout(sceFallback, 2500);
    window.addEventListener("load", function () { window.setTimeout(sceFallback, 1500); });
    var sceTick = false;
    window.addEventListener("scroll", function () {
      if (sceTick) return;
      sceTick = true;
      window.setTimeout(function () { sceTick = false; sceFallback(); }, 1200);
    }, { passive: true });
  } else {
    motion.forEach(function (el) { el.classList.add("is-in"); });
  }
})();

