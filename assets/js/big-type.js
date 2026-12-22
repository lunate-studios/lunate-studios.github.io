/* The big type version: eight colour bands with stretched names, then a pit of throwable balls. No libraries. */
(() => {
  "use strict";
  const { games, compact, esc, reduce, totalPlays, members, updated, playLink, site, openGame } = Lunate;
  const $ = (s, r = document) => r.querySelector(s);
  const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  $("h1").innerHTML = `${words[games.length] || games.length} Roblox games. Over ${Math.floor(totalPlays / 1e6)} million plays. <span>Pick one.</span>`;
  $(".small").textContent = `Play counts come from Roblox, last updated ${updated}.`;

  /* ---------- Stretched type: every word is its own SVG, cropped to the ink of the letters.
     Closed, the words share one line. Open, they fly into a stack. ---------- */

  const type = (t) => `<div class="type" data-type="${esc(t.toUpperCase())}" aria-hidden="true">${esc(t.toUpperCase())}</div>`;
  function fit() {
    const c = document.createElement("canvas").getContext("2d"), GAP = 62;
    c.font = "900 200px Unbounded, sans-serif";
    const row = (ws) => { const all = ws.reduce((t, w) => t + w.w, 0) + GAP * (ws.length - 1); let x = 0; return ws.map((w) => { const r = [x / all, w.w / all]; x += w.w + GAP; return r; }); };
    document.querySelectorAll("[data-type]").forEach((el) => {
      const ws = el.dataset.type.split(" ").map((t) => { const m = c.measureText(t); return { t, l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }; });
      const a = Math.max(...ws.map((w) => w.a)), d = Math.max(...ws.map((w) => w.d)), lines = [];
      for (const w of ws) {
        const l = lines[lines.length - 1], n = l ? l.map((o) => o.t).join(" ").length : 0;
        if (l && (n < 4 || w.t.length < 3) && n + w.t.length < 9) l.push(w);
        else lines.push([w]);
      }
      const one = row(ws), k = lines.map((l) => 1 / Math.sqrt(l.reduce((t, w) => t + w.w, 0))), sum = k.reduce((x, y) => x + y, 0), gap = 0.05, room = 1 - gap * (lines.length - 1);
      let y = 0;
      const many = lines.flatMap((l, i) => { const h = (room * k[i]) / sum, r = row(l).map((v) => [...v, y, h]); y += h + gap; return r; });
      el.innerHTML = ws
        .map((w, i) => `<svg viewBox="${-w.l} ${-a} ${w.w} ${a + d}" preserveAspectRatio="none" style="${["x", "w"].map((n, j) => `--${n}0:${(one[i][j] * 100).toFixed(3)}%`).join(";")};${["x", "w", "y", "h"].map((n, j) => `--${n}1:${(many[i][j] * 100).toFixed(3)}%`).join(";")}"><text x="0" y="0">${esc(w.t)}</text></svg>`)
        .join("");
    });
  }

  /* ---------- Bands ---------- */

  const wrap = $(".bands");
  wrap.innerHTML = games
    .map((g) => {
      const art = g.stage && !g.stage.small ? g.stage : { src: g.tile.src, position: g.tile.position };
      return `<article class="band" style="--c:${g.accent}">
        <button class="hit" type="button" aria-expanded="false" aria-controls="b-${g.slug}"><span style="position:absolute;clip-path:inset(50%)">${esc(g.name)}</span></button>
        ${type(g.name)}
        <div class="body" id="b-${g.slug}"><div class="inner" style="--pos:${art.position || "50% 50%"}">
          <img src="${esc(art.src)}" alt="" width="768" height="432">
          <div class="info"><p>${esc(g.tagline)}</p><p class="nums">${compact(g.plays)} plays</p>
          <div class="row">${playLink(g).replace("btn btn-main", 'btn btn-main" style="--accent:' + g.accent)}<button class="btn btn-line" type="button" data-more="${g.slug}" aria-label="More about ${esc(g.name)}">More</button></div></div>
        </div></div></article>`;
    })
    .join("");
  const bands = [...wrap.children];
  const open = (n) => bands.forEach((b, i) => { b.classList.toggle("open", i === n); $(".hit", b).setAttribute("aria-expanded", String(i === n)); });
  let timer = 0;
  bands.forEach((b, i) => {
    $(".hit", b).addEventListener("click", () => open(i));
    b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { clearTimeout(timer); timer = setTimeout(open, 110, i); } });
    b.addEventListener("pointerleave", () => clearTimeout(timer));
  });
  wrap.addEventListener("keydown", (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], i = bands.findIndex((b) => $(".hit", b) === document.activeElement);
    if (!step || i < 0) return;
    e.preventDefault();
    const n = (i + step + bands.length) % bands.length;
    $(".hit", bands[n]).focus();
    open(n);
  });
  open(0);

  $(".links").innerHTML =
    `<a href="${esc(site.communityUrl)}" target="_blank" rel="noopener" aria-label="Join ${compact(members)} players in the Lunate Studios community on Roblox" style="--c:#5b34e6;--t:#fff">${type(`Join ${compact(members)} players`)}</a>` +
    `<a href="${esc(site.githubUrl)}" target="_blank" rel="noopener" aria-label="Read the code for ${Lunate.codeFor} games on GitHub" style="--c:#fff;--t:#0b0a12">${type("Read the code")}</a>`;
  document.fonts.load('900 200px Unbounded', "ABC").then(fit, fit);

  /* ---------- The pit: circles that fall, stack and can be thrown ---------- */

  const pit = $(".pit"), cv = $("canvas", pit), ctx = cv.getContext("2d");
  let W = 0, H = 0, D = 1, balls = [], held = null, running = false, seen = false, still = 0, prev = 0, owed = 0;
  const STEP = 1 / 120;

  const art = games.map((g) => Object.assign(new Image(), { src: `assets/img/round/${g.slug}.webp`, onload: () => !running && paint() }));
  function fill() {
    const k = Math.min(W / 1440, 1.1) * 0.62 + 0.42, small = W < 700;
    balls = [];
    const add = (r, o) => balls.push({ r, x: r + Math.random() * (W - 2 * r), y: -r - Math.random() * H * 1.3, px: 0, py: 0, a: Math.random() * 6, va: 0, m: r * r, ...o });
    games.forEach((g, i) => add((i ? 92 - i * 3.4 : 122) * k, { g, i }));
    "LUNATE".split("").forEach((ch, i) => add((small ? 40 : 58) * k, { ch, c: ["#f2c94c", "#6d8bff", "#2fd4c0", "#ff6b6b", "#7cd767", "#e45cff"][i] }));
    for (let i = 0; i < (small ? 14 : 30); i++) add((16 + Math.random() * 24) * k, { c: games[i % games.length].accent });
    balls.forEach((b) => { b.px = b.x + (Math.random() - 0.5) * 3; b.py = b.y; });
  }
  function size() {
    const w = pit.clientWidth, h = pit.clientHeight;
    if (w === W && Math.abs(h - H) < 90) return;
    W = w; H = h; D = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * D; cv.height = H * D;
    fill();
    if (reduce) { for (let i = 0; i < 900; i++) step(STEP); paint(); } else if (seen) wake();
  }
  function step(dt) {
    for (const b of balls) {
      if (b === held?.b) { b.px = b.x; b.py = b.y; b.x += (held.x + held.ox - b.x) * 0.35; b.y += (held.y + held.oy - b.y) * 0.35; continue; }
      const vx = (b.x - b.px) * 0.997, vy = (b.y - b.py) * 0.997;
      b.px = b.x; b.py = b.y;
      b.x += Math.max(-60, Math.min(60, vx)); b.y += Math.max(-60, Math.min(60, vy)) + 2600 * dt * dt;
    }
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, r = a.r + b.r, q = dx * dx + dy * dy;
        if (q >= r * r || !q) continue;
        const d = Math.sqrt(q), o = (r - d) / d, ma = a === held?.b ? 0 : b.m / (a.m + b.m), mb = b === held?.b ? 0 : a.m / (a.m + b.m);
        a.x -= dx * o * ma; a.y -= dy * o * ma; b.x += dx * o * mb; b.y += dy * o * mb;
      }
      for (const b of balls) {
        if (b.x < b.r) { b.x = b.r; } else if (b.x > W - b.r) { b.x = W - b.r; }
        if (b.y > H - b.r) { b.y = H - b.r; b.px += (b.x - b.px) * 0.03; }
      }
    }
    for (const b of balls) { b.va = b.va * 0.9 + ((b.x - b.px) / b.r) * 0.1; b.a += b.va; }
  }
  function paint() {
    ctx.setTransform(D, 0, 0, D, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const b of balls) {
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(b.a);
      ctx.beginPath(); ctx.arc(0, 0, b.r - 0.5, 0, 7); ctx.fillStyle = b.g ? b.g.accent : b.c; ctx.fill();
      if (b.g && art[b.i].naturalWidth) { ctx.beginPath(); ctx.arc(0, 0, b.r * 0.9, 0, 7); ctx.clip(); ctx.drawImage(art[b.i], -b.r * 0.92, -b.r * 0.92, b.r * 1.84, b.r * 1.84); }
      else if (b.ch) { ctx.font = `900 ${b.r * 1.15}px Unbounded, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#0b0a12"; ctx.fillText(b.ch, 0, b.r * 0.06); }
      ctx.restore();
    }
  }
  // Fixed small steps, so the balls fall at the same speed on every screen.
  function loop(now) {
    if (!running) return;
    owed += Math.min(0.05, (now - prev) / 1000 || 1 / 60);
    prev = now;
    while (owed >= STEP) { step(STEP); owed -= STEP; }
    paint();
    const e = balls.reduce((m, b) => Math.max(m, Math.abs(b.x - b.px) + Math.abs(b.y - b.py)), 0);
    still = e < 0.12 && !held ? still + 1 : 0;
    if (still > 50) running = false;
    else requestAnimationFrame(loop);
  }
  // With reduced motion on, nothing moves until someone picks up a ball.
  function wake(asked) { still = 0; if (!running && (asked === true || !reduce)) { running = true; prev = performance.now(); requestAnimationFrame(loop); } }

  const at = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const find = (p) => [...balls].reverse().find((b) => Math.hypot(b.x - p.x, b.y - p.y) < b.r);
  cv.addEventListener("pointerdown", (e) => { const p = at(e), b = find(p); if (!b) return; held = { b, ...p, ox: b.x - p.x, oy: b.y - p.y, sx: p.x, sy: p.y, t: performance.now() }; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; wake(true); });
  cv.addEventListener("pointermove", (e) => { const p = at(e); if (held) Object.assign(held, p); else if (e.pointerType === "mouse") cv.style.cursor = find(p) ? "grab" : "default"; });
  const drop = (e) => {
    if (!held) return;
    const { b, sx, sy, t } = held, p = at(e);
    held = null;
    cv.style.cursor = "grab";
    if (e.type === "pointerup" && b.g && Math.hypot(p.x - sx, p.y - sy) < 8 && performance.now() - t < 400) openGame(b.g.slug);
  };
  cv.addEventListener("pointerup", drop);
  cv.addEventListener("pointercancel", drop);
  cv.addEventListener("touchstart", (e) => { const t = e.touches[0], r = cv.getBoundingClientRect(); if (find({ x: t.clientX - r.left, y: t.clientY - r.top })) e.preventDefault(); }, { passive: false });

  new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !seen) { seen = true; document.fonts.ready.then(() => wake()); } }), { threshold: 0.25 }).observe(pit);
  addEventListener("resize", size);
  size();
})();
