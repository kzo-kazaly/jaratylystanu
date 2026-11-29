/* Басты беттің шынайы 3D титулы: процедуралық текстуралар, физикалық материалдар, шағылысу ортасы */
(function () {
  const T = window.THREE; if (!T || !window.SCENE3D || !SCENE3D.ok) return;

  /* ---------- шу (noise) ---------- */
  const hash = (x, y, z, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453; return h - Math.floor(h); };
  const sm = t => t * t * (3 - 2 * t);
  function vnoise(x, y, z, s) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    const l = (a, b, t) => a + (b - a) * t;
    const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz, s);
    return l(l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf), l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
  }
  function fbm(x, y, z, o = 5, s = 0) { let a = .5, f = 1, v = 0, n = 0; for (let i = 0; i < o; i++) { v += a * vnoise(x * f, y * f, z * f, s + i); n += a; a *= .5; f *= 2.03; } return v / n; }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  function sphereTex(w, h, fn) { // fn(px,py,pz,lat) -> [r,g,b,a]
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); const im = x.createImageData(w, h); const d = im.data;
    for (let j = 0; j < h; j++) { const lat = (.5 - (j + .5) / h) * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
      for (let i = 0; i < w; i++) { const lon = (i + .5) / w * Math.PI * 2; const c = fn(cl * Math.cos(lon), sl, cl * Math.sin(lon), lat); const k = (j * w + i) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = c[3] ?? 255; } }
    x.putImageData(im, 0, 0); return cv;
  }
  const tex = (cv, srgb = true) => { const t = new T.CanvasTexture(cv); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  function canvas(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); return cv; }

  /* ---------- текстуралар ---------- */
  function earthTextures() {
    const W = 768, H = 384; const hts = new Float32Array(W * H); let k = 0;
    const col = sphereTex(W, H, (x, y, z, lat) => {
      const e = fbm(x * 1.7 + 3, y * 1.7, z * 1.7, 5, 1), m = fbm(x * 3 + 9, y * 3, z * 3, 3, 7);
      hts[k++] = e; const L = Math.abs(lat), coast = .52;
      let c;
      if (e < coast) { const d = clamp((coast - e) / .14); c = mix([38, 112, 178], [8, 40, 98], d); }
      else { const hh = clamp((e - coast) / .2); const dry = clamp((m - .45) * 3) * clamp(1 - Math.abs(L - .4) * 2.2);
        c = mix([62, 128, 58], [190, 160, 98], dry); c = mix(c, [110, 96, 70], clamp((hh - .55) * 2.5)); if (hh > .85) c = mix(c, [240, 240, 240], (hh - .85) * 6); }
      const ice = clamp((L - 1.18 + (m - .5) * .25) * 8); c = mix(c, [236, 244, 250], ice);
      return [c[0], c[1], c[2]];
    });
    const rough = canvas(W, H, (x) => { const im = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { const v = hts[i] < .52 ? 60 : 225; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); });
    const bump = canvas(W, H, (x) => { const im = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { const v = Math.max(0, hts[i] - .5) * 900; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = Math.min(255, v); im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); });
    const clouds = sphereTex(512, 256, (x, y, z, lat) => { const n = fbm(x * 2.6 + 11, y * 4.2, z * 2.6, 5, 21); const a = clamp((n - .56) * 3.2) * 200; return [255, 255, 255, a]; });
    return { col: tex(col), rough: tex(rough, false), bump: tex(bump, false), clouds: tex(clouds) };
  }
  const sunTex = () => tex(sphereTex(512, 256, (x, y, z) => { const n = fbm(x * 9, y * 9, z * 9, 4, 33), g = fbm(x * 2, y * 2, z * 2, 3, 3); const c = mix([255, 150, 20], [255, 236, 140], clamp(n * 1.3 - .1 + g * .2)); return c; }));
  const saturnTex = () => tex(sphereTex(512, 256, (x, y, z, lat) => { const w = fbm(x * 3, y * 1.2, z * 3, 3, 5) * .25; const b = Math.sin((lat + w) * 22) * .5 + .5, b2 = Math.sin((lat + w) * 7 + 1) * .5 + .5;
    return mix(mix([216, 182, 128], [242, 222, 178], b), [176, 132, 86], b2 * .45); }));
  const moonTex = () => { const cr = []; for (let i = 0; i < 60; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.28, r = Math.sqrt(1 - u * u); cr.push([r * Math.cos(a), u, r * Math.sin(a), .03 + Math.random() * .12]); }
    return tex(sphereTex(384, 192, (x, y, z) => { let v = fbm(x * 4, y * 4, z * 4, 4, 51) * .5 + .35; const mare = fbm(x * 1.4 + 5, y * 1.4, z * 1.4, 3, 9); if (mare > .55) v -= .15;
      for (const c of cr) { const d = Math.hypot(x - c[0], y - c[1], z - c[2]); if (d < c[3]) { const q = d / c[3]; v += q > .8 ? .12 : -.1 * (1 - q); } }
      const g = clamp(v) * 230; return [g, g, g * .97]; })); };
  const ringTex = () => tex(canvas(512, 4, (x, w) => { for (let i = 0; i < w; i++) { const t = i / w; let a = .25 + fbm(t * 40, 0, 0, 3, 61) * .7; if (t > .55 && t < .6) a *= .1; if (t < .04 || t > .97) a *= .3;
    const c = mix([228, 206, 160], [170, 140, 100], fbm(t * 15, 3, 0, 2, 8)); x.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; x.fillRect(i, 0, 1, 4); } }));
  const leafTex = () => tex(canvas(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#2f7a2a'); g.addColorStop(.5, '#5ba83c'); g.addColorStop(1, '#2f7a2a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(210,240,170,.75)'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 0); x.stroke(); x.lineWidth = 2;
    for (let i = 0; i < 9; i++) { const y = h - 20 - i * 26; x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w * .3, y - 22, 6, y - 50); x.moveTo(w / 2, y); x.quadraticCurveTo(w * .7, y - 22, w - 6, y - 50); x.stroke(); } }));
  const noiseTex = (base, var_, sc = 6, s = 1) => tex(canvas(256, 256, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = fbm(i / w * sc, j / h * sc, s, 4, s); const c = mix(base, var_, n); const k = (j * w + i) * 4; im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); }));
  const wingTex = () => tex(canvas(256, 256, (x, w, h) => { x.fillStyle = '#ef8a1e'; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(20, h / 2, 10, 20, h / 2, 230); g.addColorStop(0, 'rgba(255,190,80,.6)'); g.addColorStop(1, 'rgba(200,80,0,.4)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#1a1208'; x.lineWidth = 6; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, h / 2); x.quadraticCurveTo(w * .5, h / 2 + (i - 2.5) * 30, w, (i + .5) * h / 6); x.stroke(); }
    x.lineWidth = 34; x.strokeRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { x.beginPath(); x.arc(w - 10 - (i % 2) * 10, 10 + i * 14, 3.5, 0, 7); x.fill(); x.beginPath(); x.arc(10 + i * 14, h - 10 - (i % 2) * 8, 3.5, 0, 7); x.fill(); } }));
  const glowTex = (inner, outer) => tex(canvas(256, 256, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, inner); g.addColorStop(.35, outer); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }));

  /* ---------- атмосфера жарқылы ---------- */
  const rimMat = (color, power = 2.6, k = 1.2) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.FrontSide,
    uniforms: { c: { value: new T.Color(color) }, p: { value: power }, k: { value: k } },
    vertexShader: 'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform vec3 c;uniform float p;uniform float k;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-max(dot(n,v),0.),p)*k;gl_FragColor=vec4(c*f,f);}' });

  /* ---------- нысандар ---------- */
  let ETX = null, STX = null;
  function earth() { const tx = ETX || (ETX = earthTextures()); const g = new T.Group();
    const e = new T.Mesh(new T.SphereGeometry(1, 96, 64), new T.MeshStandardMaterial({ map: tx.col, roughnessMap: tx.rough, roughness: 1, bumpMap: tx.bump, bumpScale: 2.2, metalness: 0 }));
    const cl = new T.Mesh(new T.SphereGeometry(1.015, 96, 64), new T.MeshStandardMaterial({ map: tx.clouds, transparent: true, depthWrite: false, roughness: 1 }));
    const at = new T.Mesh(new T.SphereGeometry(1.06, 64, 48), rimMat(0x6fc3ff, 2.4, 1.4));
    g.add(e, cl, at); g.rotation.z = .41; g.userData.spin = dt => { e.rotation.y += dt * .12; cl.rotation.y += dt * .16; }; return g; }
  function sun() { const g = new T.Group(); const m = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.MeshBasicMaterial({ map: STX || (STX = sunTex()) }));
    const s1 = new T.Sprite(new T.SpriteMaterial({ map: glowTex('rgba(255,230,140,1)', 'rgba(255,150,40,.45)'), blending: T.AdditiveBlending, depthWrite: false })); s1.scale.setScalar(4.2);
    g.add(s1, m); g.userData.spin = (dt, t) => { m.rotation.y += dt * .05; s1.material.opacity = .85 + Math.sin(t * 2) * .1; }; return g; }
  function saturn() { const g = new T.Group(); const p = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.MeshStandardMaterial({ map: saturnTex(), roughness: .8 }));
    const rg = new T.RingGeometry(1.35, 2.35, 160, 1); const pos = rg.attributes.position, uv = rg.attributes.uv; for (let i = 0; i < pos.count; i++) { const r = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (r - 1.35) / 1, .5); }
    const ring = new T.Mesh(rg, new T.MeshStandardMaterial({ map: ringTex(), transparent: true, side: T.DoubleSide, roughness: .9, depthWrite: false })); ring.rotation.x = -Math.PI / 2;
    g.add(p, ring); g.rotation.set(.45, 0, .25); g.userData.spin = dt => { p.rotation.y += dt * .2; }; return g; }
  function moon() { const m = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.MeshStandardMaterial({ map: moonTex(), roughness: 1 })); m.userData.spin = dt => m.rotation.y += dt * .1; return m; }
  function magnet() { const g = new T.Group();
    const path = new T.CurvePath(); path.add(new T.LineCurve3(new T.Vector3(-.5, -.75, 0), new T.Vector3(-.5, 0, 0))); path.add(new T.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => { const a = Math.PI - i / 16 * Math.PI; return new T.Vector3(Math.cos(a) * .5, Math.sin(a) * .5, 0); }))); path.add(new T.LineCurve3(new T.Vector3(.5, 0, 0), new T.Vector3(.5, -.75, 0)));
    const red = new T.MeshPhysicalMaterial({ color: 0xd8262b, roughness: .32, metalness: .05, clearcoat: 1, clearcoatRoughness: .08 });
    g.add(new T.Mesh(new T.TubeGeometry(path, 120, .2, 32), red));
    const steel = new T.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 1, roughness: .22 });
    [-.5, .5].forEach((x, i) => { const tip = new T.Mesh(new T.CylinderGeometry(.205, .205, .32, 40), steel); tip.position.set(x, -.9, 0); g.add(tip); const band = new T.Mesh(new T.CylinderGeometry(.208, .208, .05, 40), new T.MeshPhysicalMaterial({ color: i ? 0x2d5fd8 : 0xd8262b, clearcoat: 1, roughness: .3 })); band.position.set(x, -.74, 0); g.add(band); });
    g.userData.spin = (dt) => { g.rotation.y += dt * .4; }; return g; }
  function flask() { const g = new T.Group();
    const prof = [[0, 0], [.62, .01], [.68, .08], [.66, .3], [.22, .95], [.2, 1.45], [.25, 1.5], [.21, 1.53]].map(p => new T.Vector2(p[0], p[1]));
    const glass = new T.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: .15, roughness: .04, ior: 1.5, metalness: 0, transparent: true, side: T.DoubleSide, clearcoat: 1, envMapIntensity: 1.6 });
    g.add(new T.Mesh(new T.LatheGeometry(prof, 64), glass));
    const liq = [[0, .03], [.6, .04], [.63, .1], [.6, .3], [.42, .56], [0, .56]].map(p => new T.Vector2(p[0], p[1]));
    g.add(new T.Mesh(new T.LatheGeometry(liq, 64), new T.MeshPhysicalMaterial({ color: 0x3fd08a, transmission: .7, thickness: .8, roughness: .1, ior: 1.33, attenuationColor: new T.Color(0x0f9a5a), attenuationDistance: .6, transparent: true })));
    const bub = []; for (let i = 0; i < 7; i++) { const b = new T.Mesh(new T.SphereGeometry(.03 + Math.random() * .03, 16, 12), new T.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0, transparent: true })); b.userData.o = Math.random(); b.userData.x = (Math.random() - .5) * .5; g.add(b); bub.push(b); }
    g.userData.spin = (dt, t) => { bub.forEach(b => { const k = (t * .25 + b.userData.o) % 1; b.position.set(b.userData.x * (1 - k * .6), .08 + k * .45, (b.userData.o - .5) * .3); }); }; return g; }
  function drop() { const pts = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * .7; pts.push(new T.Vector2(Math.max(1e-4, Math.sin(a)), -Math.cos(a))); } pts.push(new T.Vector2(0, 1.55));
    const m = new T.Mesh(new T.LatheGeometry(pts, 64), new T.MeshPhysicalMaterial({ color: 0xcdeeff, transmission: 1, thickness: 1.4, roughness: 0, ior: 1.33, attenuationColor: new T.Color(0x3fa9e8), attenuationDistance: 1.2, clearcoat: 1, transparent: true, envMapIntensity: 1.8 }));
    m.userData.spin = (dt, t) => { m.scale.set(1 + Math.sin(t * 3) * .02, 1 - Math.sin(t * 3) * .02, 1 + Math.sin(t * 3) * .02); }; return m; }
  function cactusBody(r, h, ribs = 9) { const prof = []; for (let i = 0; i <= 24; i++) { const t = i / 24, y = t * h; const top = clamp((h - y) / (r * 1.1)); prof.push(new T.Vector2(Math.max(1e-3, r * Math.sqrt(top * (2 - top)) * (1 - t * .08)), y)); }
    const geo = new T.LatheGeometry(prof, 96); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .09 * Math.cos(a * ribs); p.setX(i, x * k); p.setZ(i, z * k); } geo.computeVertexNormals(); return geo; }
  function cactus() { const g = new T.Group(); const mat = new T.MeshStandardMaterial({ map: noiseTex([58, 128, 62], [96, 166, 84], 10, 4), roughness: .62 });
    const body = new T.Mesh(cactusBody(.4, 2), mat); g.add(body);
    const arm = (x, y, h, s) => { const a = new T.Mesh(cactusBody(.22, h, 8), mat); a.position.set(x, y, 0); g.add(a); const c = new T.Mesh(new T.CylinderGeometry(.18, .18, Math.abs(x) - .2, 24), mat); c.rotation.z = Math.PI / 2; c.position.set(x / 2 + s * .1, y + .08, 0); g.add(c); };
    arm(-.68, .55, .9, -1); arm(.66, .85, .75, 1);
    const sp = new T.InstancedMesh(new T.ConeGeometry(.012, .13, 5), new T.MeshStandardMaterial({ color: 0xf6efd2, roughness: .4 }), 120); const d = new T.Object3D(); let n = 0;
    for (let rI = 0; rI < 9; rI++) for (let k = 0; k < 13 && n < 120; k++) { const a = rI / 9 * Math.PI * 2, y = .15 + k * .14; const r = .4 * 1.09 * (y > 1.6 ? .7 : 1); d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); d.lookAt(Math.cos(a) * 5, y + .4, Math.sin(a) * 5); d.rotateX(Math.PI / 2); d.updateMatrix(); sp.setMatrixAt(n++, d.matrix); }
    sp.count = n; g.add(sp);
    const fl = new T.Group(); for (let i = 0; i < 8; i++) { const pet = new T.Mesh(new T.SphereGeometry(.09, 16, 12), new T.MeshPhysicalMaterial({ color: 0xff6fa0, roughness: .5, sheen: 1, sheenColor: new T.Color(0xffc0d8) })); pet.scale.set(1, .35, .5); const a = i / 8 * Math.PI * 2; pet.position.set(Math.cos(a) * .1, 0, Math.sin(a) * .1); pet.rotation.y = -a; pet.rotation.z = .5; fl.add(pet); }
    fl.add(new T.Mesh(new T.SphereGeometry(.05, 16, 12), new T.MeshStandardMaterial({ color: 0xffd23a }))); fl.position.y = 2.02; g.add(fl);
    g.userData.spin = dt => g.rotation.y += dt * .25; return g; }
  function leafGeo() { const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.32, .32, 0, .85); s.quadraticCurveTo(-.32, .32, 0, 0); const g = new T.ShapeGeometry(s, 24); const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, (x + .25) / .5, y / .85); p.setZ(i, Math.abs(x) * .45 - y * y * .25); } g.computeVertexNormals(); return g; }
  function sprout() { const g = new T.Group();
    const potProf = [[0, 0], [.55, 0], [.62, .05], [.72, .85], [.82, .88], [.82, 1.02], [.74, 1.02], [.7, .92], [0, .92]].map(p => new T.Vector2(p[0], p[1]));
    g.add(new T.Mesh(new T.LatheGeometry(potProf, 64), new T.MeshStandardMaterial({ map: noiseTex([178, 88, 48], [212, 120, 72], 8, 2), roughness: .88 })));
    const soilT = noiseTex([48, 32, 22], [92, 64, 40], 24, 9); const soil = new T.Mesh(new T.CircleGeometry(.71, 48), new T.MeshStandardMaterial({ map: soilT, bumpMap: soilT, bumpScale: 3, roughness: 1 })); soil.rotation.x = -Math.PI / 2; soil.position.y = .93; g.add(soil);
    const stem = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, .93, 0), new T.Vector3(.04, 1.3, 0), new T.Vector3(-.02, 1.7, .02), new T.Vector3(0, 1.95, 0)]), 32, .045, 12), new T.MeshStandardMaterial({ color: 0x4f9a3a, roughness: .5 })); g.add(stem);
    const lm = new T.MeshPhysicalMaterial({ map: leafTex(), side: T.DoubleSide, roughness: .45, sheen: .5, sheenColor: new T.Color(0xc8f0a0) }); const lg = leafGeo();
    [[1.95, .7, 1.1], [1.95, -.7 + Math.PI, 1.1], [1.45, 1.4, .8], [1.25, -1.6, .7]].forEach(([y, a, s]) => { const l = new T.Mesh(lg, lm); l.position.set(0, y, 0); l.rotation.set(0, a, -1.05); l.scale.setScalar(s); g.add(l); });
    g.userData.spin = (dt, t) => { g.rotation.y = Math.sin(t * .4) * .5; }; return g; }
  function molecule() { const g = new T.Group(); const O = new T.MeshPhysicalMaterial({ color: 0xe8443a, roughness: .2, clearcoat: 1 }), H = new T.MeshPhysicalMaterial({ color: 0xf6f8fa, roughness: .2, clearcoat: 1 });
    const o = new T.Mesh(new T.SphereGeometry(.42, 48, 32), O); g.add(o); [[-1, 1], [1, 1]].forEach(([s]) => { const h = new T.Mesh(new T.SphereGeometry(.26, 40, 28), H); h.position.set(s * .44, .3, 0); g.add(h); });
    g.userData.spin = dt => { g.rotation.y += dt * .7; g.rotation.x += dt * .3; }; return g; }
  function butterfly() { const g = new T.Group(); const wm = new T.MeshStandardMaterial({ map: wingTex(), side: T.DoubleSide, roughness: .6 });
    const wing = (fore) => { const s = new T.Shape(); if (fore) { s.moveTo(0, 0); s.bezierCurveTo(.3, .55, .95, .6, .9, .2); s.bezierCurveTo(.85, .05, .35, -.05, 0, 0); } else { s.moveTo(0, 0); s.bezierCurveTo(.5, -.05, .75, -.45, .45, -.6); s.bezierCurveTo(.2, -.65, .05, -.3, 0, 0); }
      const geo = new T.ShapeGeometry(s, 20); const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / .95, (p.getY(i) + .65) / 1.3); return geo; };
    const L = new T.Group(), R = new T.Group(); [true, false].forEach(f => { const a = new T.Mesh(wing(f), wm); L.add(a); const b = new T.Mesh(wing(f), wm); b.scale.x = -1; R.add(b); });
    const body = new T.Mesh(new T.CapsuleGeometry(.04, .55, 6, 12), new T.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .7 })); body.rotation.z = Math.PI / 2; body.rotation.y = Math.PI / 2;
    const bw = new T.Group(); bw.add(L, R); bw.rotation.x = -Math.PI / 2; g.add(bw, body); g.rotation.y = .6;
    g.userData.spin = (dt, t) => { const a = Math.sin(t * 8) * .9; L.rotation.y = a; R.rotation.y = -a; }; return g; }

  /* ---------- шағылысу ортасы ---------- */
  function envMap(R) { const s = new T.Scene(); const sky = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, map: tex(canvas(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#bfeccd'); g.addColorStop(.6, '#2e9a58'); g.addColorStop(1, '#0d4a2e'); x.fillStyle = g; x.fillRect(0, 0, w, h); })) }));
    s.add(sky); [[6, 8, 4, 6], [-8, 5, -3, 4], [0, 10, -8, 5]].forEach(([x, y, z, sz]) => { const p = new T.Mesh(new T.PlaneGeometry(sz, sz), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); p.material.color.multiplyScalar(4); s.add(p); });
    const pm = new T.PMREMGenerator(R); const rt = pm.fromScene(s, .02); pm.dispose(); return rt.texture; }

  /* ---------- титул ---------- */
  const live = [];
  function hero(el) {
    const R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
    el.appendChild(R.domElement);
    const S = new T.Scene(); S.environment = envMap(R); const C = new T.PerspectiveCamera(34, 1, .1, 100); C.position.set(0, 0, 13);
    S.add(new T.HemisphereLight(0xffffff, 0x2a6a40, .7)); const key = new T.DirectionalLight(0xfff1dc, 2.6); key.position.set(-6, 6, 7); S.add(key); const rim = new T.DirectionalLight(0xbfe6ff, 1.6); rim.position.set(6, 2, -6); S.add(rim);
    const items = []; const put = (o, x, y, z, s, ph = Math.random() * 6) => { const h = new T.Group(); o.scale.multiplyScalar(s); h.add(o); h.position.set(x, y, z); h.userData = { y, ph, o }; S.add(h); items.push(h); return o; };
    put(earth(), 3.6, .25, 0, 1.55); put(sun(), 6.3, 2.9, -3, .7); put(saturn(), 1.55, 1.95, -1.2, .55); put(moon(), 6.15, .75, .4, .3);
    put(magnet(), 3.65, 2.85, -.6, .55); put(drop(), 1.5, -1.9, .6, .24); put(molecule(), .95, .1, .8, .55); put(flask(), 6.2, -1.75, -.6, .72);
    put(cactus(), 2.95, -3.25, -.4, .62); put(sprout(), 4.75, -3.1, .4, .82); put(butterfly(), 1.2, 3.0, .6, .8);
    const bubM = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transmission: 1, thickness: .2, ior: 1.33, clearcoat: 1, transparent: true });
    for (let i = 0; i < 16; i++) put(new T.Mesh(new T.SphereGeometry(.06 + Math.random() * .07, 24, 16), bubM), Math.random() * 7 - .2, Math.random() * 6 - 3, -1 - Math.random() * 2, 1);
    const dust = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 300 }, () => [(Math.random() - .3) * 16, (Math.random() - .5) * 9, -3 - Math.random() * 4]).flat(), 3)),
      new T.PointsMaterial({ size: .05, color: 0xeaffd8, transparent: true, opacity: .7, map: glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,.3)'), depthWrite: false, blending: T.AdditiveBlending })); S.add(dust);
    let mx = 0, my = 0, alive = true, raf = 0, t0 = performance.now(), last = t0;
    const onMove = e => { const r = el.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; }; addEventListener('pointermove', onMove);
    const resize = () => { const w = el.clientWidth || 600, h = el.clientHeight || 400; R.setSize(w, h, false); R.domElement.style.width = '100%'; R.domElement.style.height = '100%'; C.aspect = w / h;
      C.position.x = w / h > 1.4 ? 0 : 2.6; C.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();
    function loop(now) { if (!alive) return; raf = requestAnimationFrame(loop); if (!el.isConnected) return api.dispose();
      const t = Math.max(0, (now - t0) / 1000), dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = Math.max(last, now);
      items.forEach(h => { h.position.y = h.userData.y + Math.sin(t * .8 + h.userData.ph) * .12; const o = h.userData.o; if (o.userData.spin) o.userData.spin(dt, t); });
      dust.rotation.y = t * .01; S.rotation.y += ((mx * .12) - S.rotation.y) * .05; S.rotation.x += ((my * .06) - S.rotation.x) * .05;
      R.render(S, C); }
    raf = requestAnimationFrame(loop);
    const api = { dispose() { if (!alive) return; alive = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', onMove);
      S.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { ['map', 'roughnessMap', 'bumpMap'].forEach(k => m[k] && m[k].dispose()); m.dispose(); } }); if (S.environment) S.environment.dispose(); R.dispose(); R.forceContextLoss && R.forceContextLoss(); R.domElement.remove(); } };
    live.push(api); return api;
  }
  /* сабақ модельдеріндегі Жер мен Күнді де шынайы нұсқаға ауыстыру */
  if (SCENE3D.K) { const K = SCENE3D.K;
    K.earth = (r = 1) => { const g = earth(); g.scale.setScalar(r); const w = new T.Group(); w.add(g); return w; };
    K.sun = (r = 1) => { const g = sun(); g.scale.setScalar(r); const w = new T.Group(); w.add(g); return w; }; }
  const oldDispose = SCENE3D.disposeAll;
  SCENE3D.disposeAll = () => { oldDispose(); live.splice(0).forEach(a => a.dispose()); };
  SCENE3D.hero = hero;
})();
