/* CCD 04 case study: Snap a Chip bay. */
(function () {
  "use strict";
  if (!document.body || !document.body.classList.contains("page-ccd-04")) return;

  // Hero: one <picture>; swap dark/light files when the theme changes.
  (function () {
    var pic = document.getElementById("ccd-hero-picture");
    var btn = document.getElementById("theme-btn");
    if (!pic) return;
    function sync() {
      var light = document.documentElement.getAttribute("data-theme") === "light";
      function fix(url) {
        if (!url) return url;
        var base = url.replace(/-light(\.(webp|png))$/, "$1");
        return light ? base.replace(/\.(webp|png)$/, "-light.$1") : base;
      }
      Array.prototype.forEach.call(pic.querySelectorAll("source"), function (src) {
        var v = src.getAttribute("srcset");
        if (v) src.setAttribute("srcset", fix(v));
      });
      var img = pic.querySelector("img");
      if (img && img.getAttribute("src")) img.setAttribute("src", fix(img.getAttribute("src")));
    }
    if (btn) btn.addEventListener("click", sync);
    window.addEventListener("storage", function (e) { if (e.key === "kd-theme") window.setTimeout(sync, 0); });
    sync();
  })();

  var deck = document.getElementById("snap-deck");
  if (!deck) return;

  var CHIPS = {
    "01": { slot: "CHIP 01", native: "DIRECT", name: "Classic Color CCD", street: "Crisp 2004 everyday pop" },
    "02": { slot: "CHIP 02", native: "DIRECT FLASH", name: "Night-Out Direct Flash", street: "Hard night-out flash glow" },
    "03": { slot: "CHIP 03", native: "WARM 35MM", name: "Warm 35mm", street: "Golden hour film warmth" },
    "04": { slot: "CHIP 04", native: "HIGH-ISO MONO", name: "Crisp Mono", street: "Gritty B&W street contrast" },
    "05": { slot: "PACK 05", native: "DISPOSABLE '98", name: "Disposable '98", street: "Plastic-lens point-and-shoot" },
    "06": { slot: "PACK 06", native: "CAMCORDER '99", name: "Camcorder '99", street: "Late-90s MiniDV tape glow" },
    "07": { slot: "PACK 07", native: "800T NIGHT", name: "800T Night", street: "Cool tungsten night cinema" },
    "08": { slot: "PACK 08", native: "EXPIRED FILM", name: "Expired Film", street: "Shifted colors and light leaks" }
  };
  CHIPS["01"].native = "04 COLOR";

  var rack = deck.querySelector(".cs-ccd-rack");
  var radios = Array.prototype.slice.call(rack.querySelectorAll('[role="radio"]'));
  var layers = Array.prototype.slice.call(deck.querySelectorAll(".cs-ccd-layer"));
  var bay = deck.querySelector(".cs-ccd-bay");
  var bayCart = bay.querySelector(".cs-ccd-cart");
  var live = deck.querySelector(".cs-ccd-loaded");
  var line = deck.querySelector(".cs-ccd-loaded-line");
  var street = deck.querySelector(".cs-ccd-street");
  var block = deck.querySelector(".cs-ccd-loaded-block");
  var readout = deck.querySelector(".cs-ccd-readout-text");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var current = "02";
  var running = [];
  var timers = [];
  var token = 0;

  function radioFor(id) {
    for (var i = 0; i < radios.length; i++) if (radios[i].getAttribute("data-chip") === id) return radios[i];
    return null;
  }
  function layerFor(id) {
    for (var i = 0; i < layers.length; i++) if (layers[i].getAttribute("data-chip") === id) return layers[i];
    return null;
  }
  function ensureSrc(img) {
    if (img && !img.getAttribute("src") && img.getAttribute("data-src")) img.setAttribute("src", img.getAttribute("data-src"));
  }
  function loadPack() {
    layers.forEach(ensureSrc);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { loadPack(); io.disconnect(); }
    }, { rootMargin: "400px 0px" });
    io.observe(deck);
  }

  function setRoving(id) {
    radios.forEach(function (r) {
      var on = r.getAttribute("data-chip") === id;
      r.setAttribute("aria-checked", on ? "true" : "false");
      r.setAttribute("tabindex", on ? "0" : "-1");
    });
  }

  function paintBay(id) {
    var src = radioFor(id).querySelector(".cs-ccd-cart");
    var clone = src.cloneNode(true);
    clone.classList.add("cs-ccd-cart--bay");
    clone.style.visibility = "";
    bayCart.replaceWith(clone);
    bayCart = clone;
    var c = CHIPS[id];
    line.innerHTML = "";
    var s = document.createElement("span");
    s.textContent = "LOADED · " + c.slot;
    var b = document.createElement("b");
    b.textContent = c.name.toUpperCase();
    line.appendChild(s);
    line.appendChild(document.createTextNode(" "));
    line.appendChild(b);
    street.textContent = c.street;
    readout.textContent = c.native + " · 4:3";
  }

  // The rack always keeps all 8 slots in order; only the given chip's slot is an empty socket.
  // Clears any inline visibility left behind by an interrupted flight.
  function markRack(id) {
    radios.forEach(function (r) {
      r.classList.toggle("is-loaded", r.getAttribute("data-chip") === id);
      var cart = r.querySelector(".cs-ccd-cart");
      if (cart) cart.style.visibility = "";
    });
  }

  function showLayer(id) {
    layers.forEach(function (l) {
      var on = l.getAttribute("data-chip") === id;
      l.classList.toggle("is-on", on);
      l.classList.remove("is-in");
      l.style.opacity = "";
      if (on) {
        l.removeAttribute("aria-hidden");
        l.setAttribute("alt", "One scene, an open car trunk with headphones and two iced drinks at sunset, previewed in the " + CHIPS[id].name + " look.");
      } else {
        l.setAttribute("aria-hidden", "true");
        l.setAttribute("alt", "");
      }
    });
  }

  function stopAll() {
    running.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    running = [];
    timers.forEach(function (t) { window.clearTimeout(t); });
    timers = [];
    Array.prototype.slice.call(document.querySelectorAll("body.page-ccd-04 .cs-ccd-fly")).forEach(function (f) { f.remove(); });
    radios.forEach(function (r) { var c = r.querySelector(".cs-ccd-cart"); if (c) c.style.visibility = ""; });
    bayCart.style.visibility = "";
    layers.forEach(function (l) { l.style.opacity = ""; l.classList.remove("is-in"); });
    block.classList.remove("is-swapping");
  }

  function later(fn, ms, my) {
    timers.push(window.setTimeout(function () { if (my === token) fn(); }, ms));
  }

  function fly(fromEl, toRect, keyframes, opts) {
    var cart = fromEl.querySelector(".cs-ccd-cart") || fromEl;
    var clone = cart.cloneNode(true);
    var wrap = document.createElement("div");
    wrap.className = "cs-ccd-fly";
    wrap.setAttribute("aria-hidden", "true");
    wrap.style.width = toRect.width + "px";
    wrap.style.height = toRect.height + "px";
    wrap.appendChild(clone);
    document.body.appendChild(wrap);
    var a = wrap.animate(keyframes, opts);
    a.onfinish = function () { wrap.remove(); };
    running.push(a);
    return a;
  }

  function rectOf(el) {
    var r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }
  function tf(r, dx, dy, s) {
    return "translate(" + (r.left + (dx || 0)) + "px," + (r.top + (dy || 0)) + "px) scale(" + (s || 1) + ")";
  }

  function select(id, opts) {
    opts = opts || {};
    if (!CHIPS[id]) return;
    if (id === current) {
      if (opts.announceSame) live.textContent = CHIPS[id].name + " loaded.";
      return;
    }
    var prev = current;
    current = id;
    token++;
    var my = token;
    stopAll();
    setRoving(id);
    loadPackIfNeeded(id);

    var nextLayer = layerFor(id);
    var prevLayer = layerFor(prev);
    ensureSrc(nextLayer);

    if (reduce.matches || !nextLayer.animate) {
      markRack(id);
      paintBay(id);
      showLayer(id);
      live.textContent = CHIPS[id].name + " loaded.";
      deck.setAttribute("data-swap", "instant");
      return;
    }

    deck.setAttribute("data-swap", "animated");
    markRack(prev);
    var prevRadio = radioFor(prev);
    var nextRadio = radioFor(id);
    var bayRect = rectOf(bayCart);
    var prevSocket = rectOf(prevRadio);
    var nextRect = rectOf(nextRadio);

    // 1. Eject the loaded chip from the bay, then 2. return it to its socket.
    var out = fly(bayCart, bayRect, [
      { transform: tf(bayRect), offset: 0 },
      { transform: tf(bayRect, 0, 14), offset: 180 / 420 },
      { transform: tf(prevSocket, 0, 0, 0.96), offset: 0.8 },
      { transform: tf(prevSocket), offset: 1 }
    ], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
    bayCart.style.visibility = "hidden";
    out.onfinish = function () { if (out.effect && out.effect.target) out.effect.target.remove(); markRack(id); };

    // 3. Lift the chosen chip, 4. slide into the bay, 5. click-seat.
    var chosen = nextRadio.querySelector(".cs-ccd-cart");
    var incoming = fly(chosen, bayRect, [
      { transform: tf(nextRect), offset: 0 },
      { transform: tf(nextRect, 0, -12), offset: 300 / 760 },
      { transform: tf(bayRect), offset: 620 / 760 },
      { transform: tf(bayRect, 0, 2, 1.03), offset: 0.9 },
      { transform: tf(bayRect), offset: 1 }
    ], { duration: 760, delay: 120, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
    chosen.style.visibility = "hidden";
    incoming.onfinish = function () {
      if (incoming.effect && incoming.effect.target) incoming.effect.target.remove();
      chosen.style.visibility = "";
      if (my !== token) return;
      paintBay(id);
      bayCart.style.visibility = "";
      var led = bayCart.querySelector(".cs-ccd-led");
      if (led && led.animate) {
        running.push(led.animate([
          { opacity: 0, offset: 0 },
          { opacity: 1, offset: 80 / 360 },
          { opacity: 0.35, offset: 200 / 360 },
          { opacity: 1, offset: 1 }
        ], { duration: 360, easing: "linear" }));
      }
    };

    // Mark the chosen chip's rack spot as the socket once it lifts.
    later(function () { nextRadio.classList.add("is-loaded"); }, 300, my);

    // 7. Develop the scene: new layer fades in over the old from 640ms to 1240ms.
    nextLayer.classList.add("is-in");
    nextLayer.style.opacity = "0";
    var dev = nextLayer.animate([
      { opacity: 0, filter: "brightness(1.12)" },
      { opacity: 1, filter: "brightness(1)" }
    ], { duration: 600, delay: 640, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" });
    running.push(dev);
    dev.onfinish = function () {
      if (my !== token) return;
      showLayer(id);
      try { dev.cancel(); } catch (e) {}
    };

    // 8. Caption swap.
    block.classList.add("is-swapping");
    later(function () {
      paintBay(id);
      block.classList.remove("is-swapping");
    }, 760, my);

    later(function () {
      live.textContent = CHIPS[id].name + " loaded.";
      markRack(id);
      bayCart.style.visibility = "";
    }, 1240, my);
  }

  function loadPackIfNeeded(id) {
    if (parseInt(id, 10) >= 5) loadPack();
  }

  radios.forEach(function (r, i) {
    r.addEventListener("click", function () {
      select(r.getAttribute("data-chip"));
      r.focus({ preventScroll: true });
    });
  });

  rack.addEventListener("keydown", function (e) {
    var t = e.target.closest('[role="radio"]');
    if (!t) return;
    var i = radios.indexOf(t);
    var n = radios.length;
    var next = -1;
    switch (e.key) {
      case "ArrowRight": case "ArrowDown": next = (i + 1) % n; break;
      case "ArrowLeft": case "ArrowUp": next = (i - 1 + n) % n; break;
      case "Home": next = 0; break;
      case "End": next = n - 1; break;
      case " ": case "Spacebar": case "Enter":
        e.preventDefault();
        select(t.getAttribute("data-chip"), { announceSame: true });
        return;
      default: return;
    }
    e.preventDefault();
    var r = radios[next];
    r.focus({ preventScroll: true });
    r.scrollIntoView({ block: "nearest", inline: "nearest" });
    select(r.getAttribute("data-chip"));
  });

  // Keep focus ring visible inside the horizontal rack on touch scrollers.
  setRoving(current);
})();
