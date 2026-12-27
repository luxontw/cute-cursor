// Desktop host for the cat engine:
// intro, yarn ball, swat ripples, "real pointer" dot and draw order.
// Coordinates: points, y down, origin at the top-left of the union of all screens.
"use strict";
var Host = (() => {
  const TAU = Math.PI * 2, HEAD = -Math.PI / 4;
  const SE = Math.sin(CatRig.ELEVATION), CE = Math.cos(CatRig.ELEVATION);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (v) => ((v = clamp(v, 0, 1)), v * v * (3 - 2 * v));
  CatRig.coat = "black";
  CatClips.animal = "cat";

  // ---------- Canvas2D recorder: writes device-independent path commands into one shared buffer ----------
  let buf = new Float32Array(1 << 17), n = 0;
  const meta = new Float64Array(64);
  const colors = new Map();
  const parse = (s) => {
    let c = colors.get(s);
    if (c) return c;
    if (s[0] === "#") {
      const h = s.length === 4 ? s.slice(1).replace(/./g, "$&$&") : s.slice(1);
      c = [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) / 255).concat(1);
    } else {
      const v = s.slice(s.indexOf("(") + 1, -1).split(",").map(Number);
      c = [v[0] / 255, v[1] / 255, v[2] / 255, v.length > 3 ? v[3] : 1];
    }
    if (colors.size > 4000) colors.clear();
    colors.set(s, c);
    return c;
  };
  const room = (k) => {
    if (n + k <= buf.length) return;
    const b = new Float32Array(buf.length * 2);
    b.set(buf);
    buf = b;
  };
  const ctx = {
    dpr: 2, a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, stack: [], open: false,
    fillStyle: "#000000", strokeStyle: "#000000", lineWidth: 1, lineCap: "butt", lineJoin: "miter", globalAlpha: 1,
    reset() {
      Object.assign(this, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, open: false, globalAlpha: 1, lineWidth: 1, lineCap: "butt", lineJoin: "miter" });
      this.stack.length = 0;
    },
    save() {
      this.stack.push([this.a, this.b, this.c, this.d, this.e, this.f, this.fillStyle, this.strokeStyle, this.lineWidth, this.lineCap, this.lineJoin, this.globalAlpha]);
      room(1); buf[n++] = 10;
    },
    restore() {
      const s = this.stack.pop();
      if (!s) return;
      [this.a, this.b, this.c, this.d, this.e, this.f, this.fillStyle, this.strokeStyle, this.lineWidth, this.lineCap, this.lineJoin, this.globalAlpha] = s;
      room(1); buf[n++] = 11;
    },
    transform(a, b, c, d, e, f) {
      const t = this, A = t.a, B = t.b, C = t.c, D = t.d;
      t.e += A * e + C * f; t.f += B * e + D * f;
      t.a = A * a + C * b; t.b = B * a + D * b; t.c = A * c + C * d; t.d = B * c + D * d;
    },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    rotate(r) { const c = Math.cos(r), s = Math.sin(r); this.transform(c, s, -s, c, 0, 0); },
    // The rig asks for this to pick its level of detail, so report the real pixel density.
    getTransform() { return { a: this.a * this.dpr, b: this.b * this.dpr }; },
    pt(x, y) { buf[n++] = this.a * x + this.c * y + this.e; buf[n++] = this.b * x + this.d * y + this.f; },
    beginPath() { room(1); buf[n++] = 6; this.open = false; },
    moveTo(x, y) { room(3); buf[n++] = 1; this.pt(x, y); this.open = true; },
    lineTo(x, y) { room(3); buf[n++] = this.open ? 2 : 1; this.pt(x, y); this.open = true; },
    quadraticCurveTo(a, b, x, y) { if (!this.open) this.moveTo(a, b); room(5); buf[n++] = 3; this.pt(a, b); this.pt(x, y); },
    bezierCurveTo(a, b, c, d, x, y) { if (!this.open) this.moveTo(a, b); room(7); buf[n++] = 4; this.pt(a, b); this.pt(c, d); this.pt(x, y); },
    closePath() { if (!this.open) return; room(1); buf[n++] = 5; },
    arc(x, y, r, a0, a1) { this.ellipse(x, y, r, r, 0, a0, a1); },
    ellipse(x, y, rx, ry, rot, a0, a1) {
      let sweep = a1 - a0;
      if (sweep >= TAU) sweep = TAU;
      else if (sweep < 0) sweep = ((sweep % TAU) + TAU) % TAU;
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const P = (u, v) => [x + rx * u * cr - ry * v * sr, y + rx * u * sr + ry * v * cr];
      this.lineTo(...P(Math.cos(a0), Math.sin(a0)));
      const k = Math.max(1, Math.ceil(sweep / (Math.PI / 2) - 1e-9)), h = sweep / k, t = (4 / 3) * Math.tan(h / 4);
      for (let i = 0; i < k; i++) {
        const p = a0 + i * h, q = p + h, cp = Math.cos(p), sp = Math.sin(p), cq = Math.cos(q), sq = Math.sin(q);
        this.bezierCurveTo(...P(cp - t * sp, sp + t * cp), ...P(cq + t * sq, sq - t * cq), ...P(cq, sq));
      }
    },
    fill() { this.paint(7, this.fillStyle, 0); },
    stroke() { this.paint(8, this.strokeStyle, this.lineWidth * Math.sqrt(Math.abs(this.a * this.d - this.b * this.c))); },
    paint(op, style, w) {
      const c = parse(style);
      room(8);
      buf[n++] = op;
      buf[n++] = c[0]; buf[n++] = c[1]; buf[n++] = c[2]; buf[n++] = c[3] * clamp(this.globalAlpha, 0, 1);
      if (op === 8) { buf[n++] = w; buf[n++] = this.lineCap === "round" ? 1 : 0; buf[n++] = this.lineJoin === "round" ? 1 : 0; }
    },
    clip() { room(1); buf[n++] = 9; },
    // Shapes prepared by the native kernels: only their place and scale are recorded.
    native(op) { room(4); buf[n++] = op; buf[n++] = this.a; buf[n++] = this.e; buf[n++] = this.f; },
  };

  // ---------- Yarn ball ----------
  const yarn = (() => {
    const A = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, r: 20, tail: [], m: [0.8, 0.36, 0.48, -0.6, 0.48, 0.64, 0, -0.8, 0.6] };
    const box = { x0: 0, x1: 1, z0: 0, z1: 1 };
    let placed = false;
    const threads = [];
    for (let t = 0; t < 3; t++)
      for (const side of [1, -1])
        for (let i = -2; i <= 2; i++) {
          const p = (t + 1) % 3, J = i * 0.27, u = Math.sqrt(1 - J * J), line = [];
          for (let U = -9; U <= 9; U++) {
            const k = (U / 9) * 0.86, v = [0, 0, 0];
            v[p] = J; v[t] = side * u * Math.cos(k); v[3 - t - p] = u * Math.sin(k);
            if (Math.abs(v[t]) >= Math.max(Math.abs(v[p]), Math.abs(v[3 - t - p])) - 0.03) line.push(v);
          }
          if (line.length > 1) threads.push(line);
        }
    function bounds(x, w, top, bottom, k) {
      A.r = 17 * k;
      const D = A.r + 8;
      box.x0 = x + D; box.x1 = x + w - D - A.r * 0.4;
      box.z0 = (top + D * 1.2) / SE; box.z1 = (bottom - A.r * 0.6) / SE;
      if (!placed) {
        placed = true;
        A.x = x + w * 0.74; A.z = (top + (bottom - top) * 0.78) / SE;
        for (let i = 0; i < 15; i++) A.tail.push({ x: A.x + A.r * 0.2 + i * A.r * 0.2, z: A.z + A.r * 0.5 + Math.sin(i * 0.62) * A.r * 0.42 });
      }
    }
    function roll(dx, dz) {
      const M = Math.hypot(dx, dz);
      if (M < 1e-4) return;
      const p = M / A.r, J = dz / M, u = -dx / M, D = Math.cos(p), U = Math.sin(p), k = 1 - D;
      const N = [k * J * J + D, -U * u, k * J * u, U * u, D, -U * J, k * J * u, U * J, k * u * u + D], v = A.m, O = [];
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) O.push(N[a * 3] * v[b] + N[a * 3 + 1] * v[3 + b] + N[a * 3 + 2] * v[6 + b]);
      A.m = O;
    }
    function push(vx, vz, up) {
      A.vx += vx; A.vz += vz; A.vy = Math.max(A.vy, up || 0);
      const p = Math.hypot(A.vx, A.vz), J = 1500;
      if (p > J) { A.vx *= J / p; A.vz *= J / p; }
    }
    function carry(x, z, dt) {
      const p = x - A.x, J = z - A.z, u = 1 - Math.exp(-dt / 0.06), D = 1 / Math.max(dt, 0.004);
      A.x = x; A.z = z; A.y = A.vy = 0; roll(p, J);
      A.vx += (p * D - A.vx) * u; A.vz += (J * D - A.vz) * u;
    }
    function step(t, held) {
      const M = held ? 0 : Math.hypot(A.vx, A.vz), p = 1 - Math.exp(-t / 0.09);
      if (!held)
        for (const [U, lo, hi] of [["x", box.x0, box.x1], ["z", box.z0, box.z1]]) {
          const v = A[U] < lo ? lo - A[U] : A[U] > hi ? hi - A[U] : 0;
          if (v) { A[U] += Math.abs(v) < 0.5 ? v : v * p; A["v" + U] = 0; }
        }
      if (M > 0) {
        const k = Math.max(0, M * Math.exp(-1.05 * t) - 46 * t) / M;
        A.vx *= k; A.vz *= k;
        const N = A.vx * t, v = A.vz * t;
        A.x += N; A.z += v; roll(N, v);
        if (A.x < box.x0 && A.vx < 0) { A.x = box.x0; A.vx = Math.abs(A.vx) * 0.72; }
        if (A.x > box.x1 && A.vx > 0) { A.x = box.x1; A.vx = -Math.abs(A.vx) * 0.72; }
        if (A.z < box.z0 && A.vz < 0) { A.z = box.z0; A.vz = Math.abs(A.vz) * 0.72; }
        if (A.z > box.z1 && A.vz > 0) { A.z = box.z1; A.vz = -Math.abs(A.vz) * 0.72; }
      }
      if (A.y > 0 || A.vy > 0) {
        A.vy -= 1500 * t; A.y += A.vy * t;
        if (A.y <= 0) { A.y = 0; A.vy = A.vy < -90 ? -A.vy * 0.42 : 0; }
      }
      let J = A.x, u = A.z, D = A.r * 0.55;
      for (let U = 0; U < A.tail.length; U++) {
        const k = A.tail[U], N = k.x - J, v = k.z - u, O = Math.hypot(N, v) || 1;
        if (O > D) {
          const a = N / O, b = v / O, q = Math.min(O - D, D) * 0.5 * Math.sin(U * 0.75);
          k.x = J + a * D - b * q; k.z = u + b * D + a * q;
        }
        J = k.x; u = k.z; D = A.r * 0.24;
      }
    }
    const center = () => ({ x: A.x, y: A.z * SE - (A.y + A.r) * CE });
    function strand(t, Q) {
      t.beginPath(); t.moveTo(Q[0].x, Q[0].y);
      for (let p = 1; p < Q.length - 1; p++) t.quadraticCurveTo(Q[p].x, Q[p].y, (Q[p].x + Q[p + 1].x) / 2, (Q[p].y + Q[p + 1].y) / 2);
      const M = Q[Q.length - 1];
      t.lineTo(M.x, M.y);
    }
    function draw(t) {
      const Q = A.r, M = center();
      t.save();
      t.lineCap = t.lineJoin = "round";
      const sx = A.x + Q * 0.5 + A.y * 0.34, sy = A.z * SE + Q * 0.1 + A.y * 0.08;
      t.fillStyle = "rgba(0,0,0,.03)";
      for (let J = 0; J < 6; J++) { const u = Q * (1.22 - J * 0.12); t.beginPath(); t.ellipse(sx, sy, u, u * SE, 0, 0, TAU); t.fill(); }
      const p = [{ x: A.x, y: A.z * SE - 2 }].concat(A.tail.map((u) => ({ x: u.x, y: u.z * SE - 1.5 })));
      strand(t, p); t.strokeStyle = "#F6F6F3"; t.lineWidth = Q * 0.135 + 5; t.stroke();
      t.beginPath(); t.arc(M.x, M.y, Q + 3.4, 0, TAU); t.fillStyle = "#F6F6F3"; t.fill();
      strand(t, p); t.strokeStyle = "#E9B53A"; t.lineWidth = Q * 0.135; t.stroke();
      t.beginPath(); t.arc(M.x, M.y, Q, 0, TAU); t.fillStyle = "#E9B53A"; t.fill(); t.clip();
      t.strokeStyle = "#B98717"; t.lineWidth = Math.max(1.3, Q * 0.085); t.beginPath();
      const J = A.m;
      for (const line of threads) {
        let on = false;
        for (const U of line) {
          const k = J[0] * U[0] + J[1] * U[1] + J[2] * U[2], N = J[3] * U[0] + J[4] * U[1] + J[5] * U[2], v = J[6] * U[0] + J[7] * U[1] + J[8] * U[2];
          if (v * CE + N * SE < 0) { on = false; continue; }
          const O = M.x + k * Q, o = M.y + (v * SE - N * CE) * Q;
          on ? t.lineTo(O, o) : t.moveTo(O, o);
          on = true;
        }
      }
      t.stroke(); t.restore();
    }
    function area() {
      let a = A.x - A.r * 1.5, b = A.x + A.r * 2 + A.y * 0.4, c = A.z * SE - (A.y + A.r * 2) * CE - 8, d = A.z * SE + A.r * 1.3;
      for (const J of A.tail) { a = Math.min(a, J.x); b = Math.max(b, J.x); c = Math.min(c, J.z * SE); d = Math.max(d, J.z * SE); }
      return [a - 8, c - 8, b + 8, d + 8];
    }
    // True when anything visible changed since the last call.
    const seen = new Float64Array(13 + 30);
    function changed() {
      let i = 0, d = false;
      const see = (v) => { if (seen[i] !== v) { seen[i] = v; d = true; } i++; };
      see(A.x); see(A.z); see(A.y); see(A.r);
      for (const v of A.m) see(v);
      for (const k of A.tail) { see(k.x); see(k.z); }
      return d;
    }
    return { b: A, bounds, push, step, carry, center, draw, area, changed };
  })();

  // ---------- State ----------
  const BASE = 1.16; // base scale of the cat
  let cat = null, state = "idle", size = 1, reduced = false, screens = [[0, 0, 1440, 900]], home = [0, 0, 1440, 900], notify = () => {};
  let mouse = null, last = null, feet = null, attached = false, bones = false, yarnOn = true;
  let loading = 0, dot = 0, front = false, demo = null, hold = null, drag = null, yarnFresh = true, moving = false;
  let yarnIn = 0; // the yarn ball fades in once the intro is over
  let naps = 0, napTime = 0; // which sleep this is, and how long it has lasted
  const ripples = [], intro = { t: 0, on: false, k: 0 };
  const scale = () => BASE * size;
  const introScale = () => Math.min(home[2] / 185, (home[3] - 220) / 138, 3.9);
  const screenAt = (x, y) => screens.find((s) => x >= s[0] && x < s[0] + s[2] && y >= s[1] && y < s[1] + s[3]) || home;

  function init(o) {
    notify = o.notify; size = o.size; reduced = o.reduced; home = o.home; screens = o.screens; ctx.dpr = o.dpr;
    cat = CatController.create({ x: home[0] + home[2] / 2 - 34, y: home[1] + home[3] * 0.54, scale: scale(), reducedMotion: reduced });
    cat.setBounds(o.width, o.height);
    cat.on("state", (s) => { state = s.state; if (state === "sleep") { naps++; napTime = 0; } notify("state", s.state, s.prev, 0); });
    cat.on("meow", (m) => notify("meow", "", "", m.loud));
    cat.on("hit", onHit);
    if (o.intro) { intro.on = true; cat.setLoading(true); cat.setScale(introScale()); } else attach();
  }
  function onHit({ side, x, y }) {
    notify("hit", side, "", 0);
    const g = scale(), B = yarn.b, yaw = last ? last.pose.root.yaw : HEAD;
    if (!reduced) ripples.push({ x, y, t: 0, s: side === "both" ? g * 1.4 : g });
    if (!yarnOn || intro.on) return;
    const G = B.x - x, m = B.z - y / SE, W = Math.hypot(G, m);
    if (W > B.r + 26 * g) return;
    const a = yaw + (side === "both" ? 0 : side === "left" ? -0.22 : 0.22), X = W > 4 ? 0.45 / W : 0;
    const vx = Math.sin(a) + G * X, vz = Math.cos(a) + m * X, t = Math.hypot(vx, vz) || 1;
    const Q = (760 + 160 * g) * (side === "both" ? 1.4 : 1);
    B.vx *= 0.2; B.vz *= 0.2;
    yarn.push((vx / t) * Q, (vz / t) * Q, 210);
  }
  function attach() {
    if (attached || (intro.on && intro.t < 1.8)) return;
    attached = true;
    if (mouse) cat.pointerMove(mouse.x, mouse.y, clock);
  }
  let clock = 0;

  // ---------- Pointer ----------
  function move(x, y, t) {
    mouse = { x, y };
    if (!attached || demo) return;
    cat.pointerMove(x, y, t);
    if (drag && !drag.on && Math.hypot(x - drag.x, y - drag.y) > 4) drag.on = cat.grab({ height: 2, dy: 0 });
    if (hold && !hold.on && Math.hypot(x - hold.x, y - hold.y) > 4) lift();
  }
  function press(side, x, y, t) {
    endDemo();
    mouse = { x, y };
    if (!attached) { intro.t = Math.max(intro.t, 1.6); return; }
    cat.press(side, x, y, t);
    if (side === "left") drag = { x, y, on: false };
  }
  function release() {
    if (drag && drag.on) cat.drop();
    drag = null;
  }
  const scroll = (dx, dy, t) => { if (attached) cat.scroll(dx, dy, t); };
  const near = () => {
    if (!mouse) return false;
    const c = yarn.center();
    return Math.hypot(mouse.x - c.x, mouse.y - c.y) < yarn.b.r + 34;
  };

  // ---------- Yarn dragging ----------
  function yarnDown(x, y) { endDemo(); if (attached && !intro.on) hold = { x, y, on: false, t: 0, wait: 0 }; }
  function lift() {
    if (cat.grab({ height: (yarn.b.r * 1.45) / scale(), dy: yarn.b.r * CE })) hold.on = true;
    else hold = null;
  }
  function yarnUp(t) {
    const h = hold;
    hold = null;
    if (!h) return;
    if (!h.on) { cat.press("left", h.x, h.y, t); return; }
    cat.drop();
    const B = yarn.b, g = Math.hypot(B.vx, B.vz), E = g < 60 ? 0 : Math.min(1, 1100 / g);
    B.vx *= E; B.vz *= E;
  }
  function startDemo() {
    if (demo || hold) return;
    if (!attached || !yarnOn || intro.on) { cat.trigger("stretch"); return; }
    const c = yarn.center(), s = screenAt(c.x, c.y);
    demo = { t: 0, wait: 0, x: c.x, y: c.y, dir: c.x > s[0] + s[2] / 2 ? -1 : 1, w: Math.min(300, s[2] * 0.5), h: Math.min(110, (c.y - s[1]) * 0.4) };
    cat.pointerMove(c.x, c.y, clock);
  }
  function stepDemo(g, dt) {
    const h = demo, c = yarn.center();
    if (!hold) {
      h.wait += dt; h.x = c.x; h.y = c.y;
      cat.pointerMove(c.x, c.y, clock);
      if (g.away > 40 && h.wait < 2.5) return;
      if (!cat.grab({ height: (yarn.b.r * 1.45) / scale(), dy: yarn.b.r * CE })) { endDemo(); return; }
      hold = { demo: true, on: true, t: 0 };
    }
    h.t += dt;
    const S = smooth((h.t - 0.35) / 2.9) * TAU;
    cat.pointerMove(h.x + (h.dir * h.w * (1 - Math.cos(S))) / 2, h.y - (h.h * (1 - Math.cos(S))) / 2 - h.h * 0.35 * Math.sin(S), clock);
    if (h.t > 3.6) endDemo();
  }
  function endDemo() {
    if (!demo) return;
    demo = null;
    if (hold && hold.demo) { hold = null; cat.drop(); yarn.b.vx = yarn.b.vz = 0; }
    if (mouse) cat.pointerMove(mouse.x, mouse.y, clock);
  }

  // Walking into the ball nudges it along.
  function nudge(g, dt) {
    const h = g.scale, B = yarn.b, yaw = g.pose.root.yaw, S = g.y / SE, G = g.x + Math.sin(yaw) * 6 * h, m = S + Math.cos(yaw) * 6 * h;
    const W = feet ? (g.x - feet.x) / dt : 0, T = feet ? (S - feet.z) / dt : 0;
    feet = { x: g.x, z: S };
    if (B.y > B.r * 1.5) return;
    const dx = B.x - G, dz = B.z - m, b = Math.hypot(dx, dz) || 1, R = 13 * h + B.r;
    if (b >= R) return;
    const t = dx / b, Q = dz / b, M = (W - B.vx) * t + (T - B.vz) * Q;
    B.x += t * (R - b); B.z += Q * (R - b);
    if (M > 0) yarn.push(t * M * 1.12, Q * M * 1.12, M > 500 ? 90 : 0);
  }

  function trigger(id) {
    if (id === "load") { endDemo(); loading = loading > 0 ? 0 : 4; cat.setLoading(loading > 0); return; }
    if (loading > 0) { loading = 0; cat.setLoading(false); }
    if (id === "drag") { startDemo(); return; }
    endDemo();
    cat.trigger({ move: "walk", run: "run", left: "pawLeft", right: "pawRight", both: "pawBoth", gentle: "purr360", hard: "spinFall", scroll: "roll", meow: "meow", rest: "lieDown" }[id]);
  }

  // ---------- Frame ----------
  let count = 0;
  function surface(id, box, z, paint) {
    const o = 1 + count++ * 9, start = n;
    ctx.reset();
    if (paint) paint(ctx);
    meta[o] = id; meta[o + 1] = paint ? 1 : 2; meta[o + 2] = box[0]; meta[o + 3] = box[1]; meta[o + 4] = box[2]; meta[o + 5] = box[3];
    meta[o + 6] = start; meta[o + 7] = n; meta[o + 8] = z;
  }
  function frame(dt, now) {
    clock = now; n = 0; count = 0;
    dt = Math.min(dt, 0.05);
    if (intro.on) {
      intro.t += dt;
      const a = introScale(), b = scale();
      if (intro.t > 1.6 && !loading && !intro.faded) { intro.faded = true; cat.setLoading(false); }
      const g = smooth((intro.t - 1.8) / 0.75);
      intro.k = reduced ? (g > 0.5 ? 1 : 0) : g;
      cat.setScale(a + (b - a) * intro.k);
      if (intro.t > 1.8) attach();
      if (intro.t > 2.55) { intro.on = false; cat.setScale(b); }
    }
    if (loading > 0) { loading = Math.max(0, loading - dt); if (!loading) cat.setLoading(false); }
    if (hold && !hold.on && !hold.demo) { hold.wait += dt; if (hold.wait > 0.22) lift(); }
    const g = (last = cat.update(dt, now));
    if (intro.on) {
      const m = intro.k, W = introScale(), cx = home[0] + home[2] / 2, cy = home[1] + home[3] / 2;
      g.x = cx - 14 * W * (1 - m) + (g.x - cx) * m;
      g.y = (cy + 48 * W) * (1 - m) + g.y * m;
    }
    if (demo) stepDemo(g, dt);
    const B = yarn.b, held = !!(hold && hold.on);
    if (yarnOn) {
      if (held) {
        hold.t += dt;
        const T = g.grip ? g.grip.g : 0, X = g.hotspot.y + B.r * CE, k = Math.max(1 - Math.exp(-dt / 0.035), Math.min(1, hold.t / 0.3)), yaw = g.pose.root.yaw;
        const gx = g.grip ? g.grip.x + Math.sin(yaw) * B.r * 0.85 : 0, gy = g.grip ? g.grip.y + Math.cos(yaw) * B.r * 0.85 * SE : 0;
        const x = g.hotspot.x + (gx - g.hotspot.x) * T, y = X + (gy - X) * T;
        yarn.carry(B.x + (x - B.x) * k, B.z + (y / SE - B.z) * k, dt);
        feet = null;
      } else if (!intro.on && (demo || !near())) nudge(g, dt);
      else feet = null;
      front = (held && !!g.grip) || (front && !!g.grip) || (front && Math.hypot(B.x - g.x, B.z - g.y / SE) < 30 * g.scale + B.r);
      yarn.step(dt, held);
    }
    // ripples (under everything)
    for (let i = ripples.length; i--; ) { ripples[i].t += dt; if (ripples[i].t >= 0.5) ripples.splice(i, 1); }
    if (ripples.length) {
      const R = ripples.map((A) => { const i = A.t / 0.5; return { A, i, g: A.s * (8 + 34 * (1 - Math.pow(1 - i, 3))) }; });
      const box = [1e9, 1e9, -1e9, -1e9];
      for (const { A, g: r } of R) { box[0] = Math.min(box[0], A.x - r - 3); box[1] = Math.min(box[1], A.y - r); box[2] = Math.max(box[2], A.x + r + 3); box[3] = Math.max(box[3], A.y + r); }
      surface(0, box, 0, (c) => {
        for (const { A, i, g: r } of R) {
          c.beginPath(); c.ellipse(A.x, A.y, r, r * SE, 0, 0, TAU);
          c.fillStyle = `rgba(0,0,0,${0.07 * (1 - i)})`; c.fill();
          c.lineWidth = 2.5 * (1 - i) + 0.5; c.strokeStyle = `rgba(246,246,243,${1 - i})`; c.stroke();
        }
      });
    }
    // dot at the true pointer when the cat is lagging behind
    const far = mouse && !intro.on && g.away > (state === "spinFall" || state === "purr360" ? 16 : 70);
    dot += ((far ? 1 : 0) - dot) * (1 - Math.exp(-dt / (far ? 0.1 : 0.06)));
    if (dot < 0.02) dot = 0;
    else {
      const { x, y } = g.hotspot;
      surface(1, [x - 9, y - 9, x + 9, y + 9], 1, (c) => {
        for (const [r, a] of [[7.5, 0.1], [6, 0.18], [4.5, 0.32]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = `rgba(60,60,58,${a * dot})`; c.fill(); }
      });
    }
    if (yarnOn && !intro.on) {
      const z = !front && B.z * SE > g.y ? 4 : 2;
      moving = yarn.changed() || yarnIn < 1;
      yarnIn = reduced ? 1 : Math.min(1, yarnIn + dt / 0.3);
      surface(2, yarn.area(), z, moving || yarnFresh ? (c) => { c.globalAlpha = yarnIn; yarn.draw(c); } : null);
      yarnFresh = false;
    }
    const s = g.scale, V = screenAt(g.x, g.y);
    surface(3, [g.x - 118 * s, g.y - 168 * s, g.x + 118 * s, g.y + 74 * s], 3, (c) =>
      CatRig.draw(c, g.pose, { x: g.x, y: g.y, scale: s, debug: bones, view: [V[0], V[1], V[0] + V[2], V[1] + V[3]] }));
    meta[0] = count;
    if (state === "sleep") napTime += dt;
    // 1 = calm: from here on the picture repeats with the sleep clip, once all springs have settled.
    return state === "sleep" && napTime > 1.5 && !moving && !ripples.length && !dot && !hold && !drag && !demo && !loading && !intro.on ? 1 : 0;
  }
  // Identifies a recorded sleep loop; the position within it in 1/60 s.
  const restKey = () => [naps, last.x, last.y, last.scale, last.pose.root.yaw, bones, ctx.dpr].join();
  const restFrame = () => napTime * 60;
  // Catches up with a loop that was played without us.
  function skip(k, now) {
    for (let i = k; i > 0; i--) { last = cat.update(1 / 60, now - (i * 1000) / 60); napTime += 1 / 60; }
  }
  // One still of a clip, for the snapshot tool and the self test.
  function still(clip, t, yaw, k, x, y, w, h) {
    n = 0; count = 0;
    const p = CatClips.clips[clip].pose(t, yaw);
    p.root.yaw += yaw;
    surface(3, [0, 0, w, h], 0, (c) => CatRig.draw(c, p, { x, y, scale: k }));
    meta[0] = count;
  }

  if (!globalThis.CatNative) ctx.native = null;
  return {
    init, frame, still, restKey, restFrame, skip, move, press, release, scroll, trigger, yarnDown, yarnUp,
    meow: (loud) => attached && cat.meow(loud),
    leave: () => cat.pointerLeave(),
    setSize(v) { size = v; if (!intro.on) cat.setScale(scale()); },
    setReduced(v) { reduced = v; cat.setReducedMotion(v); },
    setBones(v) { bones = v; },
    setYarn(v) { if (!v) { endDemo(); if (hold) { hold = null; cat.drop(); } } yarnOn = v; yarnFresh = true; moving = false; front = false; },
    setScreens(w, h, list, main, dpr) { screens = list; home = main; ctx.dpr = dpr; yarnFresh = true; cat.setBounds(w, h); },
    yarnBounds: (x, y, w, h) => yarn.bounds(x, w, y, y + h, 1.15 * size),
    yarnBall() { const c = yarn.center(); return [c.x, c.y, yarn.b.r]; },
    clips: () => CatClips.names,
    get buffer() { return buf; },
    meta,
    get state() { return state; },
  };
})();
