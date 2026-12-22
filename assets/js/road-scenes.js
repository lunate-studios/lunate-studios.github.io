/* The block-built scenes beside the road. Everything is made of boxes.
   Each scene sits on an 18 x 14 plot: x from -9 to 9, z from -14 (back) to 0 (the road), y 0 is the ground.
   build(k) runs once. live(k, t) runs every frame and draws the moving parts. */
window.RoadScenes = (() => {
  "use strict";
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[(rnd() * a.length) | 0];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const { sin, cos, PI, abs, hypot } = Math;

  const NOOB = { head: "#f7cf3a", arms: "#f7cf3a", torso: "#2b6be4", legs: "#54b53f" };
  const DUMMY = { head: "#dfe3ee", arms: "#cfd5e4", torso: "#bfc7da", legs: "#cfd5e4" };
  const CREW = [
    NOOB,
    { head: "#f0b98d", arms: "#f0b98d", torso: "#e8504a", legs: "#2e3350", hair: "#7a4527" },
    { head: "#8d5a3a", arms: "#8d5a3a", torso: "#ffffff", legs: "#2466c9", hair: "#1d1712" },
    { head: "#f0b98d", arms: "#7d5bff", torso: "#7d5bff", legs: "#25233d", hair: "#2b2233" },
    { head: "#f7d9b8", arms: "#1fb7a2", torso: "#1fb7a2", legs: "#3b3f55", hair: "#d9772e" },
  ];

  const tree = (k, x, z, s = 1) => {
    k.b(x, 0, z, 0.55 * s, 1.5 * s, 0.55 * s, "#7a4f33");
    k.r(x, 2.2 * s, z, 2.5 * s, 1.5 * s, 2.5 * s, "#3f9a46", 0.2);
    k.r(x, 3.4 * s, z, 1.8 * s, 1.2 * s, 1.8 * s, "#4fb155", 0.7);
    k.r(x, 4.2 * s, z, 1 * s, 0.8 * s, 1 * s, "#66c768", 0.3);
  };
  const pine = (k, x, z, s = 1, snow = true) => {
    k.b(x, 0, z, 0.4 * s, 1 * s, 0.4 * s, "#5a3d2b");
    for (let i = 0; i < 4; i++) {
      const w = (2.3 - i * 0.52) * s;
      k.r(x, (1.25 + i * 0.88) * s, z, w, 0.72 * s, w, i % 2 ? "#2c6d55" : "#245c48", i * 0.5);
      if (snow) k.r(x, (1.64 + i * 0.88) * s, z, w * 0.82, 0.14 * s, w * 0.82, "#f3f7ff", i * 0.5);
    }
  };
  const palm = (k, x, z, lean, s = 1, y = 0) => {
    let px = x, py = y;
    for (let i = 0; i < 6; i++) { k.r(px, py + 0.42 * s, z, 0.5 * s, 0.86 * s, 0.5 * s, i % 2 ? "#a8764a" : "#96663d", 0, 0, -lean * i * 0.05); px += lean * i * 0.055; py += 0.8 * s; }
    for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; k.r(px + cos(a) * 1.15 * s, py + 0.05, z + sin(a) * 1.15 * s, 2.5 * s, 0.14, 0.6 * s, i % 2 ? "#3aa655" : "#52bf62", -a, 0, -0.34); }
    k.b(px + 0.2, py - 0.5, z + 0.3, 0.42, 0.42, 0.42, "#7a4f33");
  };
  const bush = (k, x, z, s = 1) => {
    k.b(x, 0, z, 1.3 * s, 0.8 * s, 1.1 * s, "#3b9145");
    k.r(x + 0.2 * s, 0.95 * s, z, 0.9 * s, 0.5 * s, 0.8 * s, "#56b95a", 0.5);
  };
  const lamp = (k, x, z) => {
    k.b(x, 0, z, 0.18, 4.4, 0.18, "#3a3654");
    k.b(x + 0.45, 4.3, z, 1.1, 0.14, 0.18, "#3a3654");
    k.b(x + 0.85, 4.12, z, 0.5, 0.18, 0.4, "#ffe2a0", 1);
    k.glow(x + 0.85, 4.1, z, 2.6, "#ffc766", 0.75);
  };
  // a small fighter jet, nose along +x
  const jet = (k, x, y, z, ry, bank, pitch, c, burn = 1, s = 1) => {
    const j = k.at(x, y, z, ry, bank, pitch, s);
    j.r(0.1, 0, 0, 2.7, 0.46, 0.62, c.body); j.r(1.65, -0.02, 0, 0.7, 0.32, 0.42, c.body); j.r(2.12, -0.04, 0, 0.42, 0.18, 0.22, c.trim);
    j.r(0.75, 0.3, 0, 0.95, 0.28, 0.42, "#141c36", 0, 0, 0, 2); j.r(-0.35, 0.27, 0, 0.9, 0.14, 0.3, c.trim);
    for (const d of [-1, 1]) {
      j.r(-0.2, -0.03, d * 0.62, 1.8, 0.13, 0.72, c.wing); j.r(-0.45, -0.03, d * 1.16, 1.2, 0.11, 0.5, c.wing); j.r(-0.7, -0.03, d * 1.56, 0.7, 0.1, 0.4, c.trim);
      j.r(-1.2, 0.5, d * 0.38, 0.72, 0.84, 0.11, c.trim, 0, d * 0.3); j.r(-1.3, 0, d * 0.76, 0.58, 0.09, 0.72, c.wing);
      j.r(-1.36, 0.02, d * 0.2, 0.36, 0.36, 0.34, "#1c1e2c");
      if (burn) j.r(-1.55 - burn * 0.4, 0.02, d * 0.2, burn * 0.95, 0.24, 0.24, c.fire, 0, 0, 0, 1);
    }
    if (burn) j.glow(-2, 0, 0, 2.6, c.fire, 0.85);
  };
  const crown = (k, x, y, z, s, turn) => {
    const q = k.at(x, y, z, turn, 0, 0, s);
    q.b(0, 0, 0, 1, 0.26, 1, "#ffc52e", 2);
    for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, u = i % 2 ? 0.55 : 0.42; q.b(cos(a) * u, 0.2, sin(a) * u, 0.24, i % 2 ? 0.56 : 0.36, 0.24, "#ffd84d", 1); }
    for (const [a, b] of [[0.52, 0], [-0.52, 0], [0, 0.52], [0, -0.52]]) q.b(a, 0.06, b, 0.16, 0.16, 0.16, "#ff4f5e", 1);
    q.glow(0, 0.3, 0, 3, "#ffcf4a", 0.9);
  };
  const steps = (k, x, z, w, h, n, rock, snow, line = 0.55) => {
    for (let i = 0; i < n; i++) {
      const f = 1 - i / n, y = (i * h) / n;
      k.r(x + (rnd() - 0.5) * 0.5 * f, y + h / n / 2, z + (rnd() - 0.5) * 0.4, w * f, h / n + 0.02, w * 0.72 * f, i / n > line ? snow : i % 2 ? rock : rock + "", (rnd() - 0.5) * 0.35);
    }
  };

  const scenes = {
    /* ---------- Seal A Driveway ---------- */
    "seal-a-driveway": {
      ground: "#55a744",
      build(k) {
        k.b(2.5, 0, -3.7, 5.5, 0.05, 7.5, "#8e8f99");
        for (let i = 0; i < 9; i++) k.r(0.2 + rnd() * 4.6, 0.06, -0.6 - rnd() * 6.2, 0.9 + rnd(), 0.02, 0.07, "#5d5e69", rnd() * 3);
        k.b(2.5, 0, -10.6, 11, 4.4, 6, "#f3e9d6");
        k.b(2.5, 0, -7.55, 5.4, 3.4, 0.14, "#c9c4b8");
        for (let i = 0; i < 4; i++) k.b(2.5, 0.08 + i * 0.8, -7.44, 4.9, 0.7, 0.1, "#fffdf6");
        k.b(-1.5, 0, -7.5, 1.7, 2.9, 0.16, "#fffdf6");
        k.b(-1.5, 0, -7.42, 1.3, 2.6, 0.14, "#b8442f");
        k.b(-1.5, -0.02, -6.8, 2, 0.22, 1.3, "#c9c4b8");
        k.b(6.7, 1.35, -7.52, 2, 1.8, 0.14, "#fffdf6");
        k.b(6.7, 1.5, -7.44, 1.6, 1.5, 0.12, "#ffd98a", 1);
        k.b(-3.06, 1.35, -10.6, 0.14, 1.8, 2.7, "#fffdf6");
        k.b(-3.12, 1.5, -10.6, 0.14, 1.5, 2.3, "#ffd98a", 1);
        for (let i = 0; i < 7; i++) k.b(2.5, 4.4 + i * 0.42, -10.6, 12, 0.44, 7.2 - i * 1.02, i % 2 ? "#4a5070" : "#565d80");
        k.b(6.2, 6, -11.6, 0.9, 2.1, 0.9, "#a8604a");
        for (let i = 0; i < 7; i++) k.b(-8.6 + i * 0.86, 0, -0.55, 0.5, 1.15, 0.14, "#ffffff");
        k.b(-6, 0.55, -0.62, 5.8, 0.14, 0.1, "#ffffff");
        k.b(-2.3, 0, -0.8, 0.18, 1.1, 0.18, "#7a4f33");
        k.b(-2.3, 1.1, -0.7, 0.55, 0.5, 0.85, "#e8504a");
        tree(k, -6.8, -10.6, 1.25);
        tree(k, -6.4, -4.6, 0.85);
        bush(k, 7.2, -5.9, 0.9);
        bush(k, 8, -2.4, 0.8);
        k.b(6.4, 0, -1.6, 0.8, 0.85, 0.8, "#f2c94c");
        k.b(6.4, 0.84, -1.6, 0.6, 0.03, 0.6, "#101018", 2);
        lamp(k, -8.3, -7);
      },
      live(k, t) {
        const c = (t % 11) / 3, n = Math.min(3, c | 0), f = c >= 3 ? 1 : c - n;
        for (let j = 0; j < 3; j++) {
          const x = 0.67 + j * 1.83;
          const end = j < n ? -0.02 : j === n ? -5.2 + f * 5 : -7.42;
          if (end > -7.4) k.b(x, 0.055, (end - 7.42) / 2, 1.84, 0.05, end + 7.42, "#08080e", 2);
        }
        const j = Math.min(2, n), x = 0.67 + j * 1.83, z = n > 2 ? -0.2 : -5.2 + f * 5;
        k.b(x, 0.08, z + 0.1, 1.9, 0.3, 0.2, "#e8504a");
        k.rod([x, 0.3, z], [x, 1.55, z - 1.25], 0.13, "#c98a4b");
        const st = n > 2 ? 0 : sin(t * 9) * 0.5;
        k.man(x, 0, z - 1.75, 0, NOOB, { al: n > 2 ? -2.9 : -1.15, ar: n > 2 ? -2.9 : -1.15, ll: st, lr: -st, lean: n > 2 ? 0 : 0.16 });
      },
    },

    /* ---------- Shovel A Driveway: a cabin, a plow, and a snowman after dark ---------- */
    "shovel-a-driveway": {
      ground: "#e3ebfd",
      build(k) {
        k.b(2.5, 0, -5.9, 5.4, 0.05, 4.6, "#262838", 2);
        k.b(0, 0, -2.2, 18, 0.05, 3, "#262838", 2);
        // the cabin
        for (let i = 0; i < 8; i++) {
          k.b(2.8, i * 0.52, -11, 10.9, 0.54, 5.2, i % 2 ? "#8f5b36" : "#7c4c2c");
          for (const x of [-2.55, 8.15]) k.b(x, i * 0.52 + 0.05, -8.3, 0.46, 0.42, i % 2 ? 0.7 : 0.4, "#c08a5a");
        }
        k.b(2.8, 4.02, -11, 12.1, 0.22, 7, "#5a3a24");
        for (let i = 0; i < 7; i++) k.b(2.8, 4.24 + i * 0.42, -11, 12.4 - i * 0.05, 0.46, 7.4 - i * 1.04, i % 2 ? "#e9f0ff" : "#fbfcff");
        for (let i = 0; i < 15; i++) { const h = 0.22 + rnd() * 0.75; k.b(-3 + i * 0.83 + rnd() * 0.3, 4.05 - h, -7.42, 0.11, h, 0.11, "#cdeaff", 2); }
        k.b(2.5, 0, -8.36, 2, 3.1, 0.16, "#4d3120");
        k.b(2.5, 0, -8.28, 1.56, 2.8, 0.16, "#b5392f");
        for (const [x, y] of [[0, 0.32], [0, -0.32], [0.32, 0], [-0.32, 0]]) k.b(2.5 + x, 1.75 + y, -8.16, 0.38, 0.38, 0.12, "#3f9a46");
        k.b(2.5, 1.44, -8.1, 0.24, 0.24, 0.1, "#ff5d5d", 1);
        for (const x of [-0.6, 5.9]) {
          k.b(x, 1.2, -8.36, 2.3, 2, 0.16, "#f3e9d6");
          k.b(x, 1.36, -8.28, 1.94, 1.68, 0.14, "#ffcf7a", 1);
          k.b(x, 1.36, -8.2, 0.12, 1.68, 0.1, "#f3e9d6");
          k.b(x, 1.06, -8.16, 2.4, 0.2, 0.4, "#ffffff");
        }
        k.b(-2.72, 1.2, -11, 0.16, 2, 2.6, "#f3e9d6");
        k.b(-2.78, 1.36, -11, 0.14, 1.68, 2.2, "#ffcf7a", 1);
        k.b(6.7, 5.6, -12, 1, 2.3, 1, "#8f98ae");
        k.b(6.7, 7.9, -12, 1.24, 0.24, 1.24, "#ffffff");
        // snow thrown up along both sides
        for (const x of [-0.7, 5.75]) for (let i = 0; i < 5; i++) k.r(x + (rnd() - 0.5) * 0.3, 0.3, -7.7 + i * 0.85, 0.9 + rnd() * 0.5, 0.7 + rnd() * 0.6, 0.9 + rnd() * 0.4, i % 2 ? "#ffffff" : "#d9e5ff", rnd() * 3, (rnd() - 0.5) * 0.5);
        for (let i = 0; i < 20; i++) { const x = -8.5 + i * 0.9; k.r(x, 0.16, -0.36, 0.9 + rnd() * 0.4, 0.4 + rnd() * 0.5, 0.6, i % 2 ? "#ffffff" : "#d9e5ff", rnd() * 3, (rnd() - 0.5) * 0.5); }
        for (const [x, z, s] of [[-7.4, -12.2, 1.5], [-4.9, -12.8, 1.15], [-8.2, -8.6, 1], [8.3, -5.6, 0.9]]) pine(k, x, z, s);
        // mail, and a present
        k.b(-1.9, 0, -4.7, 0.18, 1.2, 0.18, "#7a4f33");
        k.b(-1.9, 1.2, -4.6, 0.55, 0.5, 0.85, "#6d8bff");
        k.b(-1.9, 1.7, -4.6, 0.62, 0.16, 0.92, "#ffffff");
        k.b(7.3, 0, -4.5, 0.95, 0.8, 0.95, "#f2c94c");
        k.b(7.3, 0.02, -4.5, 0.2, 0.82, 0.99, "#e0342f"); k.b(7.3, 0.02, -4.5, 0.99, 0.82, 0.2, "#e0342f");
        for (const a of [0.6, -0.6]) k.r(7.3 + a * 0.36, 0.96, -4.5, 0.42, 0.24, 0.2, "#e0342f", 0, 0, a);
        k.glow(7.3, 0.7, -4.2, 2.6, "#ffcf5a", 0.5);
        lamp(k, -4.2, -6.4);
        this.lumps = Array.from({ length: 26 }, () => [-4 + rnd() * 12.6, -3.5 + rnd() * 2.6, 0.4 + rnd() * 0.5, rnd() * 3]);
        this.snow = Array.from({ length: 64 }, () => [-9 + rnd() * 18, rnd() * 9, -13.6 + rnd() * 13.4, rnd() * 6]);
      },
      live(k, t) {
        const T = 12, c = (t + 0.6) % T, back = clamp((c - 7.2) / 3), fall = clamp((c - 10.4) / 1.5), go = clamp(c / 6.8);
        // the plow clears the road, backs up, and it snows again
        const push = go * go * (3 - 2 * go) * 0.35 + go * 0.65, X = -4.1 + 11.3 * (push - back * back * (3 - 2 * back)), z = -2.2, full = c < 10.4, deep = full ? 0.5 : 0.5 * fall;
        const from = full ? (back ? 8.9 : X + 0.3) : -4;
        if (deep > 0.02 && 8.9 - from > 0.1) k.b((from + 8.9) / 2, 0.05, z, 8.9 - from, deep, 3, "#f1f6ff");
        for (const [x, lz, s, a] of this.lumps) if (x > from + 0.3 && (!back || !full)) k.r(x, 0.05 + deep, lz, s, s * 0.5 * (deep * 2), s, "#ffffff", a);
        const j = sin(t * 34) * 0.015, B = (x, y, dz, w, h, d, col, m) => k.b(X + x, y + j, z + dz, w, h, d, col, m);
        B(-2.7, 0.55, 0, 4.4, 0.4, 1.8, "#1f2030");
        B(-3.9, 0.95, 0, 2, 1.3, 2, "#d99a2b"); B(-3.9, 2.25, 0, 1.7, 0.24, 1.6, "#f4f7ff");
        B(-1.9, 0.95, 0, 1.9, 0.85, 2, "#ff7a2e"); B(-0.8, 0.95, 0, 1.2, 0.75, 1.8, "#ff7a2e");
        B(-2, 1.8, 0, 1.6, 0.85, 1.84, "#ff7a2e"); B(-1.98, 1.92, 0, 1.68, 0.58, 1.6, "#9fd7ff", 2); B(-2, 1.92, 0, 1.2, 0.58, 1.9, "#9fd7ff", 2);
        B(-1.9, 1.16, 0, 1.94, 0.22, 2.04, "#ffffff");
        for (const s of [-0.6, 0.6]) { B(-0.18, 1.2, s, 0.08, 0.32, 0.36, "#fffbe0", 1); k.glow(X + 0.2, 1.4, z + s, 1.9, "#fff0b8", 0.8); }
        for (const wx of [-4.2, -3.2, -1.2]) for (const s of [-0.95, 0.95]) k.r(X + wx, 0.46, z + s, 0.92, 0.92, 0.36, "#14141f", 0, 0, -X * 2);
        const on = (t * 2.4) % 1 < 0.5;
        for (const s of [-0.5, 0.5]) { const lit = s > 0 === on; B(-2, 2.65, s, 0.36, 0.26, 0.42, lit ? "#ffb02e" : "#7a4a12", lit ? 1 : 0); if (lit) k.glow(X - 2, 2.9, z + s, 3.4, "#ff9a1f", 1); }
        const up = back || !full ? 0.45 : 0;
        k.r(X + 0.32, 0.72 + up, z, 0.2, 1.25, 3.2, "#ff9a2e", 0, 0, 0.3); k.r(X + 0.16, 1.28 + up, z, 0.3, 0.22, 3.2, "#ffc65a", 0, 0, 0.3); B(0, 0.5 + up, 0, 0.7, 0.2, 0.5, "#1f2030");
        if (full && !back) {
          const g = 0.45 + go * 0.75;
          for (let i = 0; i < 11; i++) { const a = i * 2.4, s = g * (0.75 + ((i * 5) % 4) * 0.13); k.r(X + 0.85 + (i % 3) * 0.32 * g, 0.2 + ((i * 7) % 5) * 0.17 * g, z - 1.35 + i * 0.27, s, s, s, i % 3 ? "#ffffff" : "#d9e5ff", a, a); }
          if (go < 1) for (let i = 0; i < 12; i++) { const f = (t * 1.5 + i * 0.29) % 1, s = 0.24 * (1 - f * 0.6); k.r(X + 0.9 + f * 1.9, 0.9 + f * 2.3 - f * f * 2.9, z - 1.3 + ((i * 5) % 12) * 0.24, s, s, s, "#ffffff", i, t * 6); }
        } else if (full) for (let i = 0; i < 9; i++) { const s = 0.9 * (1 - fall); k.r(8.2, 0.3 + (i % 3) * 0.3, z - 1.3 + i * 0.32, s, s, s, i % 3 ? "#ffffff" : "#d9e5ff", i * 2.4, i); }
        // somebody still has to do the drive by hand
        const q = c / 2.9, n = Math.min(3, q | 0), f = clamp((q - n) * 1.12), done = n > 2;
        for (let i = 0; i < 3; i++) { const x = 0.7 + i * 1.8, end = done ? -8.2 : i < n ? -3.72 : i === n ? -8.1 + f * 4.4 : -8.2, h = done ? 0.5 * clamp((c - 10.2) / 1.6) : 0.5; if (end < -3.8 && h > 0.02) k.b(x, 0.05, (end - 3.7) / 2, 1.8, h, -3.7 - end, "#f1f6ff"); }
        const lane = Math.min(2, n), x = 0.7 + lane * 1.8, s = done ? -4.1 : -8.1 + f * 4.4;
        k.b(x, 0.08, s, 1.7, 0.12, 0.7, "#e0342f"); k.r(x, 0.4, s - 0.36, 1.7, 0.6, 0.12, "#e0342f", 0, -0.25);
        k.rod([x, 0.35, s - 0.4], [x, 1.6, s - 1.55], 0.12, "#d9a44a");
        if (!done) { const g = 0.35 + f * 0.6; for (let i = 0; i < 7; i++) k.r(x - 0.6 + (i % 4) * 0.4, 0.3 + (i % 3) * 0.26 * g, s + 0.05, 0.72 * g, 0.72 * g, 0.72 * g, i % 3 ? "#ffffff" : "#d9e5ff", i * 2.4, i); }
        const st = done ? 0 : sin(t * 8) * 0.5;
        k.man(x, 0.05, s - 2.05, 0, { head: "#f0b98d", arms: "#d8382f", torso: "#d8382f", legs: "#2e3350" }, { al: done ? -2.9 : -1.15, ar: done ? -2.9 : -1.15, ll: st, lr: -st, lean: done ? 0 : 0.18, beanie: "#3f9a46" });
        // the snowman was further away a moment ago
        const m = (t * 0.35) % 1, hop = abs(sin(m * PI * 5)) * 0.34 * (m < 0.8 ? 1 : 0), S = k.at(-6.4 + (m < 0.8 ? m : (1 - m) * 4) * 1.2, hop, -6.1, 0.15 + sin(t * 0.7) * 0.35);
        S.b(0, 0, 0, 1.7, 1.2, 1.7, "#ffffff"); S.b(0, 1.15, 0, 1.3, 1, 1.3, "#eef4ff"); S.b(0, 2.1, 0, 1, 0.9, 1, "#ffffff");
        S.b(0, 2.38, 0.72, 0.18, 0.18, 0.56, "#ff8a3d");
        for (const e of [-0.24, 0.24]) S.b(e, 2.62, 0.5, 0.2, 0.2, 0.08, "#ff2d2d", 1);
        S.glow(0, 2.7, 0.8, 1.9, "#ff2020", 0.8);
        S.b(0, 2.98, 0, 1.3, 0.12, 1.3, "#1b1a28"); S.b(0, 3.1, 0, 0.84, 0.66, 0.84, "#1b1a28"); S.b(0, 3.14, 0, 0.88, 0.16, 0.88, "#d8382f");
        for (const e of [-1, 1]) S.rod([e * 0.6, 1.7, 0], [e * 1.5, 2.25, 0.4], 0.1, "#5a3d2b");
        const bulbs = ["#ff5d5d", "#ffd84d", "#5dff8a", "#5dc8ff", "#ff8ee6"];
        for (let i = 0; i < 15; i++) { const lit = (i + ((t * 1.6) | 0)) % 3; k.b(-3.2 + i * 0.86, 3.78 + abs((i % 4) - 2) * 0.1, -7.3, 0.24, 0.24, 0.24, bulbs[i % 5], lit ? 1 : 0); }
        for (let i = 0; i < 6; i++) { const f = (t * 0.22 + i / 6) % 1, r = 0.4 + f * 0.9; k.r(6.7 + f * 0.9, 8.4 + f * 2.6, -12, r, r, r, "#aab3cf", f * 3, f * 2); }
        for (const [px, py, pz, o] of this.snow) k.b(px + sin(t + o) * 0.3, 9 - ((py + t * 0.8) % 9), pz, 0.1, 0.1, 0.1, "#ffffff", 1);
      },
    },

    /* ---------- Paint a House ---------- */
    "paint-a-house": {
      ground: "#5cb04b",
      build(k) {
        k.b(1.5, 0, -10.6, 13, 6.4, 6, "#f1ede4");
        for (let i = 0; i < 6; i++) k.b(1.5, 6.4 + i * 0.42, -10.6, 14 - i * 0.1, 0.44, 7.2 - i * 1.15, i % 2 ? "#b4503f" : "#c75d49");
        for (const x of [-2.6, 1.4]) {
          k.b(x, 2.5, -7.42, 2.4, 2.4, 0.2, "#ffffff");
          k.b(x, 2.7, -7.34, 2, 2, 0.16, "#ffdf9a", 1);
          k.b(x, 2.7, -7.24, 0.12, 2, 0.1, "#ffffff");
        }
        k.b(5.5, 0, -7.42, 2.1, 3.6, 0.2, "#ffffff");
        k.b(5.5, 0, -7.34, 1.7, 3.3, 0.18, "#f2c94c");
        k.b(-5.1, 2.4, -10.6, 0.16, 2.2, 2.6, "#ffffff");
        k.b(-5.16, 2.6, -10.6, 0.14, 1.8, 2.2, "#ffdf9a", 1);
        // the van
        k.b(-5.7, 0.45, -2.9, 3.6, 2.1, 2, "#ffffff");
        k.b(-3.3, 0.45, -2.9, 1.3, 1.4, 1.9, "#ffffff");
        k.b(-3.15, 1.2, -2.9, 1.02, 0.6, 1.94, "#9fd7ff", 2);
        k.b(-5.7, 0.95, -2.9, 3.62, 0.5, 2.04, "#6d8bff");
        for (const x of [-6.8, -3.4]) for (const z of [-3.8, -1.95]) k.b(x, 0, z, 0.9, 0.9, 0.3, "#1c1a2b");
        k.b(-5.7, 2.6, -2.9, 3.3, 0.12, 0.9, "#c98a4b");
        k.b(-2.6, 0.7, -2.2, 0.1, 0.3, 0.35, "#ffe9a8", 1);
        // paint tins
        [["#ff6b6b", 2.6, -2.4], ["#f2c94c", 3.7, -1.7], ["#2fd4c0", 4.7, -2.6], ["#e45cff", 5.7, -1.8], ["#6d8bff", 3.6, -3.1]].forEach(([c, x, z]) => {
          k.b(x, 0, z, 0.8, 0.8, 0.8, "#d8dbe6");
          k.b(x, 0.78, z, 0.62, 0.06, 0.62, c, 2);
          k.b(x, 0.2, z + 0.02, 0.84, 0.36, 0.84, c);
        });
        tree(k, 8, -4.4, 0.95);
        tree(k, -7.6, -11, 1.1);
        bush(k, 8, -7, 0.8);
        lamp(k, -8.4, -6.4);
      },
      live(k, t) {
        const cols = 13, c = ((t / 16) % 1) * (cols + 2), m = Math.min(cols, c | 0), f = c >= cols ? 1 : c - m;
        const y = 0.5 + 5.6 * (0.5 - 0.5 * cos(f * PI * 2)), done = m * 1;
        if (done) k.b(-5 + done / 2, 0, -7.53, done, 6.38, 0.1, "#3f74ff");
        if (m < cols) k.b(-5 + done + 0.5, 0, -7.53, 1, f < 0.5 ? y : 6.38, 0.1, "#3f74ff");
        const x = -5 + Math.min(cols - 0.5, done + 0.5);
        k.b(x, y - 0.1, -7.26, 1, 0.3, 0.3, "#3f74ff", 2);
        k.rod([x, y, -7.1], [x + 0.25, 1.5, -5.5], 0.11, "#e8504a");
        k.man(x + 0.25, 0, -4.95, PI - 0.25, CREW[1], { al: -1.5 - y * 0.16, ar: -1.3 - y * 0.16 });
      },
    },

    /* ---------- Clean the Beach ---------- */
    "clean-the-beach": {
      ground: "#f4d794",
      build(k) {
        k.b(0, 0, -12, 18.2, 0.12, 4.2, "#27b4e6", 3);
        palm(k, -7.4, -8.2, 1.6, 1.15);
        palm(k, 7.4, -7.6, -1.4, 1);
        // umbrella and chairs
        k.b(4.2, 0, -6.6, 0.16, 3.2, 0.16, "#ffffff");
        for (let i = 0; i < 4; i++) k.r(4.2, 3.1 + i * 0.24, -6.6, 3.6 - i * 0.95, 0.26, 3.6 - i * 0.95, i % 2 ? "#ffffff" : "#ff5d5d", 0.78);
        for (const [x, c] of [[3, "#ffffff"], [5.6, "#6d8bff"]]) {
          k.b(x, 0.35, -5.7, 0.95, 0.16, 2, c);
          k.r(x, 0.85, -6.85, 0.95, 1.2, 0.16, c, 0, -0.5);
          k.b(x, 0, -5.2, 0.8, 0.35, 0.2, "#c98a4b");
        }
        // lifeguard tower
        for (const x of [-4.6, -2.6]) for (const z of [-8.9, -7.3]) k.b(x, 0, z, 0.2, 2.2, 0.2, "#ffffff");
        k.b(-3.6, 2.2, -8.1, 2.8, 0.2, 2.3, "#c98a4b");
        k.b(-3.6, 2.4, -8.4, 2.1, 1.6, 1.5, "#ff5d5d");
        k.b(-3.6, 2.8, -7.62, 1.3, 0.8, 0.1, "#ffe9a8", 1);
        k.b(-3.6, 4, -8.2, 2.8, 0.22, 2.4, "#ffffff");
        k.rod([-3.6, 0, -6.2], [-3.6, 2.3, -7.1], 0.22, "#c98a4b");
        // sandcastle and ball
        k.b(7.2, 0, -2, 1.7, 0.7, 1.7, "#e2bd6e");
        for (const [x, z] of [[6.6, -2.6], [7.8, -2.6], [6.6, -1.4], [7.8, -1.4]]) k.b(x, 0, z, 0.5, 1.2, 0.5, "#eac97d");
        k.b(7.2, 0.7, -2, 0.7, 0.8, 0.7, "#eac97d");
        k.b(7.2, 1.5, -2, 0.08, 0.7, 0.08, "#ffffff");
        k.b(7.42, 1.9, -2, 0.42, 0.28, 0.06, "#e8504a");
        k.r(-7.6, 0.55, -2, 1, 1, 1, "#ff5d5d", 0.5, 0.4, 0.3);
        k.r(-7.6, 0.55, -2, 1.04, 0.3, 1.04, "#ffffff", 0.5, 0.4, 0.3);
        this.trash = Array.from({ length: 42 }, () => [-6 + rnd() * 11.4, -4.6 + rnd() * 3.9, 0.18 + rnd() * 0.3, pick(["#e8504a", "#6d8bff", "#ffffff", "#54b53f", "#8a6a4a", "#ffa15c", "#2fd4c0"]), rnd() * 3]);
        lamp(k, -8.5, -5.2);
      },
      live(k, t) {
        const c = (t % 13) / 5.4, lane = Math.min(1, c | 0), f = clamp(c - lane), dir = lane ? -1 : 1;
        const x = lane ? 5.9 - f * 12.2 : -6.3 + f * 12.2, z = lane ? -1.7 : -3.7;
        const clean = (px, pz) => (pz < -2.7 ? lane === 1 || px < x : lane === 1 && px > x);
        for (const [px, pz, s, col, a] of this.trash) if (!clean(px, pz) || c > 2.3) k.r(px, s / 2, pz, s * 1.5, s, s, c > 2.3 && !((px * 7 + t * 9) % 1 > 0.4) ? "#f4d794" : col, a);
        if (lane) k.b(-0.2, 0, -3.7, 12.4, 0.03, 1.9, "#ffe9b4");
        const w = lane ? 5.9 - x : x + 6.3;
        if (w > 0.1) k.b(lane ? x + w / 2 : -6.3 + w / 2, 0, z, w, 0.03, 1.9, "#ffe9b4");
        k.b(x, 0.25, z, 0.7, 0.8, 1.9, "#c3c9d8");
        k.r(x, 0.65, z, 0.76, 0.76, 1.7, "#8d95aa", 0, 0, -t * 5 * dir);
        for (const s of [-1.1, 1.1]) k.r(x, 0.48, z + s, 0.95, 0.95, 0.24, "#1c1a2b", 0, 0, -t * 5 * dir);
        k.rod([x, 0.9, z - 0.5], [x - 1.5 * dir, 1.5, z - 0.4], 0.1, "#3a3654");
        k.rod([x, 0.9, z + 0.5], [x - 1.5 * dir, 1.5, z + 0.4], 0.1, "#3a3654");
        const st = sin(t * 9) * 0.5;
        k.man(x - 1.95 * dir, 0, z, (dir * PI) / 2, { ...NOOB, legs: "#2b6be4" }, { al: -1.2, ar: -1.2, ll: st, lr: -st, lean: 0.12 });
        const wave = sin(t * 0.9) * 0.45;
        k.b(0, 0.1, -9.9 + wave, 18.2, 0.06, 0.4, "#ffffff");
        k.b(0, 0.03, -9.8 + wave / 2, 18.2, 0.05, 1.2, "#e6c47c");
        const fx = ((t * 1.1) % 20) - 10;
        if (abs(fx) < 8.6) k.r(fx, 0.45, -12.4, 0.9, 0.9, 0.14, "#5b6480", 0, 0, 0.6);
      },
    },

    /* ---------- Arc'teryx Beading Tycoon: a mountain jacket shop in the rain, no logos ---------- */
    "arcteryx-beading-tycoon": {
      ground: "#69a857",
      build(k) {
        steps(k, -5.2, -11, 8, 6.4, 8, "#66708f", "#f4f7ff");
        steps(k, 7, -11.4, 6.4, 6.2, 8, "#66708f", "#f4f7ff");
        steps(k, 1, -11.6, 9, 9.6, 11, "#737e9f", "#ffffff", 0.5);
        k.b(4.7, 0, -6.4, 7, 3.6, 3.4, "#2a2e3d");
        k.b(4.7, 0.3, -4.66, 6, 2.5, 0.1, "#ffd79a", 1);
        for (const x of [2.7, 4.7, 6.7]) k.b(x, 0.3, -4.6, 0.16, 2.5, 0.14, "#1b1e29");
        k.b(4.7, 2.95, -4.4, 7, 0.2, 1, "#ffa15c");
        k.b(5.3, 3.6, -6.7, 5, 2.4, 2.8, "#353a4c");
        k.b(5.3, 4, -5.26, 4.2, 1.4, 0.1, "#ffcf87", 1);
        k.b(5.3, 6, -6.7, 5.4, 0.22, 3.1, "#ffa15c");
        k.glow(4.7, 1.6, -4.2, 5, "#ffb060", 0.45);
        // cardboard stall
        k.b(-5.4, 0, -4.2, 3.4, 1.15, 1.2, "#cf9f68");
        k.b(-5.4, 1.15, -4.2, 3.6, 0.12, 1.4, "#e0b680");
        for (const x of [-6.9, -3.9]) k.b(x, 0, -4.9, 0.16, 3.2, 0.16, "#8a6a4a");
        for (let i = 0; i < 6; i++) k.r(-6.9 + i * 0.6, 3.2, -4.3, 0.6, 0.14, 2, i % 2 ? "#ffffff" : "#ffa15c", 0, 0.28);
        // the rack
        k.b(-1.9, 0, -3, 0.12, 2.3, 0.12, "#c3c9d8");
        k.b(1.7, 0, -3, 0.12, 2.3, 0.12, "#c3c9d8");
        k.b(-0.1, 2.2, -3, 3.8, 0.1, 0.1, "#c3c9d8");
        ["#ff6b6b", "#ffa15c", "#2fd4c0", "#6d8bff", "#f2c94c"].forEach((c, i) => {
          const x = -1.5 + i * 0.72;
          k.b(x, 0.95, -3, 0.42, 1.15, 0.5, c);
          k.b(x, 1.0, -2.64, 0.3, 0.9, 0.24, c);
          k.b(x, 1.0, -3.36, 0.3, 0.9, 0.24, c);
        });
        pine(k, -8, -7.2, 1.1);
        pine(k, 8.2, -2.4, 0.85);
        pine(k, -2.6, -8.4, 0.8);
        lamp(k, -8.4, -2);
        k.b(3.4, 0, -1.6, 1.8, 0.03, 1.2, "#9cc6e8", 2);
        k.b(-3, 0, -1.2, 1.3, 0.03, 0.9, "#9cc6e8", 2);
        this.rain = Array.from({ length: 90 }, () => [-8.6 + rnd() * 17.2, rnd() * 9, -9 + rnd() * 8.8, 0.7 + rnd() * 0.6]);
      },
      live(k, t) {
        for (const [x, y, z, s] of this.rain) k.b(x, 9 - ((y + t * 8 * s) % 9), z, 0.035, 0.55, 0.035, "#a9d4ff", 1);
        k.man(-5.4, 0, -5.4, 0, CREW[2], { al: -0.5, ar: -1 - 0.4 * sin(t * 3) });
        // the big jacket: drops roll straight off
        const x = 1.2, z = -1.3, turn = -0.3;
        k.man(x, 0, z, turn, { head: "#f0b98d", arms: "#ff7a3c", torso: "#ff7a3c", legs: "#2e3350", hair: "#7a4527" }, { al: -2.5, ar: -2.5, s: 1.35 });
        for (let i = 0; i < 12; i++) {
          const f = (t * 0.55 + i * 0.37) % 1, a = turn + (((i * 5) % 7) - 3) * 0.13;
          k.b(x + sin(a) * 0.46 + ((i * 3) % 5 - 2) * 0.13, 2.3 - f * 1.15, z + 0.42 + (f > 0.9 ? 0.1 : 0), 0.1, 0.13, 0.08, "#dff1ff", 1);
        }
        const p = -7 + ((t * 0.8) % 12);
        k.man(Math.min(p, 3.4), 0, -7.4, PI / 2, CREW[4], { ll: sin(t * 7) * 0.5, lr: -sin(t * 7) * 0.5, al: -0.3, ar: 0.3 });
      },
    },

    /* ---------- Anime Ragdoll Physics ---------- */
    "anime-ragdoll-physics": {
      ground: "#3fb553",
      build(k) {
        for (let i = -8; i <= 8; i += 2) k.b(i, 0, -7, 0.1, 0.02, 14, "#6bd67a");
        for (let i = -13; i < 0; i += 2) k.b(0, 0, i, 18, 0.02, 0.1, "#6bd67a");
        // the cannon
        k.b(-6.6, 0, -5, 2.4, 0.7, 2, "#8a4f34");
        for (const z of [-6.2, -3.8]) k.b(-6.6, 0, z, 1.5, 1.5, 0.3, "#3a2a24");
        k.r(-6, 2, -5, 3.8, 1.5, 1.5, "#3a3f55", 0, 0, 0.62);
        k.r(-4.7, 2.95, -5, 0.6, 1.9, 1.9, "#ff6b6b", 0, 0, 0.62);
        // wall of crates
        for (let y = 0; y < 5; y++) for (let i = 0; i < 3 - (y > 3 ? 1 : 0); i++) k.r(6.8 + (rnd() - 0.5) * 0.2, 0.6 + y * 1.2, -7.4 + i * 1.3, 1.16, 1.16, 1.16, (y + i) % 2 ? "#e8b15e" : "#d89b45", (rnd() - 0.5) * 0.25);
        for (let i = 0; i < 6; i++) k.r(4 + rnd() * 3, 0.5, -3.8 + rnd() * 2.6, 0.9, 0.9, 0.9, i % 2 ? "#e8b15e" : "#d89b45", rnd() * 3, rnd());
        // trampoline
        k.b(0, 0.7, -2.6, 4.4, 0.24, 3.2, "#25233d");
        k.b(0, 0.86, -2.6, 3.7, 0.12, 2.5, "#39b5ff", 2);
        for (const x of [-2, 2]) for (const z of [-4, -1.2]) k.b(x, 0, z, 0.22, 0.8, 0.22, "#c3c9d8");
        // spinner post, target and watch tower
        k.b(-1.4, 0, -10.6, 0.7, 3.2, 0.7, "#c3c9d8");
        for (let i = 0; i < 4; i++) k.b(3.4, 0.9 + i * 0.36, -12.6 + i * 0.08, 3.6 - i * 0.9, 3.6 - i * 0.9 - i * 0.02, 0.2, i % 2 ? "#ffffff" : "#ff6b6b");
        k.b(-7.4, 0, -11.6, 1.9, 4.2, 1.9, "#8f98ae");
        k.b(-7.4, 4.2, -11.6, 2.6, 0.3, 2.6, "#ff6b6b");
        for (const x of [-8.4, -6.4]) k.b(x, 4.5, -10.6, 0.3, 0.7, 0.3, "#8f98ae");
        k.man(-7.4, 4.5, -11.4, 0.4, CREW[3], { al: -2.8, ar: -2.8 });
        lamp(k, -8.5, -1.6);
      },
      live(k, t) {
        const T = 3.4, c = (t % T) / T, g = clamp(c / 0.56), hit = c > 0.56;
        if (!hit) {
          const x = -4.4 + g * 10, y = 3.2 + 7.6 * g - 8 * g * g;
          k.tumble(x, y, -5.6, t * 4, t * 7, DUMMY, t);
          if (c < 0.12) k.glow(-4.2, 3.3, -5, 5 - c * 20, "#ffb347", 1.2 - c * 8);
        } else {
          const e = (c - 0.56) / 0.44;
          for (let i = 0; i < 26; i++) {
            const a = i * 2.4, u = 0.5 + ((i * 7) % 5) / 6, r = e * 4.6 * u, s = 0.55 * (1 - e) * (0.6 + (i % 3) * 0.35);
            if (s > 0.02) k.r(5.8 - abs(cos(a)) * r, 2.8 + sin(a) * r * 0.8 + 3 * e - 5 * e * e, -5.8 + sin(a * 1.7) * r * 0.7, s, s, s, i % 3 ? "#ffb02e" : i % 2 ? "#fff1b8" : "#ff5d3c", a, a, a, 1);
          }
          k.glow(5.4, 3, -5.6, 7 * (1 - e), "#ff9a3c", 1.3 * (1 - e));
          const y = Math.max(0.45, 2.8 + 2 * e - 7 * e * e);
          k.tumble(5.4 - e * 3.4, y, -5 + e * 1.8, e * 5, 6 + e * 4, DUMMY, e < 0.9 ? t : 1);
        }
        const h = abs(sin(t * 1.9));
        k.b(0, 0.94 - 0.24 * clamp(1 - h * 5), -2.6, 1.4, 0.06, 1.2, "#8fd6ff", 2);
        k.tumble(0, 1.6 + h * 3.6, -2.6, t * 1.9 * 2, 0.3, { ...DUMMY, torso: "#ff6b6b" }, t * 1.3);
        const a = t * 2.6;
        k.r(-1.4, 2.7, -10.6, 7, 0.5, 0.5, "#ff6b6b", a);
        k.tumble(-1.4 + cos(a) * 3.3, 1.9, -10.6 - sin(a) * 3.3, a, 0.8, DUMMY, t);
      },
    },

    /* ---------- Slide down the River ---------- */
    "slide-down-the-river": {
      ground: "#e2c98f",
      // height of the slide at x, from the tower on the right down to the lip over the river
      y(x) { const s = clamp((8.3 - x) / 6.6), u = clamp(s / 0.86), k = clamp((s - 0.76) / 0.24); return 1.9 + 4.9 * (1 - u * u * (3 - 2 * u)) + 0.95 * k * k; },
      build(k) {
        const top = 0.5, z = -6.8, grass = "#419c47";
        k.b(-1.6, 0, -7, 6, 0.14, 14.2, "#1a94e8", 3);
        k.b(-6.8, 0, -7, 4.5, top, 14.2, grass); k.b(5.2, 0, -7, 7.7, top, 14.2, grass);
        for (let i = 0; i < 26; i++) k.r((i % 2 ? -4.5 : 1.4) + (rnd() - 0.5) * 0.3, 0.32, -13.6 + i * 0.53, 0.6 + rnd() * 0.5, 0.5 + rnd() * 0.5, 0.7 + rnd() * 0.5, pick(["#8f98ae", "#a6aec2", "#7a839b"]), rnd() * 3);
        // the falls
        k.b(-1.6, 0, -13.1, 8.4, 4.4, 1.7, "#6a7390");
        for (let i = 0; i < 16; i++) { const x = i % 2 ? -5.6 + rnd() * 2 : 0.4 + rnd() * 2.2; k.r(x, 0.4 + rnd() * 3.9, -12.4 + rnd() * 0.3, 1.1 + rnd(), 0.9 + rnd() * 0.7, 0.9, pick(["#7a839b", "#6a7390", "#8f98ae"]), (rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.5); }
        for (const [x, w] of [[-4.6, 2.6], [1.5, 2.6]]) k.b(x, 4.4, -13.1, w, 0.4, 2, "#5cbf52");
        k.b(-1.6, 0, -12.16, 3.5, 4.5, 0.24, "#4fc0ff", 3); k.b(-1.6, 4.4, -13.1, 3.5, 0.16, 1.9, "#7fd6ff", 3);
        bush(k.at(-5, 4.7, -13.1), 0, 0, 0.8);
        // the slide and its tower
        for (const x of [7.5, 8.8]) for (const d of [-1.3, 1.3]) k.b(x, top, z + d, 0.28, 8.7, 0.28, "#9a6a40");
        for (const d of [-1.3, 1.3]) { k.rod([7.5, 1, z + d], [8.8, 3.6, z + d], 0.16, "#7a4f33"); k.rod([8.8, 3.6, z + d], [7.5, 6.2, z + d], 0.16, "#7a4f33"); }
        k.b(8.15, 6.45, z, 2, 0.24, 3.1, "#b98555");
        for (let i = 0; i < 4; i++) k.b(8.15, 9.1 + i * 0.36, z, 3.2 - i * 0.78, 0.38, 4.2 - i * 1.02, i % 2 ? "#e2b75e" : "#cf9d45");
        const n = 15, W = 6.7 / n;
        for (let i = 0; i < n; i++) {
          const a = 1.65 + i * W, b = a + W, ya = this.y(a), yb = this.y(b), ang = Math.atan2(yb - ya, W), L = hypot(W, yb - ya) + 0.06, m = (a + b) / 2, h = (ya + yb) / 2;
          k.r(m, h, z, L, 0.2, 1.9, "#2478f2", 0, 0, ang, 2);
          k.r(m, h + 0.12, z, L, 0.06, 1.5, i < 6 ? "#4dff6a" : "#6fd2ff", 0, 0, ang, i < 6 ? 1 : 3);
          for (const d of [-0.98, 0.98]) k.r(m, h + 0.26, z + d, L, 0.62, 0.2, i % 2 ? "#ffffff" : "#2f8cff", 0, 0, ang);
          if (i % 4 === 2) for (const d of [-0.8, 0.8]) k.b(m, top, z + d, 0.24, h - top - 0.1, 0.24, "#9a6a40");
        }
        // way sign, boards to pick from, and the landing
        for (const x of [2.7, 4.7]) k.b(x, top, -3.9, 0.18, 1.5, 0.18, "#3a3654");
        k.b(3.7, top + 0.75, -3.8, 2.7, 1.05, 0.16, "#f2c94c");
        for (let i = 0; i < 3; i++) for (const s of [1, -1]) k.r(2.95 + i * 0.75, top + 1.275 + s * 0.2, -3.7, 0.2, 0.6, 0.06, "#17141f", 0, 0, -s * 0.72);
        [["#1f7bff", "#ffffff"], ["#ff6fb5", "#ffffff"], ["#7a3dff", "#39f0ff"]].forEach(([c, d], i) => { const q = k.at(6 + i * 1.05, top, -2.4, -0.3, -0.1); q.b(0, 0, 0, 0.78, 1.9, 0.14, c); q.b(0, 1.9, 0, 0.5, 0.3, 0.14, c); for (let j = 0; j < (i === 1 ? 4 : 1); j++) q.b(0, i === 1 ? 0.15 + j * 0.45 : 0, 0.08, i === 1 ? 0.78 : 0.2, i === 1 ? 0.2 : 2.2, 0.04, d, i === 2 ? 1 : 0); });
        [["#ff5d5d", 3.1], ["#ffffff", 2.2], ["#ff5d5d", 1.2]].forEach(([c, w], i) => k.b(-6.9, top + i * 0.04, z, w, 0.06, w, c));
        for (const d of [-2.2, 2.2]) k.b(-5.1, top, z + d, 0.26, 4.3, 0.26, "#9a6a40");
        for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) k.b(-5.1, 3.95 + j * 0.46, z - 1.96 + i * 0.49, 0.2, 0.46, 0.49, (i + j) % 2 ? "#17141f" : "#ffffff");
        palm(k, -7.6, -10.4, 1, 1.05, top); palm(k, 8.2, -11.2, -1, 1.2, top);
        bush(k.at(-8.2, top, -1.4), 0, 0, 0.8); bush(k.at(-5.6, top, -2), 0, 0, 0.6); bush(k.at(5.4, top, -10.2), 0, 0, 1);
      },
      live(k, t) {
        const top = 0.5, z = -6.8, fit = { head: "#f3c9a0", arms: "#f3c9a0", torso: "#ff7a2e", legs: "#2b2d4a", hair: "#1b1a28" };
        for (let i = 0; i < 10; i++) { const f = (t * 0.55 + i / 10) % 1, x = 8 - 6.2 * f; k.r(x, this.y(x) + 0.18, z - 0.55 + ((i * 3) % 5) * 0.27, 0.6, 0.04, 0.12, "#ffffff", 0, 0, Math.atan2(this.y(x + 0.1) - this.y(x - 0.1), 0.2), 1); }
        for (let i = 0; i < 12; i++) { const f = (t * 0.75 + i * 0.31) % 1; k.b(-3 + ((i * 7) % 12) * 0.25, 4.3 - f * 4.2, -12, 0.2, 0.7, 0.06, "#ffffff", 1); }
        for (let i = 0; i < 9; i++) { const s = 0.5 + 0.35 * abs(sin(t * 3 + i * 1.9)); k.r(-3.2 + i * 0.4, 0.25, -11.7 + (i % 3) * 0.3, s, s, s, "#eaf8ff", i, i); }
        for (let i = 0; i < 7; i++) { const f = (t * 0.16 + i * 0.37) % 1; k.b(-4 + ((i * 5) % 7) * 0.75, 0.13, -11.2 + f * 10.4, 0.09, 0.03, 0.5 + ((i * 3) % 5) * 0.28, "#7fd6ff"); }
        for (let i = 0; i < 3; i++) { const f = (t * 0.1 + i / 3) % 1, s = clamp(f * 8) * clamp((1 - f) * 10); if (s > 0.05) { const q = k.at(-1.6 + (i - 1) * 1.1, 0.2 + sin(t * 2 + i * 2) * 0.08, -10.9 + f * 10.2, 0.5 + i * 0.5 + sin(t * 0.6 + i) * 0.2, 0, t * 1.3, s); q.r(0, 0, 0, 0.7, 0.7, 2.3, "#8a5632"); q.r(0, 0, 0, 0.5, 0.5, 2.36, "#d9a86c"); } }
        // two sliders, half a turn apart: down on the belly, launch in the green, over the logs
        for (const [o, f0, board] of [[0, fit, "#1f7bff"], [0.5, { ...CREW[4], arms: "#ff6fb5", torso: "#ff6fb5" }, "#ff4f9a"]]) {
          const c = (t / 6.4 + 0.02 + o) % 1, body = (x, y, tip, extra = 0) => { const q = k.at(x, y, z, -PI / 2, PI / 2 + tip); q.man(0, -1.15, 0, 0, f0, { al: -2.75, ar: -2.75, ll: 0.12 + extra, lr: -0.12 }); q.b(0, -1.35, 0.3, 1.05, 2.4, 0.16, board, 2); q.b(0, -1.35, 0.4, 0.22, 2.4, 0.1, "#ffffff"); };
          if (c < 0.4) { const f = c / 0.4, x = 8.1 - 6.4 * f * f * (1.35 - 0.35 * f), a = Math.atan2(this.y(x + 0.15) - this.y(x - 0.15), 0.3); body(x, this.y(x) + 0.55, a); for (let i = 0; i < 6; i++) { const w = 0.22 * ((t * 5 + i * 0.4) % 1); k.r(x + 1.1 + i * 0.16, this.y(x + 1) + 0.4 + w * 2, z + ((i % 3) - 1) * 0.5, w, w, w, "#ffffff", i, i, 0, 1); } }
          else if (c < 0.74) { const f = (c - 0.4) / 0.34, x = 1.7 - 8.4 * f, y = 3.3 * (1 - f) + 1.1 * f + 11 * f * (1 - f), spin = f * f * (3 - 2 * f); body(x, y, -0.75 + 1.3 * f + spin * PI * 2, 0.3); for (let i = 0; i < 9; i++) { const u = clamp(f * 1.6 - i * 0.05), w = 0.2 * (1 - u); if (f > i * 0.03 && w > 0.02) k.r(1.7 - 8.4 * f * 0.55 + (i % 3) * 0.4, 3.2 + 3 * f - 7 * f * f + ((i * 3) % 4) * 0.25, z + ((i % 4) - 1.5) * 0.4, w, w, w, "#c9efff", i, i, 0, 1); } }
          else { const f = (c - 0.74) / 0.26, e = clamp(f / 0.5); if (e < 1) for (let i = 0; i < 16; i++) { const a = i * 2.4, u = 0.5 + ((i * 7) % 5) / 6, w = 0.3 * (1 - e); k.r(-6.8 + cos(a) * 2.2 * e * u, top + 0.2 + 5 * e * u - 5 * e * e, z + sin(a) * 2.2 * e * u, w, w, w, i % 3 ? "#ffffff" : "#8fdcff", a, a, 0, 1); }
            const hop = abs(sin(f * PI * 3)) * 0.7, gone = 1 - clamp((f - 0.9) / 0.1); if (gone > 0.05) { k.man(-6.9, top + 0.12 + hop, z, -0.6, f0, { al: -2.9, ar: -2.9, s: gone }); k.r(-6.9, top + 3 * gone + hop, z, 2.3 * gone, 0.16, 1 * gone, board, -0.6, 0, 0, 2); } }
        }
        // Big Kahuna, watching from the top of the falls
        const q = k.at(1.7, 4.78 + abs(sin(t * 2.1)) * 0.28, -13, -0.3 + sin(t * 1.05) * 0.16, 0.08, sin(t * 2.1) * 0.04, 0.95);
        q.b(0, 0, 0, 2.5, 3.2, 1.9, "#8a5632"); q.b(0, 2.3, 0.98, 2.3, 0.42, 0.3, "#5f3a20");
        for (const e of [-0.58, 0.58]) { q.b(e, 1.66, 0.95, 0.68, 0.54, 0.12, "#ffc21f", 1); q.b(e * 0.86, 1.72, 1.02, 0.24, 0.34, 0.08, "#2a140a"); q.b(e * 1.7, 0.95, 0.95, 0.34, 0.14, 0.1, "#2fd4c0"); q.b(e * 1.7, 0.68, 0.95, 0.34, 0.14, 0.1, "#ff5d5d"); }
        q.b(0, 1.1, 1, 0.46, 0.95, 0.42, "#6e452b"); q.b(0, 0.24, 0.94, 1.5, 0.74, 0.1, "#2a140a");
        for (let i = 0; i < 4; i++) { q.b(-0.54 + i * 0.36, 0.72, 1, 0.24, 0.26, 0.08, "#ffffff"); q.b(-0.36 + i * 0.36, 0.24, 1, 0.22, 0.2, 0.08, "#ffffff"); }
        for (let i = 0; i < 5; i++) q.r((i - 2) * 0.55, 3.75 - abs(i - 2) * 0.16, 0, 0.5, 1.4, 0.24, ["#ff5d5d", "#f2c94c", "#2fd4c0", "#f2c94c", "#ff5d5d"][i], 0, 0, -(i - 2) * 0.24);
        q.glow(0, 1.95, 1.3, 2.8, "#ffb02e", 0.6);
      },
    },

    /* ---------- Train or Die ---------- */
    "train-or-die": {
      ground: "#e9eefb",
      build(k) {
        k.b(0, 0, -5.4, 18.4, 0.25, 3.2, "#8b91aa");
        for (let x = -8.8; x < 9; x += 0.95) k.b(x, 0.25, -5.4, 0.36, 0.14, 2.7, "#6b4c3a");
        for (const z of [-6.3, -4.5]) k.b(0, 0.39, z, 18.4, 0.16, 0.18, "#dfe3ee");
        for (const [x, z, s] of [[-7.6, -9.6, 1.3], [-5, -11.8, 1.6], [-2.6, -9.4, 1.1], [0.2, -12, 1.7], [2.8, -9.8, 1.25], [5.2, -11.8, 1.6], [7.6, -9.4, 1.2], [-7.8, -1.8, 0.8], [2.6, -1.2, 0.62]]) pine(k, x, z, s);
        // signal and mile post
        k.b(8, 0, -2.6, 0.2, 3.6, 0.2, "#3a3654");
        k.b(8, 3, -2.6, 1.7, 0.6, 0.3, "#25233d");
        k.r(8, 2.4, -2.45, 1.9, 0.3, 0.12, "#ffffff", 0, 0, 0.75);
        k.r(8, 2.4, -2.45, 1.9, 0.3, 0.12, "#ffffff", 0, 0, -0.75);
        k.b(-4.4, 0, -1.5, 0.18, 1.7, 0.18, "#7a4f33");
        k.b(-4.4, 1.3, -1.4, 1.5, 0.8, 0.16, "#c98a4b");
        k.b(4.6, 0, -1.6, 1.4, 0.6, 1.1, "#cdd5ea");
        this.snow = Array.from({ length: 70 }, () => [-9 + rnd() * 18, rnd() * 9, -13.6 + rnd() * 13.4, rnd() * 6]);
      },
      live(k, t) {
        const s = sin(t * 0.7) * 0.35, j = sin(t * 17) * 0.02, x = -1.4 + s, B = (...a) => k.b(a[0] + x, a[1] + j, ...a.slice(2));
        // engine
        B(-0.6, 0.95, -5.4, 5.6, 2.7, 2.3, "#2f8f63");
        B(2.75, 0.95, -5.4, 1.4, 1.7, 2.1, "#2f8f63");
        B(-0.6, 1.5, -5.4, 5.64, 0.34, 2.34, "#f2c94c");
        B(2.75, 1.5, -5.4, 1.44, 0.34, 2.14, "#f2c94c");
        B(0.9, 2.5, -5.4, 2.4, 0.8, 2.36, "#ffe39c", 1);
        B(2.23, 2.72, -5.4, 0.08, 0.7, 1.9, "#ffe39c", 1);
        B(-0.6, 3.65, -5.4, 5.8, 0.2, 2.5, "#20694a");
        B(-2, 3.8, -5.4, 0.7, 0.8, 0.7, "#25233d");
        B(3.5, 1.5, -5.4, 0.12, 0.6, 0.7, "#fffbe0", 1);
        B(3.3, 0.55, -5.4, 0.9, 0.5, 2.3, "#e8504a");
        // carriage
        B(-6.3, 0.95, -5.4, 5.2, 2.7, 2.3, "#c3c9d8");
        B(-6.3, 1.4, -5.4, 5.24, 0.3, 2.34, "#e8504a");
        for (let i = 0; i < 4; i++) B(-8.1 + i * 1.2, 2.2, -4.24, 0.85, 0.9, 0.08, "#ffe39c", 1);
        B(-6.3, 3.65, -5.4, 5.4, 0.2, 2.5, "#8f98ae");
        for (const w of [-8, -6.8, -5, -2.4, -1, 1, 2.6]) for (const z of [-6.3, -4.4]) B(w, 0.5, z, 0.75, 0.75, 0.22, "#1c1a2b");
        k.glow(x + 3.7, 1.8, -5.4, 4.6, "#fff0b8", 1);
        for (let i = 0; i < 7; i++) { const f = (t * 0.45 + i / 7) % 1, r = 0.5 + f * 1.1; k.r(x - 2 - f * 2.2, 4.8 + f * 3, -5.4 - f * 0.6, r, r, r, f > 0.5 ? "#b9c0d8" : "#dfe3ee", f * 3, f * 2); }
        // the moose is not moving
        const n = sin(t * 2.2) * 0.1, M = "#8a5a3a", D = "#6e452b";
        k.b(6, 1.75, -5.4, 2.7, 1.5, 1.3, M);
        for (const lx of [5, 7]) for (const z of [-5.85, -4.95]) k.b(lx, 0.4, z, 0.4, 1.5, 0.4, D);
        k.r(4.4, 3.3 + n, -5.4, 0.8, 1.5, 0.8, M, 0, 0, 0.5);
        k.b(3.75, 3.4 + n, -5.4, 1.5, 0.85, 0.85, M);
        k.b(3.15, 3.3 + n, -5.4, 0.6, 0.65, 0.95, D);
        for (const z of [-5.86, -4.94]) k.b(3.95, 3.95 + n, z, 0.24, 0.3, 0.12, "#ffffff");
        for (const d of [-1, 1]) {
          k.b(4.2, 4.3 + n, -5.4 + d * 1, 0.3, 0.26, 1.6, "#e2c79a");
          for (const q of [0.7, 1.25, 1.75]) k.b(4.2, 4.5 + n, -5.4 + d * q, 0.28, 0.75, 0.26, "#e2c79a");
        }
        const on = (t * 1.6) % 1 < 0.5;
        k.b(7.55, 3.12, -2.42, 0.36, 0.36, 0.1, on ? "#ff3b3b" : "#5a1f2b", on ? 1 : 0);
        k.b(8.45, 3.12, -2.42, 0.36, 0.36, 0.1, on ? "#5a1f2b" : "#ff3b3b", on ? 0 : 1);
        k.glow(on ? 7.55 : 8.45, 3.3, -2.3, 2.6, "#ff4040", 0.9);
        for (const [px, py, pz, o] of this.snow) k.b(px + sin(t + o) * 0.3, 9 - ((py + t * 0.9) % 9), pz, 0.1, 0.1, 0.1, "#ffffff", 1);
      },
    },

    /* ---------- +1 Roll A Snowball ---------- */
    "roll-a-snowball": {
      ground: "#1b5f9e",
      build(k) {
        k.b(0, 0, -7, 18.2, 0.14, 14.2, "#1c86de", 3);
        const isle = (x, z, w, d) => {
          k.b(x, 0, z, w - 0.7, 0.7, d - 0.7, "#5f6d92"); k.b(x, 0.55, z, w - 0.3, 0.6, d - 0.3, "#7f8db1"); k.b(x, 1.1, z, w, 0.55, d, "#f3f8ff");
          for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, e = i % 3 ? 0 : 1; k.r(x + (e ? s * w * 0.48 : (rnd() - 0.5) * w), 0.3, z + (e ? (rnd() - 0.5) * d : s * d * 0.48), 0.7 + rnd() * 0.8, 0.6 + rnd() * 0.7, 0.7 + rnd() * 0.6, pick(["#7f8db1", "#6b799e", "#96a3c4"]), rnd() * 3); }
        };
        isle(-6.2, -6.8, 5.4, 11);
        isle(6.6, -7.4, 4.6, 10.4);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) k.b(-8.2 + i, 1.65, -11.5 + j, 0.86, 0.08, 0.86, (i + j) % 2 ? "#bfe0ff" : "#ffffff");
        for (const [x, z, s] of [[-8.1, -11.6, 0.95], [-4.4, -11.5, 0.75], [8.2, -11.8, 0.9], [8.3, -3.2, 0.75]]) { const q = k.at(x, 1.6, z); pine(q, 0, 0, s); }
        // a cabin on the far side
        const q = k.at(6, 1.65, -11);
        q.b(0, 0, 0, 2.3, 1.5, 1.9, "#8f5b36"); q.b(0, 0.3, 0.98, 0.8, 0.8, 0.08, "#ffcf7a", 1); q.b(-1.18, 0.4, 0, 0.08, 0.7, 0.8, "#ffcf7a", 1);
        for (let i = 0; i < 4; i++) q.b(0, 1.5 + i * 0.28, 0, 2.8, 0.3, 2.5 - i * 0.62, i % 2 ? "#e9f0ff" : "#ffffff");
        // the gold pad and the trophy
        k.b(6.4, 1.65, -6.2, 2.9, 0.12, 2.9, "#f2b705", 2); k.b(6.4, 1.77, -6.2, 2.3, 0.05, 2.3, "#ffd84d", 1);
        const g = "#ffc933", c = k.at(7.5, 1.65, -8.6, 0, 0, 0, 1.25);
        c.b(0, 0, 0, 1.2, 0.34, 1.2, "#6e452b"); c.b(0, 0.34, 0, 0.8, 0.2, 0.8, g, 2); c.b(0, 0.54, 0, 0.26, 0.5, 0.26, g, 2);
        c.b(0, 1, 0, 0.8, 0.3, 0.8, g, 2); c.b(0, 1.28, 0, 1.15, 0.8, 1.15, g, 2); c.b(0, 2.05, 0, 1.32, 0.18, 1.32, "#ffe08a", 2);
        for (const s of [-1, 1]) { c.b(s * 0.78, 1.82, 0, 0.42, 0.14, 0.2, g, 2); c.b(s * 0.92, 1.36, 0, 0.14, 0.56, 0.2, g, 2); c.b(s * 0.76, 1.3, 0, 0.36, 0.14, 0.2, g, 2); }
        c.b(0, 1.5, 0.6, 0.34, 0.34, 0.06, "#fffbe0", 1);
        k.glow(7.5, 3.6, -8.2, 7, "#ffcf4a", 0.75);
        this.floes = [[-1.7, -11.6, 1.5], [1.6, -12.4, 1.1], [2.4, -9.6, 0.9], [-1.4, -2.2, 1.3], [1.9, -1.8, 1.7], [0.6, -3.9, 0.8]];
        lamp(k.at(-4.3, 1.6, -2.4), 0, 0);
      },
      live(k, t) {
        const T = 13, c = (t + 3) % T, top = 1.65, z = -6.2;
        const a = clamp(c / 4), b = clamp((c - 4) / 5), d = clamp((c - 9) / 0.9), end = clamp((c - 11.4) / 1);
        // it grows on the snow field, and spends itself on the bridge
        const x = -7.7 + a * 3.8 + b * 8 + d * 1.2, r = c < 4 ? 0.5 + a * 0.95 : 1.45 - b * 0.85, show = c > 12.4 ? 0 : clamp(c / 0.35) * (1 - clamp((c - 12) / 0.35));
        for (let i = 0; i < 9; i++) {
          const bx = -3.5 + (i + 0.5) * 0.856, e = clamp((x + 0.5 - bx) / 0.5), gone = clamp(end * 3.2 - i * 0.24), y = 1.1 - (1 - e) * 0.9 - gone * 1.2;
          if (e > 0 && gone < 1) { k.b(bx, y, z, 0.84, 0.55, 2, i % 2 ? "#a9e2ff" : "#cdefff", 2); k.b(bx, y + 0.5, z, 0.8, 0.08, 1.9, "#f3f8ff"); }
        }
        const len = Math.min(x, -3.5) + 8.2; if (c < 12 && len > 0.1) k.b(-8.2 + len / 2, top + 0.04, z, len, 0.07, 1.5, "#8fccff", 2);
        if (show > 0) {
          const s = r * show, roll = -(x + 8) / 0.95, h = [[0.9, 0.31, 0.31], [0.31, 0.9, 0.31], [0.31, 0.31, 0.9], [0.67, 0.67, 0.32], [0.67, 0.32, 0.67], [0.32, 0.67, 0.67], [0.577, 0.577, 0.577]];
          for (const [q, col] of [[k.at(x, top + s, z, 0, 0, roll), "#ffffff"], [k.at(x, top + s, z, 0, 0.7, roll + 0.78), "#dbe9ff"]]) h.forEach(([w, v, u]) => q.r(0, 0, 0, w * 2 * s, v * 2 * s, u * 2 * s, col));
          const cheer = c > 9.9, st = cheer ? 0 : sin(t * 9) * 0.6, hop = cheer ? abs(sin(t * 6)) * 0.5 : 0;
          k.man(cheer ? 5 : x - r - 0.62, top + hop, cheer ? z + 0.7 : z, cheer ? -0.4 : PI / 2, NOOB, { al: cheer ? -2.9 : -1.4, ar: cheer ? -2.9 : -1.4, ll: st, lr: -st, lean: cheer ? 0 : 0.32, s: show });
          if (!cheer) for (let i = 0; i < 9; i++) { const f = (t * 1.7 + i * 0.27) % 1, w = 0.2 * (1 - f); k.r(x - r * 0.6 - f * 0.8, top + 0.15 + f * 1.2 - f * f * 1.4, z - 0.8 + ((i * 5) % 9) * 0.2, w, w, w, "#ffffff", i, i); }
        }
        // +1, +1, +1
        const face = (px, py, pz, s, front) => { const q = k.at(px, py, pz, -0.62, -0.42, 0, s), w = front ? 0 : 0.16, col = front ? "#ffffff" : "#1b5fe0", o = front ? 0.1 : 0; q.r(-0.42, 0, o, 0.72 + w, 0.22 + w, 0.1, col, 0, 0, 0, 1); q.r(-0.42, 0, o, 0.22 + w, 0.72 + w, 0.1, col, 0, 0, 0, 1); q.r(0.42, 0, o, 0.26 + w, 0.98 + w, 0.1, col, 0, 0, 0, 1); q.r(0.24, 0.32, o, 0.3 + w, 0.22 + w, 0.1, col, 0, 0, 0, 1); };
        if (c < 9.4 && show > 0.9) for (let i = 0; i < 4; i++) { const f = (t * 0.62 + i / 4) % 1, s = sin(f * PI) * 0.95, side = i % 2 ? 1 : -1; if (s > 0.08) for (const front of [false, true]) face(x + side * (0.9 + i * 0.22), top + r * 1.5 + 0.7 + f * 1.9, z + side * 0.5, s, front); }
        if (d) { const f = clamp((c - 9.6) / 1.6); if (f < 1) for (let i = 0; i < 18; i++) { const a2 = i * 2.4, u = 0.5 + ((i * 7) % 5) / 6, s = 0.24 * (1 - f); k.r(6.4 + cos(a2) * 2.6 * f * u, 1.9 + 4.4 * f * u - 4 * f * f, z + sin(a2) * 2 * f * u, s, s, s, ["#ffd84d", "#ffffff", "#ff8ee6", "#5dc8ff"][i % 4], a2, a2, 0, 1); } k.glow(6.4, 2.2, z, 5 * (1 - f * 0.5), "#ffd84d", 0.9 * (1 - f)); }
        for (const [i, [px, pz, s]] of this.floes.entries()) { const y = 0.02 + sin(t * 1.1 + i * 2) * 0.06; k.r(px, y + 0.16, pz, 1.2 * s, 0.34, s, "#e3f3ff", i * 1.3 + sin(t * 0.3 + i) * 0.1); }
        // Aurora Peaks
        for (let i = 0; i < 15; i++) { const u = i / 14; k.glow(-8 + u * 16, 8.1 + sin(u * 7 + t * 0.5) * 0.9, -13.6, 4.6 + sin(u * 11 - t * 0.8) * 1.3, i % 5 > 2 ? "#7a5cff" : "#23e8a0", 0.32 + 0.16 * sin(u * 9 + t * 0.9)); }
      },
    },

    /* ---------- Plane Duels: shoot down the King, become the King ---------- */
    "plane-duels": {
      ground: "#174f8c",
      build(k) {
        k.b(0, 0, -7, 18.2, 0.14, 14.2, "#1a78cc", 3);
        const isle = (x, z, w, d, h) => { k.b(x, 0, z, w + 0.9, 0.28, d + 0.9, "#e2c98f"); k.b(x, 0.2, z, w, h, d, "#8b7a63"); k.b(x, 0.2 + h, z, w + 0.2, 0.34, d + 0.2, "#4fae49"); };
        // the airfield
        isle(-3.1, -4.1, 10, 5.8, 0.5);
        const y = 1.04;
        k.b(-3.1, y, -2.7, 9.8, 0.05, 2.1, "#2d3044"); for (let i = 0; i < 6; i++) k.b(-7.2 + i * 1.64, y + 0.04, -2.7, 0.9, 0.03, 0.16, "#ffffff");
        for (let i = 0; i < 9; i++) for (const d of [-1.2, 1.2]) k.b(-7.7 + i * 1.15, y, -2.7 + d, 0.14, 0.16, 0.14, i % 2 ? "#ffd98a" : "#8fe3ff", 1);
        for (let i = 0; i < 5; i++) k.b(-2.6, y + i * 0.42, -5.9, [3.7, 3.6, 3.2, 2.4, 1.3][i], 0.43, 1.9, i % 2 ? "#97a0b8" : "#858ea8");
        k.b(-2.6, y, -4.93, 2.7, 1.5, 0.08, "#ffd28a", 1); for (const x of [-3.1, -2.1]) k.b(x, y, -4.88, 0.1, 1.5, 0.06, "#4a5068");
        k.b(-6.6, y, -5.7, 1.1, 3.4, 1.1, "#e9edf7"); k.b(-6.6, y + 1.9, -5.7, 1.16, 0.3, 1.16, "#ff5d5d"); k.b(-6.6, y + 3.4, -5.7, 1.9, 0.22, 1.9, "#c3c9d8"); k.b(-6.6, y + 3.62, -5.7, 1.6, 0.8, 1.6, "#8fe3ff", 1); k.b(-6.6, y + 4.42, -5.7, 2, 0.24, 2, "#e9edf7"); k.b(-6.6, y + 4.66, -5.7, 0.1, 1, 0.1, "#c3c9d8");
        jet(k, 0.5, y + 0.55, -5.2, -2.2, 0, 0, { body: "#c3c9d8", wing: "#a9b1c6", trim: "#8f98ae", fire: "#ffffff" }, 0, 0.8); for (const [x, z] of [[0.1, -5.6], [0.9, -5], [0.3, -4.8]]) k.b(x, y, z, 0.18, 0.4, 0.18, "#1c1a2b");
        k.man(-0.9, y, -4.3, -0.5, CREW[1], { al: -2.8, ar: -0.3, s: 0.62 });
        // islands
        isle(5.6, -11.2, 5, 3.4, 1.2); for (const [x, z, s] of [[4.3, -11.7, 0.6], [6, -11.1, 0.75], [7.3, -11.9, 0.55]]) tree(k.at(x, 1.72, z), 0, 0, s);
        isle(-5.6, -12, 3, 1.8, 0.8); tree(k.at(-5.4, 1.32, -12), 0, 0, 0.7);
        for (let i = 0; i < 9; i++) k.r(3.2 + rnd() * 5, 0.25, -8.4 + rnd() * 1.6, 0.5 + rnd() * 0.6, 0.6 + rnd() * 0.5, 0.5 + rnd() * 0.5, pick(["#8f98ae", "#7a839b"]), rnd() * 3);
        // the red border, with the storm outside it
        for (const z of [-0.3, -13.7]) k.b(0, 0.16, z, 17.6, 0.1, 0.1, "#ff3547", 1);
        for (const x of [-8.75, 8.75]) k.b(x, 0.16, -7, 0.1, 0.1, 13.4, "#ff3547", 1);
        for (const [x, y2, w] of [[5.4, 5.6, 5.4], [7.2, 6.2, 3.2], [3.8, 6.2, 3.8], [5.6, 6.8, 3]]) k.b(x, y2, -16.4, w, 0.95, 2.2, "#4b4f74");
        this.crates = [[3.4, -2.2, "#39d5ff"], [6.6, -3.4, "#ff5d5d"], [4.9, -5.6, "#ffb02e"], [7.6, -6.2, "#a06bff"]];
      },
      live(k, t) {
        const H = 8, lag = 1.15, w = (PI * 2 + lag) / H, n = Math.floor(t / H), u = t - n * H, smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
        const A = { body: "#dfe5f2", wing: "#b4bdd4", trim: "#3f74ff", fire: "#6f9bff" }, B = { body: "#ff5a4a", wing: "#d63a35", trim: "#ffd84d", fire: "#ffa02e" };
        const loop = (a) => [1.6 + 6 * cos(a), 6.3 + 0.8 * sin(a * 2 + 0.6), -7.3 + 4.2 * sin(a)], lead = (v) => w * v + 1.36;
        const king = (v) => loop(lead(v)), hunter = (v) => mix([1 - clamp(v / 1.9) ** 2 * 8, 1.6 + clamp((v - 1) / 1.4) ** 2 * 3, -2.7], loop(lead(v) - lag), smooth((v - 1.2) / 1.7));
        const fly = (at, v, c, burn, s = 1) => {
          const p = at(v), a = at(v - 0.04), b = at(v + 0.04), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ry = Math.atan2(-d[2], d[0]), in2 = (1.6 - p[0]) * sin(ry) + (-7.3 - p[2]) * cos(ry);
          jet(k, ...p, ry, clamp(in2 / 3, -0.75, 0.75) * clamp((p[1] - 1.6) / 2), Math.atan2(d[1], hypot(d[0], d[2])), c, burn, s);
          for (let i = 2; i < 16; i++) { const q = at(v - i * 0.055), g = 0.24 * (1 - i / 17); if (v - i * 0.055 > 0.6) for (const e of [-1, 1]) k.r(q[0] + sin(ry) * e * 0.5, q[1], q[2] + cos(ry) * e * 0.5, g, g, g, "#c9d6ff", i, i); }
          return p;
        };
        const [top, low] = n % 2 ? [B, A] : [A, B], hit = 5.7, burn = 1 + 0.25 * sin(t * 40);
        const h = fly(hunter, u, low, u < 0.2 ? 0 : burn);
        if (u < hit) { const p = fly(king, u, top, burn); crown(k, p[0], p[1] + 1.15 + sin(t * 4) * 0.08, p[2], 1.05, t * 1.4); }
        else {
          const e = u - hit, p0 = king(hit), v0 = king(hit + 0.1).map((q, i) => (q - p0[i]) * 4.5), p = [p0[0] + v0[0] * e, p0[1] + 1.2 * e - 3.4 * e * e, p0[2] + v0[2] * e];
          if (p[1] > 0.2) { jet(k, ...p, e * 4, e * 6, -0.7, top, 0); for (let i = 1; i < 12; i++) { const s = e - i * 0.07, g = 0.35 + i * 0.05; if (s > 0) k.r(p0[0] + v0[0] * s, p0[1] + 1.2 * s - 3.4 * s * s, p0[2] + v0[2] * s, g, g, g, i < 4 ? "#ff8a2e" : "#4a4c6b", i, i, 0, i < 4 ? 1 : 0); } }
          else { const s = clamp(e - 1.55); if (s < 1) for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.5 + ((i * 7) % 5) / 6, g = 0.4 * (1 - s); k.r(p0[0] + v0[0] * 1.55 + cos(a) * 2 * s * r, 0.3 + 6 * s * r - 6 * s * s, p0[2] + v0[2] * 1.55 + sin(a) * 2 * s * r, g, g, g, i % 3 ? "#ffffff" : "#8fdcff", a, a, 0, 1); } }
          const b = clamp(e / 0.8); if (b < 1) { for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.5 + ((i * 7) % 5) / 6, g = 0.7 * (1 - b) * (0.6 + (i % 3) * 0.3); k.r(p0[0] + cos(a) * 2.6 * b * r, p0[1] + sin(a * 1.7) * 2.4 * b * r, p0[2] + sin(a) * 2.6 * b * r, g, g, g, i % 3 ? "#ffb02e" : i % 2 ? "#fff1b8" : "#ff5d3c", a, a, a, 1); } k.glow(...p0, 9 * (1 - b * 0.5), "#ff9a3c", 1.5 * (1 - b)); }
          const f = smooth(e / 1.9), c = mix([p0[0], p0[1] + 1.15, p0[2]], [h[0], h[1] + 1.15, h[2]], f); crown(k, c[0], c[1] + 2.4 * f * (1 - f), c[2], 1.05 + 0.5 * f * (1 - f) * 4 * 0.4, t * 1.4 + f * 6);
        }
        // a lock-on rocket, and tracers while it gets there
        if (u > 3.9 && u < hit) { const f = (u - 3.9) / (hit - 3.9), at = (g) => loop(lead(3.9 + g * (hit - 3.9)) - lag * (1 - g) * 0.86), p = at(f), q = at(f + 0.03); k.rod(p, q.map((v, i) => v + (v - p[i]) * 1.2), 0.24, "#ffffff"); k.glow(...p, 2.4, "#ff7a2e", 1.1); for (let i = 1; i < 12; i++) if (f - i * 0.03 > 0) { const g = 0.16 + i * 0.022; k.r(...at(f - i * 0.03), g, g, g, i < 3 ? "#ffb02e" : "#8790ad", i, i, 0, i < 3 ? 1 : 0); } }
        if (u > 3.1 && u < 5.4 && (u * 2.2) % 1 < 0.6) for (let i = 0; i < 4; i++) { const f = (t * 1.5 + i / 4) % 1, a = lead(u) - lag * (1 - f * 0.9), p = loop(a), q = loop(a + 0.05); k.rod(p, q, 0.09, "#ffe98a", 1); }
        // crates: get there before they sink
        this.crates.forEach(([x, z, c], i) => {
          const f = (t * 0.13 + i * 0.27) % 1, up = clamp(f * 14) * (1 - clamp((f - 0.72) / 0.22)), b = 0.1 + sin(t * 2 + i) * 0.05; if (up < 0.04) return;
          k.b(x, b, z, 1.05, 0.95 * up, 1.05, "#c98a4b"); k.b(x, b + 0.34 * up, z, 1.1, 0.28 * up, 1.1, c, 1); if (up > 0.5) { k.b(x, b + 0.95 * up, z, 0.5, 0.08, 0.5, c, 1); k.glow(x, 1, z, 2.6, c, 0.55 * up); }
        });
        const zap = (t * 0.31) % 1 < 0.05 || ((t * 0.31) % 1 > 0.08 && (t * 0.31) % 1 < 0.1);
        for (let i = 0; i < 22; i++) k.b(3 + ((i * 7) % 22) * 0.23, 5.4 - ((t * 7 + i * 1.37) % 5.4), -15.6 - (i % 4) * 0.5, 0.05, 0.6, 0.05, "#7f9cff", 1);
        if (zap) { let x = 8.6, y = 5.7; for (let i = 0; i < 4; i++) { const nx = 8.4 + ((i * 37) % 5 - 2) * 0.3, ny = y - 1.4; k.rod([x, y, -16], [nx, ny, -16], 0.15, "#eef3ff", 1); x = nx; y = ny; } k.glow(6.4, 6, -15.2, 11, "#aebcff", 1); }
        const on = (t * 1.2) % 1 < 0.5; k.b(-6.6, 6.65, -5.7, 0.26, 0.26, 0.26, on ? "#ff3b3b" : "#5a1f2b", on ? 1 : 0); if (on) k.glow(-6.6, 6.8, -5.7, 2.2, "#ff4040", 0.9);
      },
    },

    /* ---------- Tiny Fishing ---------- */
    "tiny-fishing": {
      ground: "#e6c47c",
      build(k) {
        k.b(0.4, 0, -7.2, 16.4, 0.14, 12.6, "#2aa7f2", 3);
        for (let i = 0; i < 26; i++) { const e = i % 2, x = e ? -8.4 + rnd() * 0.8 : -8.8 + rnd() * 17.6, z = e ? -13.4 + rnd() * 13 : -13.6 + rnd() * 0.5; k.r(x, 0.3, z, 0.7 + rnd(), 0.5 + rnd() * 0.7, 0.7 + rnd() * 0.7, pick(["#8f98ae", "#a6aec2", "#7a839b"]), rnd() * 3); }
        // jetty
        for (let i = 0; i < 9; i++) k.b(-5.4, 0.6, -1 - i * 0.66, 2.1, 0.14, 0.58, i % 2 ? "#a8764a" : "#b98555");
        for (const x of [-6.3, -4.5]) for (const z of [-2, -6]) k.b(x, 0, z, 0.24, 1.2, 0.24, "#7a4f33");
        k.b(-5.1, 0.74, -2.2, 0.8, 0.6, 0.8, "#e8504a");
        lamp(k, -6.3, -6);
        // lighthouse
        for (let i = 0; i < 6; i++) k.b(6.4, 0.5 + i * 1.1, -11.4, 2.5 - i * 0.22, 1.12, 2.5 - i * 0.22, i % 2 ? "#ff5d5d" : "#ffffff");
        k.b(6.4, 7.1, -11.4, 1.9, 0.2, 1.9, "#3a3654");
        k.b(6.4, 7.3, -11.4, 1, 0.95, 1, "#fff0b8", 1);
        k.b(6.4, 8.25, -11.4, 1.6, 0.4, 1.6, "#ff5d5d");
        k.b(6.4, 0, -11.4, 3.6, 0.6, 3.4, "#8f98ae");
        k.glow(6.4, 7.8, -11.2, 5, "#ffe9a8", 0.9);
        k.b(-7.6, 0, -9.6, 1.4, 1, 1.3, "#8f98ae");
      },
      live(k, t) {
        const bob = sin(t * 1.3) * 0.12, roll = sin(t * 1.1) * 0.05, x = 1.6, z = -5.6;
        // something very big underneath
        const a = t * 0.42, sx = x + cos(a) * 3.1, sz = z - 0.6 + sin(a) * 2.6, h = -a - PI / 2;
        const W = (d, w, l, o = 0) => k.r(sx + cos(-h) * d, 0.15, sz + sin(-h) * d, l, 0.03, w, "#0d5fa6", h + o);
        for (let i = 0; i < 13; i++) { const d = 3 - i * 0.5; W(d, 2.3 * Math.sqrt(Math.max(0.02, 1 - ((d + 0.2) / 3.4) ** 2)) * (d < -1 ? 1 + (d + 1) * 0.24 : 1), 0.52, d < -1 ? sin(t * 3) * 0.1 * -d : 0); } W(-3.7, 2.3, 0.55, sin(t * 3) * 0.4); W(-3.3, 1.1, 0.5, sin(t * 3) * 0.3); W(0.6, 3.2, 0.7);
        const b = (px, py, pz, w, hh, d, c) => k.r(x + px, 0.35 + bob + py + hh / 2, z + pz, w, hh, d, c, 0, 0, roll);
        b(0, 0, 0, 4, 0.5, 1.9, "#8a5632"); b(0, 0.5, 0.9, 4.3, 0.24, 0.24, "#b9774a"); b(0, 0.5, -0.9, 4.3, 0.24, 0.24, "#b9774a");
        b(2.2, 0.1, 0, 0.6, 0.7, 1.3, "#9c643b"); b(2.6, 0.35, 0, 0.5, 0.6, 0.7, "#b9774a"); b(-2.1, 0.1, 0, 0.3, 0.7, 1.9, "#9c643b"); b(-0.9, 0.5, 0, 0.6, 0.16, 1.7, "#b9774a");
        k.man(x - 0.6, 0.45 + bob, z, PI / 2 - 0.2, NOOB, { al: -1.25, ar: -1.25, ll: -1.4, lr: -1.4, hat: "#e8504a" });
        const tug = sin(t * 5) > 0.7 ? 0.35 : 0, tip = [x + 3.7, 3.3 + bob - tug, z + 0.9];
        k.rod([x + 0.3, 1.6 + bob, z + 0.1], tip, 0.09, "#e2c79a");
        const f = [x + 4.6, 0.25 + sin(t * 2) * 0.08 - tug * 0.4, z + 1.7];
        k.rod(tip, f, 0.03, "#ffffff", 1);
        k.b(f[0], f[1], f[2], 0.32, 0.32, 0.32, "#ff3b3b");
        for (let i = 0; i < 2; i++) {
          const c = (t * 0.32 + i * 0.5) % 1;
          if (c < 0.3) { const u = c / 0.3, fx = -2.4 + i * 1.2, fz = -9.6 + i * 6.2; k.r(fx + u * 2.4, 0.2 + 7 * u * (1 - u), fz, 0.9, 0.5, 0.26, i ? "#f2c94c" : "#ff8a3d", 0, 0, 1.1 - u * 2.2); k.r(fx + u * 2.4 - 0.5 * cos(1.1 - u * 2.2), 0.2 + 7 * u * (1 - u) - 0.5 * sin(1.1 - u * 2.2), fz, 0.3, 0.6, 0.14, i ? "#f2c94c" : "#ff8a3d", 0, 0, 1.1 - u * 2.2); }
        }
      },
    },

    /* ---------- Anime Duels: a neon rooftop fight ---------- */
    "anime-duels": {
      ground: "#241a45",
      build(k) {
        for (let i = -8; i <= 8; i += 2) k.b(i, 0, -7, 0.06, 0.03, 14, "#8a4bff", 1);
        for (let i = -13; i < 0; i += 2) k.b(0, 0, i, 18, 0.03, 0.06, "#8a4bff", 1);
        const neon = ["#ff4fd8", "#39d5ff", "#a06bff", "#ffd84d"];
        for (const [x, z, w, h, d] of [[-7.2, -12, 3, 8.4, 3], [-3.8, -12.4, 3, 6.4, 2.6], [-0.4, -12.6, 3, 9.6, 2.4], [3.2, -12.2, 3.2, 7.4, 2.8], [7, -12, 3, 10.4, 3], [7.4, -7.6, 2.6, 5.6, 2.8], [-7.6, -8, 2.4, 4.6, 2.6]]) {
          k.b(x, 0, z, w, h, d, "#2b2154");
          const c = pick(neon);
          k.b(x, h, z, w + 0.16, 0.16, d + 0.16, c, 1);
          k.b(x - w / 2 - 0.02, 0, z + d / 2 + 0.02, 0.1, h, 0.1, c, 1);
          for (let y = 0.9; y < h - 0.6; y += 0.85) for (let i = 0; i < 4; i++) {
            if (rnd() < 0.55) k.b(x - w / 2 + 0.5 + i * ((w - 0.8) / 3.2), y, z + d / 2 + 0.03, 0.36, 0.4, 0.06, pick(["#ffd98a", "#ffd98a", "#8fe3ff", "#ff8ee6"]), 1);
            if (rnd() < 0.4 && i < 3) k.b(x - w / 2 - 0.03, y, z - d / 2 + 0.6 + i * 0.8, 0.06, 0.4, 0.36, "#ffd98a", 1);
          }
        }
        // gate
        for (const x of [-3, 3]) { k.b(x, 0, -7.6, 0.55, 5, 0.55, "#e2433a"); k.b(x, 0, -7.6, 0.9, 0.5, 0.9, "#1c1430"); }
        k.b(0, 4, -7.6, 7, 0.4, 0.4, "#e2433a");
        k.b(0, 5, -7.6, 8.6, 0.55, 0.8, "#e2433a");
        k.b(0, 5.5, -7.6, 9.2, 0.22, 1, "#1c1430");
        k.b(-7.9, 0, -2.4, 0.2, 3, 0.2, "#1c1430");
        k.b(-7.9, 1.6, -2.3, 0.9, 2.2, 0.2, "#ff4fd8", 1);
        k.glow(-7.9, 2.6, -2, 3.4, "#ff4fd8", 0.7);
        k.b(7.6, 0, -2, 1.4, 0.8, 1.2, "#3a2f66");
      },
      live(k, t) {
        const T = 2.6, c = (t % T) / T, near = Math.pow(abs(sin(c * PI)), 0.6), gap = 0.95 + (1 - near) * 3.6, y = 0.6 + near * 1.9 + sin(t * 3) * 0.05, z = -3.6;
        const boom = clamp(1 - abs(c - 0.5) * 6);
        const A = { head: "#f0b98d", arms: "#2f6bff", torso: "#1d2a6b", legs: "#141a3d", hair: "#f7f7ff" };
        const B = { head: "#f0b98d", arms: "#e2433a", torso: "#7a1f2b", legs: "#25151c", hair: "#1c1430" };
        k.man(-gap, y, z, PI / 2, A, { al: -1.6, ar: 0.7, ll: 0.6, lr: -0.9, lean: 0.35 });
        k.man(gap, y, z, -PI / 2, B, { al: -1.6, ar: 0.7, ll: -0.9, lr: 0.6, lean: 0.35 });
        for (let i = 1; i < 6; i++) {
          const s = (1 - near) * 0.5 * (1 - i / 6) + 0.1;
          k.b(-gap - i * 0.55, y + 0.9 + sin(i * 2) * 0.4, z, 0.6, s, s, "#39d5ff", 1);
          k.b(gap + i * 0.55, y + 0.9 + cos(i * 2) * 0.4, z, 0.6, s, s, "#ff4f5e", 1);
        }
        k.glow(-gap, y + 1.2, z + 0.4, 4.2, "#39a5ff", 0.8);
        k.glow(gap, y + 1.2, z + 0.4, 4.2, "#ff4f5e", 0.8);
        if (boom > 0.02) {
          for (let i = 0; i < 4; i++) k.r(0, y + 1.3, z, 5.2 * boom, 0.16, 0.16, "#ffffff", 0, 0, (i * PI) / 4 + t);
          k.r(0, y + 1.3, z, 1.1 * boom, 1.1 * boom, 1.1 * boom, "#fff6c9", t * 5, t * 3, 0, 1);
          k.glow(0, y + 1.3, z + 0.5, 11 * boom, "#ffe0ff", 1.3 * boom);
        }
      },
    },

    /* ---------- End of the road: everybody under the moon ---------- */
    end: {
      ground: "#5a3df0",
      build(k) {
        k.b(0, 0, -9, 15, 0.7, 8.4, "#6a4dff");
        k.b(0, 0.7, -9.8, 11.4, 0.7, 5.8, "#7a60ff");
        for (let gx = -9; gx <= 9; gx++) for (let gy = -9; gy <= 9; gy++) {
          const x = gx * 0.5, y = gy * 0.5;
          if (hypot(x, y) < 4.4 && hypot(x - 1.75, y - 0.7) > 3.65) k.face(x, 5.5 + y, -10, 0.47, 0.47, 0.8, (gx + gy) % 2 ? "#d6caff" : "#c6b6ff", 1);
        }
        for (const [x, y, s] of [[2.2, 1.2, 0.62], [2.2, 1.8, 0.4], [2.2, 0.6, 0.4], [1.6, 1.2, 0.4], [2.8, 1.2, 0.4], [2.2, 2.25, 0.22], [2.2, 0.15, 0.22], [1.15, 1.2, 0.22], [3.25, 1.2, 0.22]]) k.face(x, 5.5 + y, -10, s, s, 0.6, "#ffffff", 1);
        k.glow(-1, 5.6, -9.5, 15, "#9b7bff", 0.75);
        for (const [x, z, s] of [[-8, -12.4, 1], [8, -12.4, 1.1], [8.2, -3, 0.75]]) tree(k, x, z, s);
        this.crowd = [[-6, -2.4], [-4.2, -3.4], [-2.6, -1.9], [-0.8, -3], [1, -1.7], [2.6, -3.2], [4.4, -2], [6, -3.4], [-5, -5.6, 0.7], [-2, -5.6, 0.7], [0.8, -5.7, 0.7], [3.6, -5.6, 0.7]];
        const p = (h, a, t2, l) => ({ head: h, arms: a, torso: t2, legs: l });
        this.fits = [...CREW, p("#f7cf3a", "#ff6b6b", "#ff6b6b", "#2e3350"), p("#c68a5e", "#f2c94c", "#f2c94c", "#25233d"), p("#f0b98d", "#e45cff", "#e45cff", "#3b2f66")];
      },
      live(k, t) {
        this.crowd.forEach(([x, z, y = 0], i) => {
          const h = abs(sin(t * 3 + i * 1.7)) * 0.55, up = i % 3 ? -2.7 : -0.4;
          k.man(x, y + h, z, -0.6 + (i % 3) * 0.15, this.fits[i % this.fits.length], { al: up, ar: -2.7, ll: h * 0.4, lr: -h * 0.4 });
        });
      },
    },

    /* ---------- Any game without its own scene yet ---------- */
    plain: {
      ground: "#5a4fa0",
      build(k) {
        for (let i = 0; i < 9; i++) k.r(-6 + rnd() * 12, 0.8, -12 + rnd() * 9, 1.6, 1.6, 1.6, pick(["#f2c94c", "#6d8bff", "#2fd4c0", "#ff6b6b"]), rnd() * 3);
        lamp(k, -8, -2);
      },
      live(k, t) { k.man(0, 0, -4, -0.4, NOOB, { al: -2.6 - 0.3 * sin(t * 6), ar: 0 }); },
    },
  };
  return scenes;
})();
