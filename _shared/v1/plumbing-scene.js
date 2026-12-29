// Plumbing scene template (shared by every firm page, same origin, cached). Same engine rules as roofing-scene.js, landscaping-scene.js and
// electrical-scene.js (probe, visible trial, budget, one style per page, static step states, the reading-headline state, the phone handover); the
// subject is new: a section through a house and its lot on a weekday morning, following one drop from a dripping tap down through the trap, the
// stack and the floor to the basement and out along the sewer line to the street, with the firm's service tag on the water heater and its van in the drive.
// The firm's values come ONLY from the inert <script type="application/json" id="firm"> block and are drawn with canvas fillText and set with textContent only, never parsed as markup.
// Progressive enhancement: without this file the page is complete (static SVG section + all text). The 3D scene does not start with reduced motion,
// without WebGL, if three.js is missing, or (after one downgrade step) when frames average more than 50 ms over about a second.
(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('js');
  const $ = (id) => document.getElementById(id);
  let firm = {};
  try { firm = JSON.parse(($('firm') || {}).textContent || '{}') || {}; } catch (e) { firm = {}; }
  const str = (v) => (typeof v === 'string' ? v : '');
  const NAME = str(firm.name);
  const LINES = (Array.isArray(firm.lines) && firm.lines.length ? firm.lines : [NAME]).map(str).slice(0, 2);
  const PHONE = str(firm.phone);
  const pal = firm.palette || {};
  const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const PAINT = hex(pal.paint, '#7e3f20'), LETTER = hex(pal.letter, '#ffffff'), BAND = hex(pal.band, '#ffffff'), BANDINK = hex(pal.bandink, '#14202a');
  const MARK = hex(pal.mark, '#7e3f20'), INK = hex(pal.ink, '#14202a'), ACCENT = hex(pal.accent, '#c27a45'), HAZE_BG = hex(pal.haze, '#d6e0e3'), WATER = hex(pal.water, '#2a6fb0');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = (s) => { root.dataset.scene = s; root.classList.toggle('flat-now', s.indexOf('static') === 0); };

  // ---------- Static drawing states: while the 3D scene is not showing, the flat drawing shows the state of the step being read (no animation) ----------
  const story0 = $('story'), stage0 = $('stage'), panels0 = story0 ? [...story0.querySelectorAll('.panel')] : [];
  // The story's panels in reading order, as DOM indices (a panel moved by CSS `order` is read as plain text; plumbing moves none).
  let seq = panels0.map((p, i) => i);
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const heads0 = panels0.map((p) => p.querySelector('.copy > h1, .copy > h2'));
  const copies0 = panels0.map((p) => p.querySelector('.copy'));
  const small = () => innerWidth < 760;
  let rest = [], natOff = [];
  function readArea() {
    const hdr = document.querySelector('.top'), cb = document.querySelector('.callbar');
    if (small() && stage0) {
      const barTop = cb && getComputedStyle(cb).display !== 'none' ? cb.getBoundingClientRect().top : innerHeight;
      return { top: stage0.getBoundingClientRect().bottom, bottom: barTop };
    }
    return { top: hdr ? hdr.getBoundingClientRect().bottom : 0, bottom: innerHeight };
  }
  // ONE block of copy per step (headline and text together). Desktop: each block sticks vertically centred in the reading area (set here, from its
  // own height); phones: it sticks just under the scene (CSS). `rest` is where each headline sits while its block is stuck.
  function reseq() {
    if (!story0) return;
    const moved = panels0.filter((p) => getComputedStyle(p).order !== '0');
    seq = panels0.map((p, i) => i).filter((i) => !moved.includes(panels0[i]));
    let tail = moved.reduce((h, p) => h + p.offsetHeight, 0);
    const a = readArea(), hdr = document.querySelector('.top'), cb = document.querySelector('.callbar');
    const room = small() && stage0 ? innerHeight - (cb ? cb.offsetHeight : 0) - (hdr ? hdr.offsetHeight : 0) - stage0.offsetHeight - 24 - 10 : 0;
    copies0.forEach((c, i) => {
      if (!c || moved.includes(panels0[i])) return;
      c.classList.remove('tight');
      if (small()) { c.style.top = ''; if (c.offsetHeight > room) c.classList.add('tight'); } else c.style.top = Math.round(a.top + Math.max(20, (a.bottom - a.top - c.offsetHeight) / 2 - 12)) + 'px';
    });
    if (small()) { const last = copies0[seq[seq.length - 1]]; if (last) tail += last.offsetHeight + 24; }
    // phones: each panel's end runs under the next panel by its block's height + 48 px, so a stuck block is still in place when the next block
    // reaches the same resting line (24 px under the scene); the two swap there and no block ever slides under the scene's edge
    // and each panel is long enough that, after its block has swapped in, the camera settles (2 B of scroll) and holds before the next swap starts
    const B = Math.max(80, (a.bottom - a.top) * .5);
    panels0.forEach((p, i) => {
      const k = seq.indexOf(i), on = small() && k >= 0 && k < seq.length - 1 && copies0[i], h = on ? copies0[i].offsetHeight : 0;
      const mb = on ? -(h + 40 + 8) + 'px' : '', mh = on ? `max(100vh, ${Math.round((parseFloat(getComputedStyle(p).paddingTop) || 0) + h + 48 + 2 * B + 80)}px)` : '';
      if (p.style.marginBottom !== mb) p.style.marginBottom = mb; if (p.style.minHeight !== mh) p.style.minHeight = mh;
    });
    natOff = panels0.map((p) => parseFloat(getComputedStyle(p).paddingTop) || 0);   // where a block sits in its panel when not stuck   // phones: the stage ends with the last block (24 px: the gap between the scene and a stuck block, CSS)
    story0.style.setProperty('--tail', tail + 'px');
    rest = copies0.map((c) => (c ? parseFloat(getComputedStyle(c).top) || 0 : 0));
  }
  // ---------- Where the reader is: a step's state belongs to the copy being read. A step takes over while ITS HEADLINE rises through a band just below
  // the middle of the reading area, or at the latest once the previous step's headline has left its resting place on the way out. Used by the 3D
  // scene AND the flat drawing, and it picks the one block of copy that is shown.
  function where() {
    const a = readArea(), mid = (a.top + a.bottom) / 2, band = Math.max(80, (a.bottom - a.top) * .32);
    let pos = seq[0], idx = seq[0];
    for (let k = 1; k < seq.length; k++) {
      const h = heads0[seq[k]], hp = heads0[seq[k - 1]]; if (!h) break;
      let f = clamp01((mid + band - h.getBoundingClientRect().top) / band);
      // phones: from where the incoming headline WOULD be (its panel's position; it stops at its resting line), half way exactly at that line
      if (small() && rest[seq[k]] > 0) { const B = Math.max(80, (a.bottom - a.top) * .5), nat = panels0[seq[k]].getBoundingClientRect().top + (natOff[seq[k]] || 0); f = clamp01((rest[seq[k]] + B - nat) / (2 * B)); }
      if (hp && !small()) { const r0 = rest[seq[k - 1]] || 0, t = hp.getBoundingClientRect().top; if (r0 > 0) f = Math.max(f, clamp01((r0 - t) / Math.max(40, r0 - a.top))); }
      if (f <= 0) break;
      pos = seq[k - 1] + (seq[k] - seq[k - 1]) * f; if (f >= .5) idx = seq[k];
      if (f < 1) break;
    }
    return { pos, idx };
  }
  // Only the block of the step being read is shown; it fades out AS ONE as its headline reaches the header (desktop) or the scene's lower edge
  // (phones); lines below the call bar (phones) or the screen's edge fade on their own. Plain opacity set from the scroll position.
  const fadeEls = story0 ? [...story0.querySelectorAll('.panel .copy > *')] : [];
  let fadeQ = false;
  const setO = (el, o) => { const v = o >= .999 ? '' : o.toFixed(2); if (el.style.opacity !== v) el.style.opacity = v; };
  function fades() {
    fadeQ = false;
    if (!root.classList.contains('js') || !story0) return;
    const a = readArea(), cur = where().idx;
    copies0.forEach((c, i) => {
      if (!c) return;
      if (!seq.includes(i)) { setO(c, 1); return; }
      const r = (heads0[i] || c).getBoundingClientRect();
      let o = clamp01((r.top - a.top + 4) / 6);   // the whole block: opaque while its headline is 2 px or more below the edge, gone 4 px under it
      // phones: the block being read and the one being left both show and simply slide up under the (opaque) scene, part by part, so there is
      // never an empty band between two blocks or after the last one; lines below the call bar still fade on their own
      if (small()) { c.style.opacity = ''; c.classList.toggle('off', i !== cur); return; }   // phones: one block, in place; the swap is a short fade (CSS)
      c.classList.remove('off'); setO(c, i === cur ? o : 0);
    });
    fadeEls.forEach((el) => {
      const p = el.closest('.panel'); if (p && !seq.includes(panels0.indexOf(p))) { setO(el, 1); return; }
      const r = el.getBoundingClientRect(), head = /^H[12]$/.test(el.tagName);
      let o = clamp01((a.bottom - (head ? r.bottom : r.top + 24)) / 22);
      if (small()) o = Math.min(o, clamp01((r.bottom - a.top - 6) / 28));
      setO(el, o);
    });
  }
  const queueFades = () => { if (!fadeQ) { fadeQ = true; requestAnimationFrame(fades); } };
  let stepNow = -1;
  function staticStep() {
    if (!stage0 || !panels0.length) return;
    const i = where().idx;
    if (i === stepNow) return;
    stepNow = i; stage0.dataset.step = String(i);
  }
  reseq();
  addEventListener('scroll', () => { staticStep(); queueFades(); }, { passive: true }); addEventListener('resize', () => { reseq(); stepNow = -1; staticStep(); queueFades(); }); staticStep(); fades();
  if (window.ResizeObserver && story0) new ResizeObserver(() => { reseq(); stepNow = -1; staticStep(); queueFades(); }).observe(story0);

  try { scene(); } catch (e) { root.classList.remove('s3d'); state('static:error'); stepNow = -1; staticStep(); }
  // ---------- 3D section through the house and the lot ----------
  function scene() {
    const story = $('story'), stage = $('stage'), canvas = $('scene'), header = document.querySelector('.top');
    if (!story || !stage || !canvas) return;
    if (calm) return state('static:reduced-motion');
    if (!window.THREE) return state('static:no-three');
    { const probe = document.createElement('canvas'); let ok = null; try { ok = probe.getContext('webgl2') || probe.getContext('webgl'); } catch (e) { ok = null; } if (!ok) return state('static:no-webgl'); }
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' }); } catch (e) { return state('static:no-webgl'); }
    state('starting');
    const panels = [...story.querySelectorAll('.panel')];
    const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const ramp = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const mix = (a, b, t) => a + (b - a) * t;
    let seed = 31; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let phone = innerWidth < 760, stopped = false;
    // Review switch for screenshot tools on machines without a GPU: ?scene=force skips ONLY the frame budget below. Visitors never get it by default.
    const forced = /(?:^|[?&])scene=force(?:&|$)/.test(location.search);

    renderer.shadowMap.enabled = !phone;               // shadows only on larger screens
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    const scene3 = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, .05, 180);
    const hazeC = new T.Color(HAZE_BG);
    renderer.setClearColor(hazeC, 1);

    // A cool, bright weekday morning: a low warm-white sun from the front left, a pale sky dome
    const sun = new T.DirectionalLight('#fff2dc', 2.3);
    sun.position.set(-9, 13, 11); sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 3; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -14, right: 18, top: 12, bottom: -8, near: 4, far: 60 });
    const sky = new T.HemisphereLight('#eef4f8', '#7a7060', 1.35);
    scene3.add(sun, sky);
    {
      const env = new T.Scene();
      env.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.MeshBasicMaterial({ color: '#c9d6dd', side: T.BackSide })));
      [[0, 14, 0, 18, 8, '#ffffff'], [-14, 6, 8, 8, 8, '#f4ead8'], [12, 3, 12, 4, 6, '#dfe9f0']].forEach(([x, y, z, w, h, c]) => {
        const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.4), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
      });
      const pm = new T.PMREMGenerator(renderer); scene3.environment = pm.fromScene(env, 0.03).texture; pm.dispose();
    }

    // Helpers
    const mat = (color, roughness = .85, extra = {}) => new T.MeshStandardMaterial({ color, roughness, envMapIntensity: .5, ...extra });
    const tex = (w, h, paint, rx = 1, ry = 1) => {
      const c = document.createElement('canvas'), run = () => { c.width = w; c.height = h; paint(c.getContext('2d'), w, h); }; run();
      const t = new T.CanvasTexture(c); t.repaint = run; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
    };
    const box = (w, h, d, m, x, y, z, parent = scene3) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };
    // a box from corner to corner (metres): the model is laid out in the same numbers as the flat section
    const bx = (x0, y0, z0, x1, y1, z1, m, parent = scene3) => box(x1 - x0, y1 - y0, z1 - z0, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, parent);
    const flat = (w, d, m, x, y, z, parent = scene3) => { const p = new T.Mesh(new T.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; parent.add(p); return p; };
    const wallPlane = (w, h, m, x, y, z, parent = scene3) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.receiveShadow = true; parent.add(p); return p; };
    const font = (c, size, stretch, weight = 800) => { c.font = `${weight} ${size}px Archivo, Arial, sans-serif`; if ('fontStretch' in c) c.fontStretch = stretch; };
    const fitSize = (c, lines, maxW, max, min, stretch, weight = 800) => { let s = max; for (; s > min; s -= 2) { font(c, s, stretch, weight); if (lines.every((l) => c.measureText(l).width <= maxW)) return s; } font(c, min, stretch, weight); return min; };
    const fitBest = (c, lines, maxW, max, min, cuts = ['expanded', 'normal', 'semi-condensed'], weight = 800) => { let best = null; for (const st of cuts) { const sz = fitSize(c, lines, maxW, max, min, st, weight); if (!best || sz > best.sz * 1.12) best = { sz, st }; if (sz >= max * .8) break; } font(c, best.sz, best.st, weight); return best.sz; };
    const blur = (c, px, fn) => { c.save(); c.filter = `blur(${px}px)`; fn(); c.restore(); };
    const fadeEdges = (c, w, h, fx = .12, fy = 0, fb = 0) => {   // alpha-fade a texture into the haze at its edges
      c.globalCompositeOperation = 'destination-in';
      const gx = c.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(fx, '#000'); gx.addColorStop(1 - fx, '#000'); gx.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gx; c.fillRect(0, 0, w, h);
      if (fy || fb) { const gy = c.createLinearGradient(0, 0, 0, h); gy.addColorStop(0, fy ? 'rgba(0,0,0,0)' : '#000'); gy.addColorStop(fy || .001, '#000'); gy.addColorStop(1 - (fb || .001), '#000'); gy.addColorStop(1, fb ? 'rgba(0,0,0,0)' : '#000'); c.fillStyle = gy; c.fillRect(0, 0, w, h); }
      c.globalCompositeOperation = 'source-over';
    };

    // ---------- The lot, in metres (app/scene_plumbing.py draws the same numbers): x from the house to the street, y up (grade 0), the section at z = 0 ----------
    const HX0 = -3.2, HX1 = 2.4, FL = .45, CEIL = 2.9, WT = 3.0, RIDGE = 4.68, RX = -.4, PITCH = .6, OV = .35, BF = -2.1, PX = -.5;
    const SX = 1.0, STX = .55, WHX = -1.6, CO_X = 3.2, DOUT = -1.53, MAIN_X = 16.5, MAIN_Y = -2.0;
    const HZ0 = -8, HZ1 = 1.2, WZ = -1.0, BZ = -1.35, TZ = WZ + .31, SZ = WZ - .07, TW = .14, FRONT = 9;
    // the parts in front of the section (the gable end, the front half of the roof, the front lawn and drive): one transparent set, faded together
    const cutM = [], cutG = new T.Group(); scene3.add(cutG);
    const cutMat = (m) => { m.transparent = true; cutM.push(m); return m; };

    // Ground: the backdrop takes the shadows; the surfaces fade into the haze at their far edges
    const ground = new T.Mesh(new T.PlaneGeometry(220, 220), new T.ShadowMaterial({ color: hazeC.clone().multiplyScalar(.4), opacity: .45 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = .002; ground.receiveShadow = true; scene3.add(ground);
    const lawnTex = (fade) => tex(512, 512, (c, w, h) => {
      c.fillStyle = '#7f9a5b'; c.fillRect(0, 0, w, h);
      blur(c, 14, () => { for (let i = 0; i < 60; i++) { c.fillStyle = rnd() > .5 ? 'rgba(255,255,230,.07)' : 'rgba(20,40,10,.09)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 24 + rnd() * 50, 12 + rnd() * 22, 0, 0, 7); c.fill(); } });
      fadeEdges(c, w, h, .14, fade ? .3 : 0, fade ? 0 : .3);
    });
    const concTex = tex(256, 256, (c, w, h) => { c.fillStyle = '#c9cac4'; c.fillRect(0, 0, w, h); blur(c, 12, () => { for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '60,60,60'},.06)`; c.beginPath(); c.arc(rnd() * w, rnd() * h, 20 + rnd() * 40, 0, 7); c.fill(); } }); c.fillStyle = 'rgba(60,60,60,.3)'; c.fillRect(0, 0, w, 2); });
    const concM = (rx, ry, cut) => { const t = concTex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); const m = mat('#ffffff', .95, { map: t }); return cut ? cutMat(m) : m; };
    // the surfaces behind the section line (kept) and in front of it (cut): lawn, drive, walk, verge, curb, street
    const strips = [[-14, 11.0, '#lawn'], [3.4, 11.0, 'drive'], [11.0, 12.4, 'walk'], [12.4, 13.0, '#lawn'], [13.0, 13.15, 'curb'], [13.15, 26, 'street']];
    const streetM = (cut) => { const m = mat('#5a5f62', .9); return cut ? cutMat(m) : m; };
    strips.forEach(([x0, x1, k]) => [0, 1].forEach((cut) => {
      const z0 = cut ? 0 : -16, z1 = cut ? FRONT : 0, d = z1 - z0, w = x1 - x0, y = k === 'curb' ? .07 : k === 'street' ? .004 : k === '#lawn' ? .006 : .012;
      if (k === '#lawn') { const m = mat('#ffffff', 1, { map: lawnTex(!cut), transparent: true, depthWrite: false }); if (cut) cutMat(m); flat(w, d, m, (x0 + x1) / 2, y, (z0 + z1) / 2, cut ? cutG : scene3); return; }
      if (k === 'drive' && !cut) { bx(x0, 0, -3.7, x1, .024, 0, concM(3, 1)); return; }
      if (k === 'drive') { bx(x0, 0, 0, x1, .024, 6, concM(3, 2, 1), cutG); return; }
      const m = k === 'street' ? streetM(cut) : concM(w, d / 2, cut);
      bx(x0, 0, z0, x1, y, z1, m, cut ? cutG : scene3);
    }));

    // ---------- The section through the ground (z = 0): soil with its topsoil band, a hole where the basement is ----------
    const soilTex = tex(1024, 256, (c, w, h) => {
      c.fillStyle = '#93704e'; c.fillRect(0, 0, w, h);
      blur(c, 6, () => { for (let i = 0; i < 90; i++) { c.fillStyle = rnd() > .5 ? 'rgba(120,88,58,.55)' : 'rgba(168,132,96,.45)'; c.beginPath(); c.ellipse(rnd() * w, 30 + rnd() * (h - 30), 14 + rnd() * 40, 4 + rnd() * 8, 0, 0, 7); c.fill(); } });
      for (let i = 0; i < 70; i++) { c.fillStyle = rnd() > .5 ? '#b3aa9b' : '#8e877a'; c.beginPath(); c.ellipse(rnd() * w, 34 + rnd() * (h - 40), 2 + rnd() * 3, 1.5 + rnd() * 2, rnd() * 3, 0, 7); c.fill(); }
      const g = c.createLinearGradient(0, 0, 0, 26); g.addColorStop(0, '#4f3a2a'); g.addColorStop(.85, '#5e4532'); g.addColorStop(1, 'rgba(94,69,50,0)'); c.fillStyle = g; c.fillRect(0, 0, w, 26);
      c.fillStyle = '#6f8f4a'; c.fillRect(0, 0, w, 3);
      fadeEdges(c, w, h, .1, 0, .25);
    });
    soilTex.wrapS = soilTex.wrapT = T.ClampToEdgeWrapping;
    { const SX0 = -14, SX1 = 26, SY0 = -3.6, s = new T.Shape(); s.moveTo(SX0, SY0); s.lineTo(SX1, SY0); s.lineTo(SX1, 0); s.lineTo(SX0, 0); s.closePath();
      const hole = new T.Path(); [[HX0, -2.56], [HX1, -2.56], [HX1, 0], [HX0, 0]].forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y))); s.holes.push(hole);
      const g = new T.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - SX0) / (SX1 - SX0), (p.getY(i) - SY0) / -SY0);
      const m = new T.Mesh(g, mat('#ffffff', 1, { map: soilTex, transparent: true })); m.receiveShadow = true; scene3.add(m); }

    // ---------- House: a one-storey house over a basement, gable end to the viewer, its front facing the street. Built from boxes in two halves:
    // the kept half (z < 0) and the half in front of the section (z 0..2), which is cut away. ----------
    const sidingTex = tex(512, 512, (c, w, h) => {
      c.fillStyle = '#c3cdd2'; c.fillRect(0, 0, w, h);
      const n = 16, lap = h / n;
      for (let r = 0; r < n; r++) { const g = c.createLinearGradient(0, r * lap, 0, (r + 1) * lap); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.8, 'rgba(0,0,0,.02)'); g.addColorStop(.9, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,.04)'); c.fillStyle = g; c.fillRect(0, r * lap, w, lap); }
    }, 1 / 2.4, 1 / 2.4);
    const sidingM = (w, h, cut) => { const t = sidingTex.clone(); t.needsUpdate = true; t.repeat.set(w / 2.4, h / 2.4); const m = mat('#ffffff', .8, { map: t }); return cut ? cutMat(m) : m; };
    const trim = mat('#f3f4f2', .6), concrete = mat('#a4a7a3', .95), poche = mat('#3a403f', .9);
    const house = new T.Group(); scene3.add(house);   // the kept half's shell and roof (hidden for the phone's last shot, where only its far end would show)
    const half = (cut) => (cut ? [0, HZ1, cutG] : [HZ0, 0, house]);
    [0, 1].forEach((cut) => {
      const [z0, z1, g] = half(cut), cm = cut ? cutMat(concrete.clone()) : concrete;
      bx(HX0, -2.4, z0, HX0 + .25, .2, z1, cm, g); bx(HX1 - .25, -2.4, z0, HX1, .2, z1, cm, g);                       // foundation walls
      bx(HX0 - .15, -2.56, z0, HX0 + .4, -2.4, z1, cm, g); bx(HX1 - .4, -2.56, z0, HX1 + .15, -2.4, z1, cm, g);         // footings
      bx(HX0, FL - .02, z0, HX0 + TW, WT, z1, sidingM(z1 - z0, 3, cut), g); bx(HX1 - TW, FL - .02, z0, HX1, WT, z1, sidingM(z1 - z0, 3, cut), g);
      bx(HX0, .2, z0, HX1, FL - .02, z1, cm, g);                                                                     // the rim around the floor
    });
    // the gable end (cut): siding with two windows, the attic triangle above it, the exposed foundation
    { const z = HZ1 - TW, s = new T.Shape(); [[HX0, FL - .02], [HX1, FL - .02], [HX1, WT], [RX, RIDGE - .08], [HX0, WT]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
      [[-2.5, -1.4], [.4, 1.6]].forEach(([a, b]) => { const h = new T.Path(); [[a, 1.4], [b, 1.4], [b, 2.4], [a, 2.4]].forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y))); s.holes.push(h); });
      const g = new T.Mesh(new T.ExtrudeGeometry(s, { depth: TW, bevelEnabled: false }), sidingM(6, 5, 1)); g.position.z = z; g.castShadow = g.receiveShadow = true; cutG.add(g);
      const tm = cutMat(trim.clone()), gl = cutMat(new T.MeshStandardMaterial({ color: '#4e6474', roughness: .08, metalness: .3, envMapIntensity: 1.2 }));
      [[-2.5, -1.4], [.4, 1.6]].forEach(([a, b]) => { bx(a - .07, 1.33, HZ1, b + .07, 2.47, HZ1 + .04, tm, cutG); bx(a, 1.4, HZ1 - .06, b, 2.4, HZ1 - .03, gl, cutG); bx((a + b) / 2 - .025, 1.4, HZ1 - .03, (a + b) / 2 + .025, 2.4, HZ1, tm, cutG); bx(a - .12, 1.32, HZ1, b + .12, 1.38, HZ1 + .08, tm, cutG); });
      bx(-.75, 3.35, HZ1, -.05, 3.75, HZ1 + .03, cutMat(mat('#5f7584', .5)), cutG); }
    // the front facade (facing the street): a door with a step, two windows
    { const gl = new T.MeshStandardMaterial({ color: '#4e6474', roughness: .08, metalness: .3, envMapIntensity: 1.2 });
      bx(HX1, FL, -4.6, HX1 + .05, FL + 2.1, -3.65, mat('#2f4a5e', .5), house); bx(HX1, FL - .02, -4.75, HX1 + .06, FL + 2.17, -4.6, trim, house); bx(HX1, FL - .02, -3.65, HX1 + .06, FL + 2.17, -3.5, trim, house);
      bx(HX1, 0, -4.9, HX1 + .9, FL, -3.35, concrete, house);
      [[-2.2, -1.2], [-6.6, -5.6]].forEach(([a, b]) => { bx(HX1, 1.4, a, HX1 + .03, 2.4, b, gl, house); bx(HX1, 1.33, a - .07, HX1 + .05, 2.47, a, trim, house); bx(HX1, 1.33, b, HX1 + .05, 2.47, b + .07, trim, house); bx(HX1, 1.32, a - .1, HX1 + .1, 1.38, b + .1, trim, house); }); }
    // floor: joists running back from the section (their ends cut at z = 0), the subfloor, the finished floors
    { const js = []; for (let x = HX0 + .27; x < HX1 - .3; x += .406) js.push(x);
      const jm = new T.InstancedMesh(new T.BoxGeometry(.045, .23, -BZ), mat('#c79c63', .8), js.length), m4 = new T.Matrix4();
      js.forEach((x, i) => jm.setMatrixAt(i, m4.makeTranslation(x + .022, .315, BZ / 2))); jm.castShadow = jm.receiveShadow = true; scene3.add(jm);
      bx(HX0 + .25, .43, BZ, HX1 - .25, FL, 0, mat('#d1aa72', .85));
      bx(HX0 + .25, .2, BZ - .02, HX1 - .25, .43, BZ, mat('#4b443c', .95));
      flat(HX1 - PX - TW - .06, -WZ, mat('#b58d5f', .6), (PX + HX1 - TW) / 2, FL + .002, WZ / 2); flat(PX - HX0 - TW - .06, -WZ, mat('#a98a66', .7), (HX0 + TW + PX) / 2, FL + .002, WZ / 2); }
    // the rooms' back walls (kitchen: the wet wall with its chase open between two studs; the hall: a doorway), the partition, the ceiling, the attic
    const dry = mat('#efe9de', .92), dryH = mat('#e6e0d4', .92), studM = mat('#c49f6b', .85);
    { const a = PX + .06, b = HX1 - TW, c0 = STX - .2, c1 = STX + .2;
      wallPlane(c0 - a, CEIL - FL, dry, (a + c0) / 2, (FL + CEIL) / 2, WZ); wallPlane(b - c1, CEIL - FL, dry, (c1 + b) / 2, (FL + CEIL) / 2, WZ);
      wallPlane(c1 - c0, CEIL - FL, mat('#8b7f6c', .95), STX, (FL + CEIL) / 2, WZ - .14);
      bx(c0 - .02, FL, WZ - .14, c0 + .02, CEIL, WZ, studM); bx(c1 - .02, FL, WZ - .14, c1 + .02, CEIL, WZ, studM);
      bx(c0 - .03, FL + .91, WZ - .02, c0, CEIL, WZ + .005, trim); bx(c1, FL + .91, WZ - .02, c1 + .03, CEIL, WZ + .005, trim);
      wallPlane(PX - .06 - HX0 - TW, CEIL - FL, dryH, (HX0 + TW + PX - .06) / 2, (FL + CEIL) / 2, WZ);
      wallPlane(.9, 2.05, mat('#cfc7b8', .9), -2.0, FL + 1.025, WZ + .002);
      bx(PX - .06, FL, WZ, PX + .06, CEIL, 0, poche);
      bx(HX0, CEIL, WZ, HX1, WT, 0, mat('#e2cbb5', .95)); bx(HX0 + TW, CEIL - .02, WZ, HX1 - TW, CEIL, 0, mat('#d6d1c6', .9));
      const at = new T.Shape(); [[HX0 - OV, WT - .21], [RX, RIDGE], [HX1 + OV, WT - .21]].forEach(([x, y], i) => (i ? at.lineTo(x, y) : at.moveTo(x, y))); at.closePath();
      const ap = new T.Mesh(new T.ShapeGeometry(at), mat('#4c4640', .95)); ap.position.z = WZ; scene3.add(ap); }
    // basement: the back wall (concrete block), the slab, a little shelf of light from the section
    { const blockTex = tex(256, 256, (c, w, h) => { c.fillStyle = '#b9b7af'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(70,70,64,.35)'; c.lineWidth = 3; for (let r = 0; r < 4; r++) { c.beginPath(); c.moveTo(0, r * 64 + 1.5); c.lineTo(w, r * 64 + 1.5); c.stroke(); for (let k = 0; k < 2; k++) { const x = ((r % 2) * 64 + k * 128 + 1.5); c.beginPath(); c.moveTo(x, r * 64); c.lineTo(x, r * 64 + 64); c.stroke(); } } }, (HX1 - HX0 - .5) / .8, (.2 - BF) / .4);
      wallPlane(HX1 - HX0 - .5, .2 - BF, mat('#ffffff', .95, { map: blockTex }), (HX0 + HX1) / 2, (BF + .2) / 2, BZ);
      bx(HX0 + .25, -2.2, BZ, HX1 - .25, BF, 0, mat('#9c9e99', .95)); }

    // ---------- Roof: two slopes (ridge running back from the viewer), split at the section; the front part is cut away ----------
    { const L = Math.hypot(1, PITCH), shTex = tex(512, 256, (c, w, h) => { const course = h / 8; for (let r = 0; r < 8; r++) { c.fillStyle = `hsl(210 6% ${30 + (r % 3) * 1.4}%)`; c.fillRect(0, r * course, w, course); for (let x = (r % 2) * 32 - 32; x < w; x += 64) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, r * course + course * .3, 2, course * .7); } const g = c.createLinearGradient(0, r * course, 0, r * course + course * .3); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, r * course, w, course * .3); } });
      const run = HX1 - RX + OV, len = run * L, side = mat('#2d3236', .9);
      [-1, 1].forEach((sd) => [0, 1].forEach((cut) => {
        const z0 = cut ? 0 : HZ0 - OV, z1 = cut ? HZ1 + OV : 0, t = shTex.clone(); t.needsUpdate = true; t.repeat.set((z1 - z0) / 3.2, len / 1.6);
        const top = mat('#ffffff', .92, { map: t, envMapIntensity: .3 }), sm = cut ? cutMat(side.clone()) : side;
        const m = new T.Mesh(new T.BoxGeometry(len, .12, z1 - z0), [sm, sm, cut ? cutMat(top) : top, sm, sm, sm]);
        m.position.set(RX + sd * run / 2 + sd * Math.sin(Math.atan(PITCH)) * .06, RIDGE - run * PITCH / 2 + Math.cos(Math.atan(PITCH)) * .06, (z0 + z1) / 2); m.rotation.z = -sd * Math.atan(PITCH);
        m.castShadow = m.receiveShadow = true; (cut ? cutG : house).add(m);
      }));
      bx(RX - .14, RIDGE, HZ0 - OV, RX + .14, RIDGE + .07, 0, side, house); bx(RX - .14, RIDGE, 0, RX + .14, RIDGE + .07, HZ1 + OV, cutMat(side.clone()), cutG); }

    // ---------- Kitchen: base cabinets along the wet wall, the counter with a sink, a gooseneck faucet; the sink base opens ----------
    const cabM = mat('#5d6b74', .55), cabDoorTex = tex(128, 256, (c, w, h) => { c.fillStyle = '#66757e'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 4; c.strokeRect(14, 14, w - 28, h - 28); c.strokeStyle = 'rgba(255,255,255,.12)'; c.strokeRect(18, 18, w - 36, h - 36); });
    const doorM = mat('#ffffff', .55, { map: cabDoorTex }), topM = mat('#e6e2d8', .35), steel = mat('#c6ccd1', .25, { metalness: .85, envMapIntensity: .9 });
    const CT = FL + .91, CF = WZ + .6;
    bx(-.4, FL, WZ, SX - .42, FL + .1, CF - .06, mat('#3c464d', .8)); bx(SX + .42, FL, WZ, HX1 - TW, FL + .1, CF - .06, mat('#3c464d', .8));
    bx(-.4, FL + .1, WZ, SX - .43, CT - .04, CF, cabM); bx(SX + .43, FL + .1, WZ, HX1 - TW, CT - .04, CF, cabM);
    [[-.38, .02], [1.45, 1.84], [1.86, 2.24]].forEach(([a, b]) => bx(a, FL + .14, CF, b, CT - .08, CF + .02, doorM));
    // the sink base: two sides, a floor, a face frame; open at the back (the wet wall's chase shows) and at the front (its doors)
    const sinkBase = new T.Group(); scene3.add(sinkBase);
    bx(SX - .43, FL, WZ, SX - .41, CT - .04, CF, cabM, sinkBase); bx(SX + .41, FL, WZ, SX + .43, CT - .04, CF, cabM, sinkBase);
    bx(SX - .41, FL + .1, WZ, SX + .41, FL + .12, CF, mat('#7c858b', .7), sinkBase); bx(SX - .43, CT - .08, CF - .02, SX + .43, CT - .04, CF, cabM, sinkBase);
    bx(SX - .41, FL, CF - .06, SX + .41, FL + .1, CF - .04, mat('#3c464d', .8), sinkBase);
    // the counter around the sink's opening, the basin (brushed steel), the drain
    { const a = SX - .26, b = SX + .26, f = WZ + .12, k = WZ + .5;
      bx(-.42, CT - .04, WZ, a, CT, CF + .03, topM); bx(b, CT - .04, WZ, HX1 - TW, CT, CF + .03, topM); bx(a, CT - .04, WZ, b, CT, f, topM); bx(a, CT - .04, k, b, CT, CF + .03, topM);
      bx(a, CT - .22, f, b, CT - .2, k, steel); bx(a, CT - .22, f, a + .01, CT - .04, k, steel); bx(b - .01, CT - .22, f, b, CT - .04, k, steel); bx(a, CT - .22, f, b, CT - .04, f + .01, steel); bx(a, CT - .22, k - .01, b, CT - .04, k, steel);
      const dr = new T.Mesh(new T.CylinderGeometry(.045, .045, .012, 24), mat('#7b8186', .3, { metalness: .8 })); dr.position.set(SX, CT - .195, TZ); scene3.add(dr); }
    const FAUCET = new T.CatmullRomCurve3([V(SX, CT, WZ + .07), V(SX, CT + .25, WZ + .07), V(SX, CT + .4, WZ + .1), V(SX, CT + .38, WZ + .22), V(SX, CT + .27, TZ)]);
    { const fm = new T.Mesh(new T.TubeGeometry(FAUCET, 40, .016, 12, false), steel); fm.castShadow = true; scene3.add(fm);
      bx(SX - .035, CT, WZ + .035, SX + .035, CT + .03, WZ + .105, steel); bx(SX + .05, CT + .08, WZ + .06, SX + .07, CT + .2, WZ + .08, steel); }
    const SPOUT = V(SX, CT + .255, TZ);
    // the doors, hinged at the outer edges, swing out towards the viewer
    const doors = [-1, 1].map((sd) => { const g = new T.Group(); g.position.set(SX + sd * .42, 0, CF + .01); sinkBase.add(g); bx(-sd * .405, FL + .14, -.01, 0, CT - .08, .01, doorM, g).position.x = -sd * .2025;
      bx(-sd * .37, CT - .3, .01, -sd * .355, CT - .18, .03, steel, g); return g; });

    // ---------- Pipes. Drain and vent: white PVC (3 in stack and drain, 4 in lateral), the trap 1-1/2 in; supply: PEX, cold and hot ----------
    const pvc = mat('#f2f1ec', .5), pvcLine = [], fitM = mat('#e9e7e0', .5);
    const tube = (pts, r, m, parent = scene3, joints = true) => {
      const path = new T.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new T.LineCurve3(pts[i - 1], pts[i]));
      const len = path.getLength(), g = new T.TubeGeometry(path, Math.max(4, Math.round(len * 14)) * (pts.length - 1), r, 14, false), o = new T.Mesh(g, m); o.castShadow = true; parent.add(o);
      if (joints) pts.slice(1, -1).forEach((p) => { const j = new T.Mesh(new T.SphereGeometry(r * 1.22, 14, 10), m === pvc ? fitM : m); j.position.copy(p); parent.add(j); });
      return o;
    };
    const P = (x, y, z) => V(x, y, z);
    // the stack in the wall (and its vent through the roof), the long sweep at its foot, the building drain to the foundation, the lateral to the street
    tube([P(STX, -1.25, SZ), P(STX, 4.45, SZ)], .045, pvc);
    { const sw = new T.CatmullRomCurve3([P(STX, -1.25, SZ), P(STX, -1.4, SZ), P(STX + .09, -1.48, SZ), P(STX + .25, -1.5, SZ)]); scene3.add(new T.Mesh(new T.TubeGeometry(sw, 16, .045, 14, false), pvc)); }
    const DRAIN = [P(STX + .25, -1.5, SZ), P(1.45, -1.51, SZ), P(2.0, -1.52, -.07), P(HX1 + .02, DOUT, 0)];
    tube(DRAIN, .045, pvc); tube([P(HX1, DOUT, 0), P(MAIN_X - .2, -1.85, 0)], .057, pvc);
    [1.3, 2.0].forEach((x) => bx(x - .006, -1.47, x > 1.9 ? -.09 : SZ - .006, x + .006, .2, x > 1.9 ? -.075 : SZ + .006, mat('#6b7277', .5, { metalness: .5 })));   // hangers
    bx(STX - .07, 4.06, SZ - .07, STX + .07, 4.12, SZ + .07, mat('#2d3236', .6));   // the vent's roof flashing
    // the cleanout: a riser from a wye on the lateral up to the lawn, capped
    tube([P(CO_X, DOUT - .03, 0), P(CO_X, .03, 0)], .05, pvc, scene3, false);
    { const cap = new T.Mesh(new T.CylinderGeometry(.07, .07, .05, 24), mat('#2e5a3a', .6)); cap.position.set(CO_X, .05, 0); scene3.add(cap); }
    // the street sewer, seen end-on in the section
    { const m = new T.Mesh(new T.CylinderGeometry(.25, .25, 16, 32, 1, true), mat('#8a8d88', .8)); m.rotation.x = Math.PI / 2; m.position.set(MAIN_X, MAIN_Y, -8); scene3.add(m);
      const r = new T.Mesh(new T.RingGeometry(.2, .25, 32), mat('#a3a6a0', .8)); r.position.set(MAIN_X, MAIN_Y, .001); scene3.add(r);
      const d = new T.Mesh(new T.CircleGeometry(.2, 32), mat('#262928', 1)); d.position.set(MAIN_X, MAIN_Y, -.05); scene3.add(d); }
    // under the sink: the tailpiece and the trap (J-bend), its arm along the wall into the sanitary tee on the stack. Two versions: the old worn
    // one (grey, a loose slip nut) and the new one (white); the swap is the fix.
    const TRAP = [P(SX, CT - .2, TZ), P(SX, .86, TZ), P(SX, .79, TZ)], ARM = [P(SX - .14, .79, TZ), P(SX - .14, .835, TZ), P(STX, .83, TZ), P(STX, .83, SZ)];
    const traps = ['#9aa1a6', '#f2f1ec'].map((c, k) => {
      const g = new T.Group(), m = k ? pvc : mat(c, .45, { metalness: .5 }); scene3.add(g);
      tube(TRAP, .02, m, g, false); tube(ARM, .022, m, g);
      const u = new T.Mesh(new T.TorusGeometry(.07, .022, 12, 24, Math.PI), m); u.rotation.z = Math.PI; u.position.set(SX - .07, .79, TZ); g.add(u);
      const nut = new T.Mesh(new T.CylinderGeometry(.034, .034, .045, 20), k ? mat('#ffffff', .5) : mat('#b9bfc4', .35, { metalness: .7 })); nut.position.set(SX, .845, TZ); g.add(nut);
      const n2 = nut.clone(); n2.rotation.z = Math.PI / 2; n2.position.set(SX - .18, .835, TZ); g.add(n2);
      return g;
    });
    traps[1].visible = false;
    // the damp ring on the cabinet floor and the drop at the loose slip nut
    const ringTex = tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, w * .1, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(70,52,34,.18)'); g.addColorStop(.6, 'rgba(70,52,34,.26)'); g.addColorStop(.76, 'rgba(66,46,28,.62)'); g.addColorStop(.84, 'rgba(70,52,34,.2)'); g.addColorStop(1, 'rgba(70,52,34,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    ringTex.wrapS = ringTex.wrapT = T.ClampToEdgeWrapping;
    const ringM = new T.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0, depthWrite: false });
    flat(.34, .26, ringM, SX - .02, FL + .123, TZ + .02, sinkBase);
    // supply: hot (red PEX) from the heater's top, cold (PEX) from the left wall to the heater and to the sink; under the sink, two angle stops
    const hotM = mat('#c4362c', .5), paleM = mat('#dde4e8', .55), coldM = mat(WATER, .45);
    const HOT = [P(WHX - .1, BF + 1.5, -1.0), P(WHX - .1, .1, -1.0), P(WHX - .1, .1, -.9), P(SX - .18, .1, -.9), P(SX - .18, .1, WZ + .1), P(SX - .18, FL + .3, WZ + .1)];
    const COLD = [P(HX0 + .26, .16, -.82), P(WHX + .1, .16, -.82), P(SX + .18, .16, -.82), P(SX + .18, .16, WZ + .1), P(SX + .18, FL + .3, WZ + .1)];
    const COLD_T = [P(WHX + .1, .16, -.82), P(WHX + .1, .16, -1.0), P(WHX + .1, BF + 1.5, -1.0)];
    tube(HOT, .014, hotM); tube(COLD, .0135, paleM, scene3, false); tube(COLD_T, .0135, paleM, scene3, false);
    const fills = [tube(COLD, .0145, coldM), tube(COLD_T, .0145, coldM, scene3, false)].map((m) => ({ m, n: m.geometry.index.count }));
    [-1, 1].forEach((sd) => { const x = SX + sd * .18; bx(x - .03, FL + .29, WZ + .07, x + .03, FL + .35, WZ + .13, steel, sinkBase);
      bx(x + sd * .03, FL + .3, WZ + .08, x + sd * .07, FL + .34, WZ + .12, mat(sd < 0 ? '#c4362c' : WATER, .5), sinkBase);
      tube([P(x, FL + .35, WZ + .1), P(x, CT - .26, WZ + .1), P(SX + sd * .03, CT - .2, WZ + .1)], .007, mat('#b9bfc4', .4, { metalness: .6 }), sinkBase, false); });

    // ---------- Water heater (electric, 50 gal): the tank, its two element covers, the T&P valve and its discharge pipe, the drain valve, and the
    // service tag on its front, lettered with the firm's name and phone ----------
    let tagName = 30, tagNum = 30;
    const WH = new T.Group(); WH.position.set(WHX, BF, -1.0); scene3.add(WH);
    { const jk = mat('#e8e5dc', .5), brass = mat('#c9a14a', .35, { metalness: .8 });
      const t = new T.Mesh(new T.CylinderGeometry(.28, .28, 1.36, 40), jk); t.position.y = .72; t.castShadow = t.receiveShadow = true; WH.add(t);
      const top = new T.Mesh(new T.CylinderGeometry(.24, .28, .06, 40), mat('#d2cec3', .5)); top.position.y = 1.43; WH.add(top);
      const ft = new T.Mesh(new T.CylinderGeometry(.27, .27, .06, 40), mat('#9c9a92', .6)); ft.position.y = .03; WH.add(ft);
      [1.1, .3].forEach((y) => box(.17, .13, .03, mat('#d6d2c8', .5), 0, y, .275, WH));
      box(.08, .05, .06, brass, .3, 1.29, 0, WH); const dp = new T.Mesh(new T.CylinderGeometry(.013, .013, 1.14, 12), mat('#cdd3d6', .4)); dp.position.set(.35, .72, 0); WH.add(dp);
      box(.04, .04, .06, brass, .14, .08, .27, WH); [-.1, .1].forEach((x) => { const n = new T.Mesh(new T.CylinderGeometry(.02, .02, .08, 12), brass); n.position.set(x, 1.48, 0); WH.add(n); }); }
    const tagTex = tex(688, 520, (c) => {
      c.scale(4, 4);   // the tag in SVG units (#tg: 172 x 130), at 4x
      c.fillStyle = '#fbfbf8'; c.beginPath(); c.roundRect(0, 0, 172, 130, 5); c.fill();
      c.fillStyle = MARK; c.beginPath(); c.roundRect(0, 0, 172, 16, [5, 5, 0, 0]); c.fill();
      c.fillStyle = INK; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      { const x0 = 10, avail = 152, mid = 58, size = fitBest(c, LINES, avail, LINES.length === 1 ? 42 : 32, 14, ['semi-condensed', 'condensed', 'extra-condensed'], 700); tagName = size;
        if (LINES.length === 1) c.fillText(LINES[0], x0, mid + size * .36, avail); else { c.fillText(LINES[0], x0, mid - size * .14, avail); c.fillText(LINES[1], x0, mid + size * .9, avail); } }
      c.fillStyle = MARK; c.fillRect(10, 94, 152, 3);
      tagNum = fitSize(c, [PHONE], 152, 30, 16, 'condensed'); c.fillText(PHONE, 10, 120, 152);
    });
    tagTex.wrapS = tagTex.wrapT = T.ClampToEdgeWrapping;
    const TAGW = .44, tag = new T.Mesh(new T.PlaneGeometry(TAGW, TAGW * 130 / 172), mat('#ffffff', .6, { map: tagTex })); tag.position.set(0, .82, .283); WH.add(tag);

    // ---------- The drop: one teardrop of water (no refraction shader: a pale body, a bright rim from the sky, a highlight) ----------
    const dropG = new T.LatheGeometry(Array.from({ length: 21 }, (_, i) => { const y = -1 + i / 10; return new T.Vector2(.78 * Math.sqrt(Math.max(0, 1 - y * y)) * (1 - y) / 2 ** .8, y); }), 24);   // round below, a point above (2 units tall)
    const dropM = new T.MeshPhysicalMaterial({ color: new T.Color(WATER).lerp(new T.Color('#ffffff'), .12), roughness: .05, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.6, emissive: new T.Color(WATER), emissiveIntensity: .35, transparent: true, opacity: .95 });
    const mkDrop = (s) => { const d = new T.Mesh(dropG, dropM); d.scale.setScalar(s); scene3.add(d); return d; };
    const drop = mkDrop(.034), leakDrop = mkDrop(.022);
    leakDrop.position.set(SX + .03, .795, TZ + .03);
    // its path: spout -> basin -> drain -> tailpiece -> trap -> arm -> tee -> down the stack -> the long sweep -> the building drain
    const PATH = new T.CurvePath();
    [SPOUT, P(SX, CT - .19, TZ), ...TRAP.slice(1), P(SX - .07, .72, TZ), P(SX - .14, .79, TZ), ...ARM.slice(1), P(STX, -1.25, SZ), P(STX + .25, -1.5, SZ), ...DRAIN.slice(1)].reduce((a, b) => { PATH.add(new T.LineCurve3(a, b)); return b; });
    const trailG = new T.TubeGeometry(PATH, 600, .011, 6, false), trail = new T.Mesh(trailG, new T.MeshBasicMaterial({ color: WATER, transparent: true, opacity: .85 })), trailN = trailG.index.count;
    trail.renderOrder = 2; scene3.add(trail);

    // ---------- Van in the drive, lettered with the firm's name and phone (the roofing van body and livery; the static SVG uses the same layout) ----------
    // ---------- Van in the drive, lettered with the firm's name and phone (the roofing van body and livery; the static SVG uses the same layout) ----------
    let letterSize = 80, numSize = 54;
    const dark = mat('#1b2026', .5);
    const contact = (w, d, x, z, o) => {
      const t = tex(256, 256, (c) => { c.filter = 'blur(22px)'; c.fillStyle = '#000'; c.fillRect(48, 48, 160, 160); });
      const m = new T.Mesh(new T.PlaneGeometry(w * 1.6, d * 1.6), new T.MeshBasicMaterial({ map: t, color: '#1a1d1f', transparent: true, opacity: o, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, .03, z); return m;
    };
    const van = new T.Group(), K = 5.7 / 930, px = (x) => (x - 510) * K, py = (y) => (423 - y) * K, wheels = [];
    const PROFILE = 'M44 372V112Q44 74 82 73L622 68Q696 68 734 106L810 192L926 220Q964 230 968 268L976 350Q977 372 956 372Z';
    const profile = () => { const s = new T.Shape(); s.moveTo(px(44), py(372)); s.lineTo(px(44), py(112)); s.quadraticCurveTo(px(44), py(74), px(82), py(73)); s.lineTo(px(622), py(68)); s.quadraticCurveTo(px(696), py(68), px(734), py(106)); s.lineTo(px(810), py(192)); s.lineTo(px(926), py(220)); s.quadraticCurveTo(px(964), py(230), px(968), py(268)); s.lineTo(px(976), py(350)); s.quadraticCurveTo(px(977), py(372), px(956), py(372)); s.closePath(); return s; };
    const paint = new T.MeshPhysicalMaterial({ color: PAINT, roughness: .32, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .9 });
    const WD = 1.95, shell = new T.Mesh(new T.ExtrudeGeometry(profile(), { depth: WD - .16, bevelSize: .06, bevelThickness: .08, bevelSegments: 5, curveSegments: 20 }), paint);
    shell.position.z = -WD / 2 + .08; shell.castShadow = shell.receiveShadow = true; van.add(shell);
    const livery = tex(2020, 856, (c) => {
      c.scale(2, 2); c.clip(new Path2D(PROFILE));
      c.fillStyle = PAINT; c.fillRect(0, 0, 1010, 428);
      c.fillStyle = ACCENT; c.fillRect(0, 284, 1010, 12);
      c.fillStyle = BAND; c.fillRect(0, 300, 1010, 60);
      c.fillStyle = '#20262b'; c.fillRect(0, 360, 1010, 70);
      c.beginPath(); c.arc(212, 372, 70, 0, 7); c.fill(); c.beginPath(); c.arc(826, 372, 70, 0, 7); c.fill();
      const g = c.createLinearGradient(660, 100, 760, 200); g.addColorStop(0, '#46577a'); g.addColorStop(.45, '#1a2433'); g.addColorStop(1, '#0c1119'); c.fillStyle = g;
      c.fill(new Path2D('M664 104h44q12 0 22 11l66 78q5 7-4 7H664z'));
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2.5; c.stroke(new Path2D('M646 80V300M814 206V284M646 208h168M74 84V300'));
      c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(664, 224, 38, 9, 4); c.fill();
      c.fillStyle = '#c23a20'; c.fillRect(44, 210, 12, 70);
      // Name: one or two balanced lines, one shared size, fitted to the panel (NAME_BOX 98..628 x 92..280)
      c.fillStyle = LETTER; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      const x0 = 98, avail = 530, mid = 186;
      const size = fitBest(c, LINES, avail, LINES.length === 1 ? 92 : 80, 28); letterSize = size;
      if (LINES.length === 1) c.fillText(LINES[0], x0, mid + size * .36, avail);
      else { c.fillText(LINES[0], x0, mid - size * .14, avail); c.fillText(LINES[1], x0, mid + size * .86, avail); }
      // Phone, centred in the band between the wheel arches, the band's full height in a narrower cut if needed
      c.fillStyle = BANDINK; c.textAlign = 'center';
      { const a = fitSize(c, [PHONE], 444, 60, 24, 'normal'), b = fitSize(c, [PHONE], 444, 60, 24, 'semi-condensed'); numSize = Math.max(a, b); font(c, numSize, b > a ? 'semi-condensed' : 'normal'); }
      c.fillText(PHONE, 520, 351, 444);
    });
    const skinG = new T.ShapeGeometry(profile(), 20), sp = skinG.attributes.position, su = skinG.attributes.uv;
    for (let i = 0; i < sp.count; i++) su.setXY(i, (sp.getX(i) / K + 510) / 1010, 1 - (423 - sp.getY(i) / K) / 428);
    const skin = new T.Mesh(skinG, new T.MeshPhysicalMaterial({ map: livery, roughness: .35, clearcoat: .8, clearcoatRoughness: .1, envMapIntensity: .7 }));
    skin.position.z = WD / 2 + .004; skin.receiveShadow = true; van.add(skin);
    const glassV = new T.MeshStandardMaterial({ color: '#0e1622', roughness: .06, metalness: .4, envMapIntensity: 1.5 });
    const lamp = new T.MeshStandardMaterial({ color: '#fffbe9', roughness: .15, emissive: '#fff0c0', emissiveIntensity: .35 });
    { const w = box(.72, .03, WD - .3, glassV, px(772) + .045, py(149) + .045, 0, van); w.rotation.z = -Math.atan2(86, 76); }
    [-1, 1].forEach((z) => { box(.16, .24, .4, lamp, px(960) + .06, py(262), z * .68, van); box(.12, .26, .2, dark, px(794), py(196), z * (WD / 2 + .13), van); });
    box(.1, .3, 1.0, dark, px(970) + .06, py(300), 0, van); box(.24, .3, WD + .04, dark, px(966) + .02, py(350), 0, van); box(.2, .2, WD, dark, px(46), py(358), 0, van);
    const tyre = mat('#111419', .9), rim = new T.MeshStandardMaterial({ color: '#c9d0ce', metalness: .8, roughness: .3 });
    [212, 826].forEach((x) => [-1, 1].forEach((z) => {
      const w = new T.Group(); w.position.set(px(x), .35, z * (WD / 2 - .07)); van.add(w); wheels.push(w);
      const t = new T.Mesh(new T.CylinderGeometry(.35, .35, .26, 40), tyre); t.rotation.x = Math.PI / 2; t.castShadow = true; w.add(t);
      const r = new T.Mesh(new T.CylinderGeometry(.215, .215, .28, 32), dark); r.rotation.x = Math.PI / 2; w.add(r);
      for (let i = 0; i < 5; i++) { const s = box(.055, .2, .3, rim, 0, 0, 0, w); s.position.set(Math.sin(i * 1.2566) * .11, Math.cos(i * 1.2566) * .11, 0); s.rotation.z = -i * 1.2566; }
      const ring = new T.Mesh(new T.TorusGeometry(.215, .022, 8, 40), rim); ring.position.z = z * .14; w.add(ring);
    }));
    // roof rack with a pipe tube (a capped PVC tube that carries lengths of pipe)
    [150, 390, 610].forEach((x) => { box(.06, .06, 1.7, dark, px(x), 2.34, 0, van); [-.8, .8].forEach((z) => box(.05, .16, .05, dark, px(x), 2.27, z, van)); });
    { const pt = new T.Mesh(new T.CylinderGeometry(.11, .11, 3.6, 24), mat('#e9e7e0', .5)); pt.rotation.z = Math.PI / 2; pt.position.set(px(380), 2.48, .45); van.add(pt);
      const cp = new T.Mesh(new T.CylinderGeometry(.125, .125, .1, 24), mat('#3a4149', .5)); cp.rotation.z = Math.PI / 2; cp.position.set(px(380) + 1.82, 2.48, .45); van.add(cp); }
    van.add(contact(5.5, 1.9, 0, 0, .55));
    scene3.add(van);
    const VAN_X = 7.0, VAN_Z = -1.3, VAN_XP = 7.6, VAN_ZP = -1.7, VAN_ZP0 = 4.2, VSP = 1.6;   // phones: on the front of the drive (nearer) for the opening
    van.rotation.y = 0;

    // ---------- Framing: every shot fits its subjects into the screen area the copy leaves free ----------
    const corners = (x0, x1, y0, y1, z0, z1) => { const o = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) o.push(V(x, y, z)); return o; };
    const HOUSE = corners(HX0 - OV, HX1 + OV, -.05, RIDGE + .1, HZ0 - OV, HZ1 + OV);
    const vanPts = (x, z, k) => corners(x - 2.95 * k, x + 2.95 * k, 0, 2.62 * k, z - 1.05 * k, z + 1.05 * k);
    const ALL = [...HOUSE, ...vanPts(VAN_X, VAN_Z, 1)], ALLP = [...HOUSE, ...vanPts(VAN_XP, VAN_ZP0, VSP)];
    const KIT = corners(SX - .7, SX + .7, FL + .3, CT + .62, WZ, CF), KITP = corners(SX - .45, SX + .45, FL + .55, CT + .5, WZ, CF);
    const SINK = corners(SX - .62, SX + .62, FL + .05, CT + .02, WZ, CF + .1), SINKP = corners(SX - .5, SX + .5, FL + .08, CT, WZ, CF);
    const BASE = corners(-.3, HX1 + 1.3, -1.85, FL + .35, -1.1, 0), BASEP = corners(-.1, HX1 + 1.1, -1.8, FL + .2, -1.1, 0);
    const HEAT = corners(WHX - .55, WHX + .55, BF, .25, -1.3, -.7), HEATP = corners(WHX - .33, WHX + .4, BF + .02, BF + 1.52, -1.3, -.7);
    const YARD = [...corners(HX0 - OV, MAIN_X + .5, -2.6, RIDGE, -.2, 0), ...vanPts(VAN_X, VAN_Z, 1)], YARDP = [...corners(HX1 + .4, MAIN_X + .4, -2.3, 0, -.2, 0), ...vanPts(VAN_XP, VAN_ZP, VSP)];
    // One shot per story panel: morning, the tap, under the sink, the drop down the stack, the heater, the yard and the van. d: from the subject to the camera.
    const DESK = [
      { d: V(.22, .16, 1), pts: ALL, f: 26 },
      { d: V(.34, .12, 1), pts: KIT, f: 34 },
      { d: V(.03, .28, 1), pts: SINK, f: 38 },
      { d: V(.04, .06, 1), pts: BASE, f: 46 },
      { d: V(-.1, .04, 1), pts: HEAT, f: 40 },
      { d: V(0, .06, 1), pts: YARD, f: 28 },
    ];
    // phones: the same subjects, tighter; the van shots square on so the lettering stays upright
    const PHONE_SHOTS = [
      { d: V(0, .16, 1), pts: ALLP, f: 64 },
      { d: V(.3, .1, 1), pts: KITP, f: 58 },
      { d: V(.02, .3, 1), pts: SINKP, f: 58 },
      { d: V(.03, .05, 1), pts: BASEP, f: 60 },
      { d: V(-.06, .03, 1), pts: HEATP, f: 54 },
      { d: V(0, .1, 1), pts: YARDP, f: 30 },
    ];
    let SH = DESK, rects = [], W = 0, HH = 0;
    const tmpV = V(0, 0, 0), C = V(0, 0, 0), dirV = V(0, 0, 0), dropP = V(0, 0, 0);
    function centroid(pts, out) { out.set(0, 0, 0); pts.forEach((p) => out.add(p)); return out.multiplyScalar(1 / pts.length); }
    // Framing: the camera distance at which the subjects' screen box just fits the free rect, found by bisection (the wide phone lens is far from
    // proportional to 1/distance; a ratio-step loop could stop with the box 1.5x too big).
    function fit(dir, pts, r) {
      const c = centroid(pts, V(0, 0, 0));
      camera.clearViewOffset();
      let bx0, bx1, by0, by1;
      const box = (d) => {
        camera.position.copy(c).addScaledVector(dir, d); camera.lookAt(c); camera.updateMatrixWorld();
        bx0 = by0 = Infinity; bx1 = by1 = -Infinity;
        for (const p of pts) { tmpV.copy(p).project(camera); const x = (tmpV.x + 1) / 2 * W, y = (1 - tmpV.y) / 2 * HH; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
        return Math.max((bx1 - bx0) / (r.x1 - r.x0), (by1 - by0) / (r.y1 - r.y0));
      };
      let lo = .4, hi = 160;
      for (let it = 0; it < 24; it++) { const d = (lo + hi) / 2; if (box(d) > 1) lo = d; else hi = d; }
      const d = hi; box(d);
      return { c, d, ox: (bx0 + bx1) / 2 - (r.x0 + r.x1) / 2, oy: (by0 + by1) / 2 - (r.y0 + r.y1) / 2 };
    }
    function measure() {
      const hdr = header ? header.offsetHeight : 100;
      rects = panels.map((p) => {
        const c = p.querySelector('.copy'); if (!c) return { x0: W * .4, x1: W - 40, y0: hdr + 24, y1: HH - 40 };
        const w = c.offsetWidth, x = c.offsetLeft;
        if (phone) return { x0: 10, x1: W - 10, y0: 10, y1: HH - 10 };
        return x > W / 2 ? { x0: 44, x1: x - 56, y0: hdr + 28, y1: HH - 44 } : { x0: x + w + 56, x1: W - 44, y0: hdr + 28, y1: HH - 44 };
      });
    }
    const lerpRect = (a, b, f) => ({ x0: mix(a.x0, b.x0, f), x1: mix(a.x1, b.x1, f), y0: mix(a.y0, b.y0, f), y1: mix(a.y1, b.y1, f) });

    // ---------- Story ----------
    let lastBg = '', s = 0, goal = 0, arrive = 0, last = 0, dirty = true, visible = true, fillP = -1, trailP = -1;
    function readScroll() { goal = where().pos; dirty = true; }
    function resize() {
      W = stage.clientWidth; HH = stage.clientHeight;
      const wasPhone = phone; phone = W < 760; SH = phone ? PHONE_SHOTS : DESK;
      van.scale.setScalar(phone ? VSP : 1);
      if (wasPhone !== phone && level === 0) { renderer.shadowMap.enabled = !phone; refreshMaterials(); }
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, level ? 1 : 1.5)); renderer.setSize(W, HH, false); camera.aspect = W / HH; camera.updateProjectionMatrix();
      measure(); readScroll();
    }
    function refreshMaterials() { scene3.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); }); }
    const L2W = (obj, x, y, z) => tmpV.set(x, y, z).applyMatrix4(obj.matrixWorld).project(camera).clone();
    const scr = (a, b) => Math.hypot((b.x - a.x) * W / 2, (b.y - a.y) * HH / 2);
    let cutNow = -1;
    const grade = new T.Plane(V(0, 1, 0), .02);   // while the section is closed nothing below grade is drawn (it would show through the lawn's soft edge)
    const cutTo = (o) => { if (o === cutNow) return; cutNow = o; cutM.forEach((m) => { m.opacity = o; m.depthWrite = o > .98; }); cutG.visible = o > .001; renderer.clippingPlanes = o > .999 ? [grade] : []; };
    function apply() {
      // under the sink -> down the stack: the camera holds on the trap until it is re-made, then rides down with the drop
      const i = Math.min(Math.floor(s), SH.length - 2), f = ramp(s - i, i === 2 ? .52 : .08, .95);
      const A = SH[i], B = SH[i + 1], ra = rects[i] || rects[0], rb = rects[i + 1] || ra, r = lerpRect(ra, rb, f);
      dirV.copy(A.d).normalize().lerp(tmpV.copy(B.d).normalize(), f).normalize();
      const fov = mix(A.f, B.f, f); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      const fa = fit(dirV, A.pts, r), fb = A.pts === B.pts ? fa : fit(dirV, B.pts, r);
      C.lerpVectors(fa.c, fb.c, f);
      // 1 the section opens and the tap drips; 2 the cabinet opens on the damp ring; 3 the trap is re-made and the drop runs down the stack and
      // through the floor (the camera rides with it); 4 the cold line fills, blue, from the wall to the heater and the sink; 5 out to the street
      const u = clamp((s - 2.55) / .4);
      PATH.getPointAt(Math.max(.0001, u), dropP);
      if (i === 2 && f > 0 && f < 1) C.y = mix(C.y, dropP.y, Math.sin(Math.PI * f) * .85);
      const dist = mix(fa.d, fb.d, f);
      camera.position.copy(C).addScaledVector(dirV, dist); if (i === 4 || i === 0) camera.position.y += Math.sin(Math.PI * f) * dist * .18; camera.lookAt(C);
      camera.setViewOffset(W, HH, mix(fa.ox, fb.ox, f), mix(fa.oy, fb.oy, f), W, HH);

      cutTo(1 - ramp(s, .45, .7));
      van.visible = s < .75 || s > 4.25; house.visible = !(phone && s > 4.45);
      const open = ramp(s, 1.45, 1.75) * (1 - ramp(s, 4.5, 4.75));
      doors.forEach((g, k) => { g.rotation.y = (k ? 1 : -1) * 1.85 * open; });
      const fix = ramp(s, 2.45, 2.55);
      traps[0].visible = fix < .5; traps[1].visible = fix >= .5;
      ringM.opacity = ramp(s, 1.55, 1.75) * (1 - fix);
      leakDrop.visible = s > 1.6 && fix < .5; leakDrop.scale.setScalar(.022 * ramp(s, 1.6, 1.75) + .0001);
      // the tap's drop hangs at the spout from the moment the section opens; at the fix it falls and follows the drain
      drop.visible = s > .5 && u < 1; drop.scale.setScalar(.034 * ramp(s, .5, .65) * (u > .97 ? 1 - ramp(u, .97, 1) : 1) + .0001);
      if (u > 0) drop.position.copy(dropP); else drop.position.set(SPOUT.x, SPOUT.y - .052, SPOUT.z);   // hanging under the aerator
      const tp = clamp(u * 1.02); if (tp !== trailP) { trailP = tp; const n = Math.floor(tp * trailN / 3) * 3; trail.visible = n > 0; trailG.setDrawRange(0, n); }
      trail.material.opacity = .85 * (1 - ramp(s, 3.5, 3.8));
      const ghost = ramp(s, 2.5, 2.6) * (1 - ramp(s, 3.45, 3.7));   // the PVC goes see-through while the drop is inside it
      pvc.opacity = 1 - .62 * ghost; pvc.transparent = ghost > 0; pvc.depthWrite = ghost < .5;
      const fp = clamp((s - 3.45) / .45);
      if (fp !== fillP) { fillP = fp; fills.forEach((c) => { const n = Math.floor(fp * c.n / 3) * 3; c.m.visible = n > 0; c.m.geometry.setDrawRange(0, n); }); }
      // the van is parked (no one drives it in): it eases into place once, on reveal, then stays in the drive
      const a = 1 - (1 - arrive) ** 3, vx = phone ? VAN_XP : VAN_X;
      van.position.set(mix(30, vx, a), 0, phone ? (s < 2 ? VAN_ZP0 : VAN_ZP) : VAN_Z);
      wheels.forEach((w) => { w.rotation.z = -(van.position.x - vx) / .35; });
      if (revealed && lastBg === '') { lastBg = 'x'; renderer.setClearColor(hazeC, 1); }
      if (revealed) {   // on-screen size (CSS px) of the lettering, read by the review screenshots: van name cap height and tilt; tag name cap and phone
        camera.updateMatrixWorld(); van.updateMatrixWorld(); tag.updateMatrixWorld();
        const t0 = L2W(van, px(98), py(280), WD / 2), t1 = L2W(van, px(628), py(280), WD / 2), t2 = L2W(van, px(98), py(280) + letterSize * .72 * K, WD / 2);
        stage.dataset.letterPx = van.visible ? scr(t0, t2).toFixed(1) : '-';
        stage.dataset.letterDeg = (Math.atan2((t1.y - t0.y) * HH, (t1.x - t0.x) * W) * 180 / Math.PI).toFixed(1);
        const uu = TAGW / 172, sy = (v) => (65 - v) * uu;   // tag canvas units (0..130, centre 65) to the tag plane
        stage.dataset.signPx = scr(L2W(tag, 0, sy(62), 0), L2W(tag, 0, sy(62) + tagName * .72 * uu, 0)).toFixed(1);
        stage.dataset.numPx = scr(L2W(tag, 0, sy(120), 0), L2W(tag, 0, sy(120) + tagNum * uu, 0)).toFixed(1);
      }
    }


    // ---------- Frame budget, decided at load (the roofing rules, unchanged) ----------
    // The scene renders hidden (canvas under the flat drawing) while a probe measures frame times: 0.7 s warm-up, then 1 s of frames. Average over
    // 50 ms: one downgrade (pixel ratio 1, no shadows) and one more probe; still over 50 ms: the static drawing stays and the canvas is never shown.
    // The reveal is followed by a TRIAL: 1 s of forced, visible frames on the first screen, before any scroll. Over budget: the static drawing, for
    // the whole page. So a slow device never switches from 3D to the flat drawing between two story screens.
    let level = 0, acc = 0, frames = 0, warmUntil = 0, prevDrawn = false, stalls = [], probing = !forced, probeEnd = 0, revealed = false, trial = false, trialEnd = 0;
    function goStatic(reason) {
      if (stopped) return; stopped = true; probing = false;
      canvas.style.display = 'none'; { const sc = $('side3d'); if (sc) sc.classList.remove('on'); }   // hard cut: the 3D layer is gone before the drawing shows (no cross-fade, no ghost)
      root.classList.remove('s3d', 'probe');
      state('static:' + reason); stepNow = -1; staticStep();
      try { renderer.dispose(); } catch (e) { /* ignore */ }
    }
    function reveal() {
      probing = false; revealed = true; root.classList.remove('probe'); s = goal; arrive = 1; dirty = true; lastBg = '';
      root.classList.add('s3d'); staticStep();
      state(forced ? 'on:forced' : level ? 'on:reduced' : 'on');
      if (!forced) startTrial(performance.now());
    }
    function startTrial(now) { trial = true; acc = 0; frames = 0; warmUntil = now + 150; trialEnd = now + 1150; }
    function startProbe(now) { acc = 0; frames = 0; warmUntil = now + 150; probeEnd = warmUntil + 250; root.classList.add('probe'); }
    function budget(dt, drawn) {
      const now = performance.now();
      if (probing) {
        if (now > warmUntil && dt < 2000) { acc += dt; frames++; }
        if (now >= probeEnd && frames >= 5) {
          const avg = acc / frames; root.dataset.frameMs = avg.toFixed(0);
          if (avg <= 50) reveal();
          else if (level === 0) { downgrade(); startProbe(now); }
          else goStatic('slow');
        }
        return;
      }
      if (forced) return;
      if (trial) {
        if (now > warmUntil && dt < 2000) { acc += dt; frames++; }
        if (now >= trialEnd && frames >= 3) {
          const avg = acc / frames; trial = false; acc = 0; frames = 0; root.dataset.frameMs = avg.toFixed(0);
          if (avg > 50) { if (level === 0 && avg <= 100) { downgrade(); state('on:reduced'); startTrial(now); } else goStatic('slow'); }
        }
        prevDrawn = drawn; return;
      }
      if (drawn && prevDrawn && visible && !document.hidden && now > warmUntil) {
        if (dt > 500) {
          stalls = stalls.filter((x) => now - x < 4000); stalls.push(now);
          if (stalls.length >= 3) slow(1000);
        } else {
          acc += dt; frames++;
          if (acc >= 1000) { const avg = acc / frames; acc = 0; frames = 0; root.dataset.frameMs = avg.toFixed(0); if (avg > 50) slow(avg); }
        }
      } else if (!drawn) { acc = 0; frames = 0; }
      prevDrawn = drawn;
    }
    function downgrade() { level = 1; renderer.shadowMap.enabled = false; refreshMaterials(); renderer.setPixelRatio(1); renderer.setSize(W, HH, false); }
    function slow(avg = 0) {
      acc = 0; frames = 0; stalls = [];
      if (level === 0 && avg <= 100) { downgrade(); warmUntil = performance.now() + 400; state('on:reduced'); }
      else goStatic('slow');
    }
    function tick(t) {
      if (stopped) return;
      requestAnimationFrame(tick);
      const dtMs = last ? t - last : 16, dt = Math.min(dtMs / 1000, .1); last = t;
      if (!visible && !probing) { prevDrawn = false; return; }
      const ease = 1 - Math.exp(-dt * 7);
      const go = (a, b, e = ease) => { if (Math.abs(b - a) < .0004) return b; dirty = true; return a + (b - a) * e; };
      if (probing) { s = (SH.length - 1) * clamp((performance.now() - warmUntil) / 1000); arrive = 1; }   // hidden dry run through every stage: the probe times the real work
      else s = go(s, goal);
      if (revealed && arrive < 1) { arrive = Math.min(1, arrive + Math.min(dtMs, 400) / 1300); dirty = true; }   // wall-clock: parked within ~1.3 s even at slow frame rates
      if (probing || trial) dirty = true;
      const drawn = dirty;
      if (dirty) {
        dirty = false; if (sideDirty && revealed) sideShot(); apply(); renderer.render(scene3, camera);
        const sTxt = s.toFixed(2); if (stage.dataset.s !== sTxt) stage.dataset.s = sTxt;
      }
      budget(dtMs, drawn);
    }
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); goStatic('context-lost'); });
    addEventListener('scroll', readScroll, { passive: true });
    new ResizeObserver(() => { if (!stopped) { resize(); dirty = true; } }).observe(stage);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; }).observe(stage);
    // ---------- The contact block's van: a straight orthographic side render of THIS 3D van (same body, livery, wheels, ladder), drawn once into
    // the canvas #side3d over the flat drawing, so the page shows one van style. Re-drawn when the lettering repaints or the block resizes. ----------
    const SM = .05, sideCv = $('side3d'), sideScene = new T.Scene(), sideCam = new T.OrthographicCamera(px(0) - SM * 5.7, px(1010) + SM * 5.7, py(0) + SM * 2.6, py(456) + SM * 2.6, .1, 40);
    let sideDirty = true;
    sideCam.position.set(0, 1.6, 12); sideCam.lookAt(0, 0, 0);
    { const k = new T.DirectionalLight('#fff2dc', 1.9); k.position.set(-6, 8, 9); const h = new T.HemisphereLight('#eef4f8', '#7a7060', 1.1); sideScene.add(k, h); }
    function sideShot() {
      sideDirty = false;
      if (!sideCv || !revealed) return;
      const cw = sideCv.clientWidth || sideCv.parentNode.clientWidth; if (!cw) return;
      const pr = renderer.getPixelRatio(), w = Math.min(cw, W, HH * 1010 / 456), h = w * 456 / 1010;
      const keep = { p: van.position.clone(), sc: van.scale.x, ry: van.rotation.y, parent: van.parent };
      sideScene.environment = scene3.environment; sideScene.add(van); van.position.set(.25, 0, 0); van.scale.setScalar(1); van.rotation.y = keep.ry - .2; van.updateMatrixWorld(true);
      renderer.setClearColor(hazeC, 1); renderer.setScissorTest(true); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h);
      const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
      renderer.render(sideScene, sideCam);
      sideCv.width = Math.round(w * pr); sideCv.height = Math.round(h * pr);
      const g = sideCv.getContext('2d'), src = renderer.domElement;
      g.drawImage(src, 0, src.height - Math.round(h * pr), Math.round(w * pr), Math.round(h * pr), 0, 0, sideCv.width, sideCv.height);
      renderer.shadowMap.enabled = sm; renderer.setScissorTest(false); renderer.setViewport(0, 0, W, HH); lastBg = '';
      keep.parent.add(van); van.position.copy(keep.p); van.scale.setScalar(keep.sc); van.rotation.y = keep.ry;
      sideCv.classList.add('on'); dirty = true;
    }
    if (sideCv) new ResizeObserver(() => { sideDirty = true; dirty = true; }).observe(sideCv.parentNode);
    function precompile() {
      const hidden = []; scene3.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
      try { renderer.compile(scene3, camera); } catch (e) { /* compile lazily */ }
      hidden.forEach((o) => { o.visible = false; });
    }
    resize(); s = goal;
    const ready = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('800 80px Archivo'), document.fonts.load('expanded 800 80px Archivo'), document.fonts.load('semi-condensed 700 40px Archivo'), NAME.includes('&') ? document.fonts.load('800 80px Archivo', '&') : 0]) : Promise.resolve();
    const letter = () => { [livery, tagTex].forEach((t) => { t.repaint(); t.needsUpdate = true; }); dirty = true; sideDirty = true; };
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', letter);
    const hwGL = () => { if (/(?:^|[?&])scene=hw(?:&|$)/.test(location.search)) return true; try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); const r = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; return !!r && !/swiftshader|llvmpipe|software|basic render|microsoft|mesa offscreen/i.test(r); } catch (_) { return false; } };
    Promise.race([ready, new Promise((r) => setTimeout(r, 300))]).catch(() => {}).then(() => { letter(); measure(); apply(); precompile(); if (forced || hwGL()) reveal(); else { state('probing'); startProbe(performance.now()); } requestAnimationFrame(tick); });
  }
})();
