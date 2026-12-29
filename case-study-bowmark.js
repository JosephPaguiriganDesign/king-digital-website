/* Bowmark case study: Who's Looking? */
(function () {
  "use strict";
  if (!document.body || !document.body.classList.contains("page-bowmark")) return;
  document.documentElement.classList.add("bm-js");

  // Hero: one <picture>; swap dark/light files when the theme changes.
  (function () {
    var pic = document.getElementById("bm-hero-picture");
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

  var deck = document.querySelector(".cs-bm-deck");
  if (!deck) return;
  var group = deck.querySelector(".cs-bm-modes");
  var radios = Array.prototype.slice.call(group.querySelectorAll('[role="radio"]'));
  var pair = deck.querySelector(".cs-bm-pair");
  var layers = Array.prototype.slice.call(deck.querySelectorAll(".cs-bm-layer"));
  var helper = document.getElementById("bm-helper");
  var live = deck.querySelector(".cs-bm-live");
  var rule = deck.querySelector(".cs-bm-modes-rule");
  var baseAlt = deck.querySelector(".cs-bm-base");

  var MODES = {
    full: {
      helper: "Reserved gifts stay completely hidden until your celebration.",
      live: "Full Surprise: reservations hidden from the owner. The guest card is unchanged.",
      alt: "Recreated from the shipped v1.1 interface. Bowmark owner view of Leo's Eighth Birthday in Full Surprise, with the SURPRISE PROTECTED pill and no reservation marks on the gifts."
    },
    count: {
      helper: "See how many gifts are spoken for\u2014never which ones or by whom.",
      live: "Count Only: 1 of 3 reserved. Which gifts and who reserved them stay hidden. The guest card is unchanged.",
      alt: "Recreated from the shipped v1.1 interface. Bowmark owner view of Leo's Eighth Birthday in Count Only, with the COUNT ONLY pill and 1 of 3 reserved."
    },
    organizer: {
      helper: "See every reservation and guest name so you can coordinate easily.",
      live: "Organizer View: Illustrated Atlas reserved by Aunt Rosa. The guest card is unchanged.",
      alt: "Recreated from the shipped v1.1 interface. Bowmark owner view of Leo's Eighth Birthday in Organizer View, with the ORGANIZER VIEW pill, 1 of 3 reserved, and Illustrated Atlas marked reserved by Aunt Rosa."
    }
  };

  var current = "organizer";

  function indexOf(id) {
    for (var i = 0; i < radios.length; i++) if (radios[i].getAttribute("data-mode") === id) return i;
    return 0;
  }

  function moveRule() {
    if (!rule) return;
    var btn = radios[indexOf(current)];
    var name = btn.querySelector(".cs-bm-mode-name");
    var g = group.getBoundingClientRect();
    var n = name.getBoundingClientRect();
    rule.style.setProperty("--bm-rule-x", (n.left - g.left) + "px");
    rule.style.setProperty("--bm-rule-w", n.width + "px");
  }

  function select(id, announce, focus) {
    var idx = indexOf(id);
    current = radios[idx].getAttribute("data-mode");
    radios.forEach(function (r, i) {
      var on = i === idx;
      r.setAttribute("aria-checked", on ? "true" : "false");
      r.setAttribute("tabindex", on ? "0" : "-1");
    });
    if (focus) radios[idx].focus();
    pair.setAttribute("data-mode", current);
    layers.forEach(function (l) {
      l.classList.toggle("is-on", l.getAttribute("data-layer") === current);
    });
    var m = MODES[current];
    if (helper) helper.textContent = m.helper;
    if (baseAlt) baseAlt.setAttribute("alt", m.alt);
    moveRule();
    if (announce && live) live.textContent = m.live;
  }

  radios.forEach(function (r) {
    r.addEventListener("click", function () {
      select(r.getAttribute("data-mode"), true, true);
    });
  });

  group.addEventListener("keydown", function (e) {
    var i = radios.indexOf(document.activeElement);
    if (i < 0) return;
    var n = radios.length;
    var next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === " " || e.key === "Enter" || e.key === "Spacebar") {
      e.preventDefault();
      select(radios[i].getAttribute("data-mode"), true, false);
      return;
    }
    if (next === null) return;
    e.preventDefault();
    select(radios[next].getAttribute("data-mode"), true, true);
  });

  window.addEventListener("resize", moveRule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveRule);
  select(current, false, false);
})();
