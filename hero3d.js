function mountCrown(canvas, field, preview) {
  if (!canvas || !field) return;

  const ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
  if (!ctx) return;

  const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const BLUE = [37, 99, 235];
  const SKY = [96, 165, 250];
  const ICE = [147, 197, 253];
  const CYAN = [56, 189, 248];
  const INDIGO = [79, 70, 229];
  const COBALT = [59, 91, 255];
  const VIOLET = [99, 102, 241];

  const state = {
    w: 0,
    h: 0,
    dpr: 1,
    t: 0,
    last: 0,
    running: false,
    raf: 0,
    tiltX: 0,
    tiltY: 0,
    targetX: 0,
    targetY: 0,
    scrollTilt: 0,
  };

  const sprites = {};
  let crown = null;
  let themeLight = false;
  let menuLive = false;
  let coarse = false;
  const ringBuf = [];
  const trailBuf = [];

  function lite() {
    return state.w < 768 || coarse;
  }

  function syncFlags() {
    themeLight = document.documentElement.getAttribute("data-theme") === "light";
    menuLive = document.body.classList.contains("menu-open") || document.body.classList.contains("menu-morphing");
    coarse = window.matchMedia("(pointer: coarse)").matches;
  }

  function reduced() {
    return reduceMq.matches;
  }

  function light() {
    return document.documentElement.getAttribute("data-theme") === "light";
  }

  function inCard() {
    return false;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  }

  function makeSprite(rgb, size) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const r = size / 2;
    const grd = g.createRadialGradient(r, r, 0, r, r, r);
    grd.addColorStop(0, "rgba(255,255,255,0.95)");
    grd.addColorStop(0.12, rgba(rgb, 0.9));
    grd.addColorStop(0.38, rgba(rgb, 0.28));
    grd.addColorStop(1, rgba(rgb, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function ensureSprites() {
    if (sprites.blue) return;
    sprites.blue = makeSprite(BLUE, 96);
    sprites.sky = makeSprite(SKY, 96);
    sprites.ice = makeSprite(ICE, 96);
    sprites.cyan = makeSprite(CYAN, 96);
    sprites.indigo = makeSprite(INDIGO, 96);
    sprites.violet = makeSprite(VIOLET, 96);
    sprites.white = makeSprite([255, 255, 255], 96);
  }

  function targetDpr() {
    const raw = window.devicePixelRatio || 1;
    return window.innerWidth < 768 ? Math.min(raw, 1.25) : Math.min(raw, 1.5);
  }

  function rot(p, ax, ay, az) {
    let x = p.x;
    let y = p.y;
    let z = p.z;
    let c = Math.cos(ax);
    let s = Math.sin(ax);
    let y1 = y * c - z * s;
    let z1 = y * s + z * c;
    y = y1;
    z = z1;
    c = Math.cos(ay);
    s = Math.sin(ay);
    let x1 = x * c + z * s;
    z1 = -x * s + z * c;
    x = x1;
    z = z1;
    c = Math.cos(az);
    s = Math.sin(az);
    x1 = x * c - y * s;
    y1 = x * s + y * c;
    return { x: x1, y: y1, z };
  }

  function project(p, cam) {
    const z = p.z + cam.dist;
    const s = cam.focal / Math.max(0.35, z);
    return {
      x: cam.cx + p.x * s * cam.scale,
      y: cam.cy + p.y * s * cam.scale,
      s,
      z,
      depth: clamp((cam.dist + 1.6 - z) / 3.2, 0, 1),
    };
  }

  function camera() {
    const mobile = state.w < 900;
    if (menuLive) {
      return {
        cx: state.w * 0.54 + state.tiltX * 8,
        cy: state.h * (mobile ? 0.46 : 0.50) + state.tiltY * 8,
        dist: mobile ? 4.35 : 4.5,
        focal: mobile ? 3.25 : 3.4,
        scale: Math.min(state.w, state.h) * (mobile ? 0.462 : 0.528),
      };
    }
    return {
      cx: state.w * (mobile ? 0.63 : 0.65) + state.tiltX * (mobile ? 8 : 16),
      cy: state.h * (mobile ? 0.54 : 0.50) + state.tiltY * (mobile ? 8 : 14) + state.scrollTilt,
      dist: mobile ? 4.45 : 4.55,
      focal: mobile ? 3.25 : 3.45,
      scale: Math.min(state.w, state.h) * (mobile ? 0.495 : 0.572),
    };
  }

  function glow(sprite, x, y, size, alpha) {
    if (alpha <= 0.01 || size <= 0.4) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  }

  function strokeLine(a, b, color, width, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  function drawPoly(points, color, width, alpha) {
    if (points.length < 2 || alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }

  function buildCrown() {
    const outline = [
      [-1.12, 0.92], [-1.12, -0.16], [-0.52, 0.30], [0, -0.78], [0.52, 0.30], [1.12, -0.16], [1.12, 0.92],
    ];
    const extras = [[-1.12, 0.62], [1.12, 0.62]];
    const front = [];
    const back = [];
    outline.concat(extras).forEach(([x, y]) => {
      front.push({ x, y, z: 0.16 });
      back.push({ x: x * 0.92, y: y * 0.92, z: -0.22 });
    });
    const verts = front.concat(back);
    const n = outline.length;
    const back0 = outline.length + extras.length;
    const edges = [];
    const add = (a, b, kind) => edges.push({ a, b, kind });
    for (let i = 0; i < n; i += 1) {
      add(i, (i + 1) % n, "rim");
      add(i + back0, ((i + 1) % n) + back0, "rim");
      add(i, i + back0, "strut");
    }
    add(0, 6, "rim");
    add(back0, back0 + 6, "rim");
    add(7, 8, "base");
    add(7 + back0, 8 + back0, "base");
    add(7, 7 + back0, "strut");
    add(8, 8 + back0, "strut");

    const rings = [
      { r: 1.58, ax: 1.12, ay: 0.18, az: 0.22, speed: 0.42 },
      { r: 1.92, ax: -0.78, ay: 0.86, az: -0.34, speed: -0.31 },
      { r: 2.26, ax: 0.46, ay: -1.05, az: 0.72, speed: 0.24 },
    ];
    const atoms = [];
    const count = state.w < 768 ? 28 : state.w < 900 ? 48 : 72;
    for (let i = 0; i < count; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const rad = 1.7 + Math.random() * 1.45;
      atoms.push({
        x: rad * Math.sin(phi) * Math.cos(theta),
        y: rad * Math.sin(phi) * Math.sin(theta) * 0.86,
        z: rad * Math.cos(phi),
        size: 0.55 + Math.random() * 0.9,
        tw: Math.random() * Math.PI * 2,
      });
    }
    const pulses = edges.map((_, i) => ({
      edge: i,
      t: (i * 0.17) % 1,
      speed: 0.2 + (i % 5) * 0.035,
      ring: -1,
    }));
    rings.forEach((_, i) => {
      pulses.push({ edge: -1, ring: i, t: i * 0.28, speed: 0.26 + i * 0.05 });
    });
    const backScale = 0.92;
    const anchors = {
      faces: [
        {
          peak: { x: 0, y: -0.78, z: 0.16 },
          left: { x: -1.12, y: -0.16, z: 0.16 },
          right: { x: 1.12, y: -0.16, z: 0.16 },
          handleL: { x: -0.739, y: -0.78, z: 0.16 },
          handleR: { x: 0.739, y: -0.78, z: 0.16 },
        },
        {
          peak: { x: 0, y: -0.78 * backScale, z: -0.22 },
          left: { x: -1.12 * backScale, y: -0.16 * backScale, z: -0.22 },
          right: { x: 1.12 * backScale, y: -0.16 * backScale, z: -0.22 },
          handleL: { x: -0.739 * backScale, y: -0.78 * backScale, z: -0.22 },
          handleR: { x: 0.739 * backScale, y: -0.78 * backScale, z: -0.22 },
        },
      ],
      solidHalf: 0.18,
      hollowHalf: 0.17,
      depth: 0.07,
      handlePulse: 0,
    };
    return { verts, edges, rings, atoms, pulses, flashes: verts.map(() => 0), back0, anchors };
  }

  function xform(p, ang, cam) {
    return project(rot(p, ang.ax, ang.ay, ang.az), cam);
  }

  function squarePoints(center, half, z) {
    return [
      { x: center.x - half, y: center.y - half, z },
      { x: center.x + half, y: center.y - half, z },
      { x: center.x + half, y: center.y + half, z },
      { x: center.x - half, y: center.y + half, z },
    ];
  }

  function drawPolyFill(points, fill) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawAnchorSquare(center, half, depth, ang, cam) {
    const front = squarePoints(center, half, center.z + depth).map((p) => xform(p, ang, cam));
    const back = squarePoints(center, half * 0.92, center.z - depth).map((p) => xform(p, ang, cam));
    const glass = themeLight ? "rgba(79, 98, 255, 0.10)" : "rgba(79, 98, 255, 0.14)";
    const glassFace = themeLight ? "rgba(96, 140, 255, 0.12)" : "rgba(120, 160, 255, 0.16)";
    const faces = [
      { pts: back, z: back.reduce((s, p) => s + p.z, 0) / 4, fill: glass },
      { pts: [front[0], front[1], back[1], back[0]], z: (front[0].z + back[0].z) / 2, fill: glass },
      { pts: [front[1], front[2], back[2], back[1]], z: (front[1].z + back[1].z) / 2, fill: glass },
      { pts: [front[2], front[3], back[3], back[2]], z: (front[2].z + back[2].z) / 2, fill: glass },
      { pts: [front[3], front[0], back[0], back[3]], z: (front[3].z + back[3].z) / 2, fill: glass },
      { pts: front, z: front.reduce((s, p) => s + p.z, 0) / 4, fill: glassFace },
    ].sort((a, b) => b.z - a.z);

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    faces.forEach((face) => drawPolyFill(face.pts, face.fill));

    ctx.globalCompositeOperation = themeLight || lite() ? "source-over" : "lighter";
    const stroke = rgba(themeLight ? [37, 70, 210] : COBALT, 1);
    for (let i = 0; i < 4; i += 1) {
      strokeLine(front[i], front[(i + 1) % 4], stroke, 2.1, 0.95);
      strokeLine(back[i], back[(i + 1) % 4], rgba(themeLight ? [59, 91, 255] : SKY, 1), 1.35, 0.55);
      strokeLine(front[i], back[i], rgba(SKY, 1), 1.2, 0.48);
    }
    const mid = xform(center, ang, cam);
    glow(sprites.indigo, mid.x, mid.y, 32 * mid.s, 0.42);
  }

  function drawAnchorFace(face, ang, cam, pulseTravel) {
    const left = xform(face.handleL, ang, cam);
    const right = xform(face.handleR, ang, cam);
    const peak = xform(face.peak, ang, cam);

    ctx.globalCompositeOperation = themeLight || lite() ? "source-over" : "lighter";
    strokeLine(left, peak, rgba(COBALT, 1), 3.4, 0.18);
    strokeLine(peak, right, rgba(COBALT, 1), 3.4, 0.18);
    strokeLine(left, peak, rgba(VIOLET, 1), 1.7, 0.92);
    strokeLine(peak, right, rgba(VIOLET, 1), 1.7, 0.92);

    if (pulseTravel != null) {
      [face.handleL, face.handleR].forEach((tip) => {
        const head = xform({
          x: lerp(face.peak.x, tip.x, pulseTravel),
          y: lerp(face.peak.y, tip.y, pulseTravel),
          z: face.peak.z,
        }, ang, cam);
        glow(sprites.white, head.x, head.y, 16 * head.s, 0.9);
        glow(sprites.violet, head.x, head.y, 28 * head.s, 0.5);
      });
    }

    [left, right].forEach((dot) => {
      glow(sprites.indigo, dot.x, dot.y, 22 * dot.s, 0.55);
      glow(sprites.white, dot.x, dot.y, 9 * dot.s, 0.85);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = rgba(COBALT, 1);
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, Math.max(2.4, 3.4 * dot.s), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = themeLight || lite() ? "source-over" : "lighter";
    });

    drawAnchorSquare(face.left, crown.anchors.hollowHalf, crown.anchors.depth, ang, cam);
    drawAnchorSquare(face.right, crown.anchors.hollowHalf, crown.anchors.depth, ang, cam);
    drawAnchorSquare(face.peak, crown.anchors.solidHalf, crown.anchors.depth, ang, cam);
  }

  function drawAnchors(time, dt, ang, cam) {
    const a = crown.anchors;
    let pulseTravel = null;
    if (!reduced()) {
      a.handlePulse = (a.handlePulse + dt * 0.55) % 2;
      pulseTravel = a.handlePulse < 1 ? a.handlePulse : 2 - a.handlePulse;
    }
    const ordered = a.faces.map((face) => ({
      face,
      z: xform(face.peak, ang, cam).z,
    })).sort((left, right) => right.z - left.z);
    ordered.forEach(({ face }) => drawAnchorFace(face, ang, cam, pulseTravel));
  }

  function resize() {
    const dpr = targetDpr();
    const w = Math.max(1, Math.round(window.innerWidth));
    const h = Math.max(1, Math.round(window.innerHeight));
    const toolbarSwing = lite() && crown && w === state.w && Math.abs(h - state.h) < 160 && dpr === state.dpr;
    if (toolbarSwing) return;
    const crossed = !crown || (state.w < 768) !== (w < 768) || (state.w < 900) !== (w < 900);
    const changed = w !== state.w || h !== state.h || dpr !== state.dpr;
    if (!changed && crown) return;
    state.w = w;
    state.h = h;
    state.dpr = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (crossed) crown = buildCrown();
  }

  function sceneAngles(time) {
    const spin = reduced() ? 0.55 : time;
    return {
      ax: 0.22 + state.tiltY * 0.18 + Math.sin(spin * 0.17) * (reduced() ? 0 : 0.06),
      ay: 0.38 + spin * 0.16 + state.tiltX * 0.28,
      az: Math.sin(spin * 0.11) * (reduced() ? 0.03 : 0.07),
    };
  }

  function drawAtomCloud(atoms, cam, ang, time) {
    const cheap = lite();
    for (let i = 0; i < atoms.length; i += 1) {
      const atom = atoms[i];
      const spun = rot(atom, ang.ax * 0.35, ang.ay * 0.55, ang.az);
      const p = project(spun, cam);
      const tw = reduced() ? 0.7 : 0.55 + 0.45 * Math.sin(time * 1.6 + atom.tw);
      const size = (cheap ? 7 + atom.size * 8 : 8 + atom.size * 12) * p.s * (0.55 + p.depth);
      glow(sprites.sky, p.x, p.y, size, (0.18 + p.depth * 0.46) * tw);
    }
  }

  function drawPulseHead(p) {
    glow(sprites.white, p.x, p.y, 18 * p.s, 0.95);
    glow(sprites.cyan, p.x, p.y, 34 * p.s, 0.55);
  }

  function ringPoint(ring, a, time, ang) {
    const spin = reduced() ? 0 : time * ring.speed;
    let p = { x: Math.cos(a + spin) * ring.r, y: Math.sin(a + spin) * ring.r * 0.18, z: Math.sin(a + spin) * ring.r };
    p = rot(p, ring.ax, ring.ay, ring.az);
    return rot(p, ang.ax * 0.55, ang.ay * 0.4, ang.az);
  }

  function drawCrown(time, dt) {
    const cheap = lite();
    const scrolling = cheap && document.body.classList.contains("is-scrolling");
    const cam = camera();
    const ang = sceneAngles(time);
    const projected = crown.verts.map((v) => project(rot(v, ang.ax, ang.ay, ang.az), cam));
    const steps = cheap ? 36 : 56;
    const trailLen = cheap ? 3 : 5;

    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath();
    ctx.moveTo(projected[0].x, projected[0].y);
    for (let i = 1; i < 7; i += 1) ctx.lineTo(projected[i].x, projected[i].y);
    ctx.closePath();
    ctx.fillStyle = themeLight ? "rgba(47, 84, 220, 0.08)" : "rgba(37, 99, 235, 0.10)";
    ctx.fill();

    if (!scrolling) drawAtomCloud(crown.atoms, cam, ang, time);

    ctx.globalCompositeOperation = themeLight || cheap ? "source-over" : "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    crown.rings.forEach((ring) => {
      ringBuf.length = 0;
      for (let i = 0; i <= steps; i += 1) {
        ringBuf.push(project(ringPoint(ring, (i / steps) * Math.PI * 2, time, ang), cam));
      }
      drawPoly(ringBuf, rgba(SKY, 1), cheap ? 1.1 : 0.6, cheap ? 0.16 : 0.09);
    });

    crown.edges.forEach((edge) => {
      const a = projected[edge.a];
      const b = projected[edge.b];
      const depth = (a.depth + b.depth) / 2;
      const wide = edge.kind === "rim" || edge.kind === "base" ? 2.3 : 1.35;
      const face = edge.a < crown.back0 && edge.b < crown.back0 ? 1 : 0.62;
      strokeLine(a, b, rgba(themeLight ? [29, 58, 196] : BLUE, 1), cheap ? 4 : wide + 2.6, cheap ? 0.18 : (themeLight ? 0.28 + depth * 0.22 : 0.08 + depth * 0.12));
      strokeLine(a, b, rgba(themeLight ? [37, 70, 210] : SKY, 1), wide, (themeLight ? 0.82 + depth * 0.16 : 0.3 + depth * 0.55) * face);
    });

    if (!reduced()) {
      crown.pulses.forEach((pulse) => {
        pulse.t += pulse.speed * dt;
        if (pulse.t >= 1) {
          pulse.t -= 1;
          if (pulse.edge >= 0) crown.flashes[crown.edges[pulse.edge].b] = 1;
        }
        if (scrolling) return;
        trailBuf.length = 0;
        for (let k = 0; k < trailLen; k += 1) {
          const tt = clamp(pulse.t - k * 0.035, 0, 1);
          if (pulse.ring >= 0) {
            trailBuf.push(project(ringPoint(crown.rings[pulse.ring], tt * Math.PI * 2, time, ang), cam));
          } else {
            const edge = crown.edges[pulse.edge];
            const a = crown.verts[edge.a];
            const b = crown.verts[edge.b];
            trailBuf.push(project(rot({
              x: lerp(a.x, b.x, tt),
              y: lerp(a.y, b.y, tt),
              z: lerp(a.z, b.z, tt),
            }, ang.ax, ang.ay, ang.az), cam));
          }
        }
        const ringPulse = pulse.ring >= 0;
        for (let k = trailBuf.length - 1; k > 0; k -= 1) {
          strokeLine(trailBuf[k], trailBuf[k - 1], rgba(ICE, 1), ringPulse ? 1.4 : 2.2 - k * 0.2, ringPulse ? 0.22 : 0.18 + (1 - k / trailLen) * 0.45);
        }
        drawPulseHead(trailBuf[0]);
      });
    }

    for (let i = 0; i < projected.length; i += 1) {
      const p = projected[i];
      if (!reduced()) crown.flashes[i] = Math.max(0, crown.flashes[i] - 0.045);
      const flash = crown.flashes[i];
      const size = (10 + p.depth * 16) * (1 + flash * 0.8);
      glow(sprites.blue, p.x, p.y, size * (cheap ? 1.35 : 1.8), 0.18 + p.depth * 0.28);
      glow(sprites.white, p.x, p.y, size * (0.55 + flash), 0.35 + p.depth * 0.45 + flash * 0.5);
    }

    drawAnchors(time, dt, ang, cam);
  }

  function drawFrame(now) {
    const dt = state.last ? Math.min(0.033, (now - state.last) / 1000) : 0.016;
    state.last = now;
    if (!reduced()) state.t += dt;
    state.tiltX += (state.targetX - state.tiltX) * 0.06;
    state.tiltY += (state.targetY - state.tiltY) * 0.06;
    if (reduced()) {
      state.scrollTilt = 0;
    } else {
      const vh = state.h || 1;
      const recede = Math.min(1, Math.max(0, (window.scrollY - 0.15 * vh) / (0.7 * vh)));
      state.scrollTilt = recede * (lite() ? 12 : 28);
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, state.w, state.h);
    drawCrown(state.t, dt);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (!state.running) return;
    drawFrame(now);
    state.raf = requestAnimationFrame(loop);
  }

  function start() {
    if (state.running) return;
    if (field.classList.contains("is-paused") && !reduced()) return;
    state.running = true;
    state.last = 0;
    if (reduced()) {
      drawFrame(performance.now());
      state.running = false;
      return;
    }
    state.raf = requestAnimationFrame(loop);
  }

  function stop() {
    state.running = false;
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = 0;
  }

  function syncPause() {
    const paused = field.classList.contains("is-paused") || document.hidden;
    if (paused && !reduced()) stop();
    else start();
  }

  function onPointer(event) {
    if (reduced() || event.pointerType === "touch") return;
    if (document.body.classList.contains("is-scrolling")) return;
    state.targetX = (event.clientX / Math.max(1, state.w) - 0.5) * 2;
    state.targetY = (event.clientY / Math.max(1, state.h) - 0.5) * 2;
  }

  syncFlags();
  ensureSprites();
  resize();
  start();

  let resizeTick = 0;
  function scheduleResize() {
    if (resizeTick) return;
    resizeTick = requestAnimationFrame(() => {
      resizeTick = 0;
      resize();
      if (reduced() || !state.running) drawFrame(performance.now());
    });
  }
  window.addEventListener("resize", scheduleResize, { passive: true });
  window.addEventListener("orientationchange", scheduleResize, { passive: true });
  const themeIo = new MutationObserver(() => {
    syncFlags();
    if (reduced() || !state.running) drawFrame(performance.now());
  });
  themeIo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("visibilitychange", syncPause);
  reduceMq.addEventListener("change", () => {
    stop();
    start();
  });

  const pauseIo = new MutationObserver(syncPause);
  pauseIo.observe(field, { attributes: true, attributeFilter: ["class"] });
  const bodyIo = new MutationObserver(() => {
    syncFlags();
    syncPause();
  });
  bodyIo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
}

mountCrown(document.getElementById("hero3d"), document.querySelector(".crown-field"), false);
