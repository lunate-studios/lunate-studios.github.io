/* The night road: a small WebGL2 renderer for boxes, with moonlight, shadows and a glossy black road
   that reflects everything. No libraries. Scrolling the page drives the truck. */
(() => {
  "use strict";
  const { games, compact, esc, reduce, totalPlays, members, updated, playLink, site } = Lunate;
  const $ = (s) => document.querySelector(s);
  const { sin, cos, PI, tan, hypot } = Math;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, f) => a + (b - a) * f;

  /* ---------- The page: one section per stop ---------- */

  const main = $("#road");
  const millions = Math.floor(totalPlays / 1e6);
  main.innerHTML =
    `<section id="start" style="--img:url(${games[0].images[0].src})"><div class="panel wide">
      <h1>Lunate <br>Studios</h1>
      <p>Roblox games about satisfying jobs, real physics and big upgrades. Over ${millions} million plays so far.</p>
      <a class="drive" href="#${games[0].slug}">Scroll to drive <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v15M5 13l7 7 7-7"/></svg></a>
    </div></section>` +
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
      <p style="color:var(--muted);font-size:.86rem">Play counts from Roblox, ${updated}.</p></div></section>`;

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

  const gl = $("#gl").getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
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
    const k = kit(world, s.P);
    k.b(0, -UP, -7, 18.9, 0.24, 14.9, "#8f88b5");
    k.b(0, -0.12, -7, 18.4, 0.12, 14.4, s.scene.ground);
    s.scene.build(k);
    // street lights between the plots
    const e = kit(world, T(s.x + GAP / 2, 0, FRONT - 0.4));
    e.b(0, 0, 0, 0.2, 5, 0.2, "#4a4570"); e.b(0, 4.9, 0.7, 0.2, 0.14, 1.6, "#4a4570"); e.b(0, 4.74, 1.3, 0.42, 0.16, 0.6, "#ffe2a0", 1);
    e.glow(0, 4.7, 1.3, 3, "#ffc766", 0.7);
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

  const COMMON = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2DShadow;
  uniform vec3 uEye,uSun,uFoc,uFog; uniform vec2 uFogR,uFogL; uniform mat4 uSVP; uniform sampler2DShadow uSh; uniform vec4 uLp[4]; uniform vec3 uLc[4]; uniform float uT;
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float shade(vec3 w,vec3 n){vec4 s=uSVP*vec4(w+n*.07,1.);vec3 c=s.xyz*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.)return 1.;float r=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)r+=texture(uSh,vec3(c.xy+vec2(i,j)*.0008,c.z-.0012));return r/9.;}
  float away(vec3 w){float dx=w.x-uFoc.x;return max(smoothstep(uFogR.x,uFogR.y,max(dx,0.)+max(0.,-w.z-19.)*.7+max(0.,w.z-8.)*1.5),smoothstep(uFogL.x,uFogL.y,-dx));}
  vec3 tone(vec3 c){c=pow(1.-exp(-c*1.5),vec3(.4545));c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.26),0.);return mix(c,c*c*(3.-2.*c),.4);}
  `;
  const BOX_V = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c0; layout(location=3) in vec3 c1; layout(location=4) in vec3 c2; layout(location=5) in vec3 t; layout(location=6) in vec4 col;
  uniform mat4 uVP; uniform float uMirror; uniform vec2 uShift; out vec3 vW,vN,vL,vS; out vec4 vC;
  void main(){vec3 w=c0*p.x+c1*p.y+c2*p.z+t;vN=normalize(c0*n.x/dot(c0,c0)+c1*n.y/dot(c1,c1)+c2*n.z/dot(c2,c2));vW=w;vC=col;vL=p;vS=vec3(length(c0),length(c1),length(c2));
  if(uMirror>.5)w.y=-w.y;gl_Position=uVP*vec4(w,1.);gl_Position.xy+=uShift*gl_Position.w;}`;
  const BOX_F = COMMON + `in vec3 vW,vN,vL,vS; in vec4 vC; uniform float uMirror; out vec4 o;
  void main(){
    vec3 N=normalize(vN),V=normalize(uEye-vW),b=pow(vC.rgb,vec3(2.2)); float m=floor(vC.a+.5);
    vec3 d=(.5-abs(vL))*vS; float e=max(min(d.x,d.y),min(max(d.x,d.y),d.z)); float small=min(vS.x,min(vS.y,vS.z));
    float rim=(1.-smoothstep(.0,.055,e))*step(.12,small);
    if(m==3.){float w=sin(vW.x*1.7+uT*1.1+sin(vW.z*1.3+uT*.7)*1.2)*sin(vW.z*1.9-uT*.9);b*=.8+.5*smoothstep(.45,.95,w);}
    vec3 L=mix(vec3(.085,.07,.18),vec3(.24,.235,.50),N.y*.5+.5);
    float sh=shade(vW,N); L+=vec3(.95,.98,1.35)*max(dot(N,uSun),0.)*sh*1.3;
    vec3 spec=vec3(0.),R=reflect(-V,N);
    for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vW;float r2=dot(l,l),at=1./(1.+r2*uLp[i].w);l/=sqrt(r2);L+=uLc[i]*at*(max(dot(N,l),0.)*.9+.1);spec+=uLc[i]*at*pow(max(dot(R,l),0.),30.);}
    L*=mix(.62,1.,smoothstep(.2,1.7,vW.y));
    vec3 c=b*L*(1.+.45*rim);
    if(m==1.)c=b*2.1;
    if(m==2.||m==3.){float f=pow(1.-max(dot(N,V),0.),3.);c+=(m==2.?vec3(.05,.05,.12)*(.1+2.*f):vec3(.10,.11,.24)*(.2+f))+spec*.8+vec3(.9,.95,1.2)*pow(max(dot(R,uSun),0.),50.)*sh;}
    c=tone(c); float a=away(vW);
    if(uMirror>.5)c*=exp(-vW.y*.16);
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
    vec3 V=normalize(uEye-vW); float g=ns(vW.xz*21.),n=ns(vW.xz*2.3);
    vec3 N=normalize(vec3((ns(vW.xz*5.)-.5)*.03,1.,(ns(vW.zx*5.+7.)-.5)*.03)),R=reflect(-V,N);
    float road=smoothstep(7.3,7.15,vW.z)*smoothstep(-5.,-4.85,vW.z),sh=shade(vW,vec3(0,1,0));
    vec3 b=mix(vec3(.010,.009,.024),vec3(.017,.016,.026),road)*(.6+.8*g);
    vec3 L=vec3(.55,.56,.95)*(.45+.9*sh),sp=vec3(0.);
    for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vW;float r2=dot(l,l),at=1./(1.+r2*uLp[i].w);l/=sqrt(r2);L+=uLc[i]*at*2.2*l.y;sp+=uLc[i]*at*pow(max(dot(R,l),0.),26.)*.8;}
    vec2 h=vW.xz-uTruck.xz-vec2(2.4,0.);float beam=smoothstep(0.,1.6,h.x)*exp(-max(h.x,0.)*.2)*exp(-h.y*h.y/(.35+.11*max(h.x,0.)*max(h.x,0.)));L+=vec3(1.,.86,.55)*beam*26.;
    vec3 c=b*L+sp*(.35+.65*n);
    float wear=smoothstep(.12,.42,ns(vW.xz*8.)*.7+ns(vW.xz*2.)*.4),paint=(step(fract(vW.x/4.),.55)*smoothstep(.13,.1,abs(vW.z-2.35))+smoothstep(.1,.07,abs(vW.z-6.8)))*road;
    c=mix(c,vec3(.62,.56,.42)*(L*.16+.05),clamp(paint*wear,0.,1.)*.95);
    // the moon, lying in the wet road
    vec3 mo=vec3(0.),Rm=reflect(-V,vec3(0,1,0)); float up=dot(Rm,uMd); vec2 q=vec2(dot(Rm,uMr),dot(Rm,uMu))/uMs; q.x+=(ns(vec2(q.y*9.+uT*.35,q.x*1.5))-.5)*.16;
    if(up>0.&&uMk>0.){float disc=smoothstep(1.06,.96,length(q)),bite=smoothstep(.80,.88,length(q-vec2(.42,.2)));mo=vec3(.80,.72,1.)*disc*bite*(.72+.28*ns(vec2(q.x*2.,q.y*14.-uT*.5)))+vec3(.30,.22,.62)*.34*exp(-dot(q,q)*.30);mo*=uMk;}
    float f=pow(1.-max(dot(N,V),0.),2.),a=away(vW),alpha=1.-clamp(mix(.30,.40,road)*(.7+.5*n)+f*.45,0.,.75)*(1.-clamp(paint*wear,0.,1.)*.7);
    o=vec4(mix(tone(c),uFog,a)+mo,mix(alpha,1.,max(a,length(mo)*.6)));
  }`;
  const PAINT_F = COMMON + `in vec3 vW; in vec2 vU; uniform sampler2D uTex; uniform vec3 uTint; out vec4 o;
  void main(){
    float k=texture(uTex,vU).a,wear=smoothstep(.0,.2,ns(vW.xz*7.)*.75+ns(vW.xz*1.7)*.42-.06)*mix(.82,1.,ns(vW.xz*24.)); if(k*wear<.02)discard;
    vec3 L=vec3(.55,.56,.95)*(.35+.65*shade(vW,vec3(0,1,0)))*.8; for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vW;float r2=dot(l,l),at=1./(1.+r2*uLp[i].w);L+=uLc[i]*at*.55*l.y/sqrt(r2);}
    o=vec4(tone(uTint*L),k*wear*.96*(1.-away(vW)));
  }`;
  const GLOW_V = `#version 300 es
  layout(location=0) in vec2 p; layout(location=1) in vec4 a; layout(location=2) in vec4 c; uniform mat4 uVP; uniform vec2 uShift; uniform vec3 uR,uU; out vec2 vU; out vec4 vC; out vec3 vW;
  void main(){vU=p*2.-1.;vC=c;vW=a.xyz;gl_Position=uVP*vec4(a.xyz+(uR*vU.x+uU*vU.y)*a.w*.5,1.);gl_Position.xy+=uShift*gl_Position.w;}`;
  const GLOW_F = COMMON + `in vec2 vU; in vec4 vC; in vec3 vW; out vec4 o; void main(){float r=max(0.,1.-length(vU));o=vec4(vC.rgb*r*r*r*.85*(1.-away(vW)),0.);}`;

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
    const at = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); at[n] = gl.getUniformLocation(p, n); }
    return { p, at };
  };
  const box = program(BOX_V, BOX_F), depth = program(DEPTH_V, DEPTH_F), floor = program(FLAT_V, FLOOR_F), paint = program(FLAT_V, PAINT_F), halo = program(GLOW_V, GLOW_F);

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
    const b = buffer(data, use); attr(2, 3, 16, 0, 1); attr(3, 3, 16, 3, 1); attr(4, 3, 16, 6, 1); attr(5, 3, 16, 9, 1); attr(6, 4, 16, 12, 1);
    return { vao, b };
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

  /* ---------- Names, painted on the road ---------- */

  const nameTex = new Map();
  function paintNames() {
    for (const { g } of stops) {
      if (!g) continue;
      const words = g.name.toUpperCase().split(" "), lines = [];
      for (const w of words) { const l = lines[lines.length - 1]; if (l && (l.length < 4 || w.length < 3) && l.length + w.length < 9) lines[lines.length - 1] = l + " " + w; else lines.push(w); }
      const c = document.createElement("canvas"), W = (c.width = 1024), H = (c.height = 384), x = c.getContext("2d");
      const font = "900 200px Unbounded, sans-serif"; x.font = font;
      const m = lines.map((l) => { const t = x.measureText(l), w = t.actualBoundingBoxLeft + t.actualBoundingBoxRight, h = t.actualBoundingBoxAscent + t.actualBoundingBoxDescent; return { l, t, w, h, k: h / w }; });
      const gap = 26, sum = m.reduce((a, b) => a + b.k, 0), room = H - 8 - gap * (lines.length - 1);
      let y = 4;
      x.fillStyle = "#fff";
      for (const { l, t, w, h, k } of m) { const hh = (room * k) / sum; x.setTransform((W - 8) / w, 0, 0, hh / h, 4, y); x.font = font; x.fillText(l, t.actualBoundingBoxLeft, t.actualBoundingBoxAscent); y += hh + gap; }
      const tex = nameTex.get(g.slug) || gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const ani = gl.getExtension("EXT_texture_filter_anisotropic"); if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      nameTex.set(g.slug, tex);
    }
    dirty = true;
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
  let quality = 1, slow = 0.016, since = 0, dirty = true, P = 0, prevX = 0, speed = 0, last = 0, clock = 4;
  const stopX = (i) => (i <= 0 ? -5 : (i - 1) * GAP);

  function resize() {
    const d = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 2 : 1.75) * quality, w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; dirty = true; }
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

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    // On a slow graphics chip, draw fewer pixels.
    slow += (dt - slow) * 0.05; since += dt;
    if (!reduce && slow > 0.026 && since > 1.5 && quality > 0.5) { quality *= 0.8; since = 0; slow = 0.016; }
    const goal = want();
    if (goal !== frame.goal) fade((frame.goal = goal));
    P = reduce ? goal : Math.abs(goal - P) < 0.0004 ? goal : P + (goal - P) * (1 - Math.exp(-dt * 4.6));
    if (!reduce) clock += dt;
    if (!reduce || dirty || P !== frame.p) draw(dt);
    frame.p = P; dirty = false;
    requestAnimationFrame(frame);
  }

  function draw(dt) {
    resize();
    const i = Math.min(count - 2, Math.floor(P)), f = P - i, x = lerp(stopX(i), stopX(i + 1), f), t = clock;
    speed = lerp(speed, (x - prevX) / dt, 0.2); prevX = x;
    const aspect = canvas.width / canvas.height, tall = aspect < 1, th = tan(FOV / 2), intro = clamp(1 - P);
    const travel = i > 0 ? sin(f * PI) * 0.16 : 0, zoom = 1 + travel + intro * (tall ? 0.34 : 0.62);
    const dist = Math.max((tall ? 19.6 : 32.5) / (2 * th * aspect), (tall ? 33 : 21.2) / (2 * th)) * zoom;
    const shift = tall ? [lerp(0.36, 0.2, intro), lerp(0.1, 0.16, intro)] : [lerp(0.42, 0.14, intro), lerp(-0.52, -0.34, intro)];
    const foc = [x, 0, 0], eye = [x + back[0] * cos(PITCH) * dist, sin(PITCH) * dist, back[2] * cos(PITCH) * dist];
    const view = look(eye, foc, [0, 1, 0]), VP = m4(persp(FOV, aspect, 5, dist + 160), view.m);
    const size = 25 * Math.min(1.7, zoom * (tall ? 1.05 : 1)), sc = [x - 2, 0, -6], sv = look(sc.map((v, k) => v + SUN[k] * 60), sc, [0, 1, 0]), SVP = m4(ortho(size, 1, 130), sv.m);
    const fogR = [lerp(17, 34, intro), lerp(31, 66, intro)], fogL = [lerp(10.5, 30, intro), lerp(16.5, 50, intro)];

    live.clear();
    stops.forEach((s) => Math.abs(s.x - x) < 24 + intro * 26 && s.scene.live(kit(live, s.P), t));
    const tx = x + (tall ? 0.4 : 3.4); truck(tx, 4.75, speed, t);
    gl.bindBuffer(gl.ARRAY_BUFFER, moving.b);
    gl.bufferData(gl.ARRAY_BUFFER, live.f.subarray(0, live.n * 16), gl.DYNAMIC_DRAW);

    const lights = stops.flatMap((s) => { const c = rgb(s.c); return [{ d: Math.abs(s.x - x), p: [s.x - 1, 6.5, -6.5, 0.03], c: c.map((v) => (0.45 + v) * 1.05) }, { d: Math.abs(s.x + GAP / 2 - x) + 2, p: [s.x + GAP / 2, 4.6, -4.4, 0.07], c: [2.2, 1.45, 0.62] }]; }).sort((a, b) => a.d - b.d).slice(0, 4);
    const lp = new Float32Array(lights.flatMap((l) => l.p)), lc = new Float32Array(lights.flatMap((l) => l.c));
    const use = (pr, mirror = 0) => {
      const a = pr.at; gl.useProgram(pr.p);
      gl.uniformMatrix4fv(a.uVP, false, VP); gl.uniform2fv(a.uShift, shift); gl.uniform3fv(a.uEye, eye); gl.uniform3fv(a.uSun, SUN); gl.uniform3fv(a.uFoc, foc); gl.uniform3fv(a.uFog, FOG); gl.uniform2fv(a.uFogR, fogR); gl.uniform2fv(a.uFogL, fogL);
      gl.uniformMatrix4fv(a.uSVP, false, SVP); gl.uniform1i(a.uSh, 0); gl.uniform4fv(a.uLp, lp); gl.uniform3fv(a.uLc, lc); gl.uniform1f(a.uT, t); gl.uniform1f(a.uMirror, mirror);
      return a;
    };
    const drawBoxes = () => { gl.bindVertexArray(still.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, world.n); gl.bindVertexArray(moving.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, live.n); };

    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.at.uSVP, false, SVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); drawBoxes(); gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(...FOG, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex);
    use(box, 1); gl.frontFace(gl.CW); drawBoxes(); gl.frontFace(gl.CCW);

    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.disable(gl.CULL_FACE);
    let a = use(floor); gl.uniform4f(a.uRect, x - 220, -190, x + 220, 60); gl.uniform1f(a.uY, 0); gl.uniform3f(a.uTruck, tx, 0, 4.75); const mn = tall ? moonTall : moonWide; gl.uniform3fv(a.uMd, mn.d); gl.uniform3fv(a.uMr, mn.r); gl.uniform3fv(a.uMu, mn.u); gl.uniform1f(a.uMs, 0.066); gl.uniform1f(a.uMk, tall ? 0 : clamp(count - 1.35 - P) );
    gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    a = use(paint); gl.uniform1i(a.uTex, 1); gl.uniform1f(a.uY, 0.012); gl.depthMask(false); gl.activeTexture(gl.TEXTURE1);
    for (const s of stops) if (s.g && nameTex.has(s.g.slug) && Math.abs(s.x - x) < 70) { gl.bindTexture(gl.TEXTURE_2D, nameTex.get(s.g.slug)); gl.uniform4f(a.uRect, s.x - 10.6, -4.35, s.x + 4.6, 1.75); gl.uniform3f(a.uTint, 0.95, 0.9, 0.78); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.activeTexture(gl.TEXTURE0); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);

    use(box, 0); drawBoxes();

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    const gd = new Float32Array([...world.glow, ...live.glow].slice(0, 3200)); a = use(halo); gl.uniform3fv(a.uR, view.x); gl.uniform3fv(a.uU, view.y);
    gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf); gl.bufferData(gl.ARRAY_BUFFER, gd, gl.DYNAMIC_DRAW); gl.bindVertexArray(glowVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, gd.length / 8);
    gl.depthMask(true); gl.disable(gl.BLEND);

    const at = Math.round(P) - 1;
    route.style.setProperty("--p", clamp((P - 1) / games.length + 0.012));
    if (frame.at !== at) { frame.at = at; mark(at); }
    if (nameTex.size) document.body.classList.add("ready");
  }

  addEventListener("resize", () => (dirty = true));
  document.fonts.load("900 100px Unbounded", "ABC").then(paintNames, paintNames);
  requestAnimationFrame((n) => { last = n; P = want(); requestAnimationFrame(frame); });
})();
