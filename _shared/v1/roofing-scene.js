// Roofing scene template (shared by every firm page, same origin, cached). Ported from the owner's reference scene.js.
// The firm's values come ONLY from the inert <script type="application/json" id="firm"> block and are drawn with canvas fillText and set with textContent only, never parsed as markup.
// Progressive enhancement: without this file the page is complete (static SVG hero + all text). The 3D scene does not start with reduced motion,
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
  const SKY = hex(pal.sky, '#f4c63a'), PAINT = hex(pal.paint, '#1c5140'), INK = hex(pal.ink, '#14211e'), ACCENT = hex(pal.accent, '#f4c63a'), NIGHT_BG = hex(pal.night, '#17302a');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = (s) => { root.dataset.scene = s; root.classList.toggle('flat-now', s.indexOf('static') === 0); };

  // ---------- Roof picker (works for the 3D roof and, through data-roof + CSS, for the static drawing); shows the chosen type's trade-offs ----------
  const ROOFS = { charcoal: '#3f4649', wood: '#7d6650', slate: '#4f5b63', metal: null };
  let onPick = null;
  const picks = [...document.querySelectorAll('button[data-roof]')], types = [...document.querySelectorAll('[data-rt]')];
  picks.forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.roof;
    if (!Object.prototype.hasOwnProperty.call(ROOFS, k)) return;
    picks.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    types.forEach((t) => t.classList.toggle('on', t.dataset.rt === k));
    root.dataset.roof = k;
    if (onPick) onPick(k);
  }));

  // ---------- Static hero states: while the 3D scene is not showing, the flat drawing shows the roof state of the step being read (no animation) ----------
  const story0 = $('story'), stage0 = $('stage'), panels0 = story0 ? [...story0.querySelectorAll('.panel')] : [];
  // The story's panels in reading order, as DOM indices. On phones CSS moves the roof picker (.picks) after the dusk step with `order` and the sticky
  // stage ends where it begins (--tail = its height), so the picker's heading can never slide under the scene (pass 5). The stage follows only the
  // panels it is pinned over; a panel CSS has moved out (order != 0) is read as plain text below the story.
  let seq = panels0.map((p, i) => i);
  function reseq() {
    if (!story0) return;
    const moved = panels0.filter((p) => getComputedStyle(p).order !== '0');
    seq = panels0.map((p, i) => i).filter((i) => !moved.includes(panels0[i]));
    story0.style.setProperty('--tail', moved.reduce((h, p) => h + p.offsetHeight, 0) + 'px');
  }
  reseq();
  let stepNow = -1;
  function staticStep() {
    if (!stage0 || !panels0.length) return;
    const y = scrollY + innerHeight * .6;   // a step's state shows as its copy comes up into view
    let k = 0; while (k < seq.length - 1 && y >= panels0[seq[k + 1]].offsetTop + story0.offsetTop) k++;
    const i = seq[k];
    if (i === stepNow) return;
    stepNow = i; stage0.dataset.step = String(i);
    if (root.classList.contains('s3d')) return;
    story0.classList.toggle('night', i === panels0.length - 1);   // the drawing's box is fixed by CSS (right of the copy column), only its roof state changes
  }
  addEventListener('scroll', staticStep, { passive: true }); addEventListener('resize', () => { reseq(); stepNow = -1; staticStep(); }); staticStep();
  if (window.ResizeObserver && story0) new ResizeObserver(() => { reseq(); stepNow = -1; staticStep(); }).observe(story0);

  try { hailGauge(); } catch (e) { /* the gauge text stays as rendered */ }
  try { scene(); } catch (e) { root.classList.remove('s3d'); state('static:error'); stepNow = -1; staticStep(); }

  // ---------- Hail gauge (generic, educational) ----------
  function hailGauge() {
    const SIZES = [
      { d: 0.25, t: '0.25″', say: '0.25 inches', o: 'Pea', hits: 0, does: 'Noisy, but it rarely marks a sound shingle roof.', next: 'Usually nothing to do. Clear the gutters.' },
      { d: 0.75, t: '0.75″', say: '0.75 inches', o: 'Penny', hits: 0, does: 'Can knock some granules loose on an older roof. Window screens and plants usually suffer first.', next: 'Look for granules washed out of the downspouts.' },
      { d: 1.0, t: '1.00″', say: '1 inch', o: 'Quarter', hits: 3, does: 'The National Weather Service counts hail as severe from one inch up. Worn or brittle shingles can bruise.', next: 'Worth a look if the roof is getting old.' },
      { d: 1.5, t: '1.50″', say: '1.5 inches', o: 'Ping-pong ball', hits: 5, does: 'Bruising is a real possibility even on a roof in decent shape, and it is hard to see from the ground.', next: 'Worth having the roof inspected.' },
      { d: 1.75, t: '1.75″', say: '1.75 inches', o: 'Golf ball', hits: 7, does: 'Bruises are likely and some shingles may crack through. Soft metal such as vents and gutters usually shows dents.', next: 'Have the roof inspected soon.' },
      { d: 2.0, t: '2.00″', say: '2 inches', o: 'Hen egg', hits: 8, does: 'Expect cracked shingles and dented metal. Skylights and vent caps can break.', next: 'Have it inspected, and check the attic for damp.' },
      { d: 2.5, t: '2.50″', say: '2.5 inches', o: 'Tennis ball', hits: 9, does: 'Can punch through shingles into the decking underneath.', next: 'Water may already be getting in. Get it looked at quickly.' },
      { d: 2.75, t: '2.75″', say: '2.75 inches', o: 'Baseball', hits: 10, does: 'Damages nearly any shingle roof, along with cars and windows.', next: 'Stay inside until it passes, then get the roof checked.' },
    ];
    const SPOTS = [[.27, .3], [.62, .22], [.45, .55], [.8, .48], [.14, .6], [.66, .76], [.88, .16], [.33, .82], [.09, .13], [.44, .1]];
    const canvas = $('roof'), slider = $('size');
    if (!canvas || !slider || !canvas.getContext) return;
    const base = document.createElement('canvas');
    let ppi = 1, W = 0, H = 0;
    const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    function drawShingles() {
      base.width = W; base.height = H;
      const c = base.getContext('2d'), r = rng(7), course = 5.6 * ppi;
      // pass 5: one even granule surface (the critic read per-tab tone blocks as tile seams); courses show only as the shadow line under each
      // butt edge, tabs only as thin cut-outs, and the granules are fine and soft
      c.fillStyle = '#4d5452'; c.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += course) {
        c.fillStyle = `rgba(255,255,255,${.015 + r() * .02})`; c.fillRect(0, y, W, course);
        for (let x = -r() * 12 * ppi; x < W; x += 12 * ppi) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, y + course * .35, Math.max(1, ppi * .08), course * .65); }
        const g = c.createLinearGradient(0, y, 0, y + course * .22); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, y, W, course * .22);
      }
      const s = Math.max(1, ppi * .05), n = Math.min(90000, (W * H) / (s * s * 6));
      for (let i = 0; i < n; i++) { c.fillStyle = r() > .5 ? `rgba(220,226,220,${r() * .12})` : `rgba(0,0,0,${r() * .2})`; c.beginPath(); c.arc(r() * W, r() * H, s * (.5 + r() * .5), 0, 7); c.fill(); }
    }
    function blob(c, x, y, rad, r, wobble) {
      c.beginPath();
      for (let i = 0; i <= 18; i++) { const a = (i % 18) / 18 * Math.PI * 2, k = rad * (1 + Math.sin(a * 3 + x) * wobble + (i % 18 ? (r() - .5) * wobble : 0)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); }
      c.closePath();
    }
    // pass 5: a hand-drawn chalk loop, one smooth stroke a little out of round that overshoots its start, plus a thinner, fainter second pass
    // (the critic read the old one, thousands of tiny squares, as pixel dither)
    function chalkRing(c, x, y, rad, r) {
      const phase = r() * 6, sweep = Math.PI * 2 + .45, w1 = r() * 6, w2 = r() * 6;
      const loop = (dr, lw, alpha) => {
        c.beginPath();
        for (let i = 0; i <= 64; i++) { const t = i / 64, a = phase + t * sweep, k = rad * (1 + .045 * Math.sin(a * 2 + w1) + .03 * Math.sin(a * 3 + w2) + t * .07) + dr; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k * .96); }
        c.lineWidth = lw; c.strokeStyle = `rgba(246,246,238,${alpha})`; c.stroke();
      };
      c.save(); c.lineCap = c.lineJoin = 'round';
      loop(0, ppi * .17, .82); loop(ppi * .05, ppi * .07, .4);
      c.restore();
    }
    function draw() {
      const s = SIZES[slider.value] || SIZES[4], c = canvas.getContext('2d');
      c.drawImage(base, 0, 0);
      const m = (s.d / 2 + 1.05 + .45) * ppi;   // every chalk ring stays inside the patch (pass 5: the top rings were cut by the edge)
      SPOTS.forEach(([fx, fy], i) => {
        const r = rng(100 + i), x = m + fx * (W - 2 * m), y = m + fy * (H - 2 * m), rad = s.d * ppi / 2;
        if (i < s.hits) {
          // a bruise: the hit knocks the granules off and shows the duller, darker asphalt mat. A soft, irregular matte scuff with ragged edges,
          // loose granules scattered round it; no hole, no crescent (pass 4: the old dark disc with a light arc read as a bullet hole)
          const g = c.createRadialGradient(x, y, 0, x, y, rad * 1.05);
          g.addColorStop(0, 'rgba(26,24,22,.58)'); g.addColorStop(.6, 'rgba(30,28,26,.42)'); g.addColorStop(1, 'rgba(34,32,30,0)');
          blob(c, x, y, rad * 1.05, r, .22); c.fillStyle = g; c.fill();
          for (let k = 0; k < rad / ppi * 260; k++) { const a = r() * 6.28, m = rad * Math.sqrt(r()) * .85, sz = ppi * (.04 + r() * .05); c.fillStyle = `rgba(16,15,14,${.15 + r() * .3})`; c.fillRect(x + Math.cos(a) * m, y + Math.sin(a) * m, sz, sz); }
          for (let k = 0; k < rad / ppi * 120; k++) { const a = r() * 6.28, m = rad * (.75 + r() * .8), sz = ppi * (.05 + r() * .07); c.fillStyle = r() > .45 ? `rgba(196,202,194,${.35 + r() * .35})` : `rgba(70,74,71,${.5 + r() * .4})`; c.fillRect(x + Math.cos(a) * m, y + Math.sin(a) * m, sz, sz); }
          chalkRing(c, x, y, rad + ppi * 1.05, r);
        } else if (!s.hits) { c.beginPath(); c.arc(x, y, rad, 0, 7); c.fillStyle = '#e9f1ef'; c.fill(); }
      });
      const q = .955 * ppi / 2, qx = W * .93, qy = H * .87;
      c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = ppi * .3; c.shadowOffsetY = ppi * .1; c.beginPath(); c.arc(qx, qy, q, 0, 7); c.fillStyle = '#c3c8c8'; c.fill(); c.restore();
      c.beginPath(); c.arc(qx, qy, q * .84, 0, 7); c.strokeStyle = '#7c8484'; c.lineWidth = Math.max(1, ppi * .05); c.stroke();
      c.fillStyle = '#4e5656'; c.font = `700 ${q * .8}px Archivo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('25¢', qx, qy);
    }
    function update() {
      const s = SIZES[slider.value] || SIZES[4];
      $('inches').textContent = s.t; $('object').textContent = s.o.toLowerCase(); $('does').textContent = s.does;
      $('next').textContent = s.next;
      slider.setAttribute('aria-valuetext', `${s.say}, ${s.o.toLowerCase()}`);
      canvas.setAttribute('aria-label', s.hits ? `Three-foot-wide patch of shingle roof with ${s.hits} hail hits circled in chalk` : 'Three-foot-wide patch of shingle roof with small hail resting on it and no damage');
      if (W) draw();
    }
    new ResizeObserver(([e]) => {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(e.contentRect.width * dpr), h = Math.round(e.contentRect.height * dpr);
      if (!w || !h || (w === W && h === H)) return;
      W = canvas.width = w; H = canvas.height = h; ppi = W / 36; drawShingles(); draw();
    }).observe(canvas);
    slider.addEventListener('input', update);
    update();
  }

  // ---------- 3D roof story ----------
  function scene() {
    const story = $('story'), stage = $('stage'), canvas = $('scene'), header = document.querySelector('.top');
    if (!story || !stage || !canvas) return;
    if (calm) return state('static:reduced-motion');
    if (!window.THREE) return state('static:no-three');
    { const probe = document.createElement('canvas'); let ok = null; try { ok = probe.getContext('webgl2') || probe.getContext('webgl'); } catch (e) { ok = null; } if (!ok) return state('static:no-webgl'); }
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' }); } catch (e) { return state('static:no-webgl'); }
    state('starting');   // then 'probing' (hidden, measuring), then 'on' / 'on:reduced' / 'on:forced', or 'static:<reason>'
    const panels = [...story.querySelectorAll('.panel')];
    const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const ramp = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const mix = (a, b, t) => a + (b - a) * t;
    let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let phone = innerWidth < 760, stopped = false;
    // Review switch for screenshot tools on machines without a GPU: ?scene=force skips ONLY the frame budget below. Visitors never get it by default.
    const forced = /(?:^|[?&])scene=force(?:&|$)/.test(location.search);

    renderer.shadowMap.enabled = !phone;               // shadows only on larger screens
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const scene3 = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 1, 160);
    const skyC = new T.Color(SKY), shade = skyC.clone().multiplyScalar(.28);

    // Light
    const sun = new T.DirectionalLight('#fff0d4', 3.4);
    sun.position.set(-11, 17, 15); sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 14, bottom: -12, near: 5, far: 50 });
    const sky = new T.HemisphereLight('#ffffff', SKY, 1.1);
    scene3.add(sun, sky);
    {
      const env = new T.Scene();
      env.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.MeshBasicMaterial({ color: '#8d8a78', side: T.BackSide })));
      [[0, 14, 0, 16, 9], [-14, 6, 8, 7, 12], [12, 5, 12, 4, 10]].forEach(([x, y, z, w, h]) => {
        const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(4, 3.8, 3.4), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
      });
      const pm = new T.PMREMGenerator(renderer); scene3.environment = pm.fromScene(env, 0.03).texture; pm.dispose();
    }

    // Helpers
    const mat = (color, roughness = .85, extra = {}) => new T.MeshStandardMaterial({ color, roughness, envMapIntensity: .45, ...extra });
    const tex = (w, h, paint, rx = 1, ry = 1) => {
      const c = document.createElement('canvas'), run = () => { c.width = w; c.height = h; paint(c.getContext('2d'), w, h); }; run();
      const t = new T.CanvasTexture(c); t.repaint = run; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
    };
    const box = (w, h, d, m, x, y, z, parent = scene3) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };
    const font = (c, size, stretch) => { c.font = `800 ${size}px Archivo, Arial, sans-serif`; if ('fontStretch' in c) c.fontStretch = stretch; };
    // Largest size (max..min) at which every line fits maxW; below min the text is squeezed by fillText's maxWidth instead of overflowing.
    const fitSize = (c, lines, maxW, max, min, stretch) => { let s = max; for (; s > min; s -= 2) { font(c, s, stretch); if (lines.every((l) => c.measureText(l).width <= maxW)) return s; } font(c, min, stretch); return min; };
    // Long names: the sign-writer's trick, a narrower cut of the same face (Archivo's width axis) instead of tiny wide letters
    const fitBest = (c, lines, maxW, max, min) => { let best = null; for (const st of ['expanded', 'normal', 'semi-condensed']) { const sz = fitSize(c, lines, maxW, max, min, st); if (!best || sz > best.sz * 1.12) best = { sz, st }; if (sz >= max * .7) break; } font(c, best.sz, best.st); return best.sz; };

    // Ground
    const ground = new T.Mesh(new T.PlaneGeometry(200, 200), new T.ShadowMaterial({ color: shade, opacity: .42 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene3.add(ground);
    const contacts = [];
    const contact = (w, d, x, z, o) => {
      const t = tex(256, 256, (c) => { c.filter = 'blur(22px)'; c.fillStyle = '#000'; c.fillRect(48, 48, 160, 160); });
      const m = new T.Mesh(new T.PlaneGeometry(w * 1.6, d * 1.6), new T.MeshBasicMaterial({ map: t, color: shade.clone().multiplyScalar(.7), transparent: true, opacity: o, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, .012, z); contacts.push(m); return m;
    };
    scene3.add(contact(13, 7, 0, 0, .5), contact(5.2, 5, -3.2, 3.4, .5));

    // House
    const H = 2.9, PITCH = .66, OV = .55;
    const MAIN = { w: 13, d: 7 }, WING = { x: -3.2, w: 5.4, z: 5.6 };
    const stoneTex = tex(1024, 512, (c, w, h) => {
      c.fillStyle = '#cbbd9f'; c.fillRect(0, 0, w, h);
      const rows = 9, rh = h / rows;
      for (let r = 0; r < rows; r++) for (let x = r % 2 ? -40 : 0; x < w;) {
        const bw = 45 + rnd() * 85, l = 80 + rnd() * 11;
        c.fillStyle = `hsl(${38 + rnd() * 8} ${20 + rnd() * 20}% ${l}%)`; c.beginPath(); c.roundRect(x + 2, r * rh + 2, Math.min(bw, w - x) - 3, rh - 4, 5); c.fill();
        for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(110,85,45,${rnd() * .13})`; c.fillRect(x + rnd() * bw, r * rh + rnd() * rh, 2 + rnd() * 9, 1 + rnd() * 3); }
        x += bw;
      }
    }, 1 / 5.2, 1 / 2.6);
    const stone = mat('#ffffff', .95, { map: stoneTex, bumpMap: stoneTex, bumpScale: 1.5 });
    const trim = mat('#f4f1e8', .6), timber = mat('#7a4a26', .75), dark = mat('#1b2422', .5), concrete = mat('#cfcabb', .95);
    const gable = (w, depth, m) => {
      const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, H); s.lineTo(0, H + w / 2 * PITCH); s.lineTo(-w / 2, H); s.closePath();
      const g = new T.Mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }), m); g.castShadow = g.receiveShadow = true; scene3.add(g); return g;
    };
    const body = gable(MAIN.d, MAIN.w, stone); body.rotation.y = Math.PI / 2; body.position.x = -MAIN.w / 2;
    const wing = gable(WING.w, WING.z, stone); wing.position.x = WING.x;
    box(13.3, .16, 7.3, concrete, 0, .08, 0); box(5.7, .16, 5.8, concrete, WING.x, .08, 2.85);
    box(4.6, .05, 3.6, concrete, WING.x, .025, 7.4); box(1.5, .05, 2.4, concrete, 1.4, .025, 4.7);
    const glass = new T.MeshStandardMaterial({ color: '#25383a', roughness: .08, metalness: .3, envMapIntensity: 1.3, emissive: '#ffb14a', emissiveIntensity: 0 });
    const windowAt = (x, y, z, w, h) => { box(w + .24, h + .24, .1, trim, x, y, z + .03); box(w, h, .06, glass, x, y, z + .07); box(.05, h, .05, trim, x, y, z + .1); box(w, .05, .05, trim, x, y, z + .1); box(w + .4, .1, .22, trim, x, y - h / 2 - .14, z + .08); };
    const FZ = MAIN.d / 2;
    windowAt(3.4, 1.65, FZ, 1.7, 1.45); windowAt(5.45, 1.65, FZ, 1.0, 1.45);
    box(1.3, 2.4, .12, trim, 1.4, 1.36, FZ + .03); box(1.02, 2.16, .1, mat(PAINT, .4), 1.4, 1.26, FZ + .08); box(.3, .7, .04, glass, 1.4, 1.8, FZ + .14); box(.05, .2, .08, mat('#d9b25a', .3, { metalness: .8 }), 1.78, 1.2, FZ + .16);
    box(4.2, 2.42, .1, trim, WING.x, 1.28, WING.z + .03);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) box(.9, .48, .06, r === 3 ? glass : timber, WING.x - 1.41 + c * .94, .4 + r * .55, WING.z + .09);
    box(4.5, .24, .22, timber, WING.x, 2.62, WING.z + .08);
    { const v = new T.Mesh(new T.CircleGeometry(.36, 32), dark); v.position.set(WING.x, 3.72, WING.z + .03); scene3.add(v); const r = new T.Mesh(new T.TorusGeometry(.38, .05, 10, 40), trim); r.position.copy(v.position); scene3.add(r); }
    [-1.2, 1.4].forEach((z) => { box(.1, 1.6, 1.3, trim, MAIN.w / 2 + .03, 1.65, z); box(.06, 1.36, 1.06, glass, MAIN.w / 2 + .07, 1.65, z); box(.05, 1.36, .05, trim, MAIN.w / 2 + .1, 1.65, z); });
    box(1.1, 3, .95, stone, 4.3, 5, -1.1); box(1.35, .16, 1.2, concrete, 4.3, 6.55, -1.1); box(.5, .3, .5, dark, 4.3, 6.75, -1.1);

    // Roof
    const L = Math.hypot(1, PITCH), mainTop = H + FZ * PITCH, wingTop = H + WING.w / 2 * PITCH;
    const mainY = (z) => mainTop - Math.abs(z) * PITCH, wingY = (x) => wingTop - Math.abs(x - WING.x) * PITCH;
    const wingLen = WING.z + OV;
    const slopes = [
      { o: V(-MAIN.w / 2 - OV, mainY(FZ + OV), FZ + OV), u: V(1, 0, 0), v: V(0, PITCH / L, -1 / L), w: MAIN.w + 2 * OV, len: (FZ + OV) * L, main: 1 },
      { o: V(MAIN.w / 2 + OV, mainY(FZ + OV), -FZ - OV), u: V(-1, 0, 0), v: V(0, PITCH / L, 1 / L), w: MAIN.w + 2 * OV, len: (FZ + OV) * L, back: 1 },
      { o: V(WING.x + WING.w / 2 + OV, wingY(WING.x + WING.w / 2 + OV), WING.z + OV), u: V(0, 0, -1), v: V(-1 / L, PITCH / L, 0), w: wingLen, len: (WING.w / 2 + OV) * L },
      { o: V(WING.x - WING.w / 2 - OV, wingY(WING.x + WING.w / 2 + OV), 0), u: V(0, 0, 1), v: V(1 / L, PITCH / L, 0), w: wingLen, len: (WING.w / 2 + OV) * L },
    ];
    const buried = (s, p) => s.main ? (Math.abs(p.x - WING.x) < WING.w / 2 + OV && p.z > 0 && wingY(p.x) > mainY(p.z) + .06) : (!s.back && mainY(p.z) > wingY(p.x) + .06);
    slopes.forEach((s) => { s.n = s.u.clone().cross(s.v).normalize(); s.q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(s.u, s.v, s.n)); s.at = (u, v, n) => s.o.clone().addScaledVector(s.u, u).addScaledVector(s.v, v).addScaledVector(s.n, n); });
    const edge0 = mat('#c99c62', .9);
    const grain = tex(512, 256, (c, w, h) => { c.fillStyle = '#d9b27c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(${rnd() > .4 ? '120,74,28' : '255,232,190'},${rnd() * .16})`; c.fillRect(rnd() * w - 80, rnd() * h, 60 + rnd() * 300, 1 + rnd() * 2); } });
    const ply = mat('#ffffff', .85, { map: grain }), edge = mat('#a87c49', .9);
    slopes.forEach((s) => {
      const a = new T.Mesh(new T.BoxGeometry(s.w - .3, s.len - .3, .01), mat('#2a1f14', 1)); a.position.copy(s.at(s.w / 2, s.len / 2, .006)); a.quaternion.copy(s.q); scene3.add(a);
      if (s.main) for (let u = .4; u < s.w; u += .6) { const r = new T.Mesh(new T.BoxGeometry(.07, s.len - .1, .03), edge0); r.position.copy(s.at(u, s.len / 2, .02)); r.quaternion.copy(s.q); r.receiveShadow = true; scene3.add(r); }
    });
    const strips = [];
    let badBoard;
    // Underlayment: the strips carry only the printed stripes. The firm name is a separate decal (white text on transparent), placed only on stretches of
    // the main slopes that nothing covers, a whole name per decal, and shown only once the roll has gone past its far end: no word is ever seen cut.
    const plainTex = tex(1024, 256, (c, w, h) => { c.fillStyle = PAINT; c.fillRect(0, 0, w, h); c.fillStyle = ACCENT; c.fillRect(0, 10, w, 7); c.fillRect(0, h - 17, w, 7); });
    // a long name gets a longer print (up to 7.4 m), not smaller letters: the texture widens with it, so the letter height stays the same (pass 4)
    const DECAL_W = Math.min(7.4, Math.max(4.3, LINES.join(' ').length * .165)), DECAL_PX = Math.round(1024 * DECAL_W / 4.3);
    const wrapTex = tex(DECAL_PX, 160, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.textAlign = 'center';
      const text = LINES.join(' ');
      fitBest(c, [text], w - 64, 92, 22); c.fillText(text, w / 2, h / 2 + 4, w - 64);
    });
    wrapTex.wrapS = wrapTex.wrapT = T.ClampToEdgeWrapping;
    const decalMat = new T.MeshStandardMaterial({ map: wrapTex, transparent: true, roughness: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: .45 });
    slopes.forEach((s, si) => {
      const rows = Math.round(s.len / 1.2), dh = s.len / rows;
      for (let r = 0; r < rows; r++) for (let x = r % 2 ? -1.2 : 0; x < s.w - .01; x += 2.4) {
        const a = Math.max(0, x), b = Math.min(s.w, x + 2.4), m = new T.Mesh(new T.BoxGeometry(b - a - .025, dh - .025, .09), [edge, edge, edge, edge, ply, ply]);
        m.position.copy(s.at((a + b) / 2, (r + .5) * dh, .045)); m.quaternion.copy(s.q); m.castShadow = m.receiveShadow = true; scene3.add(m);
        if (si === 0 && r === 1 && x > 9 && !badBoard) { badBoard = m; m.userData = { s, home: m.position.clone() }; }
      }
      const n = Math.ceil(s.len / 1.15), sh = s.len / n, SEG = 80, tiles = Math.max(1, Math.round(s.w / 4.6));
      for (let r = 0; r < n; r++) {
        const g = new T.PlaneGeometry(s.w, sh + .06, SEG, 1), uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * tiles);
        const m = new T.Mesh(g, mat('#ffffff', .55, { map: plainTex, side: T.DoubleSide }));
        m.position.copy(s.at(s.w / 2, (r + .5) * sh, .1 + r * .004)); m.quaternion.copy(s.q); m.receiveShadow = true; scene3.add(m);
        const roll = new T.Mesh(new T.CylinderGeometry(.13, .13, sh, 20), mat(new T.Color(PAINT).multiplyScalar(1.3), .5)); roll.quaternion.copy(s.q); roll.castShadow = true; scene3.add(roll);
        const decals = [];
        if (s.main || s.back) {
          // free stretches of this strip (sampled every 5 cm along the slope, both strip edges must be uncovered), then whole decals centred in each
          const v0 = r * sh + .08, v1 = (r + 1) * sh - .08, runs = []; let a = null;
          for (let u = .25; u <= s.w - .25 + 1e-6; u += .05) { const ok = !buried(s, s.at(u, v0, .1)) && !buried(s, s.at(u, v1, .1)); if (ok && a === null) a = u; if ((!ok || u + .05 > s.w - .25) && a !== null) { runs.push([a, ok ? u : u - .05]); a = null; } }
          runs.forEach(([u0, u1]) => { const k = Math.floor((u1 - u0 + .3) / (DECAL_W + .3)); if (k < 1) return; const pad = (u1 - u0 - k * DECAL_W) / (k + 1);
            for (let j = 0; j < k; j++) { const uc = u0 + pad + j * (DECAL_W + pad) + DECAL_W / 2, d = new T.Mesh(new T.PlaneGeometry(DECAL_W, DECAL_W * 160 / DECAL_PX), decalMat);
              d.position.copy(s.at(uc, (r + .5) * sh, .1 + r * .004 + .004)); d.quaternion.copy(s.q); d.visible = false; scene3.add(d); decals.push({ d, end: uc + DECAL_W / 2, kv: ((r + .5) * sh / s.len) * .94 }); } });
        }
        strips.push({ m, SEG, roll, s, v: (r + .5) * sh, k: (r / n) * .55, decals });
      }
    });
    const badMat = [edge, edge, edge, edge, mat('#4b3826', 1, { map: grain }), edge], goodMat = badBoard.material;
    const bar = (a, b, w, h, m = trim) => { const d = b.clone().sub(a), o = box(w, h, d.length(), m, 0, 0, 0); o.position.copy(a).addScaledVector(d, .5); o.lookAt(b); return o; };
    slopes.forEach((s) => {
      if (s.main) { bar(s.at(s.w * .47, -.05, -.06), s.at(s.w, -.05, -.06), .13, .2); bar(s.at(0, -.05, -.06), s.at(.6, -.05, -.06), .13, .2); }
      else if (s.back) bar(s.at(0, -.05, -.06), s.at(s.w, -.05, -.06), .13, .2);
      else { const e = 2.1; s.u.z < 0 ? bar(s.at(0, -.05, -.06), s.at(e, -.05, -.06), .13, .2) : bar(s.at(s.w - e, -.05, -.06), s.at(s.w, -.05, -.06), .13, .2); }
      if (s.main || s.back) { bar(s.at(-.02, -.05, -.06), s.at(-.02, s.len, -.06), .06, .22); bar(s.at(s.w + .02, -.05, -.06), s.at(s.w + .02, s.len, -.06), .06, .22); }
      else { const u = s.u.z < 0 ? -.02 : s.w + .02; bar(s.at(u, -.05, -.06), s.at(u, s.len, -.06), .06, .22); }
    });

    // Shingles: one instanced mesh, each tab with its own landing time
    const EXP = .2, TW = .36, tabs = [];
    slopes.forEach((s) => {
      const rows = Math.ceil(s.len / EXP);
      for (let r = 0; r < rows; r++) for (let x = (r % 3) * -.12; x < s.w; x += TW) {
        const a = Math.max(0, x), b = Math.min(s.w, x + TW); if (b - a < .05) continue;
        const v = Math.min(r * EXP + .13, s.len - .1), p = s.at((a + b) / 2, v, .135);
        if (buried(s, p)) continue;
        // pass 5: before any scroll, the upper right of the front slope is already stripped to the deck (a ragged edge), so the trade shows at once
        const uc = (a + b) / 2, pre = !!s.main && uc > s.w * .55 && uc < s.w * (.9 + rnd() * .04) && v > s.len * (.4 + rnd() * .1);
        tabs.push({ p, q: s.q, n: s.n, w: (b - a - .008) / TW, k: r / rows * .94 + rnd() * .04, tone: .72 + rnd() * .5, spin: (rnd() - .5) * 5, pre });
      }
    });
    const cap = (a, b, dir) => { const d = b.clone().sub(a), len = d.length(); d.normalize(); for (let x = .1; x < len; x += .22) for (const s of dir) tabs.push({ p: a.clone().addScaledVector(d, x).addScaledVector(s.v, -.1).addScaledVector(s.n, .165), q: s.q, n: s.n, w: .66, k: .97, tone: .8 + rnd() * .3, spin: 0, cap: 1 }); };
    cap(V(-MAIN.w / 2 - OV, mainTop, 0), V(MAIN.w / 2 + OV, mainTop, 0), [slopes[0], slopes[1]]);
    cap(V(WING.x, wingTop, WING.z + OV), V(WING.x, wingTop, (mainTop - wingTop) / PITCH), [slopes[2], slopes[3]]);
    const grit = tex(128, 128, (c, w, h) => { c.fillStyle = '#d2d2d2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const g = 130 + rnd() * 125; c.fillStyle = `rgba(${g},${g},${g},.7)`; c.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); } });
    const shingles = new T.InstancedMesh(new T.BoxGeometry(TW, .27, .035), mat('#ffffff', .95, { map: grit, envMapIntensity: .25 }), tabs.length);
    shingles.castShadow = shingles.receiveShadow = true; shingles.frustumCulled = false; scene3.add(shingles);
    const tilt = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .06), tmpQ = new T.Quaternion(), spinQ = new T.Quaternion(), tmpP = V(0, 0, 0), tmpS = V(1, 1, 1), M = new T.Matrix4(), axis = V(.6, .3, .5).normalize();
    function layShingles(cover, stripped) {
      tabs.forEach((t, i) => {
        // a tab is either absent or at full size (no speck-sized tabs); it drops the last ~25 cm onto the roof with a small turn, so nothing loose ever
        // sticks out past the ridge line (pass 4: tabs flying 1 m out read as black flecks along the ridge). Ridge caps never fly: they appear in place.
        const l = t.cap ? (cover > .985 ? 1 : 0) : (t.pre && stripped ? 0 : clamp((cover * 1.12 - t.k) / .12)), e = 1 - (1 - l) ** 3;
        tmpP.copy(t.p).addScaledVector(t.n, (1 - e) * .25);
        tmpQ.copy(t.q).multiply(tilt); if (e < 1) tmpQ.multiply(spinQ.setFromAxisAngle(axis, (1 - e) * t.spin * .25));
        const sc = l > .35 ? 1 : 1e-5; tmpS.set(t.w * sc, sc, sc);
        shingles.setMatrixAt(i, M.compose(tmpP, tmpQ, tmpS));
      });
      shingles.instanceMatrix.needsUpdate = true;
    }
    const col = new T.Color();
    function paintShingles(base) { tabs.forEach((t, i) => shingles.setColorAt(i, col.copy(base).multiplyScalar(t.tone))); shingles.instanceColor.needsUpdate = true; }

    // Standing seam alternative
    const metal = new T.Group(), steel = new T.MeshStandardMaterial({ color: '#8f9b9d', roughness: .45, metalness: .75, envMapIntensity: .8 }), pans = [];
    slopes.forEach((s) => {
      const n = Math.round(s.w / .46), w = s.w / n;
      for (let i = 0; i <= n; i++) {
        const add = (gw, gd, u, nn) => { const m = new T.Mesh(new T.BoxGeometry(gw, s.len, gd), steel); m.quaternion.copy(s.q); m.castShadow = m.receiveShadow = true; metal.add(m); pans.push({ m, s, u, nn, k: i / n * .7 }); };
        if (i < n) add(w, .03, (i + .5) * w, .135);
        add(.035, .09, i * w, .165);
      }
    });
    const ridgeM = [bar(V(-MAIN.w / 2 - OV, mainTop + .2, 0), V(MAIN.w / 2 + OV, mainTop + .2, 0), .34, .05, steel), bar(V(WING.x, wingTop + .2, WING.z + OV), V(WING.x, wingTop + .2, .8), .34, .05, steel)];
    ridgeM.forEach((m) => metal.add(m)); scene3.add(metal);
    function layMetal(p) {
      metal.visible = p > 0;
      pans.forEach(({ m, s, u, nn, k }) => { const l = ramp(p, k, k + .3); m.scale.y = Math.max(l, 1e-4); m.position.copy(s.at(u, s.len * l / 2, nn + (1 - l) * .4)); });
      ridgeM.forEach((m) => { m.visible = p > .97; });
    }

    // Van, lettered with the firm's name and phone (same layout as the static SVG: lettering panel x 98..628, y 92..280; phone band y 300..360)
    let letterSize = 80, numSize = 54;
    const van = new T.Group(), K = 5.7 / 930, px = (x) => (x - 510) * K, py = (y) => (423 - y) * K, wheels = [];
    const PROFILE = 'M44 372V112Q44 74 82 73L622 68Q696 68 734 106L810 192L926 220Q964 230 968 268L976 350Q977 372 956 372Z';
    const profile = () => { const s = new T.Shape(); s.moveTo(px(44), py(372)); s.lineTo(px(44), py(112)); s.quadraticCurveTo(px(44), py(74), px(82), py(73)); s.lineTo(px(622), py(68)); s.quadraticCurveTo(px(696), py(68), px(734), py(106)); s.lineTo(px(810), py(192)); s.lineTo(px(926), py(220)); s.quadraticCurveTo(px(964), py(230), px(968), py(268)); s.lineTo(px(976), py(350)); s.quadraticCurveTo(px(977), py(372), px(956), py(372)); s.closePath(); return s; };
    const paint = new T.MeshPhysicalMaterial({ color: PAINT, roughness: .32, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .8 });
    const WD = 1.95, shell = new T.Mesh(new T.ExtrudeGeometry(profile(), { depth: WD - .16, bevelSize: .06, bevelThickness: .08, bevelSegments: 5, curveSegments: 20 }), paint);
    shell.position.z = -WD / 2 + .08; shell.castShadow = shell.receiveShadow = true; van.add(shell);
    const livery = tex(2020, 856, (c) => {
      c.scale(2, 2); c.clip(new Path2D(PROFILE));
      c.fillStyle = PAINT; c.fillRect(0, 0, 1010, 428);
      c.fillStyle = ACCENT; c.fillRect(0, 284, 1010, 12);
      c.fillStyle = '#f7f8f5'; c.fillRect(0, 300, 1010, 60);
      c.fillStyle = '#101917'; c.fillRect(0, 360, 1010, 70);
      c.beginPath(); c.arc(212, 372, 70, 0, 7); c.fill(); c.beginPath(); c.arc(826, 372, 70, 0, 7); c.fill();
      const g = c.createLinearGradient(660, 100, 760, 200); g.addColorStop(0, '#4d6a68'); g.addColorStop(.45, '#1c2b2b'); g.addColorStop(1, '#0e1716'); c.fillStyle = g;
      c.fill(new Path2D('M664 104h44q12 0 22 11l66 78q5 7-4 7H664z'));
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2.5; c.stroke(new Path2D('M646 80V300M814 206V284M646 208h168M74 84V300'));
      c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(664, 224, 38, 9, 4); c.fill();
      c.fillStyle = '#c23a20'; c.fillRect(44, 210, 12, 70);
      // Name: one or two balanced lines, one shared size, fitted to the panel
      c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      const x0 = 98, avail = 530, mid = 186;
      const size = fitBest(c, LINES, avail, LINES.length === 1 ? 92 : 80, 28); letterSize = size;
      if (LINES.length === 1) c.fillText(LINES[0], x0, mid + size * .36, avail);
      else { c.fillText(LINES[0], x0, mid - size * .14, avail); c.fillText(LINES[1], x0, mid + size * .86, avail); }
      // Phone, centred in the white band between the wheel arches
      c.fillStyle = INK; c.textAlign = 'center';
      // pass 5: the full height of the white band (60), in a narrower cut if the normal one does not fit between the arches, so it reads on phones
      { const a = fitSize(c, [PHONE], 444, 60, 24, 'normal'), b = fitSize(c, [PHONE], 444, 60, 24, 'semi-condensed'); numSize = Math.max(a, b); font(c, numSize, b > a ? 'semi-condensed' : 'normal'); }
      c.fillText(PHONE, 520, 351, 444);
    });
    const skinG = new T.ShapeGeometry(profile(), 20), sp = skinG.attributes.position, su = skinG.attributes.uv;
    for (let i = 0; i < sp.count; i++) su.setXY(i, (sp.getX(i) / K + 510) / 1010, 1 - (423 - sp.getY(i) / K) / 428);
    const skin = new T.Mesh(skinG, new T.MeshPhysicalMaterial({ map: livery, roughness: .35, clearcoat: .8, clearcoatRoughness: .1, envMapIntensity: .6 }));
    skin.position.z = WD / 2 + .004; skin.receiveShadow = true; van.add(skin);
    const glassV = new T.MeshStandardMaterial({ color: '#101a1b', roughness: .06, metalness: .4, envMapIntensity: 1.5 });
    const lamp = new T.MeshStandardMaterial({ color: '#fffbe9', roughness: .15, emissive: '#fff0c0', emissiveIntensity: .25 });
    { const w = box(.72, .03, WD - .3, glassV, px(772) + .045, py(149) + .045, 0, van); w.rotation.z = -Math.atan2(86, 76); }
    [-1, 1].forEach((z) => { box(.16, .24, .4, lamp, px(960) + .06, py(262), z * .68, van); box(.12, .26, .2, dark, px(794), py(196), z * (WD / 2 + .13), van); });
    box(.1, .3, 1.0, dark, px(970) + .06, py(300), 0, van); box(.24, .3, WD + .04, dark, px(966) + .02, py(350), 0, van); box(.2, .2, WD, dark, px(46), py(358), 0, van);
    const tyre = mat('#141717', .9), rim = new T.MeshStandardMaterial({ color: '#c9d0ce', metalness: .8, roughness: .3 });
    [212, 826].forEach((x) => [-1, 1].forEach((z) => {
      const w = new T.Group(); w.position.set(px(x), .35, z * (WD / 2 - .07)); van.add(w); wheels.push(w);
      const t = new T.Mesh(new T.CylinderGeometry(.35, .35, .26, 40), tyre); t.rotation.x = Math.PI / 2; t.castShadow = true; w.add(t);
      const r = new T.Mesh(new T.CylinderGeometry(.215, .215, .28, 32), dark); r.rotation.x = Math.PI / 2; w.add(r);
      for (let i = 0; i < 5; i++) { const s = box(.055, .2, .3, rim, 0, 0, 0, w); s.position.set(Math.sin(i * 1.2566) * .11, Math.cos(i * 1.2566) * .11, 0); s.rotation.z = -i * 1.2566; }
      const ring = new T.Mesh(new T.TorusGeometry(.215, .022, 8, 40), rim); ring.position.z = z * .14; w.add(ring);
    }));
    const alu = new T.MeshStandardMaterial({ color: '#d5dadb', metalness: .7, roughness: .35 });
    [150, 390, 610].forEach((x) => { box(.06, .06, 1.7, dark, px(x), 2.34, 0, van); [-.8, .8].forEach((z) => box(.05, .16, .05, dark, px(x), 2.27, z, van)); });
    [.2, .68].forEach((z) => box(3.7, .09, .05, alu, px(375), 2.42, z, van)); for (let i = 0; i < 12; i++) box(.04, .04, .48, alu, px(375) - 1.7 + i * .31, 2.42, .44, van);
    van.add(contact(5.5, 1.9, 0, 0, .75));
    scene3.add(van);
    // on phones the van stands a little further down the drive, so it overlaps less of the house (pass 4)
    // pass 5: on phones the van is drawn 1.34x (a diorama liberty) and parked 3 m further down the drive, so with the whole house in frame its
    // number still reads at >= 12 CSS px on a 375-390 px screen
    const VAN_X = 1.9, VAN_Z = 9.4, VAN_ZP = 12.4, VSP = 1.34;
    let vanZ = VAN_Z;

    // Planting; the tree is its own group (left out of the phone frame)
    const leaf = [mat('#5d7347', .95), mat('#6f8452', .95), mat('#4c6340', .95)];
    const clump = (x, y, z, r, n, parent = scene3) => { for (let i = 0; i < n; i++) { const s = new T.Mesh(new T.SphereGeometry(r * (.5 + rnd() * .5), 28, 20), leaf[i % 3]); const pos = s.geometry.attributes.position; for (let k = 0; k < pos.count; k++) { const a = pos.getX(k), b = pos.getY(k), c = pos.getZ(k), q = 5 / r, f = 1 + .06 * Math.sin(a * q * 1.7 + i) * Math.sin(b * q * 1.5) * Math.cos(c * q * 1.6); pos.setXYZ(k, a * f, b * f, c * f); } s.geometry.computeVertexNormals(); s.position.set(x + (rnd() - .5) * r * 2.4, y + (rnd() - .5) * r * .9, z + (rnd() - .5) * r * 1.8); s.castShadow = s.receiveShadow = true; parent.add(s); } };
    [2.7, 3.7, 4.7, 5.8].forEach((x) => clump(x, .32, 4.05, .34, 5)); clump(-6.6, .4, 3.9, .45, 7);
    const tree = new T.Group(); scene3.add(tree);
    { const t = new T.Mesh(new T.CylinderGeometry(.16, .3, 3.6, 12), mat('#5b4a38', 1)); t.position.set(9.5, 1.8, -3.4); t.rotation.z = -.06; t.castShadow = true; tree.add(t); clump(9.6, 4.9, -3.4, 1.6, 18, tree); }

    // Evening lights
    const porch = new T.PointLight('#ffb35c', 0, 9, 1.6); porch.position.set(2.3, 2.5, 4.9);
    const garage = new T.PointLight('#ffb35c', 0, 9, 1.6); garage.position.set(WING.x, 2.7, 7.1);
    const beam = new T.SpotLight('#fff0c8', 0, 16, .5, .9, 1.2); beam.position.set(px(985), .95, .2); beam.target.position.set(px(985) + 8, 0, .2); van.add(beam, beam.target);
    scene3.add(porch, garage);

    // ---------- Framing: every shot fits its subjects (house, van, tree) into the screen area the copy leaves free ----------
    const corners = (x0, x1, y0, y1, z0, z1) => { const o = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) o.push(V(x, y, z)); return o; };
    const HOUSE = [...corners(-MAIN.w / 2 - OV, MAIN.w / 2 + OV, 0, mainTop + .1, -FZ - OV, FZ + OV), ...corners(WING.x - WING.w / 2 - OV, WING.x + WING.w / 2 + OV, 0, wingTop, 0, WING.z + OV), V(4.3, 6.95, -1.1)];
    const VAN = corners(VAN_X - 2.95, VAN_X + 2.95, 0, 2.55, VAN_Z - 1.05, VAN_Z + 1.05), VANP = corners(VAN_X - 2.95 * VSP, VAN_X + 2.95 * VSP, 0, 2.55 * VSP, VAN_ZP - 1.05 * VSP, VAN_ZP + 1.05 * VSP);
    const TREE = corners(7.6, 12.9, 0, 7.6, -5.4, -1.4);   // pass 5: wider than the crown, so the crown and its shadow keep off the right edge
    // phone steps (pass 5): the WHOLE house, garage wing and gable included, plus the whole van; only the shrub left of the garage may be cut.
    // (Pass 4 cropped to the main roof right of the wing for bigger lettering, and the garage was sliced by the left edge.)
    const HOUSE_P = [...corners(-MAIN.w / 2 - OV, MAIN.w / 2 + OV, 0, mainTop + .1, -FZ - OV, FZ + OV), ...corners(WING.x - WING.w / 2 - OV, WING.x + WING.w / 2 + OV, 0, wingTop, WING.z - .4, WING.z + OV), V(4.3, 6.95, -1.1)];
    // One shot per story panel: opening, tear-off, deck, underlayment, shingles, roof picker, dusk
    const ALL = [...HOUSE, ...VAN, ...TREE];
    const DESK = [
      { d: V(-8.2, 4.4, 33), pts: ALL },
      { d: V(-10.2, 11, 29), pts: ALL },
      { d: V(3.8, 10.6, 27.5), pts: ALL },
      { d: V(-10.2, 12.1, 28), pts: ALL },
      { d: V(3.9, 10, 30), pts: ALL },
      { d: V(-6.5, 7.5, 31), pts: ALL },
      { d: V(-9.2, 5.8, 32), pts: ALL },
    ];
    const PHONE_SHOTS = [
      { d: V(-4, 6.5, 30), pts: [...HOUSE_P, ...VANP] },   // opening: the whole house and the lettered van, centred in the band
      // steps: the van's side almost square on and from low down (about 18 degrees), so its lettering stays upright; the whole house in frame
      { d: V(-2.5, 8.6, 26), pts: [...HOUSE_P, ...VANP] },
      { d: V(2, 9, 26), pts: [...HOUSE_P, ...VANP] },
      { d: V(-2.5, 9.4, 25.5), pts: [...HOUSE_P, ...VANP] },
      { d: V(2, 8.6, 26), pts: [...HOUSE_P, ...VANP] },
      { d: V(-2.5, 7.6, 27), pts: [...HOUSE_P, ...VANP] },
      { d: V(-3.5, 6.6, 28), pts: [...HOUSE_P, ...VANP] },
    ];
    let SH = DESK, rects = [], W = 0, HH = 0;
    const tmpV = V(0, 0, 0), C = V(0, 0, 0), dirV = V(0, 0, 0);
    function centroid(pts, out) { out.set(0, 0, 0); pts.forEach((p) => out.add(p)); return out.multiplyScalar(1 / pts.length); }
    function fit(dir, pts, r, low) {
      const c = centroid(pts, V(0, 0, 0)); let d = 40;
      camera.clearViewOffset();
      let bx0, bx1, by0, by1;
      for (let it = 0; it < 6; it++) {
        camera.position.copy(c).addScaledVector(dir, d); camera.lookAt(c); camera.updateMatrixWorld();
        bx0 = by0 = Infinity; bx1 = by1 = -Infinity;
        for (const p of pts) { tmpV.copy(p).project(camera); const x = (tmpV.x + 1) / 2 * W, y = (1 - tmpV.y) / 2 * HH; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
        const k = Math.max((bx1 - bx0) / (r.x1 - r.x0), (by1 - by0) / (r.y1 - r.y0));
        if (Math.abs(k - 1) < .004) break;
        d *= k;
      }
      return { c, d, ox: (bx0 + bx1) / 2 - (r.x0 + r.x1) / 2, oy: low ? by1 - r.y1 : (by0 + by1) / 2 - (r.y0 + r.y1) / 2 };
    }
    function measure() {
      const hdr = header ? header.offsetHeight : 100, bar = parseFloat(getComputedStyle(root).getPropertyValue('--bar')) || 0;
      rects = panels.map((p) => {
        const c = p.querySelector('.copy'); if (!c) return { x0: W * .4, x1: W - 40, y0: hdr + 24, y1: HH - 40 };
        const cs = getComputedStyle(c), top = cs.position === 'sticky' ? (parseFloat(cs.top) || hdr) : c.offsetTop, h = c.offsetHeight, w = c.offsetWidth, x = c.offsetLeft;
        if (phone) return { x0: 6, x1: W - 6, y0: 8, y1: HH - 8 };
        // the free area beside the copy (whichever side it is on) or below it, whichever holds the diorama larger
        const side = x > W / 2 ? { x0: 44, x1: x - 56, y0: hdr + 28, y1: HH - 44 } : { x0: x + w + 56, x1: W - 44, y0: hdr + 28, y1: HH - 44 };
        const below = { x0: 44, x1: W - 44, y0: top + h + 44, y1: HH - 40 };
        const score = (q) => Math.min((q.x1 - q.x0) / 2.3, q.y1 - q.y0);
        return score(below) > score(side) ? below : side;
      });
    }
    const lerpRect = (a, b, f) => ({ x0: mix(a.x0, b.x0, f), x1: mix(a.x1, b.x1, f), y0: mix(a.y0, b.y0, f), y1: mix(a.y1, b.y1, f) });

    // ---------- Story ----------
    const OLD = new T.Color('#8b7c6b');
    const fresh = new T.Color(ROOFS.charcoal), freshTo = fresh.clone(), paintNow = new T.Color();
    const DAY = new T.Color(SKY), NIGHT = new T.Color(NIGHT_BG), bg = new T.Color(), WHITE = new T.Color('#ffffff'), INK_C = new T.Color(INK);
    const lum = (c) => { const f = (x) => (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); const k = c.clone().convertLinearToSRGB(); return .2126 * f(k.r) + .7152 * f(k.g) + .0722 * f(k.b); };
    const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const EVE_L = new T.Color(SKY).lerp(new T.Color('#f2a66b'), .6), EVE_D = new T.Color('#27304a').lerp(NIGHT, .2);
    const sunDay = new T.Color('#fff0d4'), sunNight = new T.Color('#a9c4e8'), skyG = new T.Color(SKY), skyGN = new T.Color(NIGHT_BG), skyT = new T.Color('#ffffff'), skyTN = new T.Color('#4d6f86');
    let shadeHex = '', lastBg = '', lastNight = false, s = 0, goal = 0, metalNow = 0, metalTo = 0, arrive = 0, last = 0, dirty = true, visible = true, cover = -1, wrapP = -1, metalP = -1, painted = '', stripNow = null;
    function readScroll() {
      // s counts in DOM panel indices (shot i belongs to panel i); on phones the reading order skips the picker (see seq), so s runs 4 -> 6 there
      // on phones a step's copy settles just under the stage, about half a screen before its panel reaches the top: the scene state arrives with it
      const y = scrollY + (phone ? Math.min(scrollY, innerHeight * .45) : 0), tops = seq.map((i) => panels[i].offsetTop + story.offsetTop);
      let k = 0; while (k < tops.length - 1 && y >= tops[k + 1]) k++;
      goal = k === tops.length - 1 ? seq[k] : mix(seq[k], seq[k + 1], clamp((y - tops[k]) / (tops[k + 1] - tops[k])));
      dirty = true;
    }
    function resize() {
      W = stage.clientWidth; HH = stage.clientHeight;
      const wasPhone = phone; phone = W < 760; SH = phone ? PHONE_SHOTS : DESK; tree.visible = !phone; vanZ = phone ? VAN_ZP : VAN_Z; van.scale.setScalar(phone ? VSP : 1);
      if (wasPhone !== phone && level === 0) { renderer.shadowMap.enabled = !phone; refreshMaterials(); }
      camera.fov = phone ? 36 : 26;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, level ? 1 : 1.5)); renderer.setSize(W, HH, false); camera.aspect = W / HH; camera.updateProjectionMatrix();
      measure(); readScroll();
    }
    function refreshMaterials() { scene3.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); }); }
    function apply() {
      // every step after the opening uses the same box right of the copy column, so the house holds its size from beat to beat; the move out of the
      // opening is done by the time the first step's copy comes up from below
      const i = Math.min(Math.floor(s), SH.length - 2), f = i === 0 && !phone ? ramp(s, .02, .34) : ramp(s - i, .1, .95);
      const A = SH[i], B = SH[i + 1], ra = rects[i] || rects[0], rb = rects[i + 1] || ra, r = lerpRect(ra, rb, f);
      dirV.copy(A.d).normalize().lerp(tmpV.copy(B.d).normalize(), f).normalize();
      const fa = fit(dirV, A.pts, r, A.low), fb = A.pts === B.pts && !A.low === !B.low ? fa : fit(dirV, B.pts, r, B.low);
      C.lerpVectors(fa.c, fb.c, f);
      camera.position.copy(C).addScaledVector(dirV, mix(fa.d, fb.d, f)); camera.lookAt(C);
      camera.setViewOffset(W, HH, mix(fa.ox, fb.ox, f), mix(fa.oy, fb.oy, f), W, HH);

      const off = ramp(s, .22, 1.05), on = ramp(s, 3.95, 4.6), c = s < 2.5 ? 1 - off : on;
      const m = metalNow * (s > 3.9 ? 1 : 0), cov = Math.max(0, c - (m > .02 ? 1 : 0));
      const strip0 = s < 2.5;
      if (Math.abs(cov - cover) > .0004 || strip0 !== stripNow) { stripNow = strip0; layShingles(cover = cov, strip0); }
      if (m !== metalP) layMetal(metalP = m);
      const d = ramp(s, 5.45, 5.95);
      paintNow.copy(s < 2.5 ? OLD : fresh).multiplyScalar(1 + d * 1.1); if (paintNow.getHexString() !== painted) { painted = paintNow.getHexString(); paintShingles(paintNow); }
      const b = clamp((s - 2.0) / .85), lift = Math.sin(b * Math.PI) ** .8 || 0;
      badBoard.material = b < .5 ? badMat : goodMat; badBoard.position.copy(badBoard.userData.home).addScaledVector(badBoard.userData.s.n, lift * 2.1); badBoard.rotation.setFromQuaternion(tmpQ.copy(badBoard.userData.s.q).multiply(spinQ.setFromAxisAngle(V(1, 0, 0), lift * .35)));
      const wr = s < 2.95 ? 0 : clamp((s - 3.0) / .8);
      if (wr !== wrapP) { wrapP = wr; strips.forEach((t) => { const p = clamp((wr - t.k) / .45), n = Math.round(p * t.SEG); t.m.visible = n > 0; t.m.geometry.setDrawRange(0, n * 6); t.roll.visible = p > 0 && p < 1; t.roll.position.copy(t.s.at(n / t.SEG * t.s.w, t.v, .22)); t.decals.forEach((q) => { q.out = n / t.SEG * t.s.w >= q.end; }); }); }
      // a decal is seen only once its strip is laid past it and until the shingle course (or metal) reaches its row
      strips.forEach((t) => t.decals.forEach((q) => { q.d.visible = !!q.out && cov * 1.12 < q.kv + .02 && m < .5; }));
      sun.color.lerpColors(sunDay, sunNight, d); sun.intensity = mix(3.4, 1.7, d);
      sky.color.lerpColors(skyT, skyTN, d); sky.groundColor.lerpColors(skyG, skyGN, d); sky.intensity = mix(1.1, 1.25, d);
      glass.emissiveIntensity = d * 1.7; lamp.emissiveIntensity = mix(.25, 3, d); porch.intensity = garage.intensity = d * 26; beam.intensity = d * 60; ground.material.opacity = mix(.42, .5, d);
      // pass 5: the sky warms to a light peach (ink text), then the lights go down in one step to a deep evening blue (white text) and on to night.
      // No in-between brown: every background between two text flips keeps its text at >= 4.5:1 (the old orange-to-green blend passed through mud)
      if (d < .5) bg.lerpColors(DAY, EVE_L, d * 2); else bg.lerpColors(EVE_D, NIGHT, d * 2 - 1);
      const bgHex = '#' + bg.getHexString();
      // shadows are a darker shade of whatever the background is now, so at dusk no daylight-yellow shadow patch is left on the brown ground
      if (bgHex !== shadeHex) { shadeHex = bgHex; ground.material.color.copy(bg).multiplyScalar(.28); contacts.forEach((q) => q.material.color.copy(bg).multiplyScalar(.196)); }
       if (revealed && bgHex !== lastBg) { lastBg = bgHex; renderer.setClearColor(bg, 1); stage.style.backgroundColor = d > 0 ? bgHex : ''; story.style.setProperty('--now', d > 0 ? bgHex : 'var(--sky)'); }
      const nt = d > 0 && contrast(bg, WHITE) > contrast(bg, INK_C); if (revealed && nt !== lastNight) { lastNight = nt; story.classList.toggle('night', nt); }
      const a = 1 - (1 - arrive) ** 3; van.position.set(mix(-34, VAN_X, a), 0, vanZ);
      if (revealed) {   // how tall the van's name letters are on screen (CSS px) and how far their baseline tilts: read by the review screenshots
        camera.updateMatrixWorld(); van.updateMatrixWorld(); const L2W = (a, b) => tmpV.set(a, b, WD / 2).applyMatrix4(van.matrixWorld).project(camera).clone();
        const p0 = L2W(px(98), py(186)), p1 = L2W(px(628), py(186)), p2 = L2W(px(98), py(186) + letterSize * K * .72);
        stage.dataset.letterPx = (Math.hypot((p2.x - p0.x) * W / 2, (p2.y - p0.y) * HH / 2)).toFixed(1);
        stage.dataset.letterDeg = (Math.atan2((p1.y - p0.y) * HH, (p1.x - p0.x) * W) * 180 / Math.PI).toFixed(1);
        const n0 = L2W(px(520), py(349)), n1 = L2W(px(520), py(349) + numSize * K);
        stage.dataset.numPx = (Math.hypot((n1.x - n0.x) * W / 2, (n1.y - n0.y) * HH / 2)).toFixed(1);   // the phone number's font size on screen
      } wheels.forEach((w) => { w.rotation.z = -(van.position.x - VAN_X) / .35; });
    }

    // ---------- Frame budget, decided at load ----------
    // The scene renders hidden (canvas at opacity 0, the flat drawing showing) while a probe measures frame times: 0.7 s warm-up (shader compile), then
    // 1 s of frames. Average over 50 ms: one downgrade (pixel ratio 1, no shadows) and one more probe; still over 50 ms: the static hero stays and the
    // canvas is never shown. So a slow device never sees the 3D scene appear and then vanish mid-scroll. After the reveal the same rule keeps watching
    // (> 50 ms average over ~1 s: downgrade once, then the static hero), which on a device that passed the probe only happens if it later slows down badly.
    // Pass 5, one style per page: on software GL a canvas at 2 % opacity measures fast and the visible one does not (267 ms a frame here), so the
    // reveal is followed by a TRIAL: 1 s of forced frames on the first screen, before any scroll. Over budget: the static hero, for the whole page.
    // So a slow device never switches from 3D to the flat drawing between two story screens (pass 4 did, on the first scroll).
    let level = 0, acc = 0, frames = 0, warmUntil = 0, prevDrawn = false, stalls = [], probing = !forced, probeEnd = 0, revealed = false, trial = false, trialEnd = 0;
    function goStatic(reason) {
      if (stopped) return; stopped = true; probing = false;
      canvas.style.display = 'none';                       // hard cut: the 3D layer is gone before the drawing shows (no cross-fade, no ghost)
      root.classList.remove('s3d', 'probe'); story.classList.remove('night'); stage.style.backgroundColor = ''; story.style.removeProperty('--now');
      state('static:' + reason); stepNow = -1; staticStep();
      try { renderer.dispose(); } catch (e) { /* ignore */ }
    }
    function reveal() {
      probing = false; revealed = true; root.classList.remove('probe'); s = goal; arrive = s > .5 ? 1 : 0; dirty = true; lastBg = ''; lastNight = null;
      root.classList.add('s3d'); story.classList.remove('night'); staticStep();
      state(forced ? 'on:forced' : level ? 'on:reduced' : 'on');
      if (!forced) startTrial(performance.now());
    }
    function startTrial(now) { trial = true; acc = 0; frames = 0; warmUntil = now + 150; trialEnd = now + 1150; }
    // while probing, the canvas is drawn at 2 % opacity over the flat drawing: an invisible (0 %) canvas can skip compositing and would measure too fast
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
    // Far too slow (over 100 ms, e.g. software rendering while scrolling): straight to the static hero, within about a second of the first scroll,
    // so the style never changes between two later screens. Just over budget: one downgrade first.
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
      if (probing) { s = 6 * clamp((performance.now() - warmUntil) / 1000); arrive = 1; }   // hidden dry run through every stage: the probe times the real work
      else s = go(s, goal);
      metalNow = go(metalNow, metalTo, ease * .45);
      if (revealed && arrive < 1) { arrive = Math.min(1, arrive + dt / 1.7); dirty = true; }
      if (Math.abs(fresh.r - freshTo.r) + Math.abs(fresh.g - freshTo.g) + Math.abs(fresh.b - freshTo.b) > .002) { fresh.lerp(freshTo, ease); dirty = true; }
      if (probing || trial) dirty = true;                 // the probe and the trial measure real frames
      const drawn = dirty;
      if (dirty) {
        dirty = false; apply(); renderer.render(scene3, camera);
        const sTxt = s.toFixed(2); if (stage.dataset.s !== sTxt) stage.dataset.s = sTxt;
      }
      budget(dtMs, drawn);
    }
    onPick = (k) => { if (k === 'metal') metalTo = 1; else { metalTo = 0; freshTo.set(ROOFS[k]); } dirty = true; };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); goStatic('context-lost'); });
    addEventListener('scroll', readScroll, { passive: true });
    new ResizeObserver(() => { if (!stopped) { resize(); dirty = true; } }).observe(stage);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; }).observe(stage);
    // Compile every material once up front, including objects that are hidden until later in the story, so no compile stall lands mid-scroll
    function precompile() {
      const hidden = []; scene3.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
      try { renderer.compile(scene3, camera); } catch (e) { /* compile lazily */ }
      hidden.forEach((o) => { o.visible = false; });
    }
    resize(); s = goal;
    const ready = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('800 80px Archivo'), NAME.includes('&') ? document.fonts.load('800 80px Archivo', '&') : 0]) : Promise.resolve();
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { [livery, wrapTex].forEach((t) => { t.repaint(); t.needsUpdate = true; }); dirty = true; });   // a late font repaints the lettering
    const hwGL = () => { if (/(?:^|[?&])scene=hw(?:&|$)/.test(location.search)) return true; try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); const r = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; return !!r && !/swiftshader|llvmpipe|software|basic render|microsoft|mesa offscreen/i.test(r); } catch (_) { return false; } };
    Promise.race([ready, new Promise((r) => setTimeout(r, 300))]).catch(() => {}).then(() => { [livery, wrapTex].forEach((t) => { t.repaint(); t.needsUpdate = true; }); measure(); apply(); precompile(); if (forced || hwGL()) reveal(); else { state('probing'); startProbe(performance.now()); } requestAnimationFrame(tick); });
  }
})();
