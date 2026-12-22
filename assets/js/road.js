/* The night road: a small WebGL2 renderer for boxes, with moonlight, shadows and a glossy black road
   that reflects everything. No libraries. Scrolling the page drives the truck.
   To go easy on batteries it draws only the stops in sight, and only when something moves: every refresh
   while driving, 30 pictures a second while parked, and none once nobody has touched the page for a while.
   Some browsers have no graphics chip to use, so the processor has to work out every dot. There, and on
   computers that can't keep up, the scenes hold still: small pictures while driving, one sharp picture
   at each stop, and nothing in between. */
(async () => {
  "use strict";
  const { games, compact, esc, reduce, totalPlays, members, updated, playLink, site } = Lunate;
  const $ = (s) => document.querySelector(s);
  const { sin, cos, PI, tan, hypot } = Math;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, f) => a + (b - a) * f;

  /* ---------- The page: one section per stop ---------- */

  const main = $("#road"), first = $("#start");
  first.style.setProperty("--img", `url(${games[0].images[0].src})`);
  first.querySelector(".drive").href = "#" + games[0].slug;
  $("#millions").textContent = Math.floor(totalPlays / 1e6);
  main.insertAdjacentHTML(
    "beforeend",
    games
      .map(
        (g) => `<section id="${g.slug}" style="--accent:${g.accent};--img:url(${g.images[0].src})">
      <button class="scene" type="button" tabindex="-1" aria-hidden="true" data-more="${g.slug}"></button>
      <div class="panel"><h2>${esc(g.name)}</h2><p>${esc(g.tagline)}</p>
      <p class="nums">${compact(g.plays)} plays</p>
      <div class="row">${playLink(g)}<button class="btn btn-line" type="button" data-more="${g.slug}" aria-label="More about ${esc(g.name)}">More</button></div></div></section>`
      )
      .join("") +
    `<section id="join" style="--accent:#cbbcff"><div class="panel wide"><h2>Join ${compact(members)} players</h2>
      <p>The Lunate Studios community gets new games and updates first. The code for ${Lunate.codeFor} games is on GitHub.</p>
      <div class="row"><a class="btn btn-main" href="${esc(site.communityUrl)}" target="_blank" rel="noopener">Join on Roblox</a><a class="btn btn-line" href="${esc(site.githubUrl)}" target="_blank" rel="noopener">Read the code</a></div>
      <p style="color:var(--muted);font-size:.86rem">Play counts from Roblox, ${updated}.</p></div></section>`
  );

  const route = $(".route ol");
  route.style.setProperty("--n", games.length);
  route.innerHTML = games.map((g) => `<li><a href="#${g.slug}" style="--c:${g.accent}"><span>${esc(g.name)}</span></a></li>`).join("");
  const dots = [...route.querySelectorAll("a")];
  const count = games.length + 2;
  const want = () => clamp(scrollY / (main.children[1].offsetTop || innerHeight), 0, count - 1);
  const mark = (at) => { dots.forEach((d, n) => d.setAttribute("aria-current", String(n === at))); route.style.setProperty("--accent", games[at]?.accent || "#f2c94c"); };
  addEventListener("keydown", (e) => {
    if (Lunate.dialog.open || !["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    main.children[clamp(Math.round(want()) + (e.key === "ArrowRight" ? 1 : -1), 0, count - 1)].scrollIntoView();
  });

  // Wait until the headline is really on the screen: setting up the 3D keeps the graphics chip busy for a moment.
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  await Promise.race([new Promise((r) => new PerformanceObserver(r).observe({ type: "paint", buffered: true })), pause(300)]);

  // Asked this way, the browser says no when it has only the processor to draw with.
  const ask = (more) => $("#gl").getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power", ...more });
  let gl = ask({ failIfMajorPerformanceCaveat: true });
  let soft = !gl;
  gl ||= ask();
  if (!gl) {
    // No WebGL: each stop shows the game's picture instead.
    document.body.classList.add("no-gl");
    const still = () => mark(Math.round(want()) - 1);
    addEventListener("scroll", still, { passive: true });
    return still();
  }

  /* ---------- Small affine maths: 3 columns and a position, 12 numbers ---------- */

  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  const mul = (A, B) => {
    const r = new Array(12);
    for (let i = 0; i < 4; i++) {
      const x = B[i * 3], y = B[i * 3 + 1], z = B[i * 3 + 2];
      for (let k = 0; k < 3; k++) r[i * 3 + k] = A[k] * x + A[3 + k] * y + A[6 + k] * z + (i === 3 ? A[9 + k] : 0);
    }
    return r;
  };
  const T = (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z];
  const RX = (a) => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]; };
  const RY = (a) => { const c = cos(a), s = sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0]; };
  const RZ = (a) => { const c = cos(a), s = sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]; };
  const S = (k) => [k, 0, 0, 0, k, 0, 0, 0, k, 0, 0, 0];
  const chain = (...m) => m.reduce(mul);

  /* ---------- Boxes ---------- */

  const colours = new Map();
  const rgb = (h) => {
    let c = colours.get(h);
    if (!c) colours.set(h, (c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)));
    return c;
  };
  class Pile {
    constructor(n) { this.f = new Float32Array(n * 16); this.n = 0; this.glow = []; }
    clear() { this.n = 0; this.glow.length = 0; }
  }
  function put(o, A, x, y, z, w, h, d, col, mat = 0) {
    if ((o.n + 1) * 16 > o.f.length) { const f = new Float32Array(o.f.length * 2); f.set(o.f); o.f = f; }
    const f = o.f, i = o.n++ * 16, c = rgb(col);
    for (let k = 0; k < 3; k++) {
      f[i + k] = A[k] * w; f[i + 3 + k] = A[3 + k] * h; f[i + 6 + k] = A[6 + k] * d;
      f[i + 9 + k] = A[k] * x + A[3 + k] * y + A[6 + k] * z + A[9 + k];
      f[i + 12 + k] = c[k];
    }
    f[i + 15] = mat;
  }
  function person(o, A, c, p = {}) {
    if (p.s) A = mul(A, S(p.s));
    const u = 0.44;
    for (const [x, a] of [[-0.5, p.ll || 0], [0.5, p.lr || 0]]) put(o, chain(A, T(x * u, 2 * u, 0), RX(a)), 0, -u, 0, 0.96 * u, 2 * u, 0.96 * u, c.legs);
    const B = p.lean ? chain(A, T(0, 2 * u, 0), RX(p.lean), T(0, -2 * u, 0)) : A;
    put(o, B, 0, 3 * u, 0, 2 * u, 2 * u, u, c.torso);
    for (const [x, a] of [[-1.5, p.al || 0], [1.5, p.ar || 0]]) put(o, chain(B, T(x * u, 3.9 * u, 0), RX(a)), 0, -0.9 * u, 0, 0.96 * u, 2 * u, 0.96 * u, c.arms);
    put(o, B, 0, 4.65 * u, 0, 1.25 * u, 1.25 * u, 1.25 * u, c.head);
    for (const x of [-0.26, 0.26]) put(o, B, x * u, 4.82 * u, 0.63 * u, 0.17 * u, 0.28 * u, 0.06 * u, "#17141f");
    put(o, B, 0, 4.38 * u, 0.63 * u, 0.56 * u, 0.11 * u, 0.06 * u, "#17141f");
    if (c.hair) { put(o, B, 0, 5.3 * u, -0.06 * u, 1.45 * u, 0.45 * u, 1.45 * u, c.hair); put(o, B, 0, 4.85 * u, -0.6 * u, 1.45 * u, 1 * u, 0.3 * u, c.hair); }
    if (p.beanie) { put(o, B, 0, 5.32 * u, 0, 1.42 * u, 0.3 * u, 1.42 * u, "#ffffff"); put(o, B, 0, 5.7 * u, 0, 1.24 * u, 0.5 * u, 1.24 * u, p.beanie); put(o, B, 0, 6.12 * u, 0, 0.44 * u, 0.44 * u, 0.44 * u, "#ffffff"); }
    if (p.hat) { put(o, B, 0, 5.4 * u, 0, 1.4 * u, 0.4 * u, 1.4 * u, p.hat); put(o, B, 0, 5.25 * u, 0.8 * u, 1.4 * u, 0.12 * u, 0.7 * u, p.hat); }
  }
  const YAW = 0.62, PITCH = 0.55, FOV = 0.42;
  const kit = (o, P) => ({
    b: (x, y, z, w, h, d, c, m) => put(o, P, x, y + h / 2, z, w, h, d, c, m),
    r: (x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0, m) => put(o, chain(P, T(x, y, z), RY(ry), RX(rx), RZ(rz)), 0, 0, 0, w, h, d, c, m),
    face: (x, y, z, w, h, d, c, m) => put(o, chain(P, T(0, 0, z), RY(-YAW)), x, y, 0, w, h, d, c, m),
    rod: (a, b, th, c, m) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d), y = d.map((v) => v / l);
      let x = [y[2], 0, -y[0]], n = hypot(...x);
      x = n < 0.05 ? [1, 0, 0] : x.map((v) => v / n);
      const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      put(o, mul(P, [...x, ...y, ...z, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), 0, 0, 0, th, l, th, c, m);
    },
    man: (x, y, z, ry, c, p) => person(o, chain(P, T(x, y, z), RY(ry)), c, p),
    tumble: (x, y, z, a, b, c, t) => person(o, chain(P, T(x, y, z), RZ(-a), RX(b), T(0, -1.1, 0)), c, { al: sin(t * 7) * 1.6, ar: cos(t * 6) * 1.7, ll: sin(t * 5 + 1) * 1.1, lr: cos(t * 8) * 1.1 }),
    glow: (x, y, z, r, c, k = 1) => { const w = [0, 1, 2].map((i) => P[i] * x + P[3 + i] * y + P[6 + i] * z + P[9 + i]), q = rgb(c); o.glow.push(...w, r, q[0] * k, q[1] * k, q[2] * k, 0); },
    // a kit of its own at x, y, z, turned and scaled, for things built from several boxes that move as one
    at: (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => kit(o, chain(P, T(x, y, z), RY(ry), RX(rx), RZ(rz), S(s))),
  });

  /* ---------- Build the world ---------- */

  const GAP = 28, UP = 0.35, FRONT = -5.4;
  const world = new Pile(4000), live = new Pile(1600);
  const stops = [...games.map((g) => ({ g, scene: RoadScenes[g.slug] || RoadScenes.plain, c: g.accent })), { scene: RoadScenes.end, c: "#9b7bff" }];
  stops.forEach((s, i) => {
    s.x = i * GAP;
    s.P = T(s.x, UP, FRONT);
    s.from = world.n;
    const k = kit(world, s.P);
    k.b(0, -UP, -7, 18.9, 0.24, 14.9, "#8f88b5");
    k.b(0, -0.12, -7, 18.4, 0.12, 14.4, s.scene.ground);
    s.scene.build(k);
    // street lights between the plots
    const e = kit(world, T(s.x + GAP / 2, 0, FRONT - 0.4));
    e.b(0, 0, 0, 0.2, 5, 0.2, "#4a4570"); e.b(0, 4.9, 0.7, 0.2, 0.14, 1.6, "#4a4570"); e.b(0, 4.74, 1.3, 0.42, 0.16, 0.6, "#ffe2a0", 1);
    e.glow(0, 4.7, 1.3, 3, "#ffc766", 0.7);
    s.to = world.n;
    // The ground went in first. Draw it last, so the parts of it that things stand on can be skipped.
    const f = world.f.subarray(s.from * 16, s.to * 16), n = s.to - s.from, was = f.slice();
    for (let j = 0; j < n; j++) f.set(was.subarray(j * 16, j * 16 + 16), (n - 1 - j) * 16);
  });

  function truck(x, z, speed, t) {
    const j = Math.min(0.05, Math.abs(speed) * 0.004) * sin(t * 40), k = kit(live, chain(T(x, j, z), RZ(clamp(speed * 0.0022, -0.05, 0.05))));
    k.b(-0.7, 0.55, 0, 4.4, 0.24, 1.9, "#25233d");
    k.b(-1.35, 0.8, 0, 3.1, 1.5, 1.9, "#12101f", 2);
    k.b(-1.35, 2.3, 0, 2.3, 0.18, 1.2, "#2e2a4a");
    k.b(-1.35, 1.2, 0, 3.14, 0.3, 1.94, "#f2c94c");
    k.b(1, 0.7, 0, 1.5, 1.9, 1.9, "#f2c94c");
    k.b(1.95, 0.7, 0, 0.6, 1, 1.86, "#f2c94c");
    k.b(1.16, 1.65, 0, 1.22, 0.75, 1.94, "#8fd6ff", 2);
    k.b(1, 2.6, 0, 1.5, 0.12, 1.9, "#ffe08a");
    for (const s of [-0.62, 0.62]) { k.b(2.26, 0.95, s, 0.08, 0.36, 0.4, "#fffbe0", 1); k.b(-2.94, 0.95, s, 0.08, 0.3, 0.36, "#ff3b3b", 1); k.glow(2.5, 1.1, s, 1.7, "#fff0b8", 0.9); k.glow(-3.1, 1.1, s, 1.4, "#ff3b3b", 0.8); }
    for (const wx of [-2.1, -0.9, 1.5]) for (const s of [-0.85, 0.85]) k.r(wx, 0.42, s, 0.86, 0.86, 0.34, "#1a1828", 0, 0, -x * 2.2);
  }

  /* ---------- Shaders ---------- */

  // Bright colours level off, then the screen's own curve. A processor is slow at powers, so it gets sums and roots that come to the same.
  const TONE = soft ? "c=sqrt(1.-1./(1.+c*(1.5+c*(1.125+c*(.5625+c*(.2109+c*.0633))))));vec3 q=sqrt(c);c=.7906*c+.2947*q-.0853*sqrt(q);" : "c=pow(1.-exp(-c*1.5),vec3(.4545));";
  // Shared by all of them. uNs is a square of random numbers, for dirt, wear and ripples.
  const COMMON = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2DShadow;
  uniform vec3 uEye,uSun,uFoc,uFog; uniform vec2 uFogR,uFogL; uniform mat4 uSVP; uniform sampler2DShadow uSh; uniform sampler2D uNs; uniform vec4 uLp[4]; uniform vec3 uLc[4]; uniform float uT;
  vec2 ns2(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(uNs,(i+f*f*(3.-2.*f)+.5)/256.,0.).rg;}
  float ns(vec2 p){return ns2(p).r;}
  float tap(vec3 c,float x,float y){return textureLod(uSh,vec3(c.x+x*.0008,c.y+y*.0008,c.z),0.);}
  float shade(vec3 w,vec3 n){
    vec3 c=(uSVP*vec4(w+n*.07,1.)).xyz*.5+.5; if(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.)return 1.; c.z-=.0012;
  #ifdef MIRROR
    return tap(c,0.,0.);
  #else
    // four corners first; the five between them only matter at the edge of a shadow
    float r=tap(c,-1.,-1.)+tap(c,1.,-1.)+tap(c,-1.,1.)+tap(c,1.,1.); if(r<.001||r>3.999)return r*.25;
    return (r+tap(c,0.,0.)+tap(c,0.,-1.)+tap(c,0.,1.)+tap(c,-1.,0.)+tap(c,1.,0.))/9.;
  #endif
  }
  float away(vec3 w){float dx=w.x-uFoc.x;return max(smoothstep(uFogR.x,uFogR.y,max(dx,0.)+max(0.,-w.z-19.)*.7+max(0.,w.z-8.)*1.5),smoothstep(uFogL.x,uFogL.y,-dx));}
  vec3 tone(vec3 c){${TONE}c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.26),0.);return mix(c,c*c*(3.-2.*c),.4);}
  `;
  const BOX_V = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c0; layout(location=3) in vec3 c1; layout(location=4) in vec3 c2; layout(location=5) in vec3 t; layout(location=6) in vec4 col;
  uniform mat4 uVP; uniform vec2 uShift; out vec3 vW,vN,vL,vS; out vec4 vC;
  void main(){vec3 w=c0*p.x+c1*p.y+c2*p.z+t;vN=normalize(c0*n.x/dot(c0,c0)+c1*n.y/dot(c1,c1)+c2*n.z/dot(c2,c2));vW=w;vC=vec4(pow(col.rgb,vec3(2.2)),col.a);vL=p;vS=vec3(length(c0),length(c1),length(c2));
  #ifdef MIRROR
    w.y=-w.y;
  #endif
  gl_Position=uVP*vec4(w,1.);gl_Position.xy+=uShift*gl_Position.w;}`;
  const BOX_F = COMMON + `in vec3 vW,vN,vL,vS; in vec4 vC; out vec4 o;
  void main(){
    float a=away(vW); if(a>=1.){o=vec4(uFog,1.);return;}   // lost in the dark: nothing else to work out
    vec3 N=vN,b=vC.rgb,c; float m=floor(vC.a+.5);
    if(m==1.)c=b*2.1;   // lights
    else{
      vec3 d=(.5-abs(vL))*vS; float e=max(min(d.x,d.y),min(max(d.x,d.y),d.z)),rim=(1.-smoothstep(.0,.055,e))*step(.12,min(vS.x,min(vS.y,vS.z)));
      if(m==3.){float w=sin(vW.x*1.7+uT*1.1+sin(vW.z*1.3+uT*.7)*1.2)*sin(vW.z*1.9-uT*.9);b*=.8+.5*smoothstep(.45,.95,w);}
      vec3 L=mix(vec3(.085,.07,.18),vec3(.24,.235,.50),N.y*.5+.5);
      float sh=shade(vW,N); L+=vec3(.95,.98,1.35)*max(dot(N,uSun),0.)*sh*1.3;
      for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vW;float r2=dot(l,l);L+=uLc[i]/(1.+r2*uLp[i].w)*(max(dot(N,l)*inversesqrt(r2),0.)*.9+.1);}
      L*=mix(.62,1.,smoothstep(.2,1.7,vW.y));
      c=b*L*(1.+.45*rim);
      if(m>1.){   // glass and water shine
        vec3 V=normalize(uEye-vW),R=reflect(-V,N),s=vec3(0.); float f=pow(1.-max(dot(N,V),0.),3.);
        for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vW;float r2=dot(l,l);s+=uLc[i]/(1.+r2*uLp[i].w)*pow(max(dot(R,l)*inversesqrt(r2),0.),30.);}
        c+=(m==2.?vec3(.05,.05,.12)*(.1+2.*f):vec3(.10,.11,.24)*(.2+f))+s*.8+vec3(.9,.95,1.2)*pow(max(dot(R,uSun),0.),50.)*sh;
      }
    }
    c=tone(c);
  #ifdef MIRROR
    c*=exp(-vW.y*.16);
  #endif
    o=vec4(mix(c,uFog,a),1.);
  }`;
  const DEPTH_V = `#version 300 es
  layout(location=0) in vec3 p; layout(location=2) in vec3 c0; layout(location=3) in vec3 c1; layout(location=4) in vec3 c2; layout(location=5) in vec3 t; uniform mat4 uSVP; void main(){gl_Position=uSVP*vec4(c0*p.x+c1*p.y+c2*p.z+t,1.);}`;
  const DEPTH_F = `#version 300 es
  precision mediump float; void main(){}`;
  const FLAT_V = `#version 300 es
  layout(location=0) in vec2 p; uniform mat4 uVP; uniform vec2 uShift; uniform vec4 uRect; uniform float uY; out vec3 vW; out vec2 vU;
  void main(){vU=p;vW=vec3(mix(uRect.x,uRect.z,p.x),uY,mix(uRect.y,uRect.w,p.y));gl_Position=uVP*vec4(vW,1.);gl_Position.xy+=uShift*gl_Position.w;}`;
  const FLOOR_F = COMMON + `in vec3 vW; in vec2 vU; uniform vec3 uTruck,uMd,uMr,uMu; uniform float uMs,uMk; out vec4 o;
  void main(){
    float a=away(vW); vec3 V=normalize(uEye-vW),Rm=vec3(-V.x,V.y,-V.z),mo=vec3(0.);
    // the moon, lying in the wet road
    vec2 q=vec2(dot(Rm,uMr),dot(Rm,uMu))/uMs;
    if(uMk>0.&&dot(q,q)<18.&&dot(Rm,uMd)>0.){
      q.x+=(ns(vec2(q.y*9.+uT*.35,q.x*1.5))-.5)*.16;
      float disc=smoothstep(1.06,.96,length(q)),bite=smoothstep(.80,.88,length(q-vec2(.42,.2)));
      mo=(vec3(.80,.72,1.)*disc*bite*(.72+.28*ns(vec2(q.x*2.,q.y*14.-uT*.5)))+vec3(.30,.22,.62)*.34*exp(-dot(q,q)*.30))*uMk;
    }
    if(a>=1.){o=vec4(uFog+mo,1.);return;}
    float g=ns(vW.xz*21.),n=ns(vW.xz*2.3),road=smoothstep(7.3,7.15,vW.z)*smoothstep(-5.,-4.85,vW.z);
    vec2 j=(ns2(vW.xz*5.)-.5)*.03; vec3 N=normalize(vec3(j.x,1.,j.y)),R=reflect(-V,N);
    vec3 b=mix(vec3(.010,.009,.024),vec3(.017,.016,.026),road)*(.6+.8*g);
    vec3 L=vec3(.55,.56,.95)*(.45+.9*shade(vW,vec3(0,1,0))),sp=vec3(0.);
    for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vW;float r2=dot(l,l);vec3 k=uLc[i]/(1.+r2*uLp[i].w);l*=inversesqrt(r2);L+=k*2.2*l.y;float s=max(dot(R,l),0.);s*=s;float s8=s*s;s8*=s8;sp+=k*s8*s8*s8*s*.8;}   // to the power of 26
    vec2 h=vW.xz-uTruck.xz-vec2(2.4,0.); if(h.x>0.)L+=vec3(1.,.86,.55)*26.*smoothstep(0.,1.6,h.x)*exp(-h.x*.2-h.y*h.y/(.35+.11*h.x*h.x));
    vec3 c=b*L+sp*(.35+.65*n);
    float paint=(step(fract(vW.x/4.),.55)*smoothstep(.13,.1,abs(vW.z-2.35))+smoothstep(.1,.07,abs(vW.z-6.8)))*road;
    if(paint>0.){paint=clamp(paint*smoothstep(.12,.42,ns(vW.xz*8.)*.7+ns(vW.xz*2.)*.4),0.,1.);c=mix(c,vec3(.62,.56,.42)*(L*.16+.05),paint*.95);}
    float f=pow(1.-max(dot(N,V),0.),2.),alpha=1.-clamp(mix(.30,.40,road)*(.7+.5*n)+f*.45,0.,.75)*(1.-paint*.7);
    o=vec4(mix(tone(c),uFog,a)+mo,mix(alpha,1.,max(a,length(mo)*.6)));
  }`;
  const PAINT_F = COMMON + `in vec3 vW; in vec2 vU; uniform sampler2D uTex; uniform vec3 uTint; out vec4 o;
  void main(){
    float k=texture(uTex,vU).r,wear=smoothstep(.0,.2,ns(vW.xz*7.)*.75+ns(vW.xz*1.7)*.42-.06)*mix(.82,1.,ns(vW.xz*24.)); if(k*wear<.02)discard;
    vec3 L=vec3(.55,.56,.95)*(.35+.65*shade(vW,vec3(0,1,0)))*.8; for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vW;float r2=dot(l,l),at=1./(1.+r2*uLp[i].w);L+=uLc[i]*at*.55*l.y/sqrt(r2);}
    o=vec4(tone(uTint*L),k*wear*.96*(1.-away(vW)));
  }`;
  const GLOW_V = `#version 300 es
  layout(location=0) in vec2 p; layout(location=1) in vec4 a; layout(location=2) in vec4 c; uniform mat4 uVP; uniform vec2 uShift; uniform vec3 uR,uU; out vec2 vU; out vec4 vC; out vec3 vW;
  void main(){vU=p*2.-1.;vC=c;vW=a.xyz;gl_Position=uVP*vec4(a.xyz+(uR*vU.x+uU*vU.y)*a.w*.5,1.);gl_Position.xy+=uShift*gl_Position.w;}`;
  const GLOW_F = COMMON + `in vec2 vU; in vec4 vC; in vec3 vW; out vec4 o; void main(){float r=max(0.,1.-length(vU));o=vec4(vC.rgb*r*r*r*.85*(1.-away(vW)),0.);}`;

  // All of them are prepared side by side, off to one side where the browser can, so the page doesn't freeze.
  const aside = gl.getExtension("KHR_parallel_shader_compile"), programs = [];
  const program = (v, f) => {
    const p = gl.createProgram(), pr = { p, at: {}, s: [] };
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); pr.s.push(s);
    }
    gl.linkProgram(p); programs.push(pr);
    return pr;
  };
  const compiled = () => !aside || programs.every(({ p }) => gl.getProgramParameter(p, aside.COMPLETION_STATUS_KHR));
  const check = ({ p, at, s }) => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(s.map((x) => gl.getShaderInfoLog(x)).join("") || gl.getProgramInfoLog(p));
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); at[n] = gl.getUniformLocation(p, n); }
  };
  const mirrored = (src) => src.replace("#version 300 es", "#version 300 es\n#define MIRROR");
  const box = program(BOX_V, BOX_F), mirror = program(mirrored(BOX_V), mirrored(BOX_F)), depth = program(DEPTH_V, DEPTH_F), floor = program(FLAT_V, FLOOR_F), paint = program(FLAT_V, PAINT_F), halo = program(GLOW_V, GLOW_F);

  const cube = [];
  for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of s > 0 ? q : q.slice().reverse()) { const p = [0, 0, 0], n = [0, 0, 0]; p[ax] = s / 2; p[u] = a / 2; p[v] = b / 2; n[ax] = s; cube.push(...p, ...n); }
  }
  const buffer = (data, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
  const cubeBuf = buffer(new Float32Array(cube)), quadBuf = buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
  const attr = (loc, size, stride, off, div) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(loc, div); };
  const boxes = (data, use) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, cubeBuf); attr(0, 3, 6, 0, 0); attr(1, 3, 6, 3, 0);
    const set = { vao, b: buffer(data, use), from: -1 };
    aim(set, 0);
    return set;
  };
  // Point a set of boxes at the first one to draw.
  const aim = (set, from) => {
    if (set.from === from) return;
    set.from = from; gl.bindVertexArray(set.vao); gl.bindBuffer(gl.ARRAY_BUFFER, set.b);
    for (const [loc, size, off] of [[2, 3, 0], [3, 3, 3], [4, 3, 6], [5, 3, 9], [6, 4, 12]]) attr(loc, size, 16, from * 16 + off, 1);
  };
  const still = boxes(world.f.subarray(0, world.n * 16)), moving = boxes(live.f, gl.DYNAMIC_DRAW);
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); attr(0, 2, 2, 0, 0);
  const glowVao = gl.createVertexArray(); gl.bindVertexArray(glowVao); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); attr(0, 2, 2, 0, 0);
  const glowBuf = buffer(new Float32Array(8 * 400), gl.DYNAMIC_DRAW); attr(1, 4, 8, 0, 1); attr(2, 4, 8, 4, 1);

  const SM = 2048, shTex = gl.createTexture(), shFb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, shTex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
  for (const [k, v] of [["TEXTURE_MIN_FILTER", "LINEAR"], ["TEXTURE_MAG_FILTER", "LINEAR"], ["TEXTURE_WRAP_S", "CLAMP_TO_EDGE"], ["TEXTURE_WRAP_T", "CLAMP_TO_EDGE"], ["TEXTURE_COMPARE_MODE", "COMPARE_REF_TO_TEXTURE"], ["TEXTURE_COMPARE_FUNC", "LEQUAL"]]) gl.texParameteri(gl.TEXTURE_2D, gl[k], gl[v]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shFb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const dirt = new Uint8Array(131072).map((_, i) => { const n = i >> 1, v = sin((n % 256) * 127.1 + (n >> 8) * 311.7 + (i & 1) * 74.7) * 43758.5453; return (v - Math.floor(v)) * 256; });
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 256, 256, 0, gl.RG, gl.UNSIGNED_BYTE, dirt);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  /* ---------- Names, painted on the road ---------- */

  const nameTex = new Map(), board = document.createElement("canvas"), W = (board.width = 1024), H = (board.height = 384), pen = board.getContext("2d", { alpha: false });
  function paintName(g) {
    const words = g.name.toUpperCase().split(" "), lines = [];
    for (const w of words) { const l = lines[lines.length - 1]; if (l && (l.length < 4 || w.length < 3) && l.length + w.length < 9) lines[lines.length - 1] = l + " " + w; else lines.push(w); }
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = "#000"; pen.fillRect(0, 0, W, H);
    pen.font = "900 200px Unbounded, sans-serif"; pen.fillStyle = "#fff";
    const m = lines.map((l) => { const t = pen.measureText(l), w = t.actualBoundingBoxLeft + t.actualBoundingBoxRight, h = t.actualBoundingBoxAscent + t.actualBoundingBoxDescent; return { l, t, w, h, k: h / w }; });
    const gap = 26, sum = m.reduce((a, b) => a + b.k, 0), room = H - 8 - gap * (lines.length - 1);
    let y = 4;
    for (const { l, t, w, h, k } of m) { const hh = (room * k) / sum; pen.setTransform((W - 8) / w, 0, 0, hh / h, 4, y); pen.fillText(l, t.actualBoundingBoxLeft, t.actualBoundingBoxAscent); y += hh + gap; }
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, board);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ani = gl.getExtension("EXT_texture_filter_anisotropic"); if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    nameTex.set(g.slug, tex);
  }
  // The nearest three straight away, the rest one by one in quiet moments, or after 0.4 seconds when there are none.
  function paintNames() {
    const left = stops.filter((s) => s.g), show = () => { dirty = true; next(); };
    const quiet = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 60);
    const nearest = () => {   // paints one, and says whether it's in sight
      const x = roadX(P); left.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
      const s = left.shift(); paintName(s.g); return Math.abs(s.x - x) < 3 * GAP;
    };
    const more = () => { if (!left.length) return; if (nearest()) show(); quiet(more); };
    for (let i = 0; i < 3 && left.length; i++) nearest();
    show(); quiet(more);
  }

  /* ---------- Camera ---------- */

  const m4 = (A, B) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += A[k * 4 + j] * B[i * 4 + k]; return r; };
  const norm = (v) => { const l = hypot(...v); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const look = (e, c, u) => { const z = norm(e.map((v, i) => v - c[i])), x = norm(cross(u, z)), y = cross(z, x); return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]), x, y }; };
  const persp = (f, a, n, r) => { const t = 1 / tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0]); };
  const ortho = (s, n, r) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (r - n), 0, 0, 0, -(r + n) / (r - n), 1]);

  const SUN = norm([-0.42, 0.78, 0.5]);
  const back = [-sin(YAW), 0, cos(YAW)], right = [cos(YAW), 0, sin(YAW)];
  // Where the moon hangs, so its reflection lands in the empty part of the road.
  const moonAt = (el, side) => {
    const d = norm([-back[0] * cos(el) + right[0] * side, sin(el), -back[2] * cos(el) + right[2] * side]);
    const r = norm(cross([0, 1, 0], d)).map((v) => -v);
    return { d, r, u: cross(r, d).map((v) => -v) };
  };
  const moonWide = moonAt(0.4, -0.3), moonTall = moonAt(0.66, -0.055);
  const FOG = [10 / 255, 9 / 255, 24 / 255];
  const canvas = gl.canvas;
  let quality = 1, calm = reduce || soft, slow = 1, since = 0, dirty = true, P = 0, prevX = 0, speed = 0, last = 0, clock = 4;
  const stopX = (i) => (i <= 0 ? -5 : (i - 1) * GAP), roadX = (p) => { const i = Math.min(count - 2, Math.floor(p)); return lerp(stopX(i), stopX(i + 1), p - i); };

  function resize() {
    // 4 million dots is plenty, even on a 4K screen. Without a graphics chip, 0.3 million while the picture moves.
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 2 : 1.5, Math.sqrt((frame.small ? 3e5 : 4e6) / (w * h))) * (frame.small ? quality : 1);
    const x = Math.round(w * d), y = Math.round(h * d);
    if (canvas.width !== x || canvas.height !== y) { canvas.width = x; canvas.height = y; }
  }

  // Text fades before it can slide over the header or the route.
  const panels = [...main.children].map((s) => s.querySelector(".panel"));
  const ramp = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  function fade(at) {
    panels.forEach((el, n) => {
      const d = at - n;
      if (Math.abs(d) < 1.1) el.style.opacity = d > 0 ? 1 - ramp(0.1, 0.42, d) : 1 - ramp(0.03, 0.13, -d);
    });
  }

  // The scenes wind down a while after the last touch, sooner behind another window, and right away under the popup.
  // From then on nothing runs at all until the visitor comes back.
  const REST = 15000, BEHIND = 4000;   // milliseconds
  let asked = 0, timer = 0, used = 0, front = true, pace = calm ? 0 : 1;
  const next = () => { clearTimeout(timer); timer = 0; asked ||= requestAnimationFrame(frame); };
  const wake = (e) => { used = performance.now(); if (e.type === "scroll" || !timer && !calm) next(); };

  function frame(now) {
    asked = 0;
    const gap = now - last, goal = want();
    if (gap < (!soft && (frame.drove || dirty || goal !== frame.goal) ? 10 : 30)) return next();   // a fast screen doesn't need every refresh
    last = now;
    const dt = gap > 250 ? 0.016 : Math.min(0.05, gap / 1000);
    // A computer that can't keep up gets the light way of drawing too, and if that's still too much, fewer dots.
    if (gap < 250 && (!soft || frame.drove)) {
      slow += (gap / (frame.drove && !soft ? 16.7 : 33.4) - slow) * 0.05; since += gap;
      if (since > (soft ? 1500 : 3000) && slow > 1.55 && quality > 0.5) { if (soft) quality *= 0.8; soft = calm = true; since = 0; slow = 1; }
    }
    if (goal !== frame.goal) fade((frame.goal = goal));
    // The truck chases the scroll position, then brakes evenly to a stop instead of creeping the last bit.
    const far = Math.abs(goal - P), step = Math.max(far * (1 - Math.exp(-dt * (soft ? 9 : 4.6))), Math.sqrt(far * (soft ? 5 : 1.2)) * dt);
    P = reduce || far <= step ? goal : P + Math.sign(goal - P) * step;
    const drive = P !== goal || P !== frame.p || (!soft && Math.abs(speed) > 1);
    if (frame.drove && !drive) {
      speed = 0; dirty = true;   // one last picture, with the truck standing straight
      if (soft) { frame.drove = false; timer = setTimeout(next, 100); return; }   // the sharp one, unless the page scrolls on
    }
    if (soft && frame.small !== drive) { frame.small = drive; dirty = true; }
    const rest = calm || Lunate.dialog.open || performance.now() - used > (front ? REST : BEHIND);
    pace = clamp(pace + (rest ? -dt / 1.2 : dt / 0.5));
    clock += dt * ramp(0, 1, pace);
    if (drive || pace || dirty) draw(dt);
    frame.p = P; frame.drove = drive;
    if (drive) next(); else if (pace) timer = setTimeout(next, 27 - (performance.now() - now));
  }

  function draw(dt) {
    if (dirty) resize();
    dirty = false;
    const i = Math.min(count - 2, Math.floor(P)), f = P - i, x = roadX(P), t = clock;
    speed = reduce ? 0 : lerp(speed, (x - prevX) / dt, 1 - Math.exp(-dt * 13.4)); prevX = x;
    const aspect = canvas.width / canvas.height, tall = aspect < 1, th = tan(FOV / 2), intro = clamp(1 - P);
    const travel = i > 0 ? sin(f * PI) * 0.16 : 0, zoom = 1 + travel + intro * (tall ? 0.34 : 0.62);
    const dist = Math.max((tall ? 19.6 : 32.5) / (2 * th * aspect), (tall ? 33 : 21.2) / (2 * th)) * zoom;
    const shift = tall ? [lerp(0.36, 0.2, intro), lerp(0.1, 0.16, intro)] : [lerp(0.42, 0.14, intro), lerp(-0.52, -0.34, intro)];
    const foc = [x, 0, 0], eye = [x + back[0] * cos(PITCH) * dist, sin(PITCH) * dist, back[2] * cos(PITCH) * dist];
    const view = look(eye, foc, [0, 1, 0]), VP = m4(persp(FOV, aspect, 5, dist + 160), view.m);
    const size = 25 * Math.min(1.7, zoom * (tall ? 1.05 : 1)), sc = [x - 2, 0, -6], sv = look(sc.map((v, k) => v + SUN[k] * 60), sc, [0, 1, 0]), SVP = m4(ortho(size, 1, 130), sv.m);
    const fogR = [lerp(17, 34, intro), lerp(31, 66, intro)], fogL = [lerp(10.5, 30, intro), lerp(16.5, 50, intro)];

    // Only the stops in sight, and those just to the left whose shadows still reach in.
    const near = stops.filter((s) => s.x - x < fogR[1] + 10 && x - s.x < fogL[1] + 17), from = near[0].from, many = near[near.length - 1].to - from;
    live.clear();
    near.forEach((s) => Math.abs(s.x - x) < 24 + intro * 26 && s.scene.live(kit(live, s.P), t));
    const tx = x + (tall ? 0.4 : 3.4); truck(tx, 4.75, speed, t);
    gl.bindBuffer(gl.ARRAY_BUFFER, moving.b);
    gl.bufferData(gl.ARRAY_BUFFER, live.f.subarray(0, live.n * 16), gl.DYNAMIC_DRAW);

    const lights = stops.flatMap((s) => { const c = rgb(s.c); return [{ d: Math.abs(s.x - x), p: [s.x - 1, 6.5, -6.5, 0.03], c: c.map((v) => (0.45 + v) * 1.05) }, { d: Math.abs(s.x + GAP / 2 - x) + 2, p: [s.x + GAP / 2, 4.6, -4.4, 0.07], c: [2.2, 1.45, 0.62] }]; }).sort((a, b) => a.d - b.d).slice(0, 4);
    const lp = new Float32Array(lights.flatMap((l) => l.p)), lc = new Float32Array(lights.flatMap((l) => l.c));
    const use = (pr) => {
      const a = pr.at; gl.useProgram(pr.p);
      gl.uniformMatrix4fv(a.uVP, false, VP); gl.uniform2fv(a.uShift, shift); gl.uniform3fv(a.uEye, eye); gl.uniform3fv(a.uSun, SUN); gl.uniform3fv(a.uFoc, foc); gl.uniform3fv(a.uFog, FOG); gl.uniform2fv(a.uFogR, fogR); gl.uniform2fv(a.uFogL, fogL);
      gl.uniformMatrix4fv(a.uSVP, false, SVP); gl.uniform1i(a.uSh, 0); gl.uniform4fv(a.uLp, lp); gl.uniform3fv(a.uLc, lc); gl.uniform1f(a.uT, t); gl.uniform1i(a.uNs, 2);
      return a;
    };
    aim(still, from);
    const drawBoxes = () => { gl.bindVertexArray(moving.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, live.n); gl.bindVertexArray(still.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, many); };

    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.at.uSVP, false, SVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); drawBoxes(); gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(...FOG, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex);
    // The boxes first, then their reflections and the road: whatever the boxes cover is never worked out.
    use(box); drawBoxes();
    use(mirror); gl.frontFace(gl.CW); drawBoxes(); gl.frontFace(gl.CCW);

    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.disable(gl.CULL_FACE);
    let a = use(floor); gl.uniform4f(a.uRect, x - 220, -190, x + fogR[1], 60); gl.uniform1f(a.uY, 0); gl.uniform3f(a.uTruck, tx, 0, 4.75); const mn = tall ? moonTall : moonWide; gl.uniform3fv(a.uMd, mn.d); gl.uniform3fv(a.uMr, mn.r); gl.uniform3fv(a.uMu, mn.u); gl.uniform1f(a.uMs, 0.066); gl.uniform1f(a.uMk, tall ? 0 : clamp(count - 1.35 - P) );
    gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    a = use(paint); gl.uniform1i(a.uTex, 1); gl.uniform1f(a.uY, 0.012); gl.depthMask(false); gl.activeTexture(gl.TEXTURE1);
    for (const s of near) if (s.g && nameTex.has(s.g.slug)) { gl.bindTexture(gl.TEXTURE_2D, nameTex.get(s.g.slug)); gl.uniform4f(a.uRect, s.x - 10.6, -4.35, s.x + 4.6, 1.75); gl.uniform3f(a.uTint, 0.95, 0.9, 0.78); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

    gl.blendFunc(gl.ONE, gl.ONE);
    const gd = new Float32Array([...world.glow, ...live.glow].slice(0, 3200)); a = use(halo); gl.uniform3fv(a.uR, view.x); gl.uniform3fv(a.uU, view.y);
    gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf); gl.bufferData(gl.ARRAY_BUFFER, gd, gl.DYNAMIC_DRAW); gl.bindVertexArray(glowVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, gd.length / 8);
    gl.depthMask(true); gl.disable(gl.BLEND);

    if (frame.shown === P) return;
    const at = Math.round((frame.shown = P)) - 1;
    route.style.setProperty("--p", clamp((P - 1) / games.length + 0.012));
    if (frame.at !== at) mark((frame.at = at));
  }

  /* ---------- Start: once the shaders are ready, giving the lettering a moment to arrive as well ---------- */

  const lettering = document.fonts.load("900 100px Unbounded", "ABC").catch(() => {});
  while (!compiled()) await pause(8);
  programs.forEach(check);
  await Promise.race([lettering, pause(900)]);
  P = frame.p = want(); prevX = roadX(P); used = performance.now();
  lettering.then(paintNames);
  for (const e of ["scroll", "wheel", "pointermove", "pointerdown", "touchstart", "keydown"]) addEventListener(e, wake, { passive: true });
  addEventListener("focus", (e) => { front = true; wake(e); });
  addEventListener("blur", () => (front = false));
  Lunate.dialog.addEventListener("close", wake);
  const redraw = () => { dirty = true; next(); };
  document.addEventListener("visibilitychange", () => { used = performance.now(); redraw(); });
  let later = 0;
  const resized = () => { clearTimeout(later); if (soft) later = setTimeout(redraw, 120); else redraw(); };
  addEventListener("resize", resized);
  new ResizeObserver(resized).observe(canvas);
  requestAnimationFrame(() => document.body.classList.add("ready"));
})();
