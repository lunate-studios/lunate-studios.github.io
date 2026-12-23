/* The block-built scenes beside the road. Everything is made of boxes.
   Each scene sits on an 18 x 14 plot: x from -9 to 9, z from -14 (back) to 0 (the road), y 0 is the ground.
   build(k) runs once. live(k, t) runs every frame and draws the moving parts. A third number, slow, is a clock for things that drift. */
window.RoadScenes = (() => {
  "use strict";
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[(rnd() * a.length) | 0];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const { sin, cos, PI, abs, hypot } = Math;

  const NOOB = { head: "#f7cf3a", arms: "#f7cf3a", torso: "#2b6be4", legs: "#54b53f" };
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
  // A round slab: strips across the middle, each turned a little further. Their tops differ by a hair, or they would flicker.
  // The highest has to be drawn first, so the others skip what it covers: that's the last one while building, and the first one in live (hair < 0).
  const disc = (k, x, y, z, r, h, c, m, n = 6, hair = 0.003) => { for (let i = 0; i < n; i++) k.r(x, y + h / 2 + i * hair, z, 2 * r * Math.tan(PI / n / 2), h, 2 * r, c, (i * PI) / n, 0, 0, m); };
  // A heart that stands on y. s is the size of one of its five steps.
  const heart = (k, x, y, z, s, d, c) => { for (const [a, b, w] of [[-1.5, 3, 2], [1.5, 3, 2], [0, 2, 5], [0, 1, 3], [0, 0, 1]]) k.b(x + a * s, y + b * s, z, w * s, s * 1.02, d, c); };

  // What gets drawn in the cup, back row first, and in which drink.
  const LATTE = [
    { drink: "#a86029", rows: ["..##...##..", ".####.####.", "###########", "###########", ".#########.", "..#######..", "...#####...", "....###....", ".....#....."] },
    { drink: "#6fa035", rows: ["..#.....#..", "..##...##..", ".###...###.", ".#########.", "###########", "##.#####.##", "##.#####.##", "#####.#####", ".###.#.###.", "..#######.."] },
    { drink: "#7d59d6", rows: ["...##......", "..##....#..", ".###...###.", ".##.....#..", "###........", "###........", "####.....#.", ".#########.", "..#######..", "....###...."] },
  ];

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

    /* ---------- Design a Drink: a cafe, and a cup large enough to draw in ---------- */
    "design-a-drink": {
      ground: "#c9935f",
      build(k) {
        const PINK = "#f4a3b9", ROSE = "#e76f90", CREAM = "#fff3e2", MINT = "#7fcb9c", WOOD = "#b97f50", BROWN = "#5b3524";
        for (let i = 1; i < 12; i++) k.b(0, 0, -i * 1.2, 18.3, 0.02, 0.07, "#96683f");
        // the cafe
        k.b(-0.3, 0, -11.1, 14.6, 4.5, 5.2, PINK);
        k.b(-0.3, 0, -11.1, 14.8, 0.5, 5.36, ROSE);
        k.b(-0.3, 4.5, -11.1, 15.2, 0.42, 5.8, CREAM);
        k.b(-0.3, 4.92, -11.1, 14.5, 0.03, 5.1, "#a88fb8");
        k.b(-7.66, 1.4, -11, 0.14, 2, 2.6, CREAM);
        k.b(-7.72, 1.56, -11, 0.14, 1.68, 2.2, "#ffd98a", 1);
        k.b(-0.6, 0, -8.42, 1.9, 3.2, 0.16, CREAM);
        k.b(-0.6, 0, -8.34, 1.5, 2.95, 0.16, MINT);
        k.b(-0.6, 1.5, -8.26, 0.9, 1.1, 0.12, "#ffd98a", 1);
        for (const x of [2.6, 5.4]) {
          k.b(x, 1.5, -8.42, 2.3, 2.3, 0.16, CREAM);
          k.b(x, 1.66, -8.34, 1.94, 1.98, 0.14, "#ffd08a", 1);
          k.b(x, 1.66, -8.26, 0.12, 1.98, 0.1, CREAM);
        }
        // the counter, with an espresso machine and today's cups
        k.b(-4.6, 1.2, -8.42, 5, 2.2, 0.16, CREAM);
        k.b(-4.6, 1.35, -8.34, 4.6, 1.9, 0.14, "#ffcf8f", 1);
        k.b(-4.6, 0, -6.95, 5.4, 1.2, 0.9, ROSE);
        k.b(-4.6, 1.2, -6.95, 5.8, 0.14, 1.2, "#e3b888");
        for (const x of [-6.4, -4.6, -2.8]) heart(k, x, 0.38, -6.5, 0.11, 0.08, CREAM);
        k.b(-6.4, 1.34, -7, 1.3, 0.95, 0.8, "#ff9dba");
        k.b(-6.4, 2.29, -7, 1.4, 0.12, 0.9, "#d5dae6", 2);
        k.b(-6.4, 1.72, -6.5, 0.18, 0.14, 0.5, "#4a2c20");
        for (const [x, c] of [[-3.3, "#ff93b8"], [-2.8, MINT], [-2.3, "#ff93b8"]]) { k.b(x, 1.34, -6.8, 0.32, 0.42, 0.32, "#ffffff"); k.b(x, 1.42, -6.8, 0.35, 0.18, 0.35, c); }
        for (let i = 0; i < 10; i++) {
          const x = -4.6 + (i - 4.5) * 0.62, c = i % 2 ? CREAM : MINT;
          k.r(x, 3.86, -7.76, 0.62, 0.1, 1.66, c, 0, 0.42);
          k.b(x, 3.12, -7.02, 0.62, 0.42, 0.1, c);
        }
        // the sign on the roof
        k.b(-4.6, 4.92, -8.7, 5.4, 2.3, 0.3, ROSE);
        k.b(-4.6, 5.2, -8.52, 4.7, 1.74, 0.1, CREAM);
        k.b(-4.7, 5.5, -8.44, 1, 0.72, 0.08, BROWN); k.b(-4.7, 5.34, -8.44, 1.6, 0.12, 0.08, BROWN);
        k.b(-4.04, 5.62, -8.44, 0.4, 0.46, 0.08, BROWN); k.b(-4.08, 5.75, -8.42, 0.2, 0.2, 0.08, CREAM);
        for (const [x, y] of [[-4.95, 6.34], [-4.7, 6.44], [-4.45, 6.34]]) k.b(x, y, -8.44, 0.11, 0.3, 0.08, BROWN);
        heart(k, -6.1, 5.6, -8.46, 0.18, 0.08, "#e23d74"); heart(k, -3.1, 5.6, -8.46, 0.18, 0.08, "#e23d74");
        this.bulbs = Array.from({ length: 24 }, (_, i) => (i < 9 ? [i * 0.65, 2.12] : i < 12 ? [5.2, 2.12 - (i - 8) * 0.51] : i < 21 ? [5.2 - (i - 12) * 0.65, 0.08] : [0, 0.08 + (i - 20) * 0.51]));
        for (const [x, y] of this.bulbs) k.b(x - 7.2, y + 4.96, -8.5, 0.18, 0.18, 0.14, "#ffe6b0", 1);
        // a patio up there as well
        for (const x of [0.4, 2.4, 4.4, 6.4]) k.b(x, 4.92, -8.5, 0.12, 0.8, 0.12, CREAM);
        k.b(3.4, 5.72, -8.5, 6.1, 0.12, 0.16, CREAM);
        k.b(3.4, 4.93, -11, 6.2, 0.06, 4.8, WOOD);
        k.b(4.4, 4.92, -11, 0.16, 2.6, 0.16, CREAM); k.b(4.4, 5.75, -11, 1.4, 0.11, 1.4, CREAM);
        for (const x of [3.2, 5.6]) k.b(x, 4.92, -11, 0.6, 0.5, 0.6, "#ff93b8");
        k.b(1, 4.92, -9.4, 0.7, 0.6, 0.7, CREAM); bush(k.at(1, 5.5, -9.4), 0, 0, 0.7);
        for (let i = 0; i < 4; i++) k.r(4.4, 7.4 + i * 0.24, -11, 3.6 - i * 0.95, 0.26, 3.6 - i * 0.95, i % 2 ? CREAM : MINT, 0.78);
        // the cup, on its saucer, turned to whoever passes by
        const F = k.at(2.5, 0, -4.25, -0.62), lean = 0.27, wall = (y, r, h, th, c) => { for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; F.r(sin(a) * r, y + h / 2, cos(a) * r, (r + th / 2 + (h / 2) * sin(lean)) * 0.536, h, th, c, a, lean); } };
        disc(F, 0, 0, 0, 3.6, 0.11, "#ffffff"); disc(F, 0, 0.11, 0, 2.7, 0.11, "#eadcf0");
        wall(0.24, 2.19, 0.78, 0.28, "#ffffff"); wall(0.95, 2.6, 2.12, 0.28, "#ffffff"); wall(0.95, 2.56, 1.15, 0.28, "#ff93b8");
        disc(F, 0, 0.7, 0, 2.1, 0.1, "#6b3f22");
        heart(F.at(0, 1.5, 2.73, 0, lean), 0, -0.42, 0, 0.2, 0.1, "#ffffff");
        F.b(-3.35, 2.15, 0, 1.1, 0.4, 0.44, "#ffffff"); F.b(-3.75, 1.1, 0, 0.42, 1.2, 0.44, "#ffffff"); F.b(-3.2, 0.85, 0, 1.3, 0.4, 0.44, "#ffffff");
        F.b(0, 0, -3.75, 1.8, 1.6, 1.1, WOOD);
        // a straw with a bend in it
        const straw = (a, b, n) => { for (let i = 0; i < n; i++) F.rod(a.map((v, j) => v + ((b[j] - v) * i) / n), a.map((v, j) => v + ((b[j] - v) * (i + 1)) / n), 0.17, i % 2 ? "#ffffff" : "#ff5d8a"); };
        straw([1.9, 1.7, 0.5], [2.95, 4, 0.8], 6); straw([2.95, 4, 0.8], [3.98, 1.98, 1.25], 5);
        // a table outside, and the delivery scooter
        k.b(-5.4, 0, -3.2, 0.24, 1.1, 0.24, CREAM); disc(k, -5.4, 1.1, -3.2, 1, 0.11, "#e3b888");
        for (const [x, z] of [[-7, -3.4], [-3.8, -3.1]]) { k.b(x, 0, z, 0.2, 0.7, 0.2, CREAM); disc(k, x, 0.7, z, 0.5, 0.11, "#ff93b8", 0, 4); }
        for (const x of [-5.7, -5.1]) { k.b(x, 1.22, -3.2, 0.3, 0.36, 0.3, "#ffffff"); k.b(x, 1.28, -3.2, 0.33, 0.16, 0.33, MINT); }
        const S = k.at(-2.8, 0, -1.4, 0.25);
        for (const x of [-0.95, 0.9]) S.r(x, 0.32, 0, 0.64, 0.64, 0.2, "#1c1a2b");
        S.b(0, 0.36, 0, 1.4, 0.14, 0.5, "#ff6f9a"); S.b(0.7, 0.42, 0, 1, 0.62, 0.52, "#ff6f9a"); S.b(0.45, 1.04, 0, 0.8, 0.14, 0.44, BROWN);
        S.r(-0.72, 0.92, 0, 0.16, 1.15, 0.56, "#ff6f9a", 0, 0, -0.18); S.b(-0.64, 1.46, 0, 0.12, 0.12, 0.96, "#3a3654"); S.b(-0.8, 1.16, 0, 0.14, 0.24, 0.28, "#fffbe0", 1);
        S.b(1, 1.18, 0, 0.8, 0.72, 0.76, MINT); heart(S, 1, 1.32, 0.4, 0.09, 0.05, "#ffffff");
        k.b(8, 0, -9.6, 1, 0.7, 1, CREAM); tree(k.at(8, 0.4, -9.6), 0, 0, 0.72);
        lamp(k, -8.6, -12.9);
        // where the milk goes: one stroke after another, front row first, to and fro
        this.art = LATTE.map(({ rows }) => {
          const list = []; let at = 0, X, Z;
          rows.map((r, i) => [...r.matchAll(/#+/g)].map((m) => [m.index, m.index + m[0].length, i])).reverse().forEach((runs, n) => {
            for (const [p, q, i] of n % 2 ? runs.map(([p, q, i]) => [q, p, i]).reverse() : runs) {
              const a = (p - 5.5) * 0.37, b = (q - 5.5) * 0.37, z = (i - (rows.length - 1) / 2) * 0.41 - 0.2;
              if (list.length) at += hypot(a - X, z - Z);
              list.push({ a, b, z, at, len: abs(b - a) }); at += abs(b - a); X = b; Z = z;
            }
          });
          return { list, total: at };
        });
      },
      live(k, t) {
        // pour, draw, serve, drink up
        const T = 11.5, turn = (t + 4.2) / T, n = Math.floor(turn), c = (turn - n) * T, { list, total } = this.art[n % 3], ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
        const F = k.at(2.5, 0, -4.25, -0.62), low = 1 - ease(c / 1.7) + ease((c - 9) / 2.2), y = 2.84 - low * 2.2, s = 1 - low * 0.23;
        const D = LATTE[n % 3].drink, MILK = "#fff6e6", STEEL = "#a3adc4", way = clamp((c - 2.1) / 5.2) * total, drawing = c > 2.1 && c < 7.3;
        const over = ease((c - 1.6) / 0.5);
        let px = 0.1 + (list[0].a - 0.1) * over, pz = -0.4 + (list[0].z + 0.4) * over, on = false;   // where the milk lands
        let end = 0;
        if (c > 2.1) for (const { a, b, z, at, len } of list) {
          if (way < at) { if (!on) { const f = (way - end) / (at - end); px += (a - px) * f; pz += (z - pz) * f; } break; }   // on the way to the next stroke
          const f = clamp((way - at) / len); px = a + (b - a) * f; pz = z; on = f < 1; end = at + len;
        }
        // the barista, and the jug on its pole. Everything here goes from front to back: what's covered costs nothing.
        const busy = ease(c / 0.4) * (1 - ease((c - 7.3) / 0.6)), show = ease((c - 7.4) / 0.3) * (1 - ease((c - 9.1) / 0.4)), pour = c > 0.35 && c < 1.65 ? D : drawing && on ? MILK : null;
        const jx = 1.7 + (px + 0.55 - 1.7) * busy, jy = 4.3 - 0.35 * busy, jz = -2.7 + (pz + 2.7) * busy, J = F.at(jx, jy, jz, 0, 0, busy);
        J.b(0, -0.45, 0, 0.8, 0.9, 0.8, STEEL, 2); J.b(-0.5, 0.2, 0, 0.3, 0.22, 0.36, STEEL, 2); J.b(0, 0.43, 0, 0.64, 0.04, 0.64, MILK); J.b(0.52, -0.25, 0, 0.14, 0.6, 0.16, "#7f89a3", 2);
        const wide = pour === D ? 0.3 : 0.15, top = jy - 0.22;
        if (pour) F.b(px, y, pz, wide, Math.max(0.1, top - y), wide, pour); else J.b(0, -0.2, 0, 0.1, 0.1, 0.1, MILK);
        const face = Math.atan2(px, pz + 7) * 0.8 * busy, M = F.at(0, 1.6, -3.7, face), arm = -1.45;
        F.rod([0.3, 3.2, -2.9], [jx + 0.25, jy + 0.1, jz - 0.3], 0.12, "#c98a4b");
        heart(M, 0, 1.15, 0.3, 0.07, 0.04, "#ff6f9a"); M.b(0, 0.7, 0.25, 0.7, 1, 0.06, "#ffffff"); M.b(0, 2.48, -0.2, 0.42, 0.42, 0.42, "#6a3f2a");
        F.man(0, 1.6, -3.7, face, { head: "#f0b98d", arms: "#6cc7a3", torso: "#6cc7a3", legs: "#5a3a4a", hair: "#6a3f2a" }, { al: arm + (-2.8 + 0.25 * sin(t * 9) - arm) * show, ar: arm });
        // the drawing, and the drink under it. Strokes still to come wait below the surface.
        const L = F.at(0, y, 0, 0, 0, 0, s);
        for (const { a, b, z, at, len } of list) { const f = clamp((way - at) / len); if (f > 0) L.b(a + ((b - a) * f) / 2, 0.02, z, len * f, 0.05, 0.42, MILK); else L.b((a + b) / 2, -0.6, z, len, 0.05, 0.42, MILK); }
        disc(L, 0, -0.1, 0, 2.62, 0.1, D, 2, 6, -0.003);
        // the birthday kid with the straw
        const hop = show * abs(sin(t * 6.5)) * 0.45, hold = -0.3 - 1.2 * ease((c - 9.1) / 0.4) * (1 - ease((c - 11.1) / 0.3)) - 2.5 * show, K = F.at(4.3, hop, 0.95, -0.8);
        F.man(4.3, hop, 0.95, -0.8, { head: "#f7cf3a", arms: "#f7cf3a", torso: "#6d8bff", legs: "#2e3350" }, { al: hold, ar: hold });
        for (let i = 0; i < 4; i++) K.b(0, 2.32 + i * 0.2, 0, 0.5 - i * 0.12, 0.21, 0.5 - i * 0.12, i % 2 ? "#ffffff" : "#ff5d8a");
        // someone at the counter, and the lights around the sign
        const up = -1.1 - 0.25 * sin(t * 1.6);
        k.man(-4.5, 0, -7.75, 0, { head: "#8d5a3a", arms: "#ff93b8", torso: "#ff93b8", legs: "#2e3350", hair: "#1d1712" }, { al: up, ar: -0.4 });
        k.b(-5.16, 1.6 - 0.836 * cos(up), -7.75 - 0.836 * sin(up) + 0.1, 0.3, 0.4, 0.3, "#ffffff");
        for (let i = ((t * 2.5) | 0) % 3; i < 24; i += 3) k.b(this.bulbs[i][0] - 7.2, this.bulbs[i][1] + 4.95, -8.49, 0.2, 0.2, 0.16, "#8a6a4a");   // every third one is off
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
