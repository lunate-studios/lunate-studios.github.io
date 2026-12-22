/* The game data, number formatting and the game popup. */
window.Lunate = (() => {
  "use strict";
  const site = window.LUNATE;
  const stats = window.LUNATE_STATS || { games: {} };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Done once the web fonts are known to the page, or clearly aren't coming.
  const sheet = document.querySelector("#fonts");
  const fonts = new Promise((ok) => {
    if (sheet.media !== "print") return ok();
    for (const e of ["load", "error"]) sheet.addEventListener(e, ok);
    setTimeout(ok, 8000);
  });

  // Rounded down, so the site never overstates.
  const one = (x) => (Math.floor(x * 10 + 1e-9) / 10).toFixed(1).replace(/\.0$/, "");
  const compact = (n) =>
    n >= 1e6 ? one(n / 1e6) + "M" : n >= 1e5 ? Math.floor(n / 1e3) + "K" : n >= 1e3 ? one(n / 1e3) + "K" : String(n || 0);
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const games = site.games.map((g) => {
    const s = (stats.games && stats.games[g.universeId]) || {};
    return {
      ...g,
      plays: s.visits || 0,
      favorites: s.favorites || 0,
      maxPlayers: s.maxPlayers || 0,
      created: s.created ? new Date(s.created) : null,
      url: `https://www.roblox.com/games/${g.placeId}`,
    };
  });
  const bySlug = new Map(games.map((g) => [g.slug, g]));
  const totalPlays = games.reduce((t, g) => t + g.plays, 0);
  const members = (stats.community && stats.community.members) || 0;
  const updated = stats.updatedAt
    ? new Date(stats.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "";

  const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.2-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6Z"/></svg>';
  const playLink = (g, cls = "btn btn-main") =>
    `<a class="${cls}" href="${g.url}" target="_blank" rel="noopener" aria-label="Play ${esc(g.name)} on Roblox">${PLAY}Play</a>`;

  /* ---------- Popup ---------- */

  const dlg = document.createElement("dialog");
  dlg.className = "game";
  dlg.setAttribute("aria-labelledby", "g-title");
  document.body.append(dlg);
  let pushed = false;
  history.scrollRestoration = "manual";

  const thumbs = (g) =>
    `<div class="g-thumbs">${g.images
      .map((im, i) => `<button type="button" data-i="${i}" aria-label="Screenshot ${i + 1} of ${g.images.length}" aria-current="${!i}"><img src="${esc(im.src.replace(".webp", "-small.webp"))}" onerror="this.onerror=null;this.src='${esc(im.src)}'" alt="" width="128" height="72" decoding="async"></button>`)
      .join("")}</div>`;
  function fill(g) {
    dlg.style.setProperty("--accent", g.accent);
    dlg.innerHTML = `
      <button class="g-close" type="button" aria-label="Close">&#x2715;</button>
      <div class="g-art">
        <img class="g-main" src="${esc(g.images[0].src)}" alt="${esc(g.images[0].alt)}" width="768" height="432">
        ${g.images.length > 1 ? thumbs(g) : ""}
      </div>
      <div class="g-text">
        <h2 id="g-title">${esc(g.name)}</h2>
        <p class="g-tag">${esc(g.tagline)}</p>
        <div class="g-btns">${playLink(g)}${g.repo ? `<a class="btn btn-line" href="${esc(g.repo)}" target="_blank" rel="noopener">See the code</a>` : ""}</div>
        <p>${esc(g.description)}</p>
        <ul>${(g.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
        <p class="g-nums">${esc(g.genre)}. ${compact(g.plays)} plays, ${compact(g.favorites)} favorites${g.maxPlayers > 1 ? `, up to ${g.maxPlayers} players` : ""}.</p>
      </div>`;
    dlg.scrollTop = 0;
  }

  function openGame(slug, fromUrl = false) {
    const g = bySlug.get(slug);
    if (!g) return;
    fill(g);
    if (!dlg.open) dlg.showModal();
    if (!fromUrl) {
      history.pushState(null, "", "#game/" + slug);
      pushed = true;
    }
  }

  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest(".g-close")) return dlg.close();
    const t = e.target.closest("[data-i]");
    if (!t) return;
    const g = bySlug.get(location.hash.slice(6));
    const im = g && g.images[+t.dataset.i];
    if (!im) return;
    const main = dlg.querySelector(".g-main");
    main.src = im.src;
    main.alt = im.alt || "";
    dlg.querySelectorAll("[data-i]").forEach((b) => b.setAttribute("aria-current", String(b === t)));
  });
  dlg.addEventListener("close", () => {
    if (!location.hash.startsWith("#game/")) return;
    if (pushed) {
      pushed = false;
      history.back();
    } else history.replaceState(null, "", location.pathname + location.search);
  });
  addEventListener("popstate", () => {
    const m = location.hash.match(/^#game\/(.+)/);
    if (m) openGame(m[1], true);
    else if (dlg.open) {
      pushed = false;
      dlg.close();
    }
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-more]");
    if (b) openGame(b.dataset.more);
  });
  const direct = location.hash.match(/^#game\/(.+)/);
  if (direct) addEventListener("load", () => openGame(direct[1], true));

  // Not every game's code is public, so the wording follows the list.
  const open = games.filter((g) => g.repo).length, codeFor = open === games.length ? `all ${open}` : `${open} of the ${games.length}`;
  return { codeFor, fonts, site, games, bySlug, compact, esc, reduce, totalPlays, members, updated, playLink, openGame, dialog: dlg };
})();
