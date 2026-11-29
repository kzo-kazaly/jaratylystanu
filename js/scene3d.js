/* 3D модельдер: three.js (js/three-bc138621.js) арқылы кодпен салынған. Сурет қажет емес. */
(function () {
  const T = window.THREE;
  const live = [];
  const hasGL = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } })();

  /* ---------- көмекшілер ---------- */
  /* шынайылық: бетке ұсақ кедір-бұдыр мен түс ауытқуы (процедуралық) */
  const DET = {};
  function detail() { if (DET.bump) return DET;
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N);
    const rnd = new Float32Array(64 * 64).map(() => Math.random());
    const v = (i, j, f) => { const a = i / N * f, b = j / N * f, ai = Math.floor(a), bi = Math.floor(b), fx = a - ai, fy = b - bi, g = (p, q) => rnd[((p % f) * 64 + (q % f)) % 4096];
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (g(ai, bi) * (1 - sx) + g(ai + 1, bi) * sx) * (1 - sy) + (g(ai, bi + 1) * (1 - sx) + g(ai + 1, bi + 1) * sx) * sy; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const n = v(i, j, 4) * .5 + v(i, j, 8) * .25 + v(i, j, 16) * .15 + v(i, j, 32) * .1; const c = 215 + n * 40 | 0, k = (j * N + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = c; im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0);
    const mk = srgb => { const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (srgb) t.colorSpace = T.SRGBColorSpace; t.userData.shared = true; return t; };
    DET.bump = mk(false); DET.col = mk(true); DET.rough = mk(false); return DET; }
  const M = (c, o = {}) => { const r = o.r ?? .55, glassy = o.op != null && o.op < .9;
    const m = new T.MeshPhysicalMaterial({ color: c, roughness: r, metalness: o.m ?? 0, transparent: o.op != null, opacity: o.op ?? 1, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, flatShading: !!o.f, side: o.ds ? T.DoubleSide : T.FrontSide, depthWrite: o.op != null && o.op < .6 ? false : true,
      clearcoat: glassy || r < .3 ? 1 : o.m ? .4 : .12, clearcoatRoughness: glassy ? .05 : .25, ior: glassy ? 1.4 : 1.5, specularIntensity: glassy ? 1 : .6,
      sheen: !glassy && !o.m && r >= .6 ? .35 : 0, sheenRoughness: .7, sheenColor: new T.Color(0xffffff) });
    if (!glassy && !o.e && !o.m) { const D = detail(); m.map = D.col; m.bumpMap = D.bump; m.bumpScale = o.f ? 1.2 : .7; m.roughnessMap = D.rough; }
    return m; };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
  const grp = (...a) => { const g = new T.Group(); a.forEach(x => x && g.add(x)); return g; };
  const at = (o, x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => { o.position.set(x, y, z); o.scale.multiplyScalar(s); o.rotation.set(rx, ry, rz); return o; };
  const sph = (r, c, o, seg = 24) => (seg = Math.max(seg, 40), 0) ||  mesh(new T.SphereGeometry(r, seg, Math.max(8, seg * .7 | 0)), M(c, o));
  const ico = (r, c, o, d = 1) => mesh(new T.IcosahedronGeometry(r, d), M(c, Object.assign({ f: true }, o)));
  const box = (w, h, d, c, o) => mesh(new T.BoxGeometry(w, h, d), M(c, o));
  const cyl = (rt, rb, h, c, o, s = 20) => mesh(new T.CylinderGeometry(rt, rb, h, Math.max(s, 36)), M(c, o));
  const cone = (r, h, c, o, s = 20) => mesh(new T.ConeGeometry(r, h, Math.max(s, 36)), M(c, o));
  const cap = (r, l, c, o) => mesh(new T.CapsuleGeometry(r, l, 10, 28), M(c, o));
  const tor = (r, t, c, o, arc = Math.PI * 2) => mesh(new T.TorusGeometry(r, t, 20, 72, arc), M(c, o));
  const sc = (o, x, y, z) => { o.scale.set(x, y, z); return o; };
  const lathe = (pts, c, o) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 64), M(c, o));
  const tube = (pts, r, c, o) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 80, r, 16), M(c, o));
  const disk = (r, c, o) => { const m = mesh(new T.CircleGeometry(r, 64), M(c, o)); m.rotation.x = -Math.PI / 2; return m; };
  function stripes(cols) { const cv = document.createElement('canvas'); cv.width = 8; cv.height = 128; const x = cv.getContext('2d'); const h = 128 / cols.length; cols.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * h, 8, h + 1); }); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; }
  const P = {
    leaf: 0x4f9a58, leafD: 0x2f6b3b, leafL: 0x8cc56c, brown: 0x7a4a2a, soil: 0x8a5a35, sand: 0xe8c98a, water: 0x5fb6e0, sky: 0x9ed6cf,
    red: 0xe2574c, pink: 0xef8f86, yellow: 0xf6d04d, orange: 0xe58a2e, white: 0xffffff, ink: 0x232220, blue: 0x4d8fd1, purple: 0x8d6bc7, grey: 0x9aa3a6, bone: 0xf3ead2
  };

  /* ---------- шағын модельдер ---------- */
  const K = {};
  K.flower = (c = P.pink, h = 1) => { const g = grp(cyl(.03, .04, h, P.leafD)); g.children[0].position.y = h / 2;
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.add(at(sc(sph(.13, c), 1, .35, .7), Math.cos(a) * .14, h, Math.sin(a) * .14, 1, -a)); }
    g.add(sph(.08, P.yellow, {}, 12)).position.y = h; g.add(at(sc(sph(.16, P.leaf), 1, .2, .45), .14, h * .45, 0, 1, 0, 0, .5)); return g; };
  K.tree = (c = P.leaf, s = 1) => { const g = grp(at(cyl(.12, .18, 1.2, P.brown), 0, .6, 0));
    [[0, 1.6, 0, .7], [-.4, 1.35, .1, .5], [.42, 1.4, -.1, .5], [0, 1.95, .15, .45]].forEach(p => g.add(at(ico(p[3], c), p[0], p[1], p[2]))); g.scale.setScalar(s); return g; };
  K.pine = (s = 1) => { const g = grp(at(cyl(.07, .1, .4, P.brown), 0, .2, 0)); [[.6, .7, .7], [.48, .6, 1.05], [.34, .5, 1.38]].forEach(p => g.add(at(cone(p[0], p[1], P.leafD, { f: true }, 7), 0, p[2], 0))); g.scale.setScalar(s); return g; };
  K.cactus = (s = 1) => { const g = grp(at(cap(.2, .9, P.leaf), 0, .65, 0), at(cap(.11, .35, P.leaf), -.32, .75, 0), at(cap(.11, .4, P.leaf), .32, .95, 0),
    at(cyl(.05, .05, .2, P.leaf), -.2, .55, 0, 1, 0, 0, Math.PI / 2), at(cyl(.05, .05, .2, P.leaf), .2, .75, 0, 1, 0, 0, Math.PI / 2), at(sph(.09, P.pink), 0, 1.3, 0));
    for (let i = 0; i < 14; i++) { const a = i * 2.4, y = .35 + (i % 7) * .14; g.add(at(cone(.012, .1, 0xf3ead2, {}, 4), Math.cos(a) * .21, y, Math.sin(a) * .21, 1, 0, 0, -Math.PI / 2 * Math.sign(Math.cos(a) || 1))); }
    g.scale.setScalar(s); return g; };
  K.grass = (c = P.leaf) => { const g = grp(); for (let i = 0; i < 5; i++) g.add(at(cone(.04, .35 + Math.random() * .2, c, {}, 4), (i - 2) * .06, .18, (Math.random() - .5) * .1, 1, 0, 0, (i - 2) * .15)); return g; };
  K.butterfly = (c = P.purple) => { const g = grp(cap(.04, .3, P.ink)); g.children[0].rotation.x = Math.PI / 2;
    const w = (x, z, s) => { const p = grp(at(sc(sph(.25, c), 1, .05, .8), x * .22, 0, z)); p.userData.side = x; return at(p, 0, 0, 0, s); };
    const L = grp(w(-1, -.08, 1), w(-1, .16, .7)), R = grp(w(1, -.08, 1), w(1, .16, .7)); g.add(L, R); g.userData.wings = [L, R]; return g; };
  K.flap = (b, t, sp = 9) => { const [L, R] = b.userData.wings; const a = Math.sin(t * sp) * .7; L.rotation.z = a; R.rotation.z = -a; };
  K.fish = (c = P.orange) => grp(sc(sph(.35, c), 1.6, 1, .55), at(sc(cone(.28, .4, c, {}, 4), 1, 1, .3), -.65, 0, 0, 1, 0, 0, Math.PI / 2), at(sph(.06, P.white), .38, .1, .14), at(sph(.035, P.ink), .41, .1, .17), at(sc(cone(.12, .25, c, {}, 4), 1, 1, .3), 0, .32, 0));
  K.frog = () => grp(sc(sph(.4, P.leafL), 1.2, .75, 1), at(sph(.13, P.leafL), -.15, .28, .25), at(sph(.13, P.leafL), .15, .28, .25), at(sph(.06, P.ink), -.15, .33, .35), at(sph(.06, P.ink), .15, .33, .35),
    at(sc(sph(.18, P.leaf), 1.6, .5, .8), -.38, -.18, -.15), at(sc(sph(.18, P.leaf), 1.6, .5, .8), .38, -.18, -.15));
  K.bird = (c = P.blue) => grp(sc(sph(.32, c), 1.2, .9, .9), at(sph(.2, c), .35, .25, 0), at(cone(.06, .18, P.orange), .58, .25, 0, 1, 0, 0, -Math.PI / 2), at(sph(.035, P.ink), .45, .32, .1),
    at(sc(sph(.25, 0x2f5f9a), 1.2, .2, .7), -.05, .1, .28, 1, 0, .3), at(sc(sph(.25, 0x2f5f9a), 1.2, .2, .7), -.05, .1, -.28, 1, 0, -.3), at(sc(cone(.15, .3, c, {}, 4), 1, 1, .3), -.42, .05, 0, 1, 0, 0, Math.PI / 2));
  K.mammal = (c = 0xb07a4a) => { const g = grp(at(cap(.25, .5, c), 0, .45, 0, 1, 0, 0, Math.PI / 2), at(sph(.22, c), .45, .6, 0), at(cone(.07, .12, c), .42, .82, .1), at(cone(.07, .12, c), .42, .82, -.1),
    at(sph(.03, P.ink), .62, .65, .08), at(sph(.03, P.ink), .62, .65, -.08), at(sph(.04, P.ink), .66, .58, 0), at(cyl(.02, .04, .5, c), -.45, .55, 0, 1, 0, 0, 1.1));
    [[-.25, .12], [-.25, -.12], [.25, .12], [.25, -.12]].forEach(p => g.add(at(cyl(.06, .06, .35, c), p[0], .17, p[1]))); return g; };
  K.lizard = (c = 0x8fae4a) => { const g = grp(at(cap(.12, .55, c), 0, .14, 0, 1, 0, 0, Math.PI / 2), at(sc(sph(.13, c), 1.4, .8, 1), .42, .16, 0), at(cone(.08, .7, c), -.62, .1, 0, 1, 0, 0, Math.PI / 2));
    [[-.2, .14], [-.2, -.14], [.2, .14], [.2, -.14]].forEach(p => g.add(at(cyl(.03, .03, .2, c), p[0], .05, p[1], 1, 0, Math.sign(p[1]) * 1))); return g; };
  K.earth = (r = 1) => { const g = grp(sph(r, 0x3a8fd6, { r: .4 }, 40)); const pts = [[.3, .5, .8], [-.6, .3, .7], [.8, -.2, .5], [-.3, -.6, .7], [.1, .2, -1], [-.7, .5, -.5], [.6, .6, -.4], [0, -.9, -.3], [.9, .3, -.2]];
    pts.forEach(p => { const v = new T.Vector3(...p).normalize().multiplyScalar(r * .82); g.add(at(ico(r * .32, 0x5fb548, {}, 1), v.x, v.y, v.z)); });
    g.add(at(sc(sph(r * .35, P.white), 1.4, .3, 1.4), 0, r * .9, 0)); g.add(at(sc(sph(r * .35, P.white), 1.4, .3, 1.4), 0, -r * .9, 0)); return g; };
  K.drop = (c = P.water, s = 1) => { const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * .68; pts.push([Math.max(.0001, Math.sin(a) * .5), -Math.cos(a) * .5]); } pts.push([0, .78]); const m = lathe(pts, c, { op: .85, r: .08, m: .1 }); const g = grp(m); g.scale.setScalar(s); return g; };
  K.planet = (r, c, ring) => { const g = grp(Array.isArray(c) ? mesh(new T.SphereGeometry(r, 40, 28), new T.MeshStandardMaterial({ map: stripes(c), roughness: .6 })) : sph(r, c, { r: .6 }, 36));
    if (ring) g.add(at(mesh(new T.RingGeometry(r * 1.35, r * 2.1, 64), M(ring, { op: .75, ds: true })), 0, 0, 0, 1, 0, -Math.PI / 2 + .35)); return g; };
  K.magnet = () => grp(at(tor(.5, .16, P.red, {}, Math.PI), 0, .2, 0), at(box(.32, .5, .32, P.red), -.5, -.05, 0), at(box(.32, .5, .32, P.blue), .5, -.05, 0), at(box(.33, .14, .33, 0xdddddd, { m: .6 }), -.5, -.36, 0), at(box(.33, .14, .33, 0xdddddd, { m: .6 }), .5, -.36, 0));
  K.flask = () => grp(lathe([[0, 0], [.45, .02], [.5, .15], [.48, .35], [.15, .75], [.13, 1.2], [.16, 1.25]], 0xdff3ff, { op: .35, r: .05 }), lathe([[0, .02], [.44, .04], [.47, .15], [.45, .3], [.26, .52], [0, .52]], 0x3fb37f, { op: .8 }));
  K.sprout = () => grp(lathe([[0, 0], [.3, 0], [.38, .45], [.42, .5], [0, .5]], 0xc8673a), at(cyl(.36, .36, .04, P.soil), 0, .48, 0), at(cyl(.03, .03, .45, P.leafD), 0, .7, 0),
    at(sc(sph(.18, P.leaf), 1.3, .25, .7), -.16, .92, 0, 1, 0, 0, .4), at(sc(sph(.2, P.leafL), 1.3, .25, .7), .18, .98, 0, 1, 0, 0, -.4));
  K.molecule = () => grp(sph(.18, P.red), at(sph(.18, P.red), .3, 0, 0), at(sph(.1, P.white), -.18, .14, 0));
  K.bookStack = () => grp(at(box(.9, .14, .65, P.red), 0, .07, 0), at(box(.85, .14, .6, P.blue), .05, .21, 0, 1, .2), at(box(.8, .14, .62, P.yellow), -.03, .35, 0, 1, -.15), at(box(.82, .12, .58, P.white), 0, .07, .02));
  K.stump = () => grp(at(cyl(.22, .26, .3, P.brown), 0, .15, 0), at(cyl(.21, .21, .01, 0xd8b27a), 0, .31, 0));
  K.cloud = (s = 1) => { const g = grp(sph(.4, P.white), at(sph(.3, P.white), .4, -.05, 0), at(sph(.3, P.white), -.4, -.08, 0), at(sph(.32, P.white), .15, .2, .1)); g.scale.setScalar(s); return g; };
  K.sun = (r = 1) => { const g = grp(sph(r, 0xffc23a, { e: 0xff9a1a, ei: .9 }, 40)); g.add(sph(r * 1.25, 0xffd56a, { op: .18, e: 0xffb03a }, 32)); return g; };
  K.ring = (r, c = 0xffffff, op = .35) => { const m = mesh(new T.TorusGeometry(r, .008, 6, 120), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op })); m.rotation.x = Math.PI / 2; return m; };
  K.ground = (r = 3, c = 0xeadfb8) => at(cyl(r, r * 1.02, .2, c), 0, -.1, 0);
  K.thermo = () => grp(at(cyl(.09, .09, 1.9, 0xe9f6ff, { op: .35 }), 0, 1.15, 0), at(sph(.2, P.red), 0, .12, 0));

  /* ---------- әр тақырыптың модельдері ----------
     Әр функция: ({tag}) => { root, parts:[{k,n,g?,t?,p?}], update?(t), sel?(k), dist? } */
  const B = {};
  B.l1 = ({ tag }) => { const r = grp(K.ground(2.6));
    const mic = grp(at(box(.9, .12, .7, P.ink), 0, .06, 0), at(box(.16, 1.3, .2, P.ink), -.25, .75, 0), at(box(.5, .06, .45, 0x555555), .05, .55, 0), at(cyl(.11, .13, .75, 0xdddddd, { m: .5 }), .1, 1.2, 0, 1, 0, 0, -.35), at(cyl(.07, .07, .2, P.ink), .22, 1.58, 0, 1, 0, 0, -.35));
    const lupa = grp(at(tor(.28, .05, P.orange), 0, 0, 0), at(cyl(.24, .24, .02, 0xcfeaff, { op: .5 }), 0, 0, 0, 1, 0, Math.PI / 2), at(cyl(.05, .06, .55, P.brown), 0, -.55, 0)); at(lupa, 1.1, .75, .4, 1, -.4, 0, .2);
    const fl = at(K.flask(), -1.2, 0, .3, .9); const bk = at(K.bookStack(), .2, 0, 1.2, .9, .3); const th = at(K.thermo(), -.4, 0, -1.1, .7);
    r.add(tag('mic', at(mic, .1, 0, -.2)), tag('lupa', lupa), tag('flask', fl), tag('books', bk), tag('thermo', th));
    return { root: r, parts: [{ k: 'lupa', n: 'Лупа — бақылау', g: 'Бақылау' }, { k: 'flask', n: 'Колба — тәжірибе', g: 'Тәжірибе' }, { k: 'books', n: 'Кітаптар', g: 'Ақпарат көздері' }, { k: 'mic', n: 'Микроскоп', t: 'Тәжірибе жүргізу үшін құрал-жабдықтар керек: микроскоп, термометр, лупа.', p: 9 }, { k: 'thermo', n: 'Термометр', t: 'Бақылау немесе тәжірибе жүргізу үшін арнайы құрал-жабдықтар қажет.', p: 7 }],
      update: t => { lupa.rotation.y = -.4 + Math.sin(t) * .3; } }; };
  B.l2 = ({ tag }) => { const r = grp(); const isl = (x, z, c) => at(cyl(1, 1.1, .3, c, { f: true }, 9), x, -.15, z);
    const fld = grp(isl(0, 0, 0xb9dc7e)); [[-.4, .3], [.1, -.3], [.4, .4], [-.2, -.5], [.5, -.1]].forEach((p, i) => fld.add(at(K.flower([P.red, P.yellow, P.pink][i % 3], .5), p[0], 0, p[1]))); fld.add(at(K.sun(.25), .5, 1.3, 0));
    const frs = grp(isl(0, 0, 0x7bb36a)); [[-.4, .2, 1], [.3, -.3, .8], [.35, .4, .9], [-.3, -.45, .7]].forEach(p => frs.add(at(K.pine(p[2]), p[0], 0, p[1])));
    const wet = grp(isl(0, 0, 0xcfe8c9), at(cyl(.75, .75, .32, P.water, { op: .85 }), 0, -.13, 0)); [[-.2, .1], [.3, -.2]].forEach(p => wet.add(at(sc(sph(.2, P.leaf), 1, .1, 1), p[0], .05, p[1]))); wet.add(at(K.flower(P.pink, .15), -.2, .03, .1, .6)); wet.add(at(K.grass(P.leafD), .75, 0, .45, 1.6));
    const dry = grp(isl(0, 0, P.sand), at(K.cactus(.7), 0, 0, 0)); dry.add(at(sc(sph(.6, 0xe3bd7a), 1.3, .3, 1), .3, 0, .4));
    r.add(tag('field', at(fld, -1.2, 0, -1.1)), tag('forest', at(frs, 1.2, 0, -1.1)), tag('wet', at(wet, -1.2, 0, 1.1)), tag('dry', at(dry, 1.2, 0, 1.1)));
    return { root: r, dist: 7, parts: [{ k: 'field', n: 'Дала — жарық сүйгіш', g: 'Жарық сүйгіш өсімдіктер' }, { k: 'forest', n: 'Орман — көлеңке сүйгіш', g: 'Көлеңке сүйгіш өсімдіктер' }, { k: 'wet', n: 'Су маңы — ылғал сүйгіш', g: 'Ылғал сүйгіш өсімдіктер' }, { k: 'dry', n: 'Шөл — құрғақшылыққа төзімді', g: 'Құрғақшылыққа төзімді өсімдіктер' }, { k: 'all', n: 'Тіршілік ортасы', g: 'Тіршілік ортасы' }] }; };
  B.l3 = ({ tag }) => { const r = grp(); const gr = at(cyl(2, 2, .2, 0xb9dc7e), 0, -.1, 0); r.add(gr);
    const trunk = grp(at(cyl(.15, .25, 1.6, P.brown), 0, .8, 0), at(cyl(.06, .09, .8, P.brown), -.35, 1.6, 0, 1, 0, 0, .7), at(cyl(.06, .09, .8, P.brown), .38, 1.7, 0, 1, 0, 0, -.7)); r.add(trunk);
    const crown = grp(); [[0, 2.1, 0, .8], [-.6, 1.8, .1, .55], [.6, 1.9, -.1, .55], [0, 2.6, .1, .5]].forEach(p => crown.add(at(ico(p[3], P.leaf), p[0], p[1], p[2]))); r.add(crown);
    const blossom = grp(); for (let i = 0; i < 40; i++) { const a = i * 2.39, h = 1.6 + (i % 10) * .12; blossom.add(at(sph(.06, i % 3 ? P.white : P.pink, {}, 8), Math.cos(a) * .8, h, Math.sin(a) * .8)); } r.add(blossom);
    const fruit = grp(); for (let i = 0; i < 10; i++) { const a = i * 1.9; fruit.add(at(sph(.1, P.red), Math.cos(a) * .85, 1.7 + (i % 4) * .2, Math.sin(a) * .85)); } r.add(fruit);
    const fall = grp(); for (let i = 0; i < 18; i++) fall.add(at(sc(sph(.07, i % 2 ? P.orange : P.yellow, {}, 6), 1, .2, 1), (Math.random() - .5) * 2.2, Math.random() * 2, (Math.random() - .5) * 2.2)); r.add(fall);
    const snow = grp(at(cyl(2, 2, .05, P.white), 0, .03, 0)); for (let i = 0; i < 50; i++) snow.add(at(sph(.03, P.white, {}, 6), (Math.random() - .5) * 4, Math.random() * 3, (Math.random() - .5) * 4)); r.add(snow);
    const buds = grp(); for (let i = 0; i < 8; i++) buds.add(at(sc(sph(.06, 0xa0522d), 1, 1.5, 1), (Math.random() - .5) * 1.2, 1.7 + Math.random() * .8, (Math.random() - .5) * .6)); r.add(buds);
    const S = { spring: [0x9fd27a, 1, 0, 0, 0, 0, 0xb9dc7e], summer: [P.leafD, 0, 1, 0, 0, 0, 0x6fb85a], autumn: [P.orange, 0, 0, 1, 0, 0, 0xd9b45a], winter: [null, 0, 0, 0, 1, 1, 0xffffff] };
    let cur = 'spring', auto = 0;
    const apply = k => { cur = k; const s = S[k]; crown.visible = !!s[0]; if (s[0]) crown.children.forEach(m => m.material.color.setHex(s[0])); blossom.visible = !!s[1]; fruit.visible = !!s[2]; fall.visible = !!s[3]; snow.visible = !!s[4]; buds.visible = !!s[5]; gr.material.color.setHex(s[6]); };
    apply('spring');
    r.add(tag('spring', grp()), tag('summer', grp()), tag('autumn', grp()), tag('winter', grp()));
    tag('bud', buds);
    return { root: r, dist: 7.5, noDim: true, parts: [{ k: 'spring', n: '🌸 Көктем', t: 'Көктемде Күннің жылынуына байланысты табиғат жанданады. Ағаштардың діңі мен сабақтарына шырын тарала бастайды. Жеміс ағаштары бүршік атып гүлдейді.', p: 16 }, { k: 'summer', n: '☀️ Жаз', t: 'Жаз — ең ыстық мезгіл. Шөптесін өсімдіктер гүлдейді. Бау-бақшаларда жемістер мен көкөністер пісіп жетіледі.', p: 17 }, { k: 'autumn', n: '🍂 Күз', t: 'Күзде жарық пен жылудың азаюынан өсімдіктердің өсуі баяулайды. Жапырақтар түсін өзгертіп, жерге түсе бастайды.', p: 15 }, { k: 'winter', n: '❄️ Қыс', t: 'Қыста өсімдіктер тыныштық күйге көшеді. Бүршіктің ішінде жапырақ пен гүл жасырынған.', p: 15 }],
      sel: k => { auto = -1; if (S[k]) apply(k); }, unsel: () => { auto = 0; },
      update: (t, dt) => { if (auto >= 0) { auto += dt; if (auto > 3.5) { auto = 0; const ks = Object.keys(S); apply(ks[(ks.indexOf(cur) + 1) % 4]); } } fall.children.forEach((m, i) => { m.position.y -= dt * .4; if (m.position.y < 0) m.position.y = 2.2; }); snow.children.forEach((m, i) => { if (i) { m.position.y -= dt * .3; if (m.position.y < 0) m.position.y = 3; } }); } }; };
  B.l4 = ({ tag }) => { const r = grp();
    r.add(at(box(2.6, 1.3, 1.6, 0x8a5a35, { op: .45 }), 0, -.65, 0)); r.add(at(box(2.62, .06, 1.62, 0x6fb85a), 0, 0, 0));
    const root = grp(); [[0, -.3, 0, -1, 0], [-.4, -.5, 0, -1.1, .5], [.4, -.5, 0, -1, -.5], [-.2, -.8, .2, -1.2, .3], [.25, -.85, -.2, -1.15, -.3]].forEach(p => root.add(tube([[0, 0, 0], [p[0] * .5, p[1] * .5, p[2]], [p[0], p[1], p[2]], [p[0] * 1.3 + p[4] * .2, p[3], p[2] * 1.2]], .035, 0xe8d3a3)));
    const stem = at(cyl(.06, .08, 1.8, P.leafD), 0, .9, 0);
    const leaves = grp(); [[.3, .6, .4], [-.32, .9, -.4], [.3, 1.25, .3], [-.28, 1.5, -.3]].forEach(p => leaves.add(at(sc(sph(.28, P.leaf), 1.4, .15, .65), p[0], p[1], 0, 1, 0, 0, p[2])));
    const fl = at(K.flower(P.pink, .01), 0, 1.8, 0, 1.4); const fr = at(grp(sph(.2, P.red), at(cyl(.015, .015, .12, P.brown), 0, .22, 0), at(sc(sph(.07, P.leaf), 1.5, .3, .7), .07, .26, 0)), .55, 1.05, 0);
    const seeds = grp(); [[-1.6, .05, .5], [-1.4, .05, .7], [-1.7, .05, .8]].forEach(p => seeds.add(at(sc(sph(.09, 0xc9a86b), 1.5, 1, 1), ...p)));
    r.add(tag('root', root), tag('stem', stem), tag('leaf', leaves), tag('flower', fl), tag('fruit', fr), tag('seed', seeds));
    return { root: r, parts: [{ k: 'root', n: 'Тамыр', g: 'Тамыр' }, { k: 'stem', n: 'Сабақ', g: 'Сабақ' }, { k: 'leaf', n: 'Жапырақ', g: 'Жапырақ' }, { k: 'flower', n: 'Гүл', g: 'Гүл' }, { k: 'fruit', n: 'Жеміс', t: 'Гүлдің орнында жеміс және тұқым түзіледі.', p: 19 }, { k: 'seed', n: 'Тұқым', g: 'Тұқым' }], update: t => { fl.rotation.y = t * .5; } }; };
  B.l5 = ({ tag }) => { const r = grp(at(box(4, .8, 1.8, P.sand, { op: .5 }), 0, -.4, 0), at(box(4.02, .05, 1.82, 0xe3bd7a), 0, 0, 0));
    const cac = at(K.cactus(1.2), -1.2, 0, 0); const rt = grp(); [[0, -.3], [-.2, -.6], [.15, -.7]].forEach((p, i) => rt.add(tube([[-1.2, 0, 0], [-1.2 + p[0], p[1] * .5, .1], [-1.2 + p[0] * 1.5, -.75, 0]], .03, 0xe8d3a3)));
    const sax = grp(); for (let i = 0; i < 9; i++) { const a = i * .7; sax.add(at(cyl(.02, .04, .8, P.brown), Math.cos(a) * .2, .45, Math.sin(a) * .2, 1, a, 0, .5)); } sax.add(at(ico(.35, 0xa7b56a, { op: .7 }), 0, .9, 0)); at(sax, .3, 0, -.5);
    const broad = grp(at(cyl(.05, .06, 1.2, P.leafD), 0, .6, 0)); [[.4, .8], [-.4, 1], [.35, 1.25]].forEach(p => broad.add(at(sc(sph(.45, P.leaf), 1.3, .06, .9), p[0], p[1], 0, 1, 0, 0, p[0] > 0 ? -.3 : .3))); at(broad, 1.4, 0, .2);
    r.add(tag('cactus', cac), tag('root', rt), tag('sax', sax), tag('broad', broad));
    return { root: r, parts: [{ k: 'cactus', n: 'Кактус — тікен', g: 'Тікен' }, { k: 'cactus', n: 'Суккулент', g: 'Суккулент' }, { k: 'root', n: 'Ұзын тамыр', t: 'Құрғақшылыққа төзімді өсімдіктердің тамыры ұзын болады. Олар жердің терең қабатынан су сіңіреді.', p: 23 }, { k: 'sax', n: 'Сексеуіл', g: 'Сексеуіл' }, { k: 'broad', n: 'Жалпақ жапырақ', t: 'Ауа ылғалдылығы жоғары жерлерде өсетін өсімдіктердің жапырағы жалпақ және жұқа болады.', p: 24 }] }; };
  B.l6 = ({ tag }) => { const r = grp(K.ground(2.8, 0xb9dc7e));
    const tr = at(K.tree(P.leaf, .9), -1.2, 0, -.6); const st = grp(at(K.stump(), .2, 0, -1.2), at(K.stump(), .8, 0, -.8));
    const nur = grp(at(box(1.4, .15, .7, P.soil), 0, .08, 0)); for (let i = 0; i < 6; i++) nur.add(at(K.sprout().children[2].clone(), -.5 + (i % 3) * .5, .3, i < 3 ? -.15 : .15)); for (let i = 0; i < 6; i++) nur.add(at(sc(sph(.1, P.leafL), 1.3, .3, .7), -.5 + (i % 3) * .5, .5, i < 3 ? -.15 : .15)); at(nur, 1, 0, .9);
    const bag = grp(at(box(.5, .65, .3, 0xf2f2e8), 0, .33, 0), at(box(.51, .2, .31, P.leaf), 0, .4, 0)); at(bag, -.9, 0, 1.1, 1, .4);
    const rb = grp(at(box(.55, .08, .75, 0xc0302a), 0, .04, 0), at(box(.5, .07, .7, P.white), .02, .04, 0)); at(rb, -.2, 0, .2, 1, .3);
    r.add(tag('tree', tr), tag('stump', st), tag('nursery', nur), tag('fert', bag), tag('red', rb));
    return { root: r, parts: [{ k: 'red', n: '«Қызыл кітап»', g: '«Қызыл кітап»' }, { k: 'nursery', n: 'Тәлімбақ', g: 'Тәлімбақ' }, { k: 'fert', n: 'Тыңайтқыш', g: 'Тыңайтқыш' }, { k: 'stump', n: 'Кесілген ағаш', t: 'Ормандар мүлдем жойылып кетпеу үшін кесілген ағаштардың орнына жас шыбықтар отырғызады.', p: 27 }, { k: 'tree', n: 'Ботаникалық бақ', g: 'Ботаникалық бақ' }] }; };
  B.l7 = ({ tag }) => { const r = grp(); const ped = (x, z, c) => at(cyl(.55, .6, .2, c), x, -.1, z);
    const items = [['ins', K.butterfly(P.orange), 0xf6e3a8, .9], ['fish', K.fish(), 0xa8d8f0, .4], ['amph', K.frog(), 0xc9e8b0, .3], ['rept', K.lizard(), 0xeed9a8, .1], ['bird', K.bird(), 0xc8dcf6, .35], ['mam', K.mammal(), 0xf0d0b8, 0]];
    items.forEach(([k, o, c, y], i) => { const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 1.8, z = Math.sin(a) * 1.8; const g = grp(ped(0, 0, c), at(o, 0, y, 0, .9, -a + Math.PI / 2)); at(g, x, 0, z); r.add(tag(k, g)); });
    const bf = items[0][1];
    return { root: r, dist: 7, parts: [{ k: 'ins', n: 'Жәндіктер', g: 'Жәндіктер' }, { k: 'fish', n: 'Балықтар', g: 'Балықтар' }, { k: 'amph', n: 'Қосмекенділер', g: 'Қосмекенділер' }, { k: 'rept', n: 'Бауырымен жорғалаушылар', g: 'Бауырымен жорғалаушылар' }, { k: 'bird', n: 'Құстар', g: 'Құстар' }, { k: 'mam', n: 'Сүтқоректілер', g: 'Сүтқоректілер' }], update: t => K.flap(bf, t) }; };
  B.l8 = ({ tag }) => { const r = grp(at(cyl(1.4, 1.4, .2, P.sand), -1.1, -.1, 0), at(cyl(1.2, 1.2, .2, 0xeef6fb), 1.4, -.1, 0));
    const c = 0xc9a06b; const camel = grp(at(sc(sph(.5, c), 1.5, .8, .8), 0, 1, 0), at(sph(.28, c), -.2, 1.45, 0), at(sph(.26, c), .3, 1.42, 0), at(cyl(.1, .13, .7, c), .8, 1.3, 0, 1, 0, 0, -.6), at(sc(sph(.17, c), 1.5, 1, 1), 1.1, 1.62, 0));
    [[-.4, .2], [-.4, -.2], [.4, .2], [.4, -.2]].forEach(p => camel.add(at(cyl(.07, .06, .8, c), p[0], .4, p[1])));
    const hump = grp(at(sph(.28, c), -.2, 1.45, 0), at(sph(.26, c), .3, 1.42, 0)); camel.add(hump); at(camel, -1.2, 0, 0, .9);
    const pen = grp(at(cap(.3, .45, P.ink), 0, .55, 0), at(sc(sph(.26, P.white), .9, 1.3, .6), 0, .5, .15), at(sph(.24, P.ink), 0, 1.05, 0), at(cone(.06, .18, P.orange), 0, 1.02, .26, 1, 0, Math.PI / 2), at(sph(.03, P.white), -.09, 1.12, .19), at(sph(.03, P.white), .09, 1.12, .19), at(sc(sph(.1, P.orange), 1.2, .3, 1.6), -.12, .03, .1), at(sc(sph(.1, P.orange), 1.2, .3, 1.6), .12, .03, .1));
    const fat = at(cap(.34, .45, 0xffd28a, { op: .25 }), 0, .55, 0); pen.add(fat); at(pen, 1.4, 0, 0);
    const hop = grp(at(cap(.08, .45, 0x7cc04a), 0, .12, 0, 1, 0, 0, Math.PI / 2), at(sph(.09, 0x7cc04a), .32, .14, 0), at(cyl(.015, .015, .35, 0x5a9a2a), -.05, .15, .1, 1, 0, .8), at(cyl(.015, .015, .35, 0x5a9a2a), -.05, .15, -.1, 1, 0, -.8)); const gr = grp(); for (let i = 0; i < 8; i++) gr.add(at(K.grass(0x6cb84a), (i % 4) * .2 - .3, 0, (i / 4 | 0) * .25)); const hopG = grp(gr, at(hop, 0, .3, .1)); at(hopG, 0, 0, 1.6);
    r.add(tag('camel', camel), tag('hump', hump), tag('pen', pen), tag('fat', fat), tag('hop', hopG));
    return { root: r, dist: 7, parts: [{ k: 'hump', n: 'Түйенің өркеші', g: 'Өркеш' }, { k: 'camel', n: 'Түйе шөлде', t: 'Түйенің күйіп тұрған құмның ыстығын өткізбейтін қалың мүйізденген табаны болады. Асқазанында су, өркешінде май қоры жиналады.', p: 41 }, { k: 'fat', n: 'Пингвиннің май қабаты', g: 'Теріасты май қабаты' }, { k: 'hop', n: 'Жасыл шегіртке — рең', g: 'Рең' }] }; };
  B.l9 = ({ tag }) => { const r = grp(at(cyl(1.3, 1.3, .2, 0x9ccf6e), -1.2, -.1, 0), at(cyl(1.4, 1.4, .2, P.water, { op: .8 }), 1.3, -.1, 0));
    const nest = grp(at(tor(.45, .15, 0x9a6a3a, { f: true }), 0, .15, 0, 1, 0, Math.PI / 2), at(cyl(.42, .3, .12, 0x8a5a2a), 0, .06, 0)); [[-.12, 0], [.12, .08], [0, -.14]].forEach(p => nest.add(at(sc(sph(.13, 0xf3ead2), 1, 1.3, 1), p[0], .2, p[1])));
    const chick = grp(sph(.18, P.yellow), at(sph(.12, P.yellow), .12, .16, 0), at(cone(.04, .08, P.orange), .25, .16, 0, 1, 0, 0, -Math.PI / 2), at(sph(.02, P.ink), .2, .2, .07)); at(chick, .2, .35, .05); nest.add(chick); at(nest, -1.2, 0, 0);
    const roe = grp(); for (let i = 0; i < 30; i++) roe.add(at(sph(.06, 0xffb07a, { op: .85 }, 10), 1 + (Math.random() - .5) * .6, .08 + Math.random() * .12, -.6 + (Math.random() - .5) * .5));
    const tad = grp(); for (let i = 0; i < 3; i++) tad.add(at(grp(sph(.1, 0x3a4a2a), at(sc(cone(.07, .3, 0x3a4a2a, {}, 6), 1, 1, .3), -.2, 0, 0, 1, 0, 0, Math.PI / 2)), 1.6 + i * .25, .1, .4 - i * .2, 1, i));
    const fry = at(K.fish(0xbfd0d6), 1.5, .12, -.1, .35);
    const lar = grp(); for (let i = 0; i < 5; i++) lar.add(at(sph(.08, 0x9acd5a), i * .13, .08 + Math.sin(i) * .03, 0)); at(lar, -1.6, 0, .8);
    r.add(tag('nest', nest), tag('roe', roe), tag('tad', tad), tag('fry', fry), tag('lar', lar));
    return { root: r, dist: 7, parts: [{ k: 'nest', n: 'Жұмыртқа мен балапан', t: 'Құстар мен бауырымен жорғалаушылар жұмыртқа салады. Дамып жетілген балапандар жұмыртқаны жарып шығады.', p: 45 }, { k: 'roe', n: 'Уылдырық', g: 'Уылдырық' }, { k: 'tad', n: 'Итшабақ', g: 'Итшабақ' }, { k: 'fry', n: 'Шабақ', g: 'Шабақ' }, { k: 'lar', n: 'Дернәсіл', g: 'Дернәсіл' }],
      update: t => { tad.children.forEach((m, i) => { m.position.x = 1.6 + i * .25 + Math.sin(t + i) * .2; m.rotation.y = i + Math.sin(t * 3 + i) * .4; }); chick.rotation.y = Math.sin(t * 2) * .4; } }; };
  B.l10 = ({ tag }) => { const r = grp(); const b = P.bone;
    const skull = grp(at(sc(sph(.36, b), 1, 1.1, 1), 0, 3.1, 0), at(sph(.07, 0x333333), -.12, 3.12, .3), at(sph(.07, 0x333333), .12, 3.12, .3), at(sc(sph(.22, b), 1, .6, 1), 0, 2.8, .08));
    const spine = grp(); for (let i = 0; i < 12; i++) spine.add(at(cyl(.08, .08, .1, b), 0, 2.55 - i * .14, -.05));
    const ribs = grp(); for (let i = 0; i < 6; i++) { const rr = .38 - Math.abs(i - 2) * .03; ribs.add(at(tor(rr, .025, b, {}, Math.PI * 1.6), 0, 2.45 - i * .12, .05, 1, 0, Math.PI / 2, Math.PI * .7)); }
    const pelvis = at(sc(tor(.28, .08, b, {}, Math.PI * 1.3), 1, 1, .7), 0, .95, 0, 1, 0, Math.PI / 2, Math.PI * .85);
    const limb = (x, y, l1, l2, s) => grp(at(cyl(.045, .04, l1, b), x, y - l1 / 2, 0), at(sph(.07, b), x, y - l1, 0), at(cyl(.04, .035, l2, b), x + s * .05, y - l1 - l2 / 2, 0, 1, 0, 0, s * .1));
    const arms = grp(limb(-.55, 2.5, .7, .65, -1), limb(.55, 2.5, .7, .65, 1), at(sph(.08, b), -.55, 2.5, 0), at(sph(.08, b), .55, 2.5, 0), at(cyl(.03, .03, .55, b), -.27, 2.55, 0, 1, 0, 0, Math.PI / 2), at(cyl(.03, .03, .55, b), .27, 2.55, 0, 1, 0, 0, Math.PI / 2));
    const legs = grp(limb(-.22, .9, .85, .8, 0), limb(.22, .9, .85, .8, 0), at(sc(box(.15, .06, .3, b), 1, 1, 1), -.22, -.77, .08), at(sc(box(.15, .06, .3, b), 1, 1, 1), .22, -.77, .08));
    r.add(tag('skull', skull), tag('spine', spine), tag('ribs', ribs), tag('pelvis', pelvis), tag('arms', arms), tag('legs', legs)); r.position.y = -1.2;
    return { root: r, dist: 6.5, parts: [{ k: 'skull', n: 'Бассүйек', g: 'Бассүйек' }, { k: 'spine', n: 'Омыртқа жотасы', g: 'Омыртқа жотасы' }, { k: 'ribs', n: 'Қабырғалар — кеуде қуысы', g: 'Кеуде қуысы' }, { k: 'pelvis', n: 'Жамбас белдеуі', t: 'Қаңқаның бөліктері: бассүйек, қол сүйектері, қабырғалар, омыртқа жотасы, жамбас белдеуі, аяқ сүйектері, табан.', p: 51 }, { k: 'arms', n: 'Қол сүйектері', g: 'Қаңқа' }, { k: 'legs', n: 'Аяқ сүйектері мен табан', g: 'Тірек-қимыл жүйесі' }] }; };
  B.l11 = ({ tag }) => { const r = grp(); const b = P.bone;
    const up = grp(at(cyl(.09, .09, 1.6, b), 0, 0, 0), at(sph(.13, b), 0, .8, 0), at(sph(.12, b), 0, -.8, 0)); up.position.set(0, 1, 0);
    const fore = grp(at(cyl(.08, .07, 1.5, b), 0, -.75, 0), at(sc(sph(.18, 0xf0c8a8), 1, .7, 1.2), 0, -1.55, 0)); fore.position.set(0, .2, 0);
    const bic = at(sc(sph(.28, 0xd9534a), .8, 2, .9), 0, 1.05, .25), tri = at(sc(sph(.26, 0x9a5a8a), .8, 2, .9), 0, 1.05, -.25);
    r.add(tag('bone', grp(up, fore)), tag('bic', bic), tag('tri', tri)); r.position.y = -.8; r.rotation.y = Math.PI / 2;
    return { root: r, dist: 5.5, parts: [{ k: 'bic', n: 'Жиырылатын бұлшық ет', g: 'Жиырылу' }, { k: 'tri', n: 'Босаңсыған бұлшық ет', g: 'Босаңсу' }, { k: 'bone', n: 'Сүйектер мен шынтақ', t: 'Шынтақты бүгу үшін бір бұлшық ет жиырылады және сүйекті қозғайды. Осы уақытта екінші бұлшық ет босаңсиды.', p: 54 }, { k: 'all', n: 'Бұлшық ет', g: 'Бұлшық ет' }],
      update: t => { const a = (Math.sin(t * 1.2) + 1) / 2; fore.rotation.x = -a * 1.9; bic.scale.set(.8 + a * .35, 2 - a * .5, .9 + a * .35); tri.scale.set(.8 - a * .1, 2 + a * .2, .9 - a * .1); } }; };
  B.l12 = ({ tag }) => { const r = grp();
    const tooth = grp(at(sc(sph(.7, 0xfdfbf3, { r: .25 }), 1, .85, .9), 0, 1.3, 0), at(cone(.25, 1.1, 0xf6efd8, {}, 12), -.28, .4, 0, 1, 0, Math.PI, 0), at(cone(.25, 1.1, 0xf6efd8, {}, 12), .28, .4, 0, 1, 0, Math.PI, 0)); [[-.3, .2], [.3, .2], [0, -.25]].forEach(p => tooth.add(at(sph(.25, 0xfdfbf3, { r: .25 }), p[0], 1.8, p[1])));
    const gum = at(sc(sph(.9, 0xe98a8a), 1.2, .35, 1), 0, .85, 0);
    const brush = grp(at(box(2.2, .14, .25, P.blue), 0, 0, 0), at(box(.5, .12, .27, 0xffffff), 1, .12, 0)); for (let i = 0; i < 12; i++) brush.add(at(cyl(.02, .02, .25, 0xffffff), .8 + (i % 6) * .08, .3, (i < 6 ? -.06 : .06)));
    const paste = at(sc(cap(.08, .3, 0x9ee6f0), 1, 1, 1), .98, .48, 0, 1, 0, 0, Math.PI / 2); brush.add(paste); at(brush, .9, 2.4, .5, 1, -.5, 0, .2);
    r.add(tag('tooth', tooth), tag('gum', gum), tag('brush', brush)); r.position.y = -1.1;
    return { root: r, dist: 6, parts: [{ k: 'tooth', n: 'Тіс', t: 'Тістің көмегімен тамақты шайнаймыз. Ол әріптердің айтылуына да қатысады.', p: 58 }, { k: 'brush', n: 'Тіс щеткасы', g: 'Тіс щеткасы' }, { k: 'gum', n: 'Тіс дәрігері', g: 'Тіс дәрігері' }, { k: 'all', n: 'Гигиена', g: 'Гигиена' }], update: t => { brush.position.x = .9 + Math.sin(t * 6) * .12; } }; };
  B.l13 = ({ tag }) => { const r = grp(); const e = K.earth(1.2); const atm = sph(1.6, 0x8fd3ff, { op: .22, e: 0x2a7ad0, ei: .3 }, 40);
    const cl = grp(at(K.cloud(.6), .9, .9, .7), at(K.cloud(.5), -1, .5, .9), at(K.cloud(.55), 0, -1, 1.1)); const ox = grp(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ox.add(at(K.molecule(), Math.cos(a) * 1.9, Math.sin(a * 2) * .5, Math.sin(a) * 1.9, .5)); }
    const sun = at(K.sun(.5), -3.2, 1.6, -2);
    r.add(tag('earth', e), tag('atm', atm), tag('cl', cl), tag('ox', ox), tag('sun', sun));
    return { root: r, dist: 7, parts: [{ k: 'atm', n: 'Атмосфера', g: 'Атмосфера' }, { k: 'ox', n: 'Ауа: азот пен оттек', g: 'Ауа' }, { k: 'ox', n: 'Оттек', g: 'Оттек' }, { k: 'sun', n: 'Зиянды сәулелерден қорғау', t: 'Ғарышта тірі ағзалар үшін зиян, көзге көрінбейтін сәулелер бар. Ауа қабаты Жердегі жанды табиғатты осы сәулелерден қорғайды.', p: 64 }],
      update: (t, dt) => { e.rotation.y += dt * .2; cl.rotation.y += dt * .3; ox.rotation.y -= dt * .15; } }; };
  B.l14 = ({ tag }) => { const r = grp(K.ground(2.6));
    const bal = grp(); [[-.3, 1.7, P.red], [.25, 1.9, P.yellow], [0, 2.2, P.blue]].forEach(p => { bal.add(at(sc(sph(.35, p[2], { r: .3 }), 1, 1.15, 1), p[0], p[1], 0)); bal.add(tube([[p[0], p[1] - .4, 0], [p[0] * .5, p[1] * .5, .05], [0, .1, 0]], .008, 0x666666)); }); at(bal, -1.3, 0, -.4);
    const tank = grp(at(box(1.2, .8, .8, 0xdff3ff, { op: .25 }), 0, .4, 0), at(box(1.15, .6, .75, P.water, { op: .55 }), 0, .3, 0), at(cyl(.2, .2, .55, 0xffffff, { op: .45 }), 0, .45, 0), at(cyl(.18, .18, .25, 0xffffff, { op: .7 }), 0, .55, 0)); at(tank, .9, 0, -.6);
    const fl = at(K.flask(), .3, 0, .9, .8); const tb = at(tube([[.3, 1, .9], [.3, 1.3, .9], [.9, 1.3, .9], [.9, .5, .9]], .03, 0xdff3ff, { op: .5 }), 0, 0, 0); const cup = at(cyl(.35, .3, .5, P.water, { op: .5 }), .9, .25, .9);
    const bub = grp(); for (let i = 0; i < 6; i++) bub.add(at(sph(.05, 0xffffff, { op: .8 }, 8), .9, .2 + i * .06, .9));
    r.add(tag('bal', bal), tag('glass', tank), tag('flask', grp(fl, tb, cup, bub)));
    return { root: r, parts: [{ k: 'bal', n: 'Шарлар — ауаның пішіні жоқ', t: 'Ауа түссіз, оның иісі, дәмі жоқ. Ол белгілі бір пішінге ие емес: шардың ішіндегі ауа шардың пішінін алады.', p: 67 }, { k: 'glass', n: 'Төңкерілген стақан', t: 'Бос стақанды суға ернеу жағымен төңкеріп салсақ, стақанға су кірмейді — ішінде ауа бар.', p: 68 }, { k: 'flask', n: 'Колба: жылытқанда', g: 'Кеңею' }, { k: 'flask', n: 'Колба: салқындатқанда', g: 'Сығылу' }, { k: 'all', n: 'Ауа қысымы', g: 'Ауа қысымы' }],
      update: t => { bub.children.forEach((b, i) => { b.position.y = .1 + ((t * .4 + i / 6) % 1) * .45; }); bal.children.forEach((b, i) => { if (b.geometry.type === 'SphereGeometry') b.position.y += Math.sin(t * 1.5 + i) * .002; }); } }; };
  B.l15 = ({ tag }) => { const r = grp(K.ground(2.8));
    const drop = at(K.drop(P.water, 1.4), -1.3, 1.6, 0);
    const glass = grp(at(cyl(.45, .38, 1.2, 0xe6f6ff, { op: .3 }), 0, .6, 0), at(cyl(.42, .36, .9, 0x9fdcff, { op: .55 }), 0, .45, 0)); at(glass, .2, 0, .8);
    const sugar = grp(); for (let i = 0; i < 3; i++) sugar.add(at(box(.15, .15, .15, 0xffffff), .25 + i * .05, .2 + i * .2, .8));
    const sea = grp(at(box(1.4, .5, 1, 0x1f6fb0, { op: .8 }), 0, .25, 0)); for (let i = 0; i < 8; i++) sea.add(at(box(.08, .08, .08, 0xffffff), (Math.random() - .5) * 1.2, .55, (Math.random() - .5) * .8, 1, i)); at(sea, 1.2, 0, -.9);
    r.add(tag('drop', drop), tag('fresh', glass), tag('sugar', sugar), tag('sea', sea));
    return { root: r, parts: [{ k: 'drop', n: 'Тамшы — шар тәріздес', t: 'Жапырақтың бетіндегі тамшы судың пішіні шар тәріздес. Судың белгілі пішіні жоқ, ол құйылған ыдыстың пішінін алады.', p: 72 }, { k: 'fresh', n: 'Тұщы су', g: 'Тұщы су' }, { k: 'sea', n: 'Тұзды су', g: 'Тұзды су' }, { k: 'sugar', n: 'Су — жақсы еріткіш', g: 'Еріткіш' }],
      update: t => { drop.position.y = 1.6 + Math.sin(t * 2) * .1; sugar.children.forEach((s, i) => { const k = ((t * .25 + i * .33) % 1); s.position.y = .9 - k * .7; s.scale.setScalar(1 - k * .9); }); } }; };
  B.l16 = ({ tag }) => { const r = grp(at(cyl(3, 3, .2, P.water, { op: .85 }), 0, -.1, 0));
    const ice = grp(at(ico(.7, 0xe9f8ff, { op: .9, r: .1 }), 0, .15, 0), at(ico(.4, 0xffffff, { op: .9 }), .3, .5, .2)); at(ice, -1.5, 0, .6);
    const mtn = grp(at(cone(1, 1.8, 0x8a8f9a, { f: true }, 7), 0, .9, 0), at(cone(.45, .8, 0xffffff, { f: true }, 7), 0, 1.4, 0)); at(mtn, 1.3, 0, -1.3);
    const pot = grp(at(cyl(.4, .35, .5, 0x777777, { m: .6 }), 0, .25, 0)); const steam = grp(); for (let i = 0; i < 6; i++) steam.add(at(sph(.15, 0xffffff, { op: .5 }, 10), 0, .6 + i * .25, 0)); pot.add(steam); at(pot, 1.4, 0, 1);
    const leaf = grp(at(sc(sph(.5, P.leaf), 1.4, .1, .8), 0, .3, 0)); for (let i = 0; i < 5; i++) leaf.add(at(sph(.06, 0xc8ecff, { op: .9 }, 10), (i - 2) * .18, .36, (i % 2) * .1)); at(leaf, -1.2, .1, -1.3, 1, 0, 0, .2);
    r.add(tag('ice', ice), tag('mtn', mtn), tag('steam', pot), tag('dew', leaf));
    return { root: r, dist: 7.5, parts: [{ k: 'steam', n: 'Бу — газ күйі', g: 'Бу' }, { k: 'ice', n: 'Мұзтау (айсберг)', g: 'Мұзтау (айсберг)' }, { k: 'ice', n: 'Сең', g: 'Сең' }, { k: 'mtn', n: 'Мұздық', g: 'Мұздық' }, { k: 'dew', n: 'Шық', g: 'Шық' }],
      update: t => { steam.children.forEach((s, i) => { const k = (t * .3 + i / 6) % 1; s.position.y = .5 + k * 1.6; s.material.opacity = .6 * (1 - k); s.scale.setScalar(.6 + k * 1.4); }); ice.position.y = Math.sin(t) * .05; } }; };
  B.l17 = ({ tag }) => { const r = grp(); const layers = [[.25, 0x6fb85a], [.5, 0x8a5a35], [.7, 0xa87a4a], [.9, 0x7a6a5a]]; let y = 0;
    layers.forEach(l => { r.add(at(box(3.2, l[0], 2, l[1], { op: l[1] === 0x6fb85a ? 1 : .9 }), 0, y - l[0] / 2, 0)); y -= l[0]; });
    const shaft = grp(at(box(.35, 2.2, .35, 0x222222), -.9, -1.1, .4), at(box(.08, 1.2, .08, 0x555555), -1.05, .6, .4), at(box(.08, 1.2, .08, 0x555555), -.75, .6, .4), at(box(.4, .08, .08, 0x555555), -.9, 1.2, .4), at(cyl(.12, .12, .05, 0x999999), -.9, 1.25, .4, 1, 0, Math.PI / 2));
    const ore = grp(); for (let i = 0; i < 12; i++) ore.add(at(ico(.12 + Math.random() * .08, [0xf6d04d, 0x7a7a8a, 0xc0502a][i % 3], { m: .4 }, 0), .4 + (Math.random() - .5) * .9, -1.6 - Math.random() * .5, (Math.random() - .5) * 1.2));
    const top = grp(at(K.tree(P.leaf, .5), 1, 0, -.4), at(K.flower(P.yellow, .3), .2, 0, .6), at(cyl(.4, .4, .03, P.water), -.1, .01, -.5));
    r.add(tag('shaft', shaft), tag('ore', ore), tag('top', top)); r.position.y = .6;
    return { root: r, dist: 7, parts: [{ k: 'top', n: 'Табиғат ресурстары', g: 'Табиғат ресурстары' }, { k: 'ore', n: 'Пайдалы қазбалар', g: 'Пайдалы қазбалар' }, { k: 'ore', n: 'Кен орны', g: 'Кен орны' }, { k: 'shaft', n: 'Шахта', g: 'Шахта' }] }; };
  B.l18 = ({ tag }) => { const r = grp(K.ground(2.8, 0xcfe3a8));
    const tur = grp(at(cyl(.06, .1, 2, 0xf2f2f2), 0, 1, 0)); const bl = grp(); for (let i = 0; i < 3; i++) bl.add(at(sc(box(.1, .9, .04, 0xffffff), 1, 1, 1), Math.cos(i * 2.094) * .45, Math.sin(i * 2.094) * .45, 0, 1, 0, 0, i * 2.094 - Math.PI / 2)); bl.position.set(0, 2, .1); tur.add(bl); at(tur, -1.4, 0, -.6);
    const sun = at(K.sun(.35), 1.6, 2.2, -1);
    const coal = grp(); for (let i = 0; i < 9; i++) coal.add(at(ico(.13, 0x222222, { r: .8 }, 0), (Math.random() - .5) * .5, .1 + (i % 3) * .08, (Math.random() - .5) * .5)); at(coal, .6, 0, 1);
    const oil = at(K.drop(0x1a1a1a, .8), -.3, .8, 1.2);
    const pl = at(K.tree(P.leaf, .6), 1.2, 0, -.4);
    const gem = grp(at(ico(.2, 0x7fd3c9, { m: .5 }, 0), 0, .2, 0), at(ico(.15, 0xb07ad8, { m: .5 }, 0), .25, .15, .1)); at(gem, -.6, 0, .3);
    r.add(tag('tur', tur), tag('sun', sun), tag('coal', coal), tag('oil', oil), tag('plant', pl), tag('gem', gem));
    return { root: r, dist: 7, parts: [{ k: 'tur', n: 'Сарқылмайтын: жел', g: 'Сарқылмайтын ресурстар' }, { k: 'sun', n: 'Энергетикалық: Күн', g: 'Энергетикалық ресурстар' }, { k: 'coal', n: 'Сарқылатын: көмір', g: 'Сарқылатын ресурстар' }, { k: 'oil', n: 'Мұнай — сұйық', t: 'Табиғат ресурстарын табиғаттағы күйіне қарай үш топқа бөлуге болады: газ түрінде (ауа, табиғи газ), сұйық (су, мұнай), қатты (гранит, көмір).', p: 86 }, { k: 'plant', n: 'Қалпына келетін', g: 'Қалпына келетін ресурстар' }, { k: 'gem', n: 'Минералды', g: 'Минералды ресурстар' }],
      update: (t, dt) => { bl.rotation.z += dt * 2; } }; };
  B.l19 = ({ tag }) => { const r = grp(); const sun = K.sun(1); const orbit = K.ring(3, 0xffffff, .4); const e = K.earth(.4); const axis = at(cyl(.01, .01, 1.3, 0xffffff), 0, 0, 0); const ep = grp(e, axis); ep.rotation.z = .41;
    const er = grp(ep); r.add(tag('sun', sun), tag('orbit', orbit), tag('earth', er));
    return { root: r, dist: 10.5, parts: [{ k: 'sun', n: 'Күн', g: 'Күн' }, { k: 'orbit', n: 'Жыл — Күнді айналу', g: 'Жыл' }, { k: 'earth', n: 'Тәулік — өз осінен айналу', g: 'Тәулік' }, { k: 'all', n: 'Обсерватория', g: 'Обсерватория' }],
      update: (t, dt) => { er.position.set(Math.cos(t * .3) * 3, 0, Math.sin(t * .3) * 3); e.rotation.y += dt * 2; } }; };
  B.l20 = ({ tag }) => { const r = grp(); const e = K.earth(1); const moon = grp(sph(.42, 0xc9c9c9, { r: .9 }, 32)); const cr = grp();
    for (let i = 0; i < 14; i++) { const v = new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(.4); const c = sph(.05 + Math.random() * .05, 0x8a8a8a, {}, 10); c.position.copy(v); c.scale.set(1, 1, .4); c.lookAt(0, 0, 0); cr.add(c); } moon.add(cr);
    const orbit = K.ring(2.6, 0xffffff, .3); const met = grp(sph(.07, 0xffb060, { e: 0xff7020 }), at(cone(.06, .5, 0xffd080, { op: .5 }), 0, .28, 0)); const mm = grp(moon);
    r.add(tag('earth', e), tag('moon', mm), tag('crater', cr), tag('orbit', orbit), tag('met', met));
    return { root: r, dist: 7, parts: [{ k: 'moon', n: 'Ай', g: 'Ай' }, { k: 'crater', n: 'Кратерлер', g: 'Кратер' }, { k: 'met', n: 'Метеорит', g: 'Метеорит' }, { k: 'orbit', n: 'Астрономия', g: 'Астрономия' }],
      update: (t, dt) => { const a = t * .4; mm.position.set(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6); mm.rotation.y = -a; e.rotation.y += dt * .5; const k = (t * .3) % 1; met.position.set(mm.position.x + 1.5 - k * 1.5, mm.position.y + 1.5 - k * 1.5, mm.position.z); met.rotation.z = Math.PI * .75; } }; };
  const planets = (defs, sunR, tag) => { const r = grp(); const sun = K.sun(sunR); r.add(tag('sun', sun)); const ps = [];
    defs.forEach(d => { r.add(K.ring(d.o, 0xffffff, .25)); const p = K.planet(d.r, d.c, d.ring); if (d.tilt) p.rotation.z = d.tilt; const h = grp(p); if (d.moons) d.moons.forEach((m, i) => h.add(at(sph(.04, 0xbbbbbb), d.r + .15 + i * .1, .05, 0))); r.add(tag(d.k, h)); ps.push([h, d]); });
    return { r, sun, ps }; };
  B.l21 = ({ tag }) => { const { r, ps } = planets([{ k: 'mer', r: .14, c: 0xa0a0a0, o: 1.4, s: 1.6 }, { k: 'ven', r: .26, c: 0xe8c070, o: 2, s: 1.2 }, { k: 'ear', r: .28, c: 0x3a8fd6, o: 2.7, s: 1 }, { k: 'mar', r: .2, c: 0xd2603a, o: 3.4, s: .8, moons: [1, 2] }], .7, tag);
    ps[2][0].children[0].add(at(sph(.07, 0xcccccc), .45, 0, 0));
    return { root: r, dist: 11, parts: [{ k: 'sun', n: 'Күн жүйесі', g: 'Күн жүйесі' }, { k: 'mer', n: 'Меркурий', t: 'Меркурий Жерден 20 есе кіші. Онда күндіз өте ыстық, ал түнде қатты суық болады.', p: 96 }, { k: 'ven', n: 'Шолпан', g: 'Шолпан' }, { k: 'ear', n: 'Жер', t: 'Жер — Күн жүйесіндегі ғаламшарлардың бірі. Оның табиғи серігі — Ай.', p: 91 }, { k: 'mar', n: 'Марс', g: 'Фобос пен Деймос' }, { k: 'all', n: 'Ішкі ғаламшарлар', g: 'Ішкі ғаламшарлар' }],
      update: (t) => ps.forEach(([h, d], i) => { const a = t * .25 * d.s + i; h.position.set(Math.cos(a) * d.o, 0, Math.sin(a) * d.o); h.rotation.y = t; }) }; };
  B.l22 = ({ tag }) => { const { r, ps } = planets([{ k: 'jup', r: .55, c: ['#d8b48a', '#b9805a', '#e8d2b0', '#a8704a', '#e0c098', '#c08860'], o: 2, s: .9 }, { k: 'sat', r: .45, c: ['#e8d29a', '#d0b070', '#efdcae', '#c8a868'], o: 3.2, s: .7, ring: 0xd8c08a }, { k: 'ura', r: .32, c: 0x9fe0e6, o: 4.2, s: .5, ring: 0xcfefff, tilt: Math.PI / 2 }, { k: 'nep', r: .3, c: 0x3a5fd6, o: 5, s: .4 }], .45, tag);
    return { root: r, dist: 14, parts: [{ k: 'jup', n: 'Юпитер', g: 'Юпитер' }, { k: 'sat', n: 'Сатурн', g: 'Сатурн' }, { k: 'ura', n: 'Уран', g: 'Уран' }, { k: 'nep', n: 'Нептун', g: 'Нептун' }, { k: 'all', n: 'Алып ғаламшарлар', g: 'Алып ғаламшарлар' }],
      update: (t) => ps.forEach(([h, d], i) => { const a = t * .2 * d.s + i * 1.4; h.position.set(Math.cos(a) * d.o, 0, Math.sin(a) * d.o); h.children[0].rotation.y = t * .8; }) }; };
  B.l23 = ({ tag }) => { const r = grp(K.ground(2.8));
    const hg = grp(at(cone(.4, .7, 0xe6f6ff, { op: .35 }, 24), 0, .45, 0, 1, 0, Math.PI), at(cone(.4, .7, 0xe6f6ff, { op: .35 }, 24), 0, 1.15, 0), at(cyl(.5, .5, .08, P.brown), 0, .06, 0), at(cyl(.5, .5, .08, P.brown), 0, 1.54, 0));
    const sandT = at(cone(.3, .5, P.sand, {}, 20), 0, 1.15, 0, 1, 0, Math.PI), sandB = at(cone(.3, .5, P.sand, {}, 20), 0, .35, 0); hg.add(sandT, sandB); at(hg, -1.4, 0, .3);
    const clock = grp(at(cyl(.8, .8, .15, 0xfbf7e8), 0, 0, 0, 1, 0, Math.PI / 2), at(tor(.8, .06, P.orange), 0, 0, .0)); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; clock.add(at(box(.04, .12, .02, P.ink), Math.sin(a) * .65, Math.cos(a) * .65, .09, 1, 0, 0, -a)); }
    const hh = grp(at(box(.06, .4, .02, P.ink), 0, .2, 0)), mh = grp(at(box(.04, .6, .02, P.red), 0, .3, 0)); hh.position.z = .1; mh.position.z = .11; clock.add(hh, mh); at(clock, .4, 1.1, -.6);
    const dial = grp(at(cyl(.7, .75, .1, 0xd8d2c0), 0, .05, 0), at(box(.04, .5, .6, 0x8a8a8a), 0, .3, 0, 1, 0, 0, 0)); const shadow = at(box(.04, .02, .6, 0x333333, { op: .5 }), 0, .11, .3); dial.add(shadow); at(dial, 1.5, 0, 1);
    r.add(tag('hg', hg), tag('clock', clock), tag('min', mh), tag('hour', hh), tag('sund', dial));
    return { root: r, dist: 6.5, parts: [{ k: 'sund', n: 'Күнсағат', g: 'Күнсағат' }, { k: 'hg', n: 'Құмсағат', t: 'Кейін сусағат, құмсағат пайда болды. Құмсағат уақытты дәл көрсетпейді: ыстық күндері құм баяу түседі.', p: 102 }, { k: 'clock', n: 'Механикалық сағат', t: 'Уақыт өте келе адамдар механикалық сағатты ойлап тапты.', p: 101 }, { k: 'min', n: 'Минут тілі', g: 'Минут' }, { k: 'hour', n: 'Сағат тілі', g: 'Сағат' }, { k: 'all', n: 'Атомдық сағат', g: 'Атомдық сағат' }],
      update: t => { mh.rotation.z = -t * 1.2; hh.rotation.z = -t * .1; const k = (t * .1) % 1; sandT.scale.setScalar(1 - k * .9); sandB.scale.setScalar(.1 + k * .9); shadow.rotation.y = Math.sin(t * .3) * .8; } }; };
  B.l24 = ({ tag }) => { const r = grp(); const e = at(K.earth(.8), -2.6, 0, 0), moon = at(sph(.3, 0xc9c9c9, { r: .9 }, 24), 2.4, .6, -.4), sun = at(K.sun(.6), 0, 2.2, -3);
    const rk = grp(at(cyl(.12, .12, .6, 0xffffff), 0, 0, 0), at(cone(.12, .25, P.red), 0, .42, 0), at(cone(.1, .2, P.red, {}, 4), -.14, -.25, 0), at(cone(.1, .2, P.red, {}, 4), .14, -.25, 0), at(cone(.08, .3, 0xffa030, { e: 0xff6010 }), 0, -.45, 0, 1, 0, Math.PI));
    const path = new T.CatmullRomCurve3([new T.Vector3(-2, .3, 0), new T.Vector3(-.5, 1.4, .8), new T.Vector3(1, 1.2, .3), new T.Vector3(2.1, .7, -.3)]); const PTS = path.getSpacedPoints(120); const pl = mesh(new T.TubeGeometry(path, 40, .01, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4 }));
    const beam = at(cyl(.03, .03, 3.6, 0xfff2a0, { op: .6, e: 0xffe060 }), -1.3, 1.1, -1.5, 1, 0, 0, Math.PI / 2 - .55); beam.rotation.y = .5;
    r.add(tag('earth', e), tag('moon', moon), tag('rk', grp(rk, pl)), tag('sun', sun), tag('beam', beam));
    return { root: r, dist: 7.5, parts: [{ k: 'rk', n: 'Ғарыш кемесі', g: 'Ғарыш кемесі' }, { k: 'moon', n: '«Аполлон» Айға', g: '«Аполлон»' }, { k: 'beam', n: 'Жарық жылы', g: 'Жарық жылы' }, { k: 'sun', n: 'Астрономиялық бірлік', g: 'Астрономиялық бірлік' }],
      update: (t, dt) => { const n = PTS.length - 1, i = Math.floor(((t * .12) % 1) * n); rk.position.copy(PTS[i]); const tg = PTS[Math.min(n, i + 1)].clone().sub(PTS[Math.max(0, i - 1)]).normalize(); rk.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tg); e.rotation.y += dt * .4; } }; };
  B.l25 = ({ tag }) => { const r = grp(); const tr = grp(at(box(4.4, .1, 2.4, 0xd9824a), 0, 0, 0)); [-.4, .4].forEach(z => tr.add(at(box(4.4, .11, .03, 0xffffff), 0, 0, z))); r.add(tr);
    const hc = 0x8a5a3a; const horse = grp(at(cap(.2, .5, hc), 0, .55, 0, 1, 0, 0, Math.PI / 2), at(cyl(.08, .1, .45, hc), .38, .78, 0, 1, 0, 0, -.7), at(sc(sph(.12, hc), 1.6, 1, 1), .58, .95, 0)); [[-.25, .1], [-.25, -.1], [.25, .1], [.25, -.1]].forEach(p => horse.add(at(cyl(.04, .04, .45, hc), p[0], .22, p[1])));
    const rab = grp(sph(.18, 0xdddddd), at(sph(.12, 0xdddddd), .18, .12, 0), at(sc(cap(.03, .15, 0xdddddd), 1, 1, 1), .16, .32, .05), at(sc(cap(.03, .15, 0xdddddd), 1, 1, 1), .16, .32, -.05)); rab.position.y = .2;
    const tur = grp(at(sc(sph(.28, 0x5a8a3a, { f: true }), 1, .55, 1), 0, .15, 0), at(sph(.08, 0x9ab07a), .3, .12, 0));
    const lanes = [[horse, -.8, 1.4], [rab, 0, .9], [tur, .8, .2]]; lanes.forEach(l => r.add(l[0]));
    const anem = grp(at(cyl(.02, .02, 1.2, 0x999999), 0, .6, 0)); const cups = grp(); for (let i = 0; i < 3; i++) { const a = i * 2.094; cups.add(at(cyl(.01, .01, .35, 0x999999), Math.cos(a) * .17, 0, Math.sin(a) * .17, 1, -a, 0, Math.PI / 2)); cups.add(at(sph(.07, P.red, {}, 10), Math.cos(a) * .35, 0, Math.sin(a) * .35)); } cups.position.y = 1.2; anem.add(cups); at(anem, 1.9, 0, -1.4);
    const sp = grp(at(cyl(.5, .5, .08, 0x222222), 0, 0, 0, 1, 0, Math.PI / 2)); const nd = grp(at(box(.03, .4, .02, P.red), 0, .2, 0)); nd.position.z = .06; sp.add(nd); at(sp, -1.8, 1.2, -1.2);
    const para = grp(at(sc(sph(.5, P.orange, { ds: true }), 1, .5, 1), 0, .6, 0), at(sph(.08, P.blue), 0, -.3, 0)); [[.4, 0], [-.4, 0], [0, .4], [0, -.4]].forEach(p => para.add(tube([[p[0], .55, p[1]], [0, -.25, 0]], .005, 0x555555))); at(para, 1.8, 2, 1.2);
    r.add(tag('horse', horse), tag('rab', rab), tag('tur', tur), tag('anem', anem), tag('sp', sp), tag('para', para));
    return { root: r, dist: 7, parts: [{ k: 'horse', n: 'Жылдамдық', g: 'Жылдамдық' }, { k: 'sp', n: 'Спидометр', g: 'Спидометр' }, { k: 'anem', n: 'Анемометр', g: 'Анемометр' }, { k: 'para', n: 'Парашют — үйкеліс күші', g: 'Үйкеліс күші' }, { k: 'tur', n: 'Тасбақа — баяу', t: 'Жануарлардың жылдамдығы әртүрлі. Кейбір жануарлар жылдам, енді бірі баяу қозғалады.', p: 107 }],
      update: (t, dt) => { lanes.forEach(([o, z, s]) => { o.position.set(((t * s * .6) % 4.4) - 2.2, o === rab ? .2 + Math.abs(Math.sin(t * 8)) * .2 : 0, z); }); cups.rotation.y += dt * 4; nd.rotation.z = -.8 + Math.sin(t) * .6; para.position.y = 2 - ((t * .2) % 1) * 1.2; } }; };
  B.l26 = ({ tag }) => { const r = grp(K.ground(2.8));
    const ball = at(sph(.22, P.red), 0, 0, 0); const bt = grp(ball, at(tube([[-1.6, .25, -.6], [-1, 2.2, -.6], [-.4, .25, -.6]], .008, 0x999999), 0, 0, 0));
    const rul = grp(at(box(.3, .1, .4, P.brown), 0, .5, 0)); const segs = []; let par = rul; for (let i = 0; i < 8; i++) { const s = grp(at(box(.2, .03, .25, 0x7fc3ee, { op: .9 }), .1, 0, 0)); s.position.set(i ? .2 : .15, i ? 0 : .5, 0); par.add(s); segs.push(s); par = s; } at(rul, .2, 0, .9);
    const blk = grp(at(box(.4, .3, .3, P.blue), 0, .15, 0)); const surf = at(box(2, .04, .5, 0xa08060, { f: true }), 1.2, .02, -.6); r.add(surf);
    r.add(tag('grav', bt), tag('elast', rul), tag('fric', grp(blk, surf)));
    return { root: r, parts: [{ k: 'grav', n: 'Ауырлық күші', g: 'Ауырлық күші' }, { k: 'elast', n: 'Серпімділік күші', g: 'Серпімділік күші' }, { k: 'fric', n: 'Үйкеліс күші', g: 'Үйкеліс күші' }, { k: 'all', n: 'Күш', g: 'Күш' }],
      update: t => { const k = (t * .5) % 1; ball.position.set(-1.6 + k * 1.2, .25 + Math.sin(k * Math.PI) * 1.95, -.6); const b = Math.sin(t * 2.5) * .12; segs.forEach(s => s.rotation.z = -.05 - b); const kk = (t * .35) % 1; blk.position.set(.3 + (1 - Math.pow(1 - kk, 2)) * 1.6, .04, -.6); } }; };
  B.l27 = ({ tag }) => { const r = grp(K.ground(2.6));
    const stand = grp(at(cyl(.4, .5, .15, 0x8a6a3a), 0, .07, 0), at(cyl(.06, .06, 1.6, 0xc8a050, { m: .6 }), 0, .9, 0), at(cone(.12, .2, 0xc8a050, { m: .6 }), 0, 1.75, 0));
    const beam = grp(at(box(2.6, .07, .07, 0xc8a050, { m: .6 }), 0, 0, 0)); beam.position.y = 1.65;
    const pan = x => { const p = grp(tube([[0, 0, 0], [-.25, -.6, 0]], .008, 0x666666), tube([[0, 0, 0], [.25, -.6, 0]], .008, 0x666666), at(cyl(.38, .3, .06, 0xc8a050, { m: .6 }), 0, -.62, 0)); p.position.x = x; return p; };
    const pl = pan(-1.25), pr = pan(1.25); beam.add(pl, pr);
    const heavy = grp(at(box(.4, .4, .4, 0x555c66, { m: .5 }), 0, -.38, 0)); pl.add(heavy);
    const feather = grp(at(sc(sph(.18, 0xffffff), 1.8, .12, .6), 0, -.52, 0, 1, .4)); pr.add(feather);
    const wts = grp(); [[.08, .1], [.11, .15], [.15, .2]].forEach((w, i) => wts.add(at(cyl(w[0], w[0], w[1], 0x9a9aa8, { m: .7 }), 1.3 + i * .35, w[1] / 2, 1)));
    r.add(tag('scale', grp(stand, beam)), tag('heavy', heavy), tag('light', feather), tag('wts', wts));
    return { root: r, parts: [{ k: 'scale', n: 'Таразы', g: 'Таразы' }, { k: 'heavy', n: 'Ауыр дене', g: 'Масса' }, { k: 'light', n: 'Жеңіл дене', t: 'Заттарды массасы бойынша салыстырады: ауыр немесе жеңіл.', p: 113 }, { k: 'wts', n: 'Масса бірліктері', g: 'Масса бірліктері' }],
      update: t => { const a = .22 + Math.sin(t * 1.5) * .03; beam.rotation.z = a; pl.rotation.z = -a; pr.rotation.z = -a; } }; };
  B.l28 = ({ tag }) => { const r = grp(K.ground(3, 0x3a4a52));
    const fl = grp(at(cyl(.15, .2, .7, 0x333333), 0, 0, 0, 1, 0, 0, Math.PI / 2), at(cyl(.21, .21, .05, 0xfff6c0, { e: 0xffee80 }), .37, 0, 0, 1, 0, 0, Math.PI / 2)); at(fl, -2.2, .7, 0);
    const beam = at(cone(.75, 3.2, 0xfff6a0, { op: .18, e: 0xfff080, ei: .4 }, 32), -.45, .7, 0, 1, 0, 0, Math.PI / 2);
    const glass = at(box(.05, 1.1, .9, 0xcfefff, { op: .3 }), -.8, .6, -.9); const book = grp(at(box(.18, .9, .65, P.red), 0, .45, 0), at(box(.16, .85, .6, P.white), .02, .45, 0)); at(book, .2, 0, .25);
    const screen = at(box(.05, 1.8, 2.4, 0xffffff), 1.6, .9, 0); const shadow = at(sc(box(.02, 1, .7, 0x111111), 1, 1, 1), 1.57, .65, .3);
    r.add(tag('fl', grp(fl, beam)), tag('glass', glass), tag('book', book), tag('shadow', shadow), screen);
    return { root: r, parts: [{ k: 'fl', n: 'Жарық', g: 'Жарық' }, { k: 'glass', n: 'Мөлдір зат', g: 'Мөлдір заттар' }, { k: 'book', n: 'Мөлдір емес зат', g: 'Мөлдір емес заттар' }, { k: 'shadow', n: 'Көлеңке', g: 'Көлеңке' }],
      update: t => { const s = 1 + Math.sin(t * .8) * .25; book.position.x = .2 + Math.sin(t * .8) * .5; shadow.scale.set(1, 1.6 - (book.position.x + .3) * .5, 1.6 - (book.position.x + .3) * .5); shadow.position.y = .4 + shadow.scale.y * .5 * 1; } }; };
  B.l30 = ({ tag }) => { const r = grp(K.ground(2.6));
    const dom = grp(at(sc(sph(.6, 0xc08a50, { r: .4 }), 1, .35, 1.3), 0, .2, -.4), at(box(.14, .06, 2.2, 0x8a5a2a), 0, .38, .9), at(cyl(.12, .1, .2, 0x6a4020), 0, .38, 2.05, 1, 0, Math.PI / 2)); at(dom, -1, .3, -.6, 1, .6, 0, -.3);
    const str = grp(at(box(.006, .006, 2.6, 0xeeeeee), -.025, .44, .5), at(box(.006, .006, 2.6, 0xeeeeee), .025, .44, .5)); dom.add(str);
    const waves = grp(); for (let i = 0; i < 4; i++) waves.add(mesh(new T.TorusGeometry(1, .02, 6, 60), new T.MeshBasicMaterial({ color: 0x8d6bc7, transparent: true, opacity: .6 })));
    waves.position.set(-.6, .8, -.2); waves.rotation.y = .6;
    const bird = at(K.bird(), 1.6, 1.2, .8, .6, -2); r.add(bird);
    r.add(tag('dom', dom), tag('str', str), tag('waves', waves));
    return { root: r, parts: [{ k: 'dom', n: 'Дыбыс', g: 'Дыбыс' }, { k: 'str', n: 'Тербеліс', g: 'Тербеліс' }, { k: 'waves', n: 'Дыбыс толқындары', g: 'Дыбыс толқындары' }],
      update: t => { str.children.forEach((s, i) => s.position.x = (i ? .025 : -.025) + Math.sin(t * 60 + i) * .006); waves.children.forEach((w, i) => { const k = (t * .4 + i / 4) % 1; w.scale.setScalar(.2 + k * 2.2); w.material.opacity = .7 * (1 - k); }); } }; };
  B.l31 = ({ tag }) => { const r = grp(K.ground(2.8));
    const spk = grp(at(box(.9, 1.4, .7, 0x2a2a2a), 0, .7, 0), at(cyl(.32, .32, .05, 0x555555), 0, .95, .36, 1, 0, Math.PI / 2), at(cyl(.15, .15, .05, 0x555555), 0, .35, .36, 1, 0, Math.PI / 2)); const cone_ = at(cone(.28, .18, 0x777777), 0, .95, .42, 1, 0, -Math.PI / 2); spk.add(cone_); at(spk, -1.4, 0, 0, 1, .5);
    const bars = grp(); const lv = [70, 90, 100, 120, 160]; lv.forEach((d, i) => { const h = d / 70; bars.add(at(box(.3, h, .3, d > 130 ? P.red : d >= 100 ? P.orange : P.leaf), i * .42, h / 2, 0)); }); at(bars, .1, 0, -.4);
    const top = bars.children[4];
    r.add(tag('spk', spk), tag('bars', bars), tag('danger', top));
    return { root: r, dist: 6.5, parts: [{ k: 'spk', n: 'Дыбыс қаттылығы', g: 'Дыбыс қаттылығы' }, { k: 'bars', n: 'Децибел (дБ)', g: 'Децибел (дБ)' }, { k: 'danger', n: '130 дБ-ден жоғары', g: '130 дБ' }],
      update: t => { const k = 1 + Math.abs(Math.sin(t * 8)) * .15; cone_.scale.set(k, k, k); bars.children.forEach((b, i) => b.scale.y = .85 + Math.abs(Math.sin(t * 3 + i)) * .2); } }; };
  B.l32 = ({ tag }) => { const r = grp(K.ground(2.6));
    const th = grp(at(cyl(.12, .12, 2.6, 0xe9f6ff, { op: .3 }), 0, 1.5, 0), at(sph(.26, P.red), 0, .22, 0)); const liq = at(cyl(.06, .06, 1, P.red), 0, .5, 0); th.add(liq); th.add(at(box(.7, 2.4, .04, 0xfbf7e8), .3, 1.5, -.15));
    const ticks = grp(); for (let i = 0; i <= 10; i++) ticks.add(at(box(i % 5 ? .1 : .2, .02, .02, P.ink), .2, .6 + i * .2, -.11)); th.add(ticks);
    const ice = at(ico(.35, 0xe9f8ff, { op: .85 }), -1.4, .35, .6); const cup = grp(at(cyl(.4, .32, .6, P.red), 0, .3, 0), at(tor(.15, .04, P.red), .45, .35, 0)); const st = grp(); for (let i = 0; i < 4; i++) st.add(at(sph(.1, 0xffffff, { op: .5 }, 8), 0, .8 + i * .2, 0)); cup.add(st); at(cup, 1.4, 0, .6);
    r.add(tag('th', grp(th, liq)), tag('scale', ticks), tag('ice', ice), tag('cup', cup));
    return { root: r, dist: 6.5, parts: [{ k: 'th', n: 'Термометр', g: 'Термометр' }, { k: 'scale', n: 'Цельсий шкаласы', g: 'Цельсий шкаласы' }, { k: 'ice', n: '0 °С — су қатады', t: 'Цельсий шкаласы бойынша судың қату температурасы 0 градусқа, ал қайнау температурасы 100 градусқа сәйкес келеді.', p: 126 }, { k: 'cup', n: 'Температура', g: 'Температура' }],
      update: t => { const k = (Math.sin(t * .8) + 1) / 2; liq.scale.y = .3 + k * 1.6; liq.position.y = .3 + liq.scale.y * .5; st.children.forEach((s, i) => { const q = (t * .4 + i / 4) % 1; s.position.y = .7 + q * .9; s.material.opacity = .6 * (1 - q); }); } }; };
  B.l34 = ({ tag }) => { const r = grp(K.ground(2.8));
    const mg = at(K.magnet(), -.6, .9, 0, 1, 0, 0, Math.PI); const ns = grp(at(box(.33, .2, .33, P.red, { e: 0x601010 }), -.5, -.36, 0), at(box(.33, .2, .33, P.blue, { e: 0x102060 }), .5, -.36, 0)); ns.rotation.z = 0; mg.add(ns);
    const clips = grp(); for (let i = 0; i < 6; i++) clips.add(at(sc(tor(.09, .015, 0xb0b8c0, { m: .8 }), 1, 1.8, 1), -.6 + (i % 3 - 1) * .4, .05, .6 + (i / 3 | 0) * .3, 1, 0, Math.PI / 2));
    const field = grp(); for (let i = 0; i < 4; i++) field.add(mesh(new T.TorusGeometry(.5 + i * .12, .006, 6, 60, Math.PI), new T.MeshBasicMaterial({ color: 0xc8673a, transparent: true, opacity: .5 }))); field.position.set(-.6, .55, 0);
    const cmp = grp(at(cyl(.5, .5, .1, 0xfbf7e8), 0, .05, 0), at(tor(.5, .04, 0x888888, { m: .6 }), 0, .1, 0, 1, 0, Math.PI / 2)); const ndl = grp(at(cone(.05, .4, P.red, {}, 4), 0, 0, -.2, 1, 0, -Math.PI / 2), at(cone(.05, .4, P.blue, {}, 4), 0, 0, .2, 1, 0, Math.PI / 2)); ndl.position.y = .14; cmp.add(ndl); at(cmp, 1.4, 0, .5);
    const fr = grp(at(box(.8, 1.8, .7, 0xf2f2f2), 0, .9, 0), at(box(.02, 1.7, .02, 0xbbbbbb), .3, .9, .36), at(box(.15, .15, .05, P.yellow), -.1, 1.3, .36), at(box(.12, .12, .05, P.pink), .1, 1, .36)); at(fr, 1.6, 0, -1.2);
    r.add(tag('mg', grp(mg, field)), tag('poles', ns), tag('clips', clips), tag('cmp', cmp), tag('fr', fr));
    return { root: r, parts: [{ k: 'poles', n: 'Магнит полюстері', g: 'Магнит полюстері' }, { k: 'cmp', n: 'Компас стрелкасы', g: 'Компас стрелкасы' }, { k: 'fr', n: 'Магнит құлып', g: 'Магнит құлып' }, { k: 'clips', n: 'Түйреуіштер тартылады', t: 'Магнит кейбір заттарды өзіне тартады. Магнитті үстелдің бетімен жүргізсең, түйреуіштер оған жабысады.', p: 128 }],
      update: t => { ndl.rotation.y = Math.sin(t * 1.3) * .5; clips.children.forEach((c, i) => { const k = Math.max(0, Math.sin(t * 1.2 + i * .4)); c.position.y = .05 + k * .35; }); } }; };

  /* ---------- сахна ---------- */
  function envMap(R) { const s = new T.Scene(); const cv = document.createElement('canvas'); cv.width = 16; cv.height = 256; const x = cv.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#e4f3ff'); g.addColorStop(.55, '#b9d8a8'); g.addColorStop(1, '#5d7a4a'); x.fillStyle = g; x.fillRect(0, 0, 16, 256);
    const st = new T.CanvasTexture(cv); st.colorSpace = T.SRGBColorSpace; s.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, map: st })));
    [[6, 8, 4, 6], [-8, 5, -3, 4], [0, 10, -8, 5]].forEach(([a, b, c, z]) => { const p = new T.Mesh(new T.PlaneGeometry(z, z), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); p.material.color.multiplyScalar(3.5); p.position.set(a, b, c); p.lookAt(0, 0, 0); s.add(p); });
    const pm = new T.PMREMGenerator(R); const rt = pm.fromScene(s, .02); pm.dispose(); st.dispose(); return rt; }
  function mount(el, build, opts = {}) {
    if (!hasGL || !T) { el.innerHTML = '<div class="m3-nogl">3D модель бұл құрылғыда ашылмайды (WebGL жоқ).</div>'; return null; }
    const R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    el.appendChild(R.domElement); R.domElement.style.touchAction = 'none';
    const S = new T.Scene(); const ENV = envMap(R); S.environment = ENV.texture; const C = new T.PerspectiveCamera(38, 1, .1, 200);
    S.add(new T.HemisphereLight(0xffffff, 0xb8c8a0, .55)); const d = new T.DirectionalLight(0xfff3e0, 2.4); d.position.set(4, 7, 5); S.add(d); const d2 = new T.DirectionalLight(0xbfe3ff, .6); d2.position.set(-5, 3, -4); S.add(d2);
    const tags = {}; const tag = (k, o) => { (tags[k] = tags[k] || []).push(o); return o; };
    const M3 = build({ tag }); const root = M3.root; const pivot = grp(root); S.add(pivot); tags.all = [root];
    { root.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(root), sz = bb.getSize(new T.Vector3()), rad = Math.max(sz.x, sz.y, sz.z) * .75 + .5;
      d.castShadow = true; d.shadow.mapSize.set(1024, 1024); d.shadow.radius = 4; d.shadow.bias = -.0005; d.shadow.normalBias = .02; const sc2 = d.shadow.camera; sc2.left = sc2.bottom = -rad; sc2.right = sc2.top = rad; sc2.near = .5; sc2.far = 40; sc2.updateProjectionMatrix();
      root.traverse(o => { if (o.isMesh) { const op = o.material && o.material.opacity; o.castShadow = !(op < .6); o.receiveShadow = true; } });
      if (opts.ground !== false && isFinite(bb.min.y)) { const gnd = new T.Mesh(new T.CircleGeometry(rad * 1.3, 48), new T.ShadowMaterial({ opacity: .22 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = bb.min.y - .005; gnd.receiveShadow = true; pivot.add(gnd); } }
    // материалдарды бөлу (белгілеу үшін)
    root.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { o.material = o.material.clone(); o.userData.op = o.material.opacity; o.userData.tr = o.material.transparent; o.userData.em = o.material.emissive.getHex(); o.userData.ei = o.material.emissiveIntensity; } });
    let dist = opts.dist || M3.dist || 6, rotY = opts.rotY ?? -.5, rotX = opts.rotX ?? .38, auto = opts.auto !== false, drag = null, sel = null, t0 = performance.now(), last = t0, raf = 0, alive = true;
    const resize = () => { const w = el.clientWidth || 300, h = el.clientHeight || 300; R.setSize(w, h, false); R.domElement.style.width = '100%'; R.domElement.style.height = '100%'; C.aspect = w / h; C.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();
    const pe = R.domElement;
    pe.addEventListener('pointerdown', e => { if (opts.static) return; drag = { x: e.clientX, y: e.clientY, ry: rotY, rx: rotX }; pe.setPointerCapture(e.pointerId); auto = false; });
    pe.addEventListener('pointermove', e => { if (!drag) return; rotY = drag.ry + (e.clientX - drag.x) * .01; rotX = Math.max(-.2, Math.min(1.2, drag.rx + (e.clientY - drag.y) * .006)); });
    pe.addEventListener('pointerup', () => drag = null); pe.addEventListener('pointercancel', () => drag = null);
    if (!opts.static) pe.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(2.5, Math.min(20, dist * (1 + Math.sign(e.deltaY) * .08))); }, { passive: false });
    const objsOf = k => (tags[k] || []);
    function highlight(k) {
      sel = k; const on = new Set(); objsOf(k).forEach(o => o.traverse(m => m.isMesh && on.add(m)));
      root.traverse(m => { if (!m.isMesh || !m.material.emissive) return; const mt = m.material;
        if (!k || k === 'all' || M3.noDim) { mt.opacity = m.userData.op; mt.transparent = m.userData.tr; mt.emissive.setHex(m.userData.em); mt.emissiveIntensity = m.userData.ei; mt.depthWrite = true; return; }
        if (on.has(m)) { mt.opacity = m.userData.op; mt.transparent = m.userData.tr; mt.depthWrite = true; } else { mt.transparent = true; mt.opacity = Math.min(m.userData.op, .2); mt.depthWrite = false; mt.emissive.setHex(m.userData.em); } });
      if (M3.sel && k) M3.sel(k); if (!k && M3.unsel) M3.unsel();
    }
    function loop(now) {
      if (!alive) return; raf = requestAnimationFrame(loop);
      if (!el.isConnected) { api.dispose(); return; }
      const t = Math.max(0, (now - t0) / 1000), dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = Math.max(last, now);
      if (auto) rotY += dt * (opts.spin ?? .25);
      pivot.rotation.set(0, rotY, 0); C.position.set(0, Math.sin(rotX) * dist, Math.cos(rotX) * dist); C.lookAt(0, opts.lookY ?? .6, 0);
      if (M3.update) M3.update(t, dt);
      if (sel && sel !== 'all' && !M3.noDim) { const k = .35 + Math.sin(t * 5) * .25; objsOf(sel).forEach(o => o.traverse(m => { if (m.isMesh && m.material.emissive) { m.material.emissive.setHex(0xffb347); m.material.emissiveIntensity = k; } })); }
      if (opts.onFrame) opts.onFrame(t, pivot);
      R.render(S, C);
    }
    raf = requestAnimationFrame(loop);
    const api = {
      parts: M3.parts || [], highlight,
      zoom: f => dist = Math.max(2.5, Math.min(20, dist * f)), reset: () => { dist = opts.dist || M3.dist || 6; rotY = -.5; rotX = .38; auto = true; highlight(null); },
      toggleAuto: () => (auto = !auto),
      dispose() { if (!alive) return; alive = false; cancelAnimationFrame(raf); ro.disconnect(); S.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const mp = o.material.map; if (mp && !(mp.userData && mp.userData.shared)) mp.dispose(); o.material.dispose(); } }); ENV.dispose(); R.dispose(); R.forceContextLoss && R.forceContextLoss(); R.domElement.remove(); const i = live.indexOf(api); if (i >= 0) live.splice(i, 1); }
    };
    live.push(api); return api;
  }

  /* ---------- сайттағы блоктар ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s || '').toLowerCase().replace(/[«»"]/g, '').trim();
  function partText(L, p) {
    if (p.t) return { t: p.t, p: p.p };
    const g = (L.glossary || []).find(x => norm(x.term) === norm(p.g)) || (L.glossary || []).find(x => norm(x.term).startsWith(norm(p.g)));
    return g ? { t: g.term + ' — ' + g.def, p: g.p } : { t: '', p: null };
  }
  function lessonModel(el, L, big) {
    const b = B[L.id]; if (!b) { el.remove(); return; }
    el.innerHTML = `<div class="m3"><div class="m3-head"><span class="m3-num">1</span><b>Интерактивті 3D модель</b><span class="mut">Сүйреп бұр · дөңгелекпен жақындат · бөлікті таңда</span></div>
      <div class="m3-body ${big ? 'big' : ''}"><div class="m3-stage"><div class="m3-canvas"></div><div class="m3-sel" hidden></div>
        <div class="m3-tools"><button data-a="auto" title="Айналдыру">⟳ Айналу</button><button data-a="in" title="Жақындату">＋</button><button data-a="out" title="Алыстату">－</button><button data-a="reset" title="Қалпына келтіру">⌂ Бастапқы</button><button data-a="fs" title="Толық экран">⛶ Толық экран</button></div></div>
        <div class="m3-side"><div class="m3-info"><small>ТАҢДАЛҒАН БӨЛІК</small><h3 data-n>Модельдің бөлігін таңда</h3><p data-t class="mut">Төмендегі батырманы басып, модельдің бөлігін белгіле. Сипаттамасы оқулықтан алынған.</p><div data-p></div></div>
        <div class="m3-parts" data-parts></div></div></div></div>`;
    const cv = el.querySelector('.m3-canvas'); const api = mount(cv, b, { ground: !SPACE.has(L.id) }); if (!api) return;
    const partsEl = el.querySelector('[data-parts]');
    partsEl.innerHTML = api.parts.map((p, i) => `<button data-i="${i}"><span>${esc(p.n)}</span><i>→</i></button>`).join('');
    const selBox = el.querySelector('.m3-sel');
    partsEl.querySelectorAll('button').forEach(btn => btn.onclick = () => {
      const p = api.parts[+btn.dataset.i]; const on = btn.classList.contains('on');
      partsEl.querySelectorAll('button').forEach(x => x.classList.remove('on'));
      if (on) { api.highlight(null); selBox.hidden = true; el.querySelector('[data-n]').textContent = 'Модельдің бөлігін таңда'; el.querySelector('[data-t]').textContent = ''; el.querySelector('[data-p]').innerHTML = ''; return; }
      btn.classList.add('on'); api.highlight(p.k); const x = partText(L, p);
      el.querySelector('[data-n]').textContent = p.n.replace(/^[^\wА-Яа-яӘәҒғҚқҢңӨөҰұҮүІіҺһЁё«]+/, '');
      el.querySelector('[data-t]').textContent = x.t; el.querySelector('[data-p]').innerHTML = x.p ? `<a class="pg" href="#/book/${x.p}">${x.p}-бет</a>` : '';
      selBox.hidden = false; selBox.textContent = '● ' + p.n;
      if (window.FX) FX.ok();
    });
    el.querySelectorAll('[data-a]').forEach(btn => btn.onclick = () => { const a = btn.dataset.a;
      if (a === 'auto') btn.classList.toggle('on', api.toggleAuto()); if (a === 'in') api.zoom(.85); if (a === 'out') api.zoom(1.18);
      if (a === 'reset') { api.reset(); partsEl.querySelectorAll('button').forEach(x => x.classList.remove('on')); selBox.hidden = true; }
      if (a === 'fs') { const s = el.querySelector('.m3-body'); if (document.fullscreenElement) document.exitFullscreen(); else if (s.requestFullscreen) s.requestFullscreen(); } });
    el.querySelector('[data-a="auto"]').classList.add('on');
  }
  function preview(el, id, opts = {}) { const b = B[id]; if (!b) return null; return mount(el, b, Object.assign({ static: true, spin: .35, ground: !SPACE.has(id) }, opts)); }
  const SPACE = new Set(['l19', 'l20', 'l21', 'l22', 'l24']);

  /* ---------- басты беттің 3D титулы ---------- */
  function hero(el) {
    return mount(el, () => {
      const r = grp(); const items = [];
      const add = (o, x, y, z, s, sp) => { at(o, x, y, z, s); const h = grp(o); r.add(h); items.push([h, o, x, y, z, sp, Math.random() * 6]); };
      add(K.earth(1), 3.5, .3, 0, 1.05, .3); add(K.sun(.35), 5.2, 2.3, -1.5, 1, .2); add(K.bird(0xff6f61), 5.3, .9, -.6, .55, .4); add(K.flask(), 5.4, -1, -.3, .55, .5);
      add(K.sprout(), 4.5, -2.6, .4, 1.1, .5); add(K.cactus(.6), 2.9, -2.7, -.4, 1, .3); add(K.drop(0x5fc6ff, 1), 1.8, -1.5, .5, .7, .6); add(K.molecule(), 1.3, .1, .6, .8, .7);
      add(K.planet(.5, ['#e8d29a', '#d0b070', '#efdcae', '#c8a868'], 0xd8c08a), 1.9, 1.7, -.4, .9, .4); add(K.magnet(), 3.6, 2.5, -.8, .45, .5); add(K.butterfly(0xffb347), .9, 2.4, .3, .75, .2);
      for (let i = 0; i < 26; i++) { const s = sph(.04 + Math.random() * .05, [0xffffff, 0xd9f2b6, 0xffe7a8][i % 3], { e: 0xffffff, ei: .4 }, 8); add(s, Math.random() * 6.5 - .3, (Math.random() - .5) * 6, -2 - Math.random() * 2, 1, .1); }
      return { root: r, update: (t) => items.forEach(([h, o, x, y, z, sp, ph]) => { h.position.y = Math.sin(t * .9 + ph) * .18; o.rotation.y = t * sp + ph; if (o.userData.wings) K.flap(o, t, 7); }) };
    }, { static: true, auto: false, dist: 9, rotX: .05, rotY: 0, lookY: 0, onFrame: (t, pivot) => { pivot.rotation.y = (hero.mx || 0) * .15; pivot.rotation.x = (hero.my || 0) * .08; } });
  }
  addEventListener('pointermove', e => { hero.mx = e.clientX / innerWidth - .5; hero.my = e.clientY / innerHeight - .5; });

  window.SCENE3D = { K, has: id => !!B[id], lessonModel, preview, hero, disposeAll: () => live.slice().forEach(a => a.dispose()), ok: hasGL };
})();
