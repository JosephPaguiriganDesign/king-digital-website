/* Type & Grid case study: Spell on the Dial (daily #359, wl-0359). */
(function () {
  "use strict";
  var root = document.querySelector("body.page-type-and-grid .cs-tg-dial");
  if (!root) return;
  var live = root.querySelector(".cs-tg-dial-live");
  var stat = root.querySelector(".cs-tg-dial-static");
  if (!live) return;

  var BOARD = {
    rows: 9, cols: 7,
    letters: ["I", "W", "E", "N", "R", "T"],
    words: [
      { text: "WRITE", row: 0, col: 1, dir: "V" },
      { text: "TWINE", row: 0, col: 0, dir: "H" },
      { text: "WINTER", row: 2, col: 0, dir: "H" },
      { text: "TWINER", row: 2, col: 3, dir: "V" },
      { text: "TRINE", row: 1, col: 5, dir: "V" },
      { text: "INERT", row: 7, col: 0, dir: "H" },
      { text: "INTER", row: 5, col: 2, dir: "H" },
      { text: "TWIN", row: 5, col: 0, dir: "V" }
    ],
    bonus: ["NET", "NEW", "TEN", "TIE", "TIN", "WET", "WIN", "WIT", "NEWT", "REIN", "RENT", "RITE", "TIER", "TIRE", "WEIR", "WENT", "WINE", "WIRE", "WRIT"]
  };

  var wheel = live.querySelector("#tg-wheel");
  var ticks = live.querySelector(".cs-tg-ticks");
  var ribbon = live.querySelector(".cs-tg-ribbon");
  var rInk = ribbon.querySelector(".cs-tg-ribbon-ink");
  var rAcc = ribbon.querySelector(".cs-tg-ribbon-accent");
  var tInk = ribbon.querySelector(".cs-tg-ribbon-tail-ink");
  var tAcc = ribbon.querySelector(".cs-tg-ribbon-tail");
  var letters = Array.prototype.slice.call(wheel.querySelectorAll(".cs-tg-letter"));
  var shuffleBtn = wheel.querySelector(".cs-tg-shuffle");
  var readout = live.querySelector("#tg-readout");
  var grid = live.querySelector("#tg-grid");
  var foundEl = live.querySelector("#tg-found");
  var foundList = live.querySelector("#tg-found-list");
  var bonusEl = live.querySelector("#tg-bonus");
  var status = live.querySelector("#tg-status");
  var undoBtn = live.querySelector(".cs-tg-undo");
  var clearBtn = live.querySelector(".cs-tg-clear");
  var submitBtn = live.querySelector(".cs-tg-submit");

  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  function reduced() { return reduceMQ.matches; }

  // Reveal interactive, hide static fallback.
  live.hidden = false;
  if (stat) stat.hidden = true;

  // ---- Ticks: 72, every 6th major ----
  (function drawTicks() {
    var ns = "http://www.w3.org/2000/svg";
    var deck = document.createElementNS(ns, "circle");
    deck.setAttribute("cx", 300); deck.setAttribute("cy", 300); deck.setAttribute("r", 300);
    deck.setAttribute("class", "cs-tg-deck-disc");
    ticks.appendChild(deck);
    for (var i = 0; i < 72; i++) {
      var a = (i * 5) * Math.PI / 180;
      var inner = (i % 6 === 0) ? 268.29 : 271.95;
      var l = document.createElementNS(ns, "line");
      l.setAttribute("x1", (300 + 284.15 * Math.cos(a)).toFixed(2));
      l.setAttribute("y1", (300 + 284.15 * Math.sin(a)).toFixed(2));
      l.setAttribute("x2", (300 + inner * Math.cos(a)).toFixed(2));
      l.setAttribute("y2", (300 + inner * Math.sin(a)).toFixed(2));
      l.setAttribute("class", "cs-tg-tick");
      ticks.appendChild(l);
    }
  })();

  // ---- Letter slots (slot 0 at 12 o'clock, clockwise) ----
  var slotOf = {};
  BOARD.letters.forEach(function (L, i) { slotOf[L] = i; });
  function posOf(L) {
    var a = (-90 + slotOf[L] * 60) * Math.PI / 180;
    return { x: 300 + 213 * Math.cos(a), y: 300 + 213 * Math.sin(a) };
  }
  function placeLetters() {
    letters.forEach(function (b) {
      var p = posOf(b.dataset.letter);
      b.style.left = (p.x / 6) + "%";
      b.style.top = (p.y / 6) + "%";
    });
  }
  placeLetters();

  // ---- Board ----
  var cells = {}; // "r,c" -> {el, letter}
  BOARD.words.forEach(function (w) {
    for (var i = 0; i < w.text.length; i++) {
      var r = w.row + (w.dir === "V" ? i : 0);
      var c = w.col + (w.dir === "H" ? i : 0);
      cells[r + "," + c] = w.text[i];
    }
  });
  var cellEls = {};
  for (var r = 0; r < BOARD.rows; r++) {
    for (var c = 0; c < BOARD.cols; c++) {
      var d = document.createElement("span");
      d.className = "cs-tg-cell";
      d.setAttribute("aria-hidden", "true");
      var key = r + "," + c;
      if (cells[key]) { d.classList.add("is-slot"); d.textContent = cells[key]; cellEls[key] = d; }
      grid.appendChild(d);
    }
  }
  function wordCells(w) {
    var out = [];
    for (var i = 0; i < w.text.length; i++) {
      var rr = w.row + (w.dir === "V" ? i : 0);
      var cc = w.col + (w.dir === "H" ? i : 0);
      out.push(cellEls[rr + "," + cc]);
    }
    return out;
  }

  // ---- State ----
  var sel = [];            // selected letter buttons in order
  var mode = null;         // "tap" | "slide"
  var found = [];
  var bonusFound = [];
  var wheelResult = live.querySelector("#tg-wheel-result");
  var resultTimer = null;
  var phoneMQ = window.matchMedia("(max-width: 767px)");
  var autoTimer = null;
  var msgTimer = null;

  function word() { return sel.map(function (b) { return b.dataset.letter; }).join(""); }
  function announce(msg) { status.textContent = ""; window.setTimeout(function () { status.textContent = msg; }, 30); }

  function renderSel() {
    letters.forEach(function (b) {
      var idx = sel.indexOf(b);
      b.classList.toggle("is-active", idx >= 0);
      b.classList.toggle("is-last", idx >= 0 && idx === sel.length - 1);
      b.setAttribute("aria-pressed", idx >= 0 ? "true" : "false");
      var badge = b.querySelector(".cs-tg-order");
      badge.textContent = idx >= 0 ? String(idx + 1) : "";
      b.setAttribute("aria-label", idx >= 0 ? "Letter " + b.dataset.letter + ", " + (idx + 1) + " of " + sel.length : "Letter " + b.dataset.letter);
    });
    wheel.classList.toggle("is-tap", mode === "tap");
    drawRibbon();
    if (msgTimer) return;
    if (sel.length) {
      readout.dataset.state = "spelling";
      readout.textContent = word().split("").join(" ");
    } else {
      readout.dataset.state = "idle";
      readout.textContent = "Slide or tap to spell";
    }
  }

  function drawRibbon(tail) {
    var show = sel.length >= 2 || (tail && sel.length >= 1);
    var pts = sel.map(function (b) { var p = posOf(b.dataset.letter); return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ");
    rInk.setAttribute("points", pts);
    rAcc.setAttribute("points", pts);
    [rInk, rAcc].forEach(function (el) { el.classList.toggle("is-hidden", sel.length < 2); });
    var hasTail = !!(tail && sel.length >= 1 && mode === "slide");
    if (hasTail) {
      var last = posOf(sel[sel.length - 1].dataset.letter);
      [tInk, tAcc].forEach(function (el) {
        el.setAttribute("x1", last.x); el.setAttribute("y1", last.y);
        el.setAttribute("x2", tail.x); el.setAttribute("y2", tail.y);
      });
    }
    [tInk, tAcc].forEach(function (el) { el.classList.toggle("is-hidden", !hasTail); });
    void show;
  }

  function clearAuto() { if (autoTimer) { window.clearTimeout(autoTimer); autoTimer = null; } }
  function clearMsg() { if (msgTimer) { window.clearTimeout(msgTimer); msgTimer = null; } readout.classList.remove("is-shake"); }

  function showMessage(text, kind, shake) {
    clearMsg();
    readout.dataset.state = kind;
    readout.textContent = text;
    if (shake && !reduced()) { void readout.offsetWidth; readout.classList.add("is-shake"); }
    msgTimer = window.setTimeout(function () { msgTimer = null; renderSel(); }, 900);
  }

  function isPrefixOfLonger(w) {
    var all = BOARD.words.map(function (x) { return x.text; }).concat(BOARD.bonus);
    return all.some(function (x) { return x.length > w.length && x.indexOf(w) === 0; });
  }

  // On phones the board sits above the wheel, so echo the result under the wheel.
  function showNearWheel(text) {
    if (!wheelResult || !phoneMQ.matches) return;
    if (resultTimer) window.clearTimeout(resultTimer);
    wheelResult.hidden = false;
    wheelResult.textContent = text;
    resultTimer = window.setTimeout(function () { wheelResult.hidden = true; resultTimer = null; }, 2600);
  }

  function updateCounts() {
    var n = found.length;
    foundEl.textContent = "Found " + n + " of 8" + (bonusFound.length ? " · +" + bonusFound.length + " bonus" : "");
    grid.setAttribute("aria-label", "Daily board #359 crossword, " + n + " of 8 words found");
    foundList.innerHTML = "";
    found.forEach(function (w) { var li = document.createElement("li"); li.textContent = w; foundList.appendChild(li); });
    if (bonusFound.length) { bonusEl.hidden = false; bonusEl.textContent = "Bonus: " + bonusFound.join(", "); }
  }

  function revealWord(entry) {
    var els = wordCells(entry);
    if (reduced()) {
      els.forEach(function (el) { el.classList.remove("is-slot", "is-flash"); el.classList.add("is-solved"); });
      return;
    }
    els.forEach(function (el) { el.classList.remove("is-slot"); el.classList.add("is-flash"); });
    window.setTimeout(function () {
      els.forEach(function (el, i) {
        window.setTimeout(function () { el.classList.remove("is-flash"); el.classList.add("is-solved"); }, i * 45);
      });
    }, 650);
  }

  function resetSel() { sel = []; mode = null; clearAuto(); }

  function submit() {
    clearAuto();
    var w = word();
    if (!w) return;
    resetSel();
    if (w.length < 3) {
      renderSel(); showMessage("Too short", "message", true); announce("Too short."); return;
    }
    var target = null;
    BOARD.words.forEach(function (x) { if (x.text === w) target = x; });
    if (target) {
      if (found.indexOf(w) >= 0) {
        renderSel(); showMessage("Already found", "message", false); announce(w + ", already found."); return;
      }
      found.push(w);
      revealWord(target);
      updateCounts();
      renderSel();
      announce(w + ", found. " + found.length + " of 8.");
      showNearWheel(w + " · found · " + found.length + " of 8");
      return;
    }
    if (BOARD.bonus.indexOf(w) >= 0) {
      if (bonusFound.indexOf(w) >= 0) {
        renderSel(); showMessage("Already found", "message", false); announce(w + ", already found."); return;
      }
      bonusFound.push(w);
      updateCounts();
      renderSel();
      showMessage(w.split("").join(" ") + " · bonus word", "bonus", false);
      announce(w + ", bonus word.");
      showNearWheel(w + " · bonus word");
      return;
    }
    renderSel();
    showMessage("Not a word", "message", true);
    announce(w + ", not a word.");
  }

  function addLetter(b, how) {
    clearMsg();
    if (sel.indexOf(b) >= 0) return;
    sel.push(b);
    if (!mode) mode = how;
    renderSel();
    announce(word().split("").join(" "));
    if (how === "tap") scheduleAuto();
  }
  function removeLast() {
    if (!sel.length) return;
    sel.pop();
    clearAuto();
    renderSel();
    announce(sel.length ? word().split("").join(" ") : "Cleared.");
  }
  function scheduleAuto() {
    clearAuto();
    var w = word();
    var hit = BOARD.words.some(function (x) { return x.text === w; }) || BOARD.bonus.indexOf(w) >= 0;
    if (!hit) return;
    if (isPrefixOfLonger(w)) autoTimer = window.setTimeout(submit, 450);
    else autoTimer = window.setTimeout(submit, 120);
  }
  function tapLetter(b) {
    clearMsg();
    if (mode === "slide") return;
    if (sel.length && sel[sel.length - 1] === b) { removeLast(); return; }
    if (sel.indexOf(b) >= 0) return;
    addLetter(b, "tap");
  }

  // ---- Pointer: tap + drag ----
  var ptr = null;
  function letterAt(x, y) {
    var el = document.elementFromPoint(x, y);
    var b = el && el.closest ? el.closest(".cs-tg-letter") : null;
    return b && wheel.contains(b) ? b : null;
  }
  function toSvg(x, y) {
    var rect = wheel.getBoundingClientRect();
    return { x: (x - rect.left) / rect.width * 600, y: (y - rect.top) / rect.height * 600 };
  }
  wheel.addEventListener("pointerdown", function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    var b = e.target.closest ? e.target.closest(".cs-tg-letter") : null;
    if (!b) return;
    ptr = { id: e.pointerId, start: b, x: e.clientX, y: e.clientY, sliding: false, moved: false };
    b.classList.add("is-pressed");
    try { wheel.setPointerCapture(e.pointerId); } catch (err) {}
  });
  wheel.addEventListener("pointermove", function (e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    var dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
    if (!ptr.moved && Math.hypot(dx, dy) > 10) ptr.moved = true;
    if (!ptr.moved) return;
    var b = letterAt(e.clientX, e.clientY);
    if (!ptr.sliding) {
      if (b && b !== ptr.start) {
        ptr.sliding = true;
        clearMsg();
        if (mode !== "tap") { sel = []; }
        mode = "slide";
        if (sel.indexOf(ptr.start) < 0) sel.push(ptr.start);
      } else if (!b && sel.length && mode !== "tap") {
        // moved off the starting disc: begin slide from it
        ptr.sliding = true;
        clearMsg();
        sel = [ptr.start];
        mode = "slide";
      } else {
        return;
      }
    }
    if (b) {
      var idx = sel.indexOf(b);
      if (idx === -1) { sel.push(b); announce(word().split("").join(" ")); }
      else if (idx === sel.length - 2) { sel.pop(); announce(word().split("").join(" ")); }
    }
    renderSel();
    drawRibbon(toSvg(e.clientX, e.clientY));
  });
  function endPointer(e, cancelled) {
    if (!ptr || e.pointerId !== ptr.id) return;
    ptr.start.classList.remove("is-pressed");
    var p = ptr; ptr = null;
    if (p.sliding) {
      if (cancelled) { resetSel(); renderSel(); return; }
      submit();
    } else if (!cancelled) {
      tapLetter(p.start);
    }
  }
  wheel.addEventListener("pointerup", function (e) { endPointer(e, false); });
  wheel.addEventListener("pointercancel", function (e) { endPointer(e, true); });

  // Keyboard activation of letters uses click with detail 0 (Enter/Space); pointer taps handled above.
  // Keyboard activation is handled in keydown only, so Space/Enter adds the letter exactly once.
  letters.forEach(function (b) {
    b.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "Spacebar" || e.key === "Enter") {
        e.preventDefault();
        if (e.repeat) return;
        tapLetter(b);
      }
    });
    b.addEventListener("keyup", function (e) {
      if (e.key === " " || e.key === "Spacebar") e.preventDefault();
    });
  });
  shuffleBtn.addEventListener("click", function () {
    var slots = [0, 1, 2, 3, 4, 5];
    for (var i = slots.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = slots[i]; slots[i] = slots[j]; slots[j] = t; }
    var same = BOARD.letters.every(function (L, i) { return slots[i] === slotOf[L]; });
    if (same) slots.push(slots.shift());
    BOARD.letters.forEach(function (L, i) { slotOf[L] = slots[i]; });
    placeLetters();
    drawRibbon();
    announce("Letters shuffled.");
  });
  readout.addEventListener("click", function () { if (sel.length && mode !== "slide") submit(); });
  submitBtn.addEventListener("click", function () { if (sel.length) submit(); });
  undoBtn.addEventListener("click", removeLast);
  clearBtn.addEventListener("click", function () {
    if (!sel.length) return;
    resetSel(); clearMsg(); renderSel(); announce("Cleared.");
  });
  live.addEventListener("keydown", function (e) {
    if (e.key === "Backspace") {
      if (sel.length) { e.preventDefault(); removeLast(); }
    } else if (e.key === "Escape") {
      if (sel.length) { resetSel(); clearMsg(); renderSel(); announce("Cleared."); }
    }
  });

  // Start with TWIN already filled so the board is never a blank panel.
  (function prefill() {
    var w = null;
    BOARD.words.forEach(function (x) { if (x.text === "TWIN") w = x; });
    if (!w) return;
    found.push("TWIN");
    wordCells(w).forEach(function (el) { el.classList.remove("is-slot"); el.classList.add("is-solved"); });
  })();

  renderSel();
  updateCounts();
})();
