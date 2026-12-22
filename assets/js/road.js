/* The night road: a small WebGL2 renderer for boxes, with moonlight, shadows and a glossy black road
   that reflects everything. No libraries. Scrolling the page drives the truck.
   To go easy on batteries it draws only the stops in sight, and only when something moves: every refresh
   while driving, 30 pictures a second while parked, and none once nobody has touched the page for a while. */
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
  const soft = !gl;
  gl ||= ask({ preserveDrawingBuffer: true });   // see "Standing still"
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

  const colours = new Map(), lit = new Map();
  const rgb = (h) => {
    let c = colours.get(h);
    if (!c) colours.set(h, (c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)));
    return c;
  };
  const linear = (h) => {   // the same colour as amounts of light
    let c = lit.get(h);
    if (!c) lit.set(h, (c = rgb(h).map((v) => v ** 2.2)));
    return c;
  };
  class Pile {
    constructor(n) { this.f = new Float32Array(n * 16); this.n = 0; this.glow = []; }
    clear() { this.n = 0; this.glow.length = 0; }
  }
  function put(o, A, x, y, z, w, h, d, col, mat = 0) {
    if ((o.n + 1) * 16 > o.f.length) { const f = new Float32Array(o.f.length * 2); f.set(o.f); o.f = f; }
    const f = o.f, i = o.n++ * 16, c = linear(col);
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
    s.water = [...Array(n).keys()].filter((j) => f[j * 16 + 15] === 3).map((j) => s.from + j);
  });

  function truck(x, z, speed, t) {
    const j = Math.min(0.05, Math.abs(speed) * 0.004) * sin(t * 40), k = kit(live, chain(T(x, j, z), RZ(clamp(speed * 0.0022, -0.05, 0.05))));
    k.b(-0.7, 0.55, 0, 4.4, 0.24, 1.88, "#25233d");   // a touch narrower than the cab, or their sides flicker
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

  // Without a graphics chip the processor works through all of this for every dot. It is slow at powers, roots, divisions, loops and
  // smooth looks at a picture, so there are few of those, and an "if ... else" because that skips more than an early return.
  const lamps = (line) => [0, 1, 2, 3].map((i) => `{${line.replaceAll("[i]", `[${i}]`)}}`).join("");
  // Shared by all of them. uNs is a square of random numbers, for dirt, wear and ripples: every dot holds one of them and its neighbours to
  // the right, above and across, so a plain look gets all four. Its upper half is a second set. uSh and uSd are both the sun's view.
  const COMMON = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2DShadow;
  uniform vec3 uEye,uSun,uFoc,uFog; uniform vec4 uFade; uniform sampler2DShadow uSh; uniform highp sampler2D uSd,uNs; uniform vec4 uLp[4]; uniform vec3 uLc[4]; uniform float uT;
  float ns(vec2 p,int k){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 c=texelFetch(uNs,(ivec2(i)&255)+ivec2(0,k),0);vec2 e=mix(c.xz,c.yw,f.x);return mix(e.x,e.y,f.y);}
  float ns(vec2 p){return ns(p,0);}
  float tap(vec3 c,float x,float y){return textureLod(uSh,vec3(c.x+x*.0008,c.y+y*.0008,c.z),0.);}
  float sun(int x,int y){return texelFetch(uSd,ivec2(x,y),0).r;}
  float shade(vec3 c){   // how much sun gets to a place in the sun's view
    float s=1.;
    if(c.x>=0.&&c.y>=0.&&c.x<=1.&&c.y<=1.&&c.z<=1.){
      c.z-=.0012;
  #ifdef MIRROR
      s=tap(c,0.,0.);
  #else
      // five plain looks first: the nine smooth ones only matter at the edge of a shadow
      vec2 q=c.xy*2048.; ivec2 a=ivec2(q-2.14),b=ivec2(q+2.14),m=ivec2(q); float d=sun(a.x,a.y),e=sun(b.x,b.y),f=sun(a.x,b.y),g=sun(b.x,a.y),h=sun(m.x,m.y);
      if(c.z>min(min(min(d,e),min(f,g)),h)){
        if(c.z>max(max(max(d,e),max(f,g)),h))s=0.;
        else s=(tap(c,-1.,-1.)+tap(c,1.,-1.)+tap(c,-1.,1.)+tap(c,1.,1.)+tap(c,0.,0.)+tap(c,0.,-1.)+tap(c,0.,1.)+tap(c,-1.,0.)+tap(c,1.,0.))/9.;
      }
  #endif
    }
    return s;
  }
  float away(vec3 w){float dx=w.x-uFoc.x;return max(smoothstep(0.,1.,(max(dx,0.)+max(0.,-w.z-19.)*.7+max(0.,w.z-8.)*1.5-uFade.x)*uFade.y),smoothstep(0.,1.,(-dx-uFade.z)*uFade.w));}
  // Bright colours level off, then comes the screen's own curve: pow(1.-exp(-c*1.5),.4545), to half a step of 255.
  vec3 tone(vec3 c){vec3 s=sqrt(c);c=s*(1.65951+s*(1.84742*s-.38428))/(1.+s*(1.00584+s*(1.89108*s-.39715)));c=max(c*1.26-dot(c,vec3(.078,.1534,.0286)),0.);return c*(.6+c*(1.2-.8*c));}
  `;
  const BOX_V = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c0; layout(location=3) in vec3 c1; layout(location=4) in vec3 c2; layout(location=5) in vec3 t; layout(location=6) in vec4 col;
  uniform mat4 uVP,uSVP; uniform vec2 uShift; out vec3 vW,vN,vL,vS,vP; out vec4 vC;
  void main(){vec3 w=c0*p.x+c1*p.y+c2*p.z+t;vN=normalize(c0*n.x/dot(c0,c0)+c1*n.y/dot(c1,c1)+c2*n.z/dot(c2,c2));vW=w;vC=col;vL=p;vS=vec3(length(c0),length(c1),length(c2));vP=(uSVP*vec4(w+vN*.07,1.)).xyz*.5+.5;   // its place in the sun's view
  #ifdef MIRROR
    w.y=-w.y;
  #endif
  gl_Position=uVP*vec4(w,1.);gl_Position.xy+=uShift*gl_Position.w;}`;
  const BOX_F = COMMON + `in vec3 vW,vN,vL,vS,vP; in vec4 vC; out vec4 o;
  void main(){
    float a=away(vW);
    if(a>=1.)o=vec4(uFog,1.);   // lost in the dark: nothing else to work out
    else{
    vec3 N=vN,b=vC.rgb,c; float m=floor(vC.a+.5);
    if(m==1.)c=b*2.1;   // lights
    else{
      vec3 d=(.5-abs(vL))*vS; float e=max(min(d.x,d.y),min(max(d.x,d.y),d.z)),rim=(1.-smoothstep(.0,.055,e))*step(.12,min(vS.x,min(vS.y,vS.z)));
      if(m==3.){float w=sin(vW.x*1.7+uT*1.1+sin(vW.z*1.3+uT*.7)*1.2)*sin(vW.z*1.9-uT*.9);b*=.8+.5*smoothstep(.45,.95,w);}
      vec3 L=mix(vec3(.085,.07,.18),vec3(.24,.235,.50),N.y*.5+.5);
      float sh=shade(vP); L+=vec3(.95,.98,1.35)*max(dot(N,uSun),0.)*sh*1.3;
      ${lamps("vec3 l=uLp[i].xyz-vW;float r2=dot(l,l),m=1.+r2*uLp[i].w,a=inversesqrt(r2*m*m);L+=uLc[i]*(a*(max(dot(N,l),0.)*.9+.1*a*r2*m));")}
      L*=mix(.62,1.,smoothstep(.2,1.7,vW.y));
      c=b*L*(1.+.45*rim);
      if(m>1.){   // glass and water shine
        vec3 V=normalize(uEye-vW),R=reflect(-V,N),s=vec3(0.); float f=pow(1.-max(dot(N,V),0.),3.);
        ${lamps("vec3 l=uLp[i].xyz-vW;float r2=dot(l,l);s+=uLc[i]/(1.+r2*uLp[i].w)*pow(max(dot(R,l)*inversesqrt(r2),0.),30.);")}
        c+=(m==2.?vec3(.05,.05,.12)*(.1+2.*f):vec3(.10,.11,.24)*(.2+f))+s*.8+vec3(.9,.95,1.2)*pow(max(dot(R,uSun),0.),50.)*sh;
      }
    }
    c=tone(c);
  #ifdef MIRROR
    c*=exp(-vW.y*.16);
  #endif
    o=vec4(mix(c,uFog,a),1.);
    }
  }`;
  const DEPTH_V = `#version 300 es
  layout(location=0) in vec3 p; layout(location=2) in vec3 c0; layout(location=3) in vec3 c1; layout(location=4) in vec3 c2; layout(location=5) in vec3 t; layout(location=6) in vec4 col; uniform mat4 uSVP; uniform bool uLive;
  void main(){gl_Position=uSVP*vec4(c0*p.x+c1*p.y+c2*p.z+t,1.); if(uLive&&col.a==1.)gl_Position=vec4(2.,2.,2.,1.);}`;   // moving lights, snow and rain cast no shadow
  const DEPTH_F = `#version 300 es
  precision mediump float; void main(){}`;
  const FLAT_V = `#version 300 es
  layout(location=0) in vec2 p; uniform mat4 uVP,uSVP; uniform vec2 uShift; uniform vec4 uRect; uniform float uY; out vec3 vW,vP; out vec2 vU;
  void main(){vU=p;vW=vec3(mix(uRect.x,uRect.z,p.x),uY,mix(uRect.y,uRect.w,p.y));vP=(uSVP*vec4(vW+vec3(0.,.07,0.),1.)).xyz*.5+.5;gl_Position=uVP*vec4(vW,1.);gl_Position.xy+=uShift*gl_Position.w;}`;
  // The moon, lying in the wet road.
  const MOONLIGHT = `uniform vec3 uMd,uMr,uMu; uniform float uMk,uMt;
  vec3 moon(vec3 V){
    vec3 R=vec3(-V.x,V.y,-V.z); vec2 q=vec2(dot(R,uMr),dot(R,uMu)); float far=dot(q,q);
    if(uMk<=0.||far>=18.||dot(R,uMd)<=0.)return vec3(0.);
    vec3 m=vec3(.30,.22,.62)*.34*exp(-far*.30);
    if(far<1.4){
      q.x+=(ns(vec2(q.y*9.+uMt*.35,q.x*1.5))-.5)*.16;
      float disc=smoothstep(1.06,.96,length(q)),bite=smoothstep(.80,.88,length(q-vec2(.42,.2)));
      m+=vec3(.80,.72,1.)*disc*bite*(.72+.28*ns(vec2(q.x*2.,q.y*14.-uMt*.5)));
    }
    return m*uMk;
  }`;
  const DARK_F = COMMON + MOONLIGHT + `in vec3 vW; out vec4 o; void main(){o=vec4(uFog+moon(normalize(uEye-vW)),1.);}`;   // the road where it's too far away to see
  const FLOOR_F = COMMON + MOONLIGHT + `in vec3 vW,vP; uniform vec3 uTruck; out vec4 o;
  void main(){
    float a=away(vW),sh=1.; vec3 V=normalize(uEye-vW),mo=moon(V);
    if(a>=1.)o=vec4(uFog+mo,1.);
    else{
    if(vW.z<-3.||abs(vW.x-uTruck.x-.5)<5.&&vW.z<6.)sh=shade(vP);   // nothing else throws a shadow on the road
    float g=ns(vW.xz*21.),n=ns(vW.xz*2.3),road=smoothstep(7.3,7.15,vW.z)*smoothstep(-5.,-4.85,vW.z);
    vec2 h=vW.xz*5.,j=(vec2(ns(h),ns(h,256))-.5)*.03; vec3 N=vec3(j.x,1.,j.y)*(1.-.5*dot(j,j)); float u=dot(N,V); vec3 R=2.*u*N-V;
    vec3 b=mix(vec3(.010,.009,.024),vec3(.017,.016,.026),road)*(.6+.8*g);
    vec3 L=vec3(.55,.56,.95)*(.45+.9*sh),sp=vec3(0.);
    ${lamps("vec3 l=uLp[i].xyz-vW;float r2=dot(l,l),m=1.+r2*uLp[i].w,m2=m*m,a=inversesqrt(r2*m2),k=a*a,s=max(dot(R,l),0.);s*=s*k*m2;float s8=s*s;s8*=s8;L+=uLc[i]*(a*2.2*l.y);sp+=uLc[i]*(k*r2*m*s8*s8*s8*s*.8);")}   // to the power of 26
    h=vW.xz-uTruck.xz-vec2(2.4,0.); float q=h.x*.2+h.y*h.y/(.35+.11*h.x*h.x); if(h.x>0.&&q<10.)L+=vec3(1.,.86,.55)*26.*smoothstep(0.,1.6,h.x)*exp(-q);   // its headlights
    vec3 c=b*L+sp*(.35+.65*n);
    float paint=(step(fract(vW.x/4.),.55)*smoothstep(.13,.1,abs(vW.z-2.35))+smoothstep(.1,.07,abs(vW.z-6.8)))*road;
    if(paint>0.){paint=clamp(paint*smoothstep(.12,.42,ns(vW.xz*8.)*.7+ns(vW.xz*2.)*.4),0.,1.);c=mix(c,vec3(.62,.56,.42)*(L*.16+.05),paint*.95);}
    float f=1.-u; f*=f; float alpha=1.-clamp(mix(.30,.40,road)*(.7+.5*n)+f*.45,0.,.75)*(1.-paint*.7);
    o=vec4(mix(tone(c),uFog,a)+mo,mix(alpha,1.,max(a,length(mo)*.6)));
    }
  }`;
  const PAINT_F = COMMON + `in vec3 vW,vP; in vec2 vU; uniform sampler2D uTex; uniform vec3 uTint; out vec4 o;
  void main(){
    float k=texture(uTex,vU).r; if(k<.02)discard;
    else{
    float wear=smoothstep(.0,.2,ns(vW.xz*7.)*.75+ns(vW.xz*1.7)*.42-.06)*mix(.82,1.,ns(vW.xz*24.)); if(k*wear<.02)discard;
    else{
    vec3 L=vec3(.55,.56,.95)*(.35+.65*shade(vP))*.8; ${lamps("vec3 l=uLp[i].xyz-vW;float r2=dot(l,l),m=1.+r2*uLp[i].w;L+=uLc[i]*(.55*l.y*inversesqrt(r2*m*m));")}
    o=vec4(tone(uTint*L),k*wear*.96*(1.-away(vW)));
    }}
  }`;
  const GLOW_V = `#version 300 es
  layout(location=0) in vec2 p; layout(location=1) in vec4 a; layout(location=2) in vec4 c; uniform mat4 uVP; uniform vec2 uShift; uniform vec3 uR,uU; out vec2 vU; out vec4 vC; out vec3 vW;
  void main(){vU=p*2.-1.;vC=c;vW=a.xyz;gl_Position=uVP*vec4(a.xyz+(uR*vU.x+uU*vU.y)*a.w*.5,1.);gl_Position.xy+=uShift*gl_Position.w;}`;
  const GLOW_F = COMMON + `in vec2 vU; in vec4 vC; in vec3 vW; out vec4 o; void main(){float r=max(0.,1.-length(vU));o=vec4(vC.rgb*r*r*r*.85*(1.-away(vW)),0.);}`;

  // Opens or closes patches of the picture, see "Standing still".
  const PATCH_V = `#version 300 es
  layout(location=0) in vec2 p; layout(location=1) in vec4 a; uniform float uOpen; void main(){gl_Position=vec4(mix(a.xy,a.zw,p),uOpen,1.);}`;
  const PATCH_F = `#version 300 es
  precision highp float; uniform vec3 uFog; out vec4 o; void main(){o=vec4(uFog,1.);}`;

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
  const box = program(BOX_V, BOX_F), mirror = program(mirrored(BOX_V), mirrored(BOX_F)), depth = program(DEPTH_V, DEPTH_F), floor = program(FLAT_V, FLOOR_F), dark = program(FLAT_V, DARK_F), paint = program(FLAT_V, PAINT_F), halo = program(GLOW_V, GLOW_F), patch = soft && program(PATCH_V, PATCH_F);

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
  const still = boxes(world.f.subarray(0, world.n * 16)), moving = boxes(live.f, gl.DYNAMIC_DRAW), some = soft && boxes(live.f, gl.DYNAMIC_DRAW);
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); attr(0, 2, 2, 0, 0);
  const glowVao = gl.createVertexArray(); gl.bindVertexArray(glowVao); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); attr(0, 2, 2, 0, 0);
  const glowBuf = buffer(new Float32Array(8 * 400), gl.DYNAMIC_DRAW); attr(1, 4, 8, 0, 1); attr(2, 4, 8, 4, 1);
  const patchVao = gl.createVertexArray(); gl.bindVertexArray(patchVao); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); attr(0, 2, 2, 0, 0);
  const patchBuf = buffer(new Float32Array(4), gl.DYNAMIC_DRAW); attr(1, 4, 4, 0, 1);

  const SM = 2048, shTex = gl.createTexture(), shFb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, shTex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
  for (const [k, v] of [["TEXTURE_MIN_FILTER", "LINEAR"], ["TEXTURE_MAG_FILTER", "LINEAR"], ["TEXTURE_WRAP_S", "CLAMP_TO_EDGE"], ["TEXTURE_WRAP_T", "CLAMP_TO_EDGE"], ["TEXTURE_COMPARE_MODE", "COMPARE_REF_TO_TEXTURE"], ["TEXTURE_COMPARE_FUNC", "LEQUAL"]]) gl.texParameteri(gl.TEXTURE_2D, gl[k], gl[v]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shFb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // The same numbers without the smooth comparing, for a plain look.
  const plain = gl.createSampler();
  for (const [k, v] of [["TEXTURE_MIN_FILTER", "NEAREST"], ["TEXTURE_MAG_FILTER", "NEAREST"], ["TEXTURE_COMPARE_MODE", "NONE"]]) gl.samplerParameteri(plain, gl[k], gl[v]);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.bindSampler(3, plain);

  const dirt = new Uint8Array(524288), scatter = (n) => {   // every number goes to its own dot and to the ones on its left, below and across
    const v = sin((n & 255) * 127.1 + ((n >> 8) & 255) * 311.7 + (n >> 16) * 74.7) * 43758.5453, whole = (v - Math.floor(v)) * 256;
    for (let k = 0; k < 4; k++) dirt[(((n - (k & 1)) & 255) + ((n - (k >> 1) * 256) & 65280) + (n & 65536)) * 4 + k] = whole;
  };
  for (let n = 0; n < 131072; n++) scatter(n);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.bindSampler(2, plain);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, dirt);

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
  // The standing boxes that can show up in the road. One in five never does, because its own plot is in front of its reflection.
  // For each stop the nearest come first, so whatever they cover is never worked out.
  const inRoad = [];
  for (const s of stops) {
    const list = [], f = world.f, down = sin(PITCH), ex = back[0] * cos(PITCH), ez = back[2] * cos(PITCH);
    for (let j = s.from; j < s.to; j++) {
      const i = j * 16; let near = 1e9, seen = false;
      for (let k = 0; k < 8; k++) {
        const a = k & 1 ? 0.5 : -0.5, b = k & 2 ? 0.5 : -0.5, c = k & 4 ? 0.5 : -0.5;
        const x = f[i + 9] + f[i] * a + f[i + 3] * b + f[i + 6] * c, h = f[i + 10] + f[i + 1] * a + f[i + 4] * b + f[i + 7] * c, z = f[i + 11] + f[i + 2] * a + f[i + 5] * b + f[i + 8] * c, y = Math.max(0, h);
        near = Math.min(near, h * down - x * ex - z * ez);
        for (let e = 0; e < 4 && !seen; e++) {   // seen from as close and as far, and as far to either side, as we ever look at a stop
          const far = e & 1 ? 49 : 1e5, w = y / (down * far + y), X = x + (s.x + (e & 2 ? 35 : -77) + ex * far - x) * w - s.x, Z = z + (ez * far - z) * w - FRONT;
          seen = Math.abs(X) > 9.4 || Z < -14.4 || Z > 0.4;
        }
      }
      if (seen) list.push([near, j]);
    }
    s.first = inRoad.length; inRoad.push(...list.sort((a, b) => a[0] - b[0]).map((a) => a[1])); s.last = inRoad.length;
  }
  const upside = new Float32Array(inRoad.length * 16);
  inRoad.forEach((j, n) => upside.set(world.f.subarray(j * 16, j * 16 + 16), n * 16));
  const below = boxes(upside);

  // Where the moon hangs, so its reflection lands in the empty part of the road, and how large it is.
  const MOON = 0.066, moonAt = (el, side) => {
    const d = norm([-back[0] * cos(el) + right[0] * side, sin(el), -back[2] * cos(el) + right[2] * side]);
    const r = norm(cross([0, 1, 0], d)).map((v) => -v);
    return { d, r: r.map((v) => v / MOON), u: cross(r, d).map((v) => -v / MOON) };
  };
  const moonWide = moonAt(0.4, -0.3), moonTall = moonAt(0.66, -0.055);
  const FOG = [10 / 255, 9 / 255, 24 / 255];
  const canvas = gl.canvas;
  let quality = 1, settled = false, slow = 1, slowest = 0, since = 0, dirty = true, P = 0, prevX = 0, speed = 0, last = 0, clock = 4;
  const stopX = (i) => (i <= 0 ? -5 : (i - 1) * GAP), roadX = (p) => { const i = Math.min(count - 2, Math.floor(p)); return lerp(stopX(i), stopX(i + 1), p - i); };

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 2 : 1.5, Math.sqrt(4e6 / (w * h))) * quality;   // 4 million dots is plenty, even on a 4K screen
    const x = Math.round(w * d), y = Math.round(h * d);
    if (canvas.width !== x || canvas.height !== y) { canvas.width = x; canvas.height = y; }
  }

  /* ---------- Standing still ---------- */

  // Where the processor has to do the drawing, the browser keeps the last picture, and while the truck stands still
  // only the squares where something moves are drawn again. It comes to the same picture for a fraction of the work.
  const SIDE = 8, HIDDEN = 1, LOST = 2, prior = { boxes: new Float32Array(0), glow: [], beat: 0, view: null };
  // The corners of a box (0 to 7) and where the sun drops them on the road (8 to 15), and the edges between them, two by two.
  const px = new Float32Array(16), py = new Float32Array(16), edges = [], way = [];
  for (let k = 0; k < 8; k++) for (const b of [1, 2, 4]) if (!(k & b)) edges.push(k, k | b);
  way.push(...edges, ...edges.map((k) => k + 8)); for (let k = 0; k < 8; k++) way.push(k, k + 8);
  let picked = new Float32Array(0), on = new Uint8Array(0), lo, hi, sums;
  function moved(VP, shift, SVP, view, eye, dist, fogL, fogR, near, from, many, moon, beat) {
    const w = canvas.width / 2, h = canvas.height / 2, wide = Math.ceil(canvas.width / SIDE), high = Math.ceil(canvas.height / SIDE), row = wide + 1, dots = h / tan(FOV / 2), sun = [1e9, 1e9, -1e9, -1e9];
    if (on.length === wide * high && lo.length === high) on.fill(0); else { on = new Uint8Array(wide * high); lo = new Float32Array(high); hi = new Float32Array(high); sums = [0, 1].map(() => new Int32Array(row * (high + 1))); }
    const along = (M, k, x, y, z) => M[k] * x + M[k + 4] * y + M[k + 8] * z;
    // How far a box reaches from its middle, along one row of a matrix. up = -1 is its reflection.
    const reach = (M, k, f, i, up = 1) => (Math.abs(along(M, k, f[i], f[i + 1] * up, f[i + 2])) + Math.abs(along(M, k, f[i + 3], f[i + 4] * up, f[i + 5])) + Math.abs(along(M, k, f[i + 6], f[i + 7] * up, f[i + 8]))) / 2;
    // The squares around a place in the world: first and last column, first and last row.
    const squares = (x, y, z, dx, dy, dw, edge) => {
      const W = along(VP, 3, x, y, z) + VP[15], px = (along(VP, 0, x, y, z) + VP[12]) / W, py = (along(VP, 1, x, y, z) + VP[13]) / W, X = (px + shift[0] + 1) * w, Y = (py + shift[1] + 1) * h, a = ((dx + Math.abs(px) * dw) / (W - dw)) * w + edge, b = ((dy + Math.abs(py) * dw) / (W - dw)) * h + edge;
      return [Math.max(0, Math.floor((X - a) / SIDE)), Math.min(wide - 1, Math.floor((X + a) / SIDE)), Math.max(0, Math.floor((Y - b) / SIDE)), Math.min(high - 1, Math.floor((Y + b) / SIDE))];
    };
    const inSun = (f, i) => [0, 1].flatMap((k) => { const at = along(SVP, k, f[i + 9], f[i + 10], f[i + 11]) + SVP[12 + k], d = reach(SVP, k, f, i); return [((at - d + 1) * SM) / 2, ((at + d + 1) * SM) / 2]; });
    // Worked out once per view: the squares where a plot hides the road and its reflections, those lost in the dark,
    // and where every box that stands still shows up: in the picture, in the road, and in the sun's view.
    if (!prior.view) {
      const t = tan(FOV / 2), z = [view.m[2], view.m[6], view.m[10]], no = new Uint8Array(wide * high), spots = new Int16Array(many * 12);
      const corner = Array.from({ length: row * (high + 1) }, (_, n) => {
        const X = (((n % row) * SIDE) / w - 1 - shift[0]) * t * (w / h), Y = ((Math.floor(n / row) * SIDE) / h - 1 - shift[1]) * t, d = [0, 1, 2].map((k) => view.x[k] * X + view.y[k] * Y - z[k]);
        if (d[1] >= 0) return [-1, 0];
        const gx = eye[0] - (d[0] * eye[1]) / d[1], gz = eye[2] - (d[2] * eye[1]) / d[1], far = gx - eye[0] + back[0] * cos(PITCH) * dist;
        return [near.findIndex((s) => Math.abs(gx - s.x) < 9.4 && gz > FRONT - 14.4 && gz < FRONT + 0.4), Math.max(ramp(...fogR, far - 0.5), ramp(...fogL, -far))];
      });
      for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) {
        const n = y * row + x, all = [corner[n], corner[n + 1], corner[n + row], corner[n + row + 1]];
        no[y * wide + x] = (all[0][0] >= 0 && all.every((c) => c[0] === all[0][0]) && HIDDEN) | (all.every((c) => c[1] > 0.995) && LOST);
      }
      for (let j = 0; j < many; j++) {
        const i = (from + j) * 16, f = world.f, x = f[i + 9], y = f[i + 10], z = f[i + 11];
        spots.set(squares(x, y, z, reach(VP, 0, f, i), reach(VP, 1, f, i), reach(VP, 3, f, i), 1), j * 12);
        spots.set(squares(x, -y, z, reach(VP, 0, f, i, -1), reach(VP, 1, f, i, -1), reach(VP, 3, f, i, -1), 1), j * 12 + 4);
        spots.set(inSun(f, i).map((v) => clamp(v, -30000, 30000)), j * 12 + 8);
      }
      prior.view = { no, spots, all: Array.from({ length: many }, (_, j) => from + j), road: inRoad.slice(near[0].first, near[near.length - 1].last) };
    }
    const { no, spots, all, road } = prior.view;
    let x0 = wide, y0 = high, x1 = 0, y1 = 0;   // everything marked lies in here
    const mark = (y, a, b, skip) => {
      if (a < 0) a = 0; if (b >= wide) b = wide - 1; if (a > b) return;
      if (a < x0) x0 = a; if (b >= x1) x1 = b + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1;
      for (let n = y * wide + a, e = y * wide + b; n <= e; n++) if (!(no[n] & skip)) on[n] = 1;
    };
    const area = ([a, b, c, d], skip = 0) => { for (; c <= d; c++) mark(c, a, b, skip); };
    // The squares an outline touches: in every row from the leftmost to the rightmost place its edges reach, and a margin around it.
    const fill = (list, count, margin, skip) => {
      let a = 1e9, b = -1e9; for (let k = 0; k < count; k++) { if (py[k] < a) a = py[k]; if (py[k] > b) b = py[k]; }
      a = Math.max(0, Math.floor((a - margin) / SIDE)); b = Math.min(high - 1, Math.floor((b + margin) / SIDE));
      for (let y = a; y <= b; y++) { lo[y] = 1e9; hi[y] = -1e9; }
      for (let k = 0; k < list.length; k += 2) {
        const X = px[list[k]], Y = py[list[k]], dx = px[list[k + 1]] - X, dy = py[list[k + 1]] - Y, e = Math.min(b, Math.floor((Math.max(Y, Y + dy) + margin) / SIDE));
        for (let y = Math.max(a, Math.floor((Math.min(Y, Y + dy) - margin) / SIDE)); y <= e; y++) {
          const flat = Math.abs(dy) < 0.01, p = X + dx * (flat ? 0 : clamp((y * SIDE - margin - Y) / dy)), q = X + dx * (flat ? 1 : clamp(((y + 1) * SIDE + margin - Y) / dy));
          if (p < lo[y]) lo[y] = p; if (q < lo[y]) lo[y] = q; if (p > hi[y]) hi[y] = p; if (q > hi[y]) hi[y] = q;
        }
      }
      for (let y = a; y <= b; y++) mark(y, Math.floor((lo[y] - margin) / SIDE), Math.floor((hi[y] + margin) / SIDE), skip);
    };
    // A box shows up in three places: itself, its reflection, and its shadow, somewhere on the way down to the road.
    const blur = 0.0032 / hypot(SVP[0], SVP[4], SVP[8]) + 0.09;   // how far the soft edge of a shadow reaches
    const box = (f, i, shadow, skip = 0) => {
      const above = f[i + 10] > (Math.abs(f[i + 1]) + Math.abs(f[i + 4]) + Math.abs(f[i + 7])) / 2; let W = 1;
      for (const up of [1, -1]) {
        for (let k = 0; k < (shadow ? 16 : 8); k++) {
          const a = k & 1 ? 0.5 : -0.5, b = k & 2 ? 0.5 : -0.5, c = k & 4 ? 0.5 : -0.5;
          let x = f[i + 9] + f[i] * a + f[i + 3] * b + f[i + 6] * c, y = f[i + 10] + f[i + 1] * a + f[i + 4] * b + f[i + 7] * c, z = f[i + 11] + f[i + 2] * a + f[i + 5] * b + f[i + 8] * c;
          if (k > 7 && y > 0) { const s = y / SUN[1]; x -= SUN[0] * s; y = 0; z -= SUN[2] * s; }
          y *= up; W = along(VP, 3, x, y, z) + VP[15]; px[k] = ((along(VP, 0, x, y, z) + VP[12]) / W + shift[0] + 1) * w; py[k] = ((along(VP, 1, x, y, z) + VP[13]) / W + shift[1] + 1) * h;
        }
        fill(shadow ? way : edges, shadow ? 16 : 8, shadow ? (blur * dots) / W + 1 : 2, up < 0 && above ? HIDDEN : skip);
      }
      if (shadow) { const [a, b, c, d] = inSun(f, i); sun[0] = Math.min(sun[0], a); sun[1] = Math.min(sun[1], c); sun[2] = Math.max(sun[2], b); sun[3] = Math.max(sun[3], d); }
    };
    const was = prior.boxes, now = live.f, count = live.n * 16;
    for (let i = 0; i < Math.max(count, was.length); i += 16) {
      let same = i < count && i < was.length && now[i + 15] !== 3;
      for (let k = 0; same && k < 16; k++) same = now[i + k] === was[i + k];
      if (!same) { if (i < was.length) box(was, i, was[i + 15] !== 1); if (i < count) box(now, i, now[i + 15] !== 1); }
    }
    const spot = (x, y, z, r, edge) => area(squares(x, y, z, (r * h) / w / tan(FOV / 2), r / tan(FOV / 2), 0, edge));
    for (let i = 0; i < Math.max(live.glow.length, prior.glow.length); i += 8) if ([0, 1, 2, 3, 4, 5, 6].some((k) => live.glow[i + k] !== prior.glow[i + k])) for (const g of [prior.glow, live.glow]) if (i < g.length) spot(g[i], g[i + 1], g[i + 2], g[i + 3] / 2, 1);
    if (beat !== prior.beat) {
      for (const s of near) for (const i of s.water) box(world.f, i * 16, false, world.f[i * 16 + 10] < 0.7 ? LOST : 0);   // the dark is worked out for the road, so it only counts for water as low as that
      if (moon) spot(...moon, 0);
    }

    // Neighbouring squares become one patch: left, bottom, right and top, from -1 to 1.
    const patches = []; let above = [];
    for (let y = y0; y < y1; y++) {
      const here = [];
      for (let x = x0; x < x1; x++) if (on[y * wide + x]) {
        let e = x; while (e < x1 && on[y * wide + e]) e++;
        const p = above.find((q) => q[0] === x && q[2] === e) || (patches.push([x, y, e, y]), patches[patches.length - 1]);
        p[3] = y + 1; here.push(p); x = e;
      }
      above = here;
    }
    if (!patches.length) return null;

    // Of the boxes that stand still, only those that show up in a patch, in the road there, or in the sun's way are needed.
    const counted = (sum, off) => {   // how many squares are on, up to here
      sum.fill(0, y0 * row + x0, y0 * row + x1 + 1);
      for (let y = y0; y < y1; y++) { let n = (sum[(y + 1) * row + x0] = 0); for (let x = x0; x < x1; x++) { const q = y * wide + x; if (on[q] && !(no[q] & off)) n++; sum[(y + 1) * row + x + 1] = sum[y * row + x + 1] + n; } }
      return (k) => { const a = Math.max(x0, spots[k]), b = Math.min(x1, spots[k + 1] + 1), c = Math.max(y0, spots[k + 2]), d = Math.min(y1, spots[k + 3] + 1); return a < b && c < d && sum[d * row + b] - sum[c * row + b] - sum[d * row + a] + sum[c * row + a] > 0; };
    };
    const shows = counted(sums[0], 0), mirrors = counted(sums[1], HIDDEN);
    if (picked.length < many * 48) picked = new Float32Array(many * 48);
    const lists = []; let n = 0;
    for (const [list, wanted] of [[all, shows], [road, (k) => mirrors(k + 4)], [all, (k) => spots[k + 8] < sun[2] + 4 && spots[k + 9] > sun[0] - 4 && spots[k + 10] < sun[3] + 4 && spots[k + 11] > sun[1] - 4]]) {
      const start = n;
      for (const j of list) if (wanted((j - from) * 12)) picked.set(world.f.subarray(j * 16, j * 16 + 16), n++ * 16);
      lists.push([start, n - start]);
    }
    return { patches: new Float32Array(patches.flatMap(([a, b, c, d]) => [(a * SIDE) / w - 1, (b * SIDE) / h - 1, (c * SIDE) / w - 1, (d * SIDE) / h - 1])), frame: [x0 * SIDE, y0 * SIDE, (x1 - x0) * SIDE, (y1 - y0) * SIDE], sun, lists, boxes: picked.subarray(0, n * 16) };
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
  let asked = 0, timer = 0, used = 0, front = true, pace = reduce ? 0 : 1;
  const next = () => { clearTimeout(timer); timer = 0; asked ||= requestAnimationFrame(frame); };
  const wake = (e) => { used = performance.now(); if (!timer || e.type === "scroll") next(); };

  function frame(now) {
    asked = 0;
    const gap = now - last, goal = want();
    if (gap < (!frame.drove && !dirty && goal === frame.goal ? 30 : soft ? 16 : 10)) return next();   // a fast screen doesn't need every refresh
    last = now;
    const dt = gap > 250 ? 0.016 : Math.min(0.05, gap / 1000);
    // On a slow graphics chip, draw fewer dots. If that changes nothing, something else sets the speed (a battery saver, say), so go back.
    if (gap < 250 && !settled) {
      slow += (gap / (frame.drove && !soft ? 16.7 : 33.4) - slow) * 0.05; since += gap;   // a processor may take its time: better a little slower than less sharp
      if (since > 1500 && quality < 0.55) { settled = true; if (slow > slowest * 0.9) { quality = 1; dirty = true; } }
      else if (since > 1500 && slow > 1.55) { if (quality === 1) slowest = slow; quality *= 0.8; since = 0; slow = 1; dirty = true; }
    }
    if (goal !== frame.goal) fade((frame.goal = goal));
    // The truck chases the scroll position, then brakes evenly to a stop instead of creeping the last bit.
    const far = Math.abs(goal - P), step = Math.max(far * (1 - Math.exp(-dt * 4.6)), Math.sqrt(far * 1.2) * dt);
    P = reduce || far <= step ? goal : P + Math.sign(goal - P) * step;
    const drive = P !== goal || P !== frame.p || Math.abs(speed) > 1;
    if (!drive) speed = 0;
    const rest = reduce || Lunate.dialog.open || performance.now() - used > (front ? REST : BEHIND);
    pace = clamp(pace + (rest ? -dt / 1.2 : dt / 0.5));
    clock += dt * ramp(0, 1, pace);
    if (drive || pace || dirty) draw(dt);
    frame.p = P; frame.drove = drive;
    if (drive) next(); else if (pace) timer = setTimeout(next, 27 - (performance.now() - now));
  }

  function draw(dt) {
    const kept = soft && !dirty && frame.shown === P;   // the last picture had the same view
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
    // Water, the moon's ripples and the northern lights are slow: without a graphics chip, 8 steps a second will do.
    const beat = soft ? Math.floor(t * 8) / 8 : t;
    near.forEach((s) => Math.abs(s.x - x) < 24 + intro * 26 && s.scene.live(kit(live, s.P), t, beat));
    const tx = x + (tall ? 0.4 : 3.4); truck(tx, 4.75, speed, t);

    const mn = tall ? moonTall : moonWide;
    let part = null;
    if (kept) {
      const k = eye[1] / mn.d[1], moon = !tall && [eye[0] + mn.d[0] * k, 0, eye[2] + mn.d[2] * k, 1.25 * MOON * k];   // where it lies on the road, and its size there
      part = moved(VP, shift, SVP, view, eye, dist, fogL, fogR, near, from, many, moon, beat);
    } else prior.view = null;
    if (soft) { prior.boxes = live.f.slice(0, live.n * 16); prior.glow = [...live.glow]; prior.beat = beat; }
    if (kept && !part) return;   // nothing moved

    gl.bindBuffer(gl.ARRAY_BUFFER, moving.b);
    gl.bufferData(gl.ARRAY_BUFFER, live.f.subarray(0, live.n * 16), gl.DYNAMIC_DRAW);

    const lights = stops.flatMap((s) => { const c = rgb(s.c); return [{ d: Math.abs(s.x - x), p: [s.x - 1, 6.5, -6.5, 0.03], c: c.map((v) => (0.45 + v) * 1.05) }, { d: Math.abs(s.x + GAP / 2 - x) + 2, p: [s.x + GAP / 2, 4.6, -4.4, 0.07], c: [2.2, 1.45, 0.62] }]; }).sort((a, b) => a.d - b.d).slice(0, 4);
    const lp = new Float32Array(lights.flatMap((l) => l.p)), lc = new Float32Array(lights.flatMap((l) => l.c));
    const use = (pr) => {
      const a = pr.at; gl.useProgram(pr.p);
      gl.uniformMatrix4fv(a.uVP, false, VP); gl.uniform2fv(a.uShift, shift); gl.uniform3fv(a.uEye, eye); gl.uniform3fv(a.uSun, SUN); gl.uniform3fv(a.uFoc, foc); gl.uniform3fv(a.uFog, FOG); gl.uniform4f(a.uFade, fogR[0], 1 / (fogR[1] - fogR[0]), fogL[0], 1 / (fogL[1] - fogL[0]));
      gl.uniformMatrix4fv(a.uSVP, false, SVP); gl.uniform1i(a.uSh, 0); gl.uniform1i(a.uSd, 3); gl.uniform4fv(a.uLp, lp); gl.uniform3fv(a.uLc, lc); gl.uniform1f(a.uT, beat); gl.uniform1i(a.uNs, 2);
      return a;
    };
    if (part) { gl.bindBuffer(gl.ARRAY_BUFFER, some.b); gl.bufferData(gl.ARRAY_BUFFER, part.boxes, gl.DYNAMIC_DRAW); }
    const drawBoxes = (list, between = () => {}) => {
      const road = list === 1 && !part, first = near[0].first, set = part ? some : road ? below : still, [start, n] = part ? part.lists[list] : road ? [first, near[near.length - 1].last - first] : [from, many];
      gl.bindVertexArray(moving.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, live.n); between();
      aim(set, start); gl.bindVertexArray(set.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n);
    };

    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.viewport(0, 0, SM, SM);
    if (part) { const [a, b, c, d] = part.sun; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(a) - 3, Math.floor(b) - 3, Math.max(0, c - a + 7), Math.max(0, d - b + 7)); }
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.at.uSVP, false, SVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.uniform1i(depth.at.uLive, 1); drawBoxes(2, () => gl.uniform1i(depth.at.uLive, 0)); gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(...FOG, 1);
    if (part) {   // everything counts as covered, except for the patches
      gl.disable(gl.SCISSOR_TEST); gl.useProgram(patch.p); gl.uniform3fv(patch.at.uFog, FOG); gl.depthFunc(gl.ALWAYS); gl.bindVertexArray(patchVao); gl.bindBuffer(gl.ARRAY_BUFFER, patchBuf);
      const set = (list, open) => { gl.uniform1f(patch.at.uOpen, open); gl.bufferData(gl.ARRAY_BUFFER, list, gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / 4); };
      if (prior.open) { gl.colorMask(false, false, false, false); set(prior.open, -1); gl.colorMask(true, true, true, true); } else { gl.clearDepth(0); gl.clear(gl.DEPTH_BUFFER_BIT); gl.clearDepth(1); }
      set(part.patches, 1); gl.depthFunc(gl.LESS); gl.enable(gl.SCISSOR_TEST); gl.scissor(...part.frame);
    } else gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    prior.open = part?.patches;   // to be covered again next time
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex);
    // The boxes first, then their reflections and the road: whatever the boxes cover is never worked out.
    use(box); drawBoxes(0);
    use(mirror); gl.frontFace(gl.CW); drawBoxes(1); gl.frontFace(gl.CCW);

    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.disable(gl.CULL_FACE);
    const road = (pr, x0, z0, x1, z1) => {
      const a = use(pr); gl.uniform4f(a.uRect, x0, z0, x1, z1); gl.uniform1f(a.uY, 0); gl.uniform3f(a.uTruck, tx, 0, 4.75);
      gl.uniform1f(a.uMt, beat); gl.uniform3fv(a.uMd, mn.d); gl.uniform3fv(a.uMr, mn.r); gl.uniform3fv(a.uMu, mn.u); gl.uniform1f(a.uMk, tall ? 0 : clamp(count - 1.35 - P));
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    // Beyond the lights, to the left and at the back, there's only the moon, and on a tall screen not even that.
    const left = x - fogL[1], right = x + fogR[1], rear = -19 - fogR[1] / 0.7;
    if (!tall) { road(dark, x - 220, -190, left, 60); road(dark, left - 1, -190, right, rear + 1); }
    road(floor, left - 1, rear, right, 60);
    let a = use(paint); gl.uniform1i(a.uTex, 1); gl.uniform1f(a.uY, 0.012); gl.depthMask(false); gl.activeTexture(gl.TEXTURE1);
    for (const s of near) if (s.g && nameTex.has(s.g.slug)) { gl.bindTexture(gl.TEXTURE_2D, nameTex.get(s.g.slug)); gl.uniform4f(a.uRect, s.x - 10.6, -4.35, s.x + 4.6, 1.75); gl.uniform3f(a.uTint, 0.95, 0.9, 0.78); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

    gl.blendFunc(gl.ONE, gl.ONE);
    const gd = new Float32Array([...world.glow, ...live.glow].slice(0, 3200)); a = use(halo); gl.uniform3fv(a.uR, view.x); gl.uniform3fv(a.uU, view.y);
    gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf); gl.bufferData(gl.ARRAY_BUFFER, gd, gl.DYNAMIC_DRAW); gl.bindVertexArray(glowVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, gd.length / 8);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);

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
  addEventListener("resize", redraw);
  new ResizeObserver(redraw).observe(canvas);
  requestAnimationFrame(() => document.body.classList.add("ready"));
})();
