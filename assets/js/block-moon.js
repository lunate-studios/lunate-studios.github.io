/* The block moon: a wall of a few thousand studded blocks. Every block slides in and out on its own spring.
   Scrolling moves the moon through its phases, and each phase is a game. The crescent on the right is
   always the next one. WebGL2, no libraries. */
(() => {
  "use strict";
  const { games, compact, esc, reduce, totalPlays, members, updated, playLink, site, openGame, dialog } = Lunate;
  const $ = (s, r = document) => r.querySelector(s);
  const { sin, cos, hypot, sqrt, abs, max, min, exp, round, floor, ceil } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const lerp = (a, b, f) => a + (b - a) * f;
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const JOIN = "#9a7dff";

  /* ---------- The page ---------- */

  const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  $("h1").innerHTML = `${words[games.length] || games.length} Roblox games.<br>Over ${floor(totalPlays / 1e6)} million plays.`;
  const split = (name) => {
    const out = [];
    for (const w of name.split(" ")) {
      const l = out[out.length - 1];
      if (l && (l.length < 4 || w.length < 3) && l.length + w.length < 9) out[out.length - 1] = l + " " + w;
      else out.push(w);
    }
    return out;
  };
  const title = (name) => split(name).map((l) => `<span class="l">${esc(l)}</span>`).join(" ");
  const main = $("#phases");
  main.innerHTML =
    games
      .map(
        (g) => `<section id="${g.slug}" style="--accent:${g.accent};--img:url(assets/img/round/${g.slug}.webp)">
      <div class="disc"></div>
      <button class="scene" type="button" tabindex="-1" aria-hidden="true"></button>
      <h2 class="name"><span class="dark">${title(g.name)}</span><span class="light" aria-hidden="true">${title(g.name)}</span></h2>
      <div class="foot"><div class="about"><p>${esc(g.tagline)}</p><p class="nums">${compact(g.plays)} plays</p></div>
      <div class="row">${playLink(g)}<button class="btn btn-line" type="button" data-more="${g.slug}" aria-label="More about ${esc(g.name)}">More</button></div></div></section>`
      )
      .join("") +
    `<section id="join" style="--accent:${JOIN}"><h2 class="name"><span class="dark">${title(`Join ${compact(members)} players`)}</span><span class="light" aria-hidden="true">${title(`Join ${compact(members)} players`)}</span></h2>
      <div class="foot"><div class="about"><p>New games and updates land in the Lunate Studios community first.</p><small>Play counts come from Roblox, last updated ${updated}.</small></div>
      <div class="row"><a class="btn btn-main" href="${esc(site.communityUrl)}" target="_blank" rel="noopener">Join on Roblox</a><a class="btn btn-line" href="${esc(site.githubUrl)}" target="_blank" rel="noopener">Read the code</a></div></div></section>`;
  const sections = [...main.children];
  const last = sections.length - 1;

  $(".moons ol").innerHTML = games.map((g) => `<li><a href="#${g.slug}" aria-label="${esc(g.name)}" title="${esc(g.name)}"><img src="assets/img/round/${g.slug}.webp" alt="" width="44" height="44"></a></li>`).join("");
  const dots = [...document.querySelectorAll(".moons a")];
  const mark = (at) => dots.forEach((d, n) => d.setAttribute("aria-current", String(n === at)));

  function measure() {
    const c = document.createElement("canvas").getContext("2d");
    c.font = "900 100px Unbounded, sans-serif";
    const em = (t) => (c.measureText(t).width / 100 - 0.03 * t.length).toFixed(3);
    main.querySelectorAll(".name").forEach((h) => {
      h.style.setProperty("--em", em($(".dark", h).textContent));
      h.style.setProperty("--n", $(".dark", h).children.length);
      h.querySelectorAll(".l").forEach((l) => l.style.setProperty("--l", em(l.textContent)));
    });
    clipped = -1;
    again = true;
    place();
  }

  // Where the moon goes. On upright screens it fills the space between the header and the highest name.
  let dia, mid, tall;
  function place() {
    const w = document.documentElement.clientWidth, vh = innerHeight;
    tall = matchMedia("(max-aspect-ratio: 1/1)").matches;
    if (tall) {
      const top = 68, low = min(...sections.map((s) => $(".name", s).offsetTop)) - 2;
      dia = clamp(low - top, 0.24 * vh, 0.92 * w); mid = (top + max(low, top + dia)) / 2;
    } else { dia = min(0.72 * vh, 0.6 * w); mid = 0.425 * vh; }
    document.documentElement.style.setProperty("--moon-d", dia + "px");
    document.documentElement.style.setProperty("--moon-y", mid + "px");
  }
  addEventListener("resize", place);

  const want = () => clamp(scrollY / (sections[1].offsetTop - sections[0].offsetTop || innerHeight), 0, last);
  const go = (n) => sections[clamp(n, 0, last)].scrollIntoView();
  addEventListener("keydown", (e) => {
    if (dialog.open || !["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    go(round(want()) + (e.key === "ArrowRight" ? 1 : -1));
  });

  // The part of each name that crosses the moon is white. Blocks lean a little to the upper left, so the edge does too.
  function clip(lean = 0) {
    const r = (dia / 2) * (lean ? 1.015 : 1), cx = $("#gl").clientWidth / 2 - lean, cy = mid - lean;
    for (const s of sections) {
      const b = s.getBoundingClientRect(), l = $(".light", s);
      if (!l || b.bottom < 0 || b.top > innerHeight) continue;
      const o = l.getBoundingClientRect();
      if (s !== sections[last]) l.style.clipPath = `circle(${r}px at ${cx - o.left}px ${cy - o.top}px)`;
      else if (rim) l.style.clipPath = `polygon(${rim.map(([x, y]) => `${(cx + lean + x - o.left).toFixed(1)}px ${(mid + y - o.top).toFixed(1)}px`)})`;
    }
  }

  // Text fades before it can slide over the header or the little moons.
  const texts = sections.map((s) => [$(".name", s), $(".foot", s)]);
  function fade(at) {
    texts.forEach(([name, foot], n) => {
      const d = at - n;
      if (abs(d) > 1.1) return;
      name.style.opacity = d > 0 ? 1 - smooth(0.4, 0.58, d) : 1 - smooth(0.08, 0.18, -d);
      foot.style.opacity = 1 - smooth(0.03, 0.18, abs(d));
    });
  }

  let clipped = -1, again = false, rim = null;
  document.fonts.load("900 100px Unbounded", "ABC").then(measure, measure);

  const gl = $("#gl").getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) {
    document.body.classList.add("no-gl");
    const still = () => { mark(round(want())); clip(); };
    addEventListener("scroll", still, { passive: true });
    addEventListener("resize", still);
    document.fonts.ready.then(() => setTimeout(still));
    place();
    return still();
  }

  /* ---------- Shaders ---------- */

  const VERT = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c; layout(location=3) in vec4 a; layout(location=4) in vec4 nb;
  uniform mat4 uVP; out vec3 vW; out vec2 vL; flat out vec3 vN; flat out vec4 vA,vNb,vC;
  void main(){vL=p.xy;vN=n;vC=c;vA=a;vNb=nb;vW=vec3(c.xy+p.xy*.955,p.z>0.?a.x:-4.);gl_Position=uVP*vec4(vW,1.);}`;
  const FRAG = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2DArray;
  uniform mat4 uSVP; uniform sampler2DShadow uSh; uniform sampler2DArray uArt; uniform vec2 uSoft; uniform vec3 uSun,uWall[12],uShade[12],uAcc[12],uEye; uniform float uR; uniform int uLast;
  in vec3 vW; in vec2 vL; flat in vec3 vN; flat in vec4 vA,vNb,vC; out vec4 o;
  float lit(vec3 w){vec3 c=(uSVP*vec4(w,1.)).xyz*.5+.5;float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),r=0.;
    for(int i=0;i<14;i++){float f=float(i),q=sqrt((f+.5)/14.),t=a+f*2.39996;r+=texture(uSh,vec3(c.xy+uSoft*q*vec2(cos(t),sin(t)),c.z-.0022));}return r/14.;}
  void main(){
    int l=int(vA.y+.5); bool moon=vA.z>.5,face=vN.z>.5; vec3 N=vN; float ao;
    if(face){
      vec4 d=vec4(.5-vL.x,.5+vL.x,.5-vL.y,.5+vL.y),k=clamp((vNb-vA.x)*.55,0.,1.)*exp(-d*2.3); ao=1.-.62*min(1.,k.x+k.y+k.z+k.w);
      vec2 b=smoothstep(.40,.5,abs(vL))*sign(vL)*.6; float q=length(vL); vec2 u=vL/max(q,.001);
      if(!moon)b*=1.-.85*vC.w; b+=(moon?1.:1.-.85*vC.w)*u*exp(-pow((q-.29)/.035,2.))*(moon?.28:.62); ao*=1.-.16*exp(-pow((q-.345)/.04,2.))*smoothstep(-.3,1.,dot(u,normalize(-uSun.xy)))*(moon?.6:1.6);
      N=normalize(vec3(b,1.));
    } else { float h=vN.x>.5?vNb.x:vN.x<-.5?vNb.y:vN.y>.5?vNb.z:vNb.w; ao=mix(.22,1.,smoothstep(-.4,3.4,vW.z-h)); }
    float r=length(vC.xy)/uR; vec3 base=uWall[l]*mix(.955+.07*vC.z,.99,vC.w),shade=uShade[l],L;
    if(moon){
      vec2 s=l==uLast?vW.xy:uEye.xy+(vW.xy-uEye.xy)*uEye.z/(uEye.z-vW.z); s=s/(2.06*uR)+.5;
      base=pow(texture(uArt,vec3(s.x,1.-s.y,float(l))).rgb,vec3(2.2))*(.94+.12*vC.z); base=mix(base,uAcc[l]*(.93+.14*vC.z),vA.w);
      vec3 D=normalize(vec3(vC.xy/uR,sqrt(max(.05,1.-r*r)))); N=normalize(mix(N,D,face?.70:.34));
      float nl=max(dot(N,uSun),0.); L=mix(vec3(.26,.23,.40),shade,.4)*ao*(.95+.75*vA.w)+vec3(1.,.97,.92)*smoothstep(0.,.58,nl)*1.34*lit(vW+vN*.16);
    } else {
      float nl=max(dot(N,uSun),0.); L=shade*ao+vec3(1.,.98,.95)*nl*.98*lit(vW+vN*.16)+uAcc[l]*.2*exp(-max(r-1.,0.)*5.)*ao;
      L=mix(L,(shade+vec3(1.,.98,.95)*.66*.98)*.90,vC.w*.8);
    }
    o=vec4(pow(min(base*L,1.),vec3(.4545)),1.);
  }`;
  const DEPTH = `#version 300 es
  precision mediump float; void main(){}`;

  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return { p, at: new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) }) };
  };
  const block = program(VERT, FRAG), depth = program(VERT, DEPTH);

  // A block without its back
  const verts = [];
  for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1]]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of s > 0 ? q : q.slice().reverse()) { const p = [0, 0, 0], n = [0, 0, 0]; p[ax] = s / 2; p[u] = a / 2; p[v] = b / 2; n[ax] = s; verts.push(...p, ...n); }
  }
  const vao = gl.createVertexArray(), cube = gl.createBuffer(), fixed = gl.createBuffer(), moving = gl.createBuffer();
  gl.bindVertexArray(vao);
  const attr = (buf, loc, size, stride, off, div) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(loc, div); };
  gl.bindBuffer(gl.ARRAY_BUFFER, cube); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  attr(cube, 0, 3, 6, 0, 0); attr(cube, 1, 3, 6, 3, 0); attr(fixed, 2, 4, 4, 0, 1); attr(moving, 3, 4, 8, 0, 1); attr(moving, 4, 4, 8, 4, 1);

  const SM = 2048, shTex = gl.createTexture(), shFb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, shTex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
  for (const [k, v] of [["TEXTURE_MIN_FILTER", "LINEAR"], ["TEXTURE_MAG_FILTER", "LINEAR"], ["TEXTURE_WRAP_S", "CLAMP_TO_EDGE"], ["TEXTURE_WRAP_T", "CLAMP_TO_EDGE"], ["TEXTURE_COMPARE_MODE", "COMPARE_REF_TO_TEXTURE"], ["TEXTURE_COMPARE_FUNC", "LEQUAL"]]) gl.texParameteri(gl.TEXTURE_2D, gl[k], gl[v]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shFb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /* ---------- Game art, one layer each, and a plain layer for the logo at the end ---------- */

  const AS = 512, art = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, art);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, AS, AS, sections.length);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // The logo's star, in moon radii
  const inStar = (x, y, grow = 1) => sqrt(abs(x - 0.5)) + sqrt(abs(y - 0.27)) < sqrt(0.36 * grow);
  const layer = (n, src) => {
    const c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = c.height = AS;
    if (src) x.drawImage(src, 0, 0, AS, AS);
    else {
      x.fillStyle = n === last ? JOIN : games[n].accent; x.fillRect(0, 0, AS, AS);
      if (n === last) { x.fillStyle = "#ffcf4d"; for (let j = 0; j < AS; j += 2) for (let k = 0; k < AS; k += 2) if (inStar(((k / AS) * 2 - 1) * 1.03, (1 - (j / AS) * 2) * 1.03, 1.5)) x.fillRect(k, j, 2, 2); }
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, n, AS, AS, 1, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    dirty = true;
  };
  let dirty = true;
  sections.forEach((_, n) => layer(n));
  const loads = games.map((g, n) => new Promise((ok) => { const src = (window.MOON_ART || {})[g.slug]; if (!src) return ok(); const im = new Image(); im.onload = () => { layer(n, im); ok(); }; im.onerror = ok; im.src = src; }));
  Promise.all(loads).then(() => document.body.classList.add("ready"));

  const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  const accents = [...games.map((g) => g.accent), JOIN].map(lin);
  const flat = (f) => new Float32Array(accents.flatMap(f));
  const pale = (c, f) => c.map((v) => Math.pow(lerp(1, Math.pow(v, 1 / 2.2), f), 2.2));
  const uWall = flat((c) => pale(c, 0.2).map((v) => v * 0.97));
  const uShade = flat((c) => pale(c, 0.42).map((v, k) => v * [0.5, 0.49, 0.54][k]));
  const uAcc = flat((c) => c);

  /* ---------- The wall ---------- */

  const canvas = gl.canvas, REST = 0.66, D = 96;
  let quality = 1, resized = false, R, N = 0, cols, rows, W, H, Wc, Hc, sy, X, Y, Z, V, dome, edge, logo, stat, dyn;
  const CRATERS = [[-0.62, 0.42, 0.2, 1.5], [-0.3, 0.76, 0.13, 1.1], [0.42, 0.66, 0.16, 1.2], [-0.8, -0.1, 0.12, 1], [0.1, 0.9, 0.08, 0.8], [-0.55, -0.6, 0.17, 1.3], [0.32, -0.82, 0.12, 1], [0.86, 0.12, 0.1, 0.9]];

  function build() {
    const d = min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (N && w === W && abs(h - H) < 2 && !resized) return;
    resized = false;
    W = w; H = h; canvas.width = round(w * d * quality); canvas.height = round(h * d * quality);
    place();
    R = tall ? 15 : 22;
    const px = dia / (2 * R); // screen pixels per block
    Wc = w / px; Hc = h / px;
    sy = 1 - (2 * mid) / h;
    cols = min(220, ceil(Wc) + 6) | 1; rows = min(160, ceil(Hc) + 6);
    const x0 = -(cols - 1) / 2, y0 = floor((-(1 + sy) * Hc) / 2) - 2;
    N = cols * rows;
    [X, Y, Z, V, dome, edge, logo] = Array.from({ length: 7 }, () => new Float32Array(N));
    stat = new Float32Array(N * 4); dyn = new Float32Array(N * 8);
    for (let r = 0, n = 0; r < rows; r++) for (let c = 0; c < cols; c++, n++) {
      const x = (X[n] = x0 + c), y = (Y[n] = y0 + r), q = hypot(x, y) / R, rnd = abs(sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;
      stat.set([x, y, rnd, 0], n * 4);
      edge[n] = sqrt(max(0, 1 - (y / R) ** 2));
      if (q < 1) {
        let k = 1.6 + sqrt(1 - q * q) * R * 0.46;
        for (const [cx, cy, cr, dp] of CRATERS) { const e = hypot(x / R - cx, y / R - cy) / cr; if (e < 1.3) k += dp * (e < 1 ? -1.15 * (1 - smooth(0.5, 1, e)) : 0) + dp * 0.45 * max(0, 1 - abs(e - 1.05) / 0.28); }
        dome[n] = k;
        if (hypot(x / R - 0.398, y / R - 0.159) > 0.83) logo[n] = k * 0.9;
        if (inStar(x / R, y / R)) logo[n] = 6;
      }
      Z[n] = reduce ? 0 : -1.5;
    }
    calm(px);
    rim = outline(px);
    gl.bindBuffer(gl.ARRAY_BUFFER, fixed); gl.bufferData(gl.ARRAY_BUFFER, stat, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, moving); gl.bufferData(gl.ARRAY_BUFFER, dyn.byteLength, gl.DYNAMIC_DRAW);
    dirty = true; clipped = -1;
  }

  // The logo's crescent as it looks on screen, in pixels from the middle of the moon: out along the moon's edge, back along the bite.
  function outline(px) {
    const [ex, ey] = eye(), at = (x, y, z) => [(px * (x * R * D - ex * z)) / (D - z), (-px * (y * R * D - ey * z)) / (D - z)];
    const high = (x, y) => 0.9 * (1.6 + sqrt(max(0, 1 - x * x - y * y)) * R * 0.46), out = [];
    // Of the places a block's front and foot can land, keep the one furthest along (nx, ny).
    const far = (spots, nx, ny) => spots.reduce((a, b) => (b[0] * nx - b[1] * ny > a[0] * nx - a[1] * ny ? b : a));
    for (let k = 0; k <= 44; k++) { const a = 1.3352 + (k / 44) * 4.372, x = cos(a), y = sin(a); out.push(far([1, 0.96, 0.9, 0.84].map((q) => at(x * q, y * q, high(x * q, y * q))).concat([at(x, y, 0)]), x, y)); }
    for (let k = 0; k <= 36; k++) { const a = 5.2726 - (k / 36) * 3.5011, x = 0.398 + 0.83 * cos(a), y = 0.159 + 0.83 * sin(a); out.push(far([at(x, y, 0), at(x, y, high(x, y))], -cos(a), -sin(a))); }
    return out;
  }

  // The wall goes flat and quiet behind the small text.
  function calm(px) {
    const areas = [];
    const add = (r, top) => r.width > 4 && areas.push([(r.left - W / 2) / px, (r.right - W / 2) / px, (((1 - sy) / 2) * H - (r.bottom - top)) / px, (((1 - sy) / 2) * H - (r.top - top)) / px]);
    for (const s of sections) add($(".about", s).getBoundingClientRect(), s.getBoundingClientRect().top);
    if (!tall) add($(".top > div").getBoundingClientRect(), 0);
    for (let n = 0; n < N; n++) {
      let best = 99;
      for (const [l, r, b, t] of areas) best = min(best, hypot(max(l - X[n], X[n] - r, 0), max(b - Y[n], Y[n] - t, 0)));
      stat[n * 4 + 3] = 1 - smooth(0.4, 6.5, best);
    }
  }

  const rings = [];
  function move(P, t, dt) {
    const i = min(last, floor(P)), f = P - i, one = i < last, two = i + 1 < last, half = Wc / 2 + 4;
    const c1 = lerp(REST, -1.2, clamp(f / 0.92)) * R, c2 = lerp(1.2, REST, clamp((f - 0.55) / 0.45)) * R;
    const front = lerp(1.2, -1.2, clamp(f / 0.92)) * half, up1 = 1 - smooth(0.02, 0.5, f), up2 = smooth(0.65, 1, f), crest = 3 * smooth(0, 0.12, f) * (1 - smooth(0.82, 1, f)), carve = i === last ? 1 : i + 1 === last ? smooth(0.45, 0.95, f) : 0;
    for (let n = 0; n < N; n++) {
      const x = X[n], y = Y[n], h = dome[n];
      let at = i, peek = 0, z, moon = 0, s;
      if (h) {
        z = h;
        let cut = 0, lift = 0;
        if (one) { s = x - c1 * edge[n]; if (s > 0) { at = i + 1; peek = up1; lift = 1.3 * up1; } cut = exp(-(s * s) / 1.9); }
        if (two) { s = x - c2 * edge[n]; if (s > 0) { at = i + 2; peek = 1; lift = 1.3 * up2; } cut = max(cut, exp(-(s * s) / 1.9)); }
        moon = 1;
        if (at === last) { z += (logo[n] - h) * carve; if (z < 1.3) { moon = 0; lift = 0; z = 0; } }
        z = (z + lift) * (1 - 0.72 * cut);
        if (moon) z += 0.22 * sin(x * 0.3 + t * 0.7) * cos(y * 0.27 - t * 0.5);
      } else z = 0;
      if (!moon) {
        z += 0.5 * sin(x * 0.17 + t * 0.42) * cos(y * 0.21 - t * 0.31) + 0.3 * sin((x + y) * 0.11 - t * 0.5) + stat[n * 4 + 2] * 0.24;
        z *= 1 - stat[n * 4 + 3];
        if (one && !h) { s = x - front - 3 * sin(y * 0.12); at = s > 0 ? i + 1 : i; z += crest * exp(-(s * s) / 9); }
      }
      for (const g of rings) { const e = hypot(x - g.x, y - g.y) - g.a * 34; z += 3.4 * exp(-g.a * 1.7) * exp(-(e * e) / 5); }
      if (dt) { V[n] += ((z - Z[n]) * 170 - V[n] * 17) * dt; Z[n] += V[n] * dt; } else Z[n] = z;
      const k = n * 8;
      dyn[k + 1] = at; dyn[k + 2] = moon; dyn[k + 3] = peek;
    }
    for (let n = 0; n < N; n++) {
      const k = n * 8, c = n % cols, z = (dyn[k] = Z[n]);
      dyn[k + 4] = c < cols - 1 ? Z[n + 1] : z; dyn[k + 5] = c ? Z[n - 1] : z;
      dyn[k + 6] = n + cols < N ? Z[n + cols] : z; dyn[k + 7] = n >= cols ? Z[n - cols] : z;
    }
    for (let n = rings.length; n--; ) { rings[n].a += dt; if (rings[n].a > 3) rings.splice(n, 1); }
  }

  /* ---------- Drawing ---------- */

  const norm = (v) => { const l = hypot(...v); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const SUN = norm([-0.52, 0.72, 0.66]);

  const eye = () => (tall ? [20, -24] : [32, -34]);
  function draw(t) {
    // The camera looks at the wall squarely from the lower right, so the wall stays flat and only depth shifts.
    const sway = reduce ? 0 : 1, e0 = eye(), ex = e0[0] + sway * 7 * sin(t * 0.21), ey = e0[1] + sway * 5 * cos(t * 0.17);
    const near = 34, far = -8, B = -(2 - (near + far) / D) / (near - far), A = 1 - far / D - B * far;
    const VP = new Float32Array([2 / Wc, 0, 0, 0, 0, 2 / Hc, 0, 0, (-2 * ex) / (Wc * D), (-2 * ey) / (Hc * D) - sy / D, B, -1 / D, 0, sy, A, 1]);
    const mid = [0, (-sy * Hc) / 2, 0], x = norm(cross([0, 1, 0], SUN)), y = cross(SUN, x), hx = Wc / 2 + 10, hy = Hc / 2 + 12;
    const SVP = new Float32Array([x[0] / hx, y[0] / hy, -SUN[0] / 70, 0, x[1] / hx, y[1] / hy, -SUN[1] / 70, 0, x[2] / hx, y[2] / hy, -SUN[2] / 70, 0, -dot(x, mid) / hx, -dot(y, mid) / hy, dot(SUN, mid) / 70, 1]);

    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, moving); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.at.uVP, false, SVP);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, N); gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.36, 0.33, 0.52, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const a = block.at;
    gl.useProgram(block.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.uniform1i(a.uSh, 0); gl.uniform1i(a.uArt, 1);
    gl.uniformMatrix4fv(a.uVP, false, VP); gl.uniformMatrix4fv(a.uSVP, false, SVP); gl.uniform2f(a.uSoft, 0.55 / hx, 0.55 / hy); gl.uniform1f(a.uR, R); gl.uniform3f(a.uEye, e0[0], e0[1], D); gl.uniform1i(a.uLast, last);
    gl.uniform3fv(a.uSun, SUN); gl.uniform3fv(a["uWall[0]"], uWall); gl.uniform3fv(a["uShade[0]"], uShade); gl.uniform3fv(a["uAcc[0]"], uAcc);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, N);
  }

  let slow = 0.016, since = 0, P = want(), before = 0, clock = 0, shown = -1;
  function frame(now) {
    const dt = min(0.034, (now - before) / 1000 || 0.016);
    before = now;
    // On a slow graphics chip, draw fewer pixels.
    slow += (dt - slow) * 0.05; since += dt;
    if (!reduce && slow > 0.026 && since > 1.5 && quality > 0.5) { quality *= 0.8; since = 0; slow = 0.016; resized = true; }
    if (again) { again = false; resized = true; }
    build();
    const goal = want();
    if (goal !== clipped) { clip((0.6 * W) / Wc); fade(goal); clipped = goal; }
    const old = P;
    P = reduce ? goal : abs(goal - P) < 0.0005 ? goal : P + (goal - P) * (1 - exp(-dt * 7));
    if (round(P) !== shown) mark((shown = round(P)));
    if (!reduce) { clock += dt; move(P, clock, dt); draw(clock); }
    else if (dirty || old !== P) { move(P, 0, 0); draw(0); }
    dirty = false;
    requestAnimationFrame(frame);
  }

  /* ---------- Drag the moon sideways, tap the crescent for the next game, tap the wall for a ripple ---------- */

  const root = document.documentElement;
  let grab = null;
  main.addEventListener("pointerdown", (e) => {
    if (e.button || !e.target.closest(".scene")) return;
    grab = { x: e.clientX, from: want(), at: round(want()), moved: false, id: e.pointerId, el: e.target };
  });
  addEventListener("pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const dx = e.clientX - grab.x;
    if (!grab.moved && abs(dx) < 8) return;
    if (!grab.moved) { grab.moved = true; grab.el.setPointerCapture(e.pointerId); root.style.scrollSnapType = "none"; root.style.scrollBehavior = "auto"; }
    grab.go = -dx / (2 * R * (W / Wc));
    scrollTo(0, clamp(grab.from + clamp(grab.go, -1, 1), 0, last) * sections[1].offsetTop);
  });
  const release = () => {
    if (!grab) return;
    const g = grab;
    grab = null;
    if (!g.moved) return;
    root.style.scrollBehavior = "";
    go(g.at + (abs(g.go) > 0.14 ? Math.sign(g.go) : 0));
    setTimeout(() => (root.style.scrollSnapType = ""), 700);
    release.at = performance.now();
  };
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  main.addEventListener("click", (e) => {
    if (performance.now() - (release.at || -999) < 80 || e.target.closest("a, [data-more]")) return;
    const px = W / Wc, x = (e.clientX - W / 2) / px, y = (((1 - sy) / 2) * H - e.clientY) / px, n = round(want());
    if (e.target.closest(".scene") && hypot(x, y) < R) {
      if (n < last && x > REST * R * sqrt(max(0, 1 - (y / R) ** 2))) go(n + 1);
      else openGame(games[n].slug);
    } else if (!reduce) rings.push({ x, y, a: 0 });
  });

  requestAnimationFrame((n) => { before = n; frame(n); });
})();
