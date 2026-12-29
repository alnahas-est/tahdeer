// Things that look ordinary from the front and hide a small world behind them.
// Each builder returns {root, update(t, k)}: t = seconds in the scene, k = 0..1 how far it has turned.
import * as THREE from 'three';
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: 0.7, ...o});
export const goldM = new THREE.MeshStandardMaterial({color: 0xf2b532, metalness: 0.9, roughness: 0.24});
export function mesh(g, m, p = [0, 0, 0], s = [1, 1, 1], parent) {
  const x = new THREE.Mesh(g, m); x.position.set(...p); x.scale.set(...s); x.castShadow = x.receiveShadow = true; if (parent) parent.add(x); return x;
}
export const grp = (p, parent) => { const g = new THREE.Group(); g.position.set(...p); parent && parent.add(g); return g; };
export const sph = (r = 1, a = 24, b = 16) => new THREE.SphereGeometry(r, a, b);
export function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
export const glowTex = tex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export function glow(c, size, p, parent, op = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending}));
  s.scale.setScalar(size); s.position.set(...p); parent.add(s); return s;
}
export function label(txt, {size = 200, color = '#fff', weight = 900, w = 1024, h = 320, stroke} = {}) {
  return tex(w, h, g => { g.font = `${weight} ${size}px Cairo`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = /[\u0600-\u06ff]/.test(txt) ? 'rtl' : 'ltr';
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = size * 0.12; g.lineJoin = 'round'; g.strokeText(txt, w / 2, h / 2); } g.fillStyle = color; g.fillText(txt, w / 2, h / 2); });
}
// half shell: closed profile [[r,y]...] revolved, open at the back, with cut faces
export function shell(outer, inner, m, cut, half = 1.72) {
  const g = new THREE.Group(), prof = [...outer, ...[...inner].reverse(), outer[0]];
  const lg = new THREE.LatheGeometry(outer.map(p => new THREE.Vector2(...p)), 96, -half, half * 2);
  const li = new THREE.LatheGeometry([outer[outer.length - 1], ...[...inner].reverse()].map(p => new THREE.Vector2(...p)), 96, -half, half * 2);
  const mo = m.clone(); mo.side = THREE.DoubleSide; mesh(lg, mo, undefined, undefined, g);
  const mi = (cut.inner || mat(0x1c1206)); mi.side = THREE.DoubleSide; const im = mesh(li, mi, undefined, undefined, g); im.castShadow = false;
  const sh = new THREE.Shape(prof.map(p => new THREE.Vector2(...p)));
  for (const a of [-half, half]) { const f = mesh(new THREE.ShapeGeometry(sh), cut.face, undefined, undefined, g); f.material.side = THREE.DoubleSide; f.rotation.y = a - Math.PI / 2; }
  return g;
}
const sky = (stops, stars) => new THREE.MeshBasicMaterial({side: THREE.DoubleSide, map: tex(1024, 512, (g, w, h) => {
  const r = g.createLinearGradient(0, 0, 0, h); stops.forEach((c, i) => r.addColorStop(i / (stops.length - 1), c)); g.fillStyle = r; g.fillRect(0, 0, w, h);
  for (let i = 0; i < stars; i++) { g.fillStyle = `rgba(255,245,210,${0.3 + rnd() * 0.7})`; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.75, 0.8 + rnd() * 2.2, 0, 7); g.fill(); } })});

// ---------- coffee cup / shepherd ----------
export function cup() {
  const root = new THREE.Group(), body = grp([0, 0, 0], root);
  const out = [[0, 0], [0.62, 0], [0.66, 0.06], [0.6, 0.14], [0.86, 0.5], [1.12, 1.05], [1.27, 1.65], [1.34, 2.15], [1.33, 2.2]];
  const inn = [[0, 0.16], [0.52, 0.2], [0.76, 0.55], [1.02, 1.08], [1.17, 1.66], [1.24, 2.15], [1.27, 2.2]];
  const porc = new THREE.MeshPhysicalMaterial({color: 0xfffaf0, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08});
  porc.map = tex(2048, 1024, (g, w, h) => { g.fillStyle = '#fff8ea'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e0a11c'; g.fillRect(0, 20, w, 26); g.fillRect(0, 480, w, 14); g.fillRect(0, 168, w, 14);
    for (let i = 0; i < 16; i++) { const x = (i + 0.5) * w / 16, y = 330; for (const [r, c] of [[118, '#e0a11c'], [92, '#fff8ea'], [66, '#25a39c'], [26, '#ffc21a']]) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g.lineTo(x + r * 0.62 * Math.cos(a), y + r * Math.sin(a)); } g.fill(); } } });
  const inner = sky(['#0a1236', '#1c2a63', '#54407e', '#c07a4a'], 170);
  body.add(shell(out, inn, porc, {inner, face: goldM.clone()}));
  // coffee
  const cof = mesh(new THREE.CylinderGeometry(1.225, 1.2, 0.03, 64), new THREE.MeshPhysicalMaterial({color: 0x3b1c08, roughness: 0.12, clearcoat: 1}), [0, 2.04, 0], undefined, body);
  mesh(new THREE.TorusGeometry(1.2, 0.03, 8, 64), mat(0xa86a2c), [0, 2.055, 0], undefined, body).rotation.x = Math.PI / 2;
  const steam = [...Array(9)].map((_, i) => glow(0xffffff, 1, [0, 2.3, 0], root, 0.2)); steam.forEach(s => s.material.blending = THREE.NormalBlending);
  // the world behind
  const w = grp([0, 0, 0], body); w.rotation.y = Math.PI;
  mesh(new THREE.CylinderGeometry(0.8, 0.5, 0.46, 48), mat(0x7a5a30), [0, 0.42, 0], undefined, w); mesh(sph(1, 48, 24), mat(0x6f7a3a), [0, 0.62, 0], [0.8, 0.13, 0.8], w);
  mesh(sph(1, 48, 24), mat(0x4d5a33), [-0.32, 0.66, -0.4], [0.44, 0.24, 0.32], w);
  const moon = mesh(sph(0.13), new THREE.MeshBasicMaterial({color: 0xfff0c0}), [0.42, 1.66, -0.55], undefined, w); moon.castShadow = false; glow(0xffd890, 0.95, [0.42, 1.66, -0.5], w, 0.8);
  // bush with red coffee cherries
  const bush = grp([-0.52, 0.72, 0.08], w); mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.45, 8), mat(0x5b3a1c), [0, 0.08, 0], undefined, bush);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.2 * Math.sqrt(rnd()); mesh(sph(0.12, 12, 8), mat(i % 2 ? 0x2f7d3b : 0x3f9a48), [Math.cos(a) * r, 0.36 + rnd() * 0.36, Math.sin(a) * r * 0.8], [1, 0.8, 1], bush); }
  for (let i = 0; i < 20; i++) { const a = rnd() * 6.3; mesh(sph(0.03, 10, 8), new THREE.MeshPhysicalMaterial({color: 0xe0231c, roughness: 0.25, clearcoat: 1, emissive: 0x500500}), [Math.cos(a) * 0.24, 0.32 + rnd() * 0.42, 0.06 + Math.abs(Math.sin(a)) * 0.22], undefined, bush); }
  const goats = [[-0.08, 0.7, 0.42, 0xfdf6e6, 0], [0.42, 0.66, 0.34, 0x9a5a2c, 1.3], [0.12, 0.9, -0.12, 0x2f2a2a, 2.4]].map(([x, y, z, c, ph], n) => {
    const g = grp([x, y, z], w), m = mat(c, {roughness: 0.95}), dk = mat(0x3a2a20);
    mesh(new THREE.CapsuleGeometry(0.085, 0.14, 6, 14), m, [0, 0.13, 0], undefined, g).rotation.z = Math.PI / 2;
    const hd = grp([0.15, 0.24, 0], g); mesh(sph(0.065), m, [0.02, 0, 0], [1.25, 0.95, 0.9], hd); mesh(new THREE.ConeGeometry(0.022, 0.08, 8), m, [0.07, -0.07, 0], [1, -1, 1], hd);
    for (const s of [-1, 1]) { mesh(new THREE.ConeGeometry(0.016, 0.13, 8), goldM, [-0.02, 0.09, s * 0.03], undefined, hd).rotation.z = 0.5; mesh(sph(0.026, 8, 6), m, [-0.02, 0.01, s * 0.075], [0.6, 0.4, 1.4], hd); mesh(sph(0.017, 10, 8), mat(0xffffff, {roughness: 0.2}), [0.055, 0.025, s * 0.045], undefined, hd); mesh(sph(0.009, 8, 6), mat(0), [0.068, 0.025, s * 0.052], undefined, hd); }
    const legs = []; for (const lx of [-0.09, 0.09]) for (const s of [-1, 1]) { const l = grp([lx, 0.08, s * 0.045], g); mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.13, 6), dk, [0, -0.06, 0], undefined, l); legs.push(l); }
    g.rotation.y = n === 1 ? 2.7 : n === 2 ? 0.4 : -0.25; return {g, hd, legs, y, ph, ry: g.rotation.y};
  });
  // shepherd
  const sp = grp([0.62, 0.66, -0.02], w); mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.4, 16), mat(0x9b6a3a), [0, 0.2, 0], undefined, sp); mesh(new THREE.TorusGeometry(0.095, 0.014, 6, 24), mat(0x25a39c), [0, 0.22, 0], undefined, sp).rotation.x = Math.PI / 2;
  const shd = grp([0, 0.47, 0], sp); mesh(sph(0.075), mat(0xb97a4c), undefined, undefined, shd); mesh(sph(0.088), mat(0xf6ecd6), [0, 0.035, -0.012], [1, 0.75, 1], shd); mesh(new THREE.TorusGeometry(0.07, 0.024, 8, 24), mat(0xe8d9b4), [0, 0.04, 0], undefined, shd).rotation.x = 1.4;
  for (const s of [-1, 1]) mesh(sph(0.011, 8, 6), mat(0), [s * 0.028, 0, 0.071], undefined, shd); mesh(sph(0.02, 8, 6), mat(0x4a1a12), [0, -0.035, 0.066], [1, 1.2, 0.5], shd);
  const arms = [-1, 1].map(s => { const a = grp([s * 0.06, 0.36, 0], sp); mesh(new THREE.CapsuleGeometry(0.022, 0.15, 4, 8), mat(0x9b6a3a), [0, 0.09, 0], undefined, a); mesh(sph(0.026, 10, 8), mat(0xb97a4c), [0, 0.19, 0], undefined, a); return {a, s}; });
  const li = new THREE.PointLight(0xffc27a, 5, 5, 1.6); li.position.set(0.1, 1.55, 0.75); w.add(li); const lm = new THREE.PointLight(0x7f9cff, 2.5, 4, 1.6); lm.position.set(0.4, 1.5, -0.2); w.add(lm);
  return {root, body, update(t, k) {
    li.intensity = 6 * k; lm.intensity = 3 * k;
    steam.forEach((s, i) => { const u = (t * 0.32 + i / 9) % 1; s.position.set(Math.sin(u * 6 + i * 2) * 0.22 + (i % 3 - 1) * 0.35, 2.15 + u * 1.5, 0); s.scale.set(0.5 + u * 0.9, 0.9 + u, 1); s.material.opacity = Math.sin(u * Math.PI) * 0.2; });
    for (const g of goats) { const h = Math.abs(Math.sin(t * 5.2 + g.ph)); g.g.position.y = g.y + h * 0.2; g.g.rotation.z = Math.sin(t * 5.2 * 2 + g.ph) * 0.18; g.g.rotation.y = g.ry + Math.sin(t * 2 + g.ph) * 0.35; g.hd.rotation.z = Math.sin(t * 10.4 + g.ph) * 0.25; g.legs.forEach((l, i) => l.rotation.z = (i < 2 ? -1 : 1) * h * 0.8); }
    shd.rotation.y = Math.sin(t * 5) * 0.45; for (const {a, s} of arms) a.rotation.z = -s * (0.45 + Math.sin(t * 9 + s) * 0.3); sp.position.y = 0.66 + Math.abs(Math.sin(t * 6)) * 0.03;
  }};
}

// ---------- zero ----------
export function zero() {
  const root = new THREE.Group(), body = grp([0, 1.35, 0], root);
  const el = (a, b, cls) => new cls([...Array(96)].map((_, i) => new THREE.Vector2(a * Math.cos(i / 96 * 6.28319), b * Math.sin(i / 96 * 6.28319))));
  const s = el(1.02, 1.4, THREE.Shape); s.holes.push(el(0.62, 0.98, THREE.Path));
  const dark = new THREE.MeshPhysicalMaterial({color: 0x1a1008, roughness: 0.28, clearcoat: 1, metalness: 0.2});
  const eg = o => { const g = new THREE.ExtrudeGeometry(s, {curveSegments: 72, bevelEnabled: true, bevelSegments: 8, ...o}); return g; };
  mesh(eg({depth: 0.2, bevelThickness: 0.1, bevelSize: 0.09}), dark, [0, 0, 0.02], undefined, body);
  mesh(eg({depth: 0.2, bevelThickness: 0.1, bevelSize: 0.09}), goldM, [0, 0, -0.24], undefined, body);
  const plaque = el(0.6, 0.96, THREE.Shape);
  const back = grp([0, 0, 0], body); back.rotation.y = Math.PI;
  const globe = grp([0, 0, 0], body);
  const gm = mesh(sph(0.56, 48, 32), new THREE.MeshStandardMaterial({roughness: 0.45, metalness: 0.2, map: tex(1024, 512, (g, w, h) => { g.fillStyle = '#176d78'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c14a';
    const B = [[520, 250, 70, 95], [500, 190, 60, 40], [560, 150, 120, 50], [690, 170, 130, 75], [780, 330, 45, 28], [230, 160, 85, 60], [280, 320, 42, 80], [180, 120, 60, 35], [610, 220, 32, 38]];
    for (const [x, y, a, b] of B) for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(x + (rnd() - 0.5) * a * 1.5, y + (rnd() - 0.5) * b * 1.5, 10 + rnd() * Math.min(a, b) * 0.4, 0, 7); g.fill(); } })}), undefined, undefined, globe);
  const sf = mesh(new THREE.PlaneGeometry(1.9, 0.9), new THREE.MeshBasicMaterial({map: label('صِفر', {size: 340, color: '#ffd45a', w: 1024, h: 512}), transparent: true, depthWrite: false}), [0, 0, 0.62], undefined, back); sf.castShadow = false; sf.renderOrder = 5;
  const halo = glow(0xffb020, 3.4, [0, 0, -0.1], back, 0.5);
  const orbit = grp([0, 1.35, 0], root), W = ['zero', 'chiffre', 'cifra', 'cipher', 'Ziffer'];
  const labs = W.map((x, i) => { const sm = new THREE.Sprite(new THREE.SpriteMaterial({map: label(x, {size: 170, color: '#fff3d0', w: 900, h: 280}), transparent: true, depthWrite: true, alphaTest: 0.05})); orbit.add(sm); return sm; });
  const ring = mesh(new THREE.TorusGeometry(1.3, 0.012, 8, 120), new THREE.MeshBasicMaterial({color: 0xffc21a, transparent: true}), undefined, undefined, orbit); ring.rotation.x = Math.PI / 2; orbit.rotation.x = 0.16; ring.castShadow = false;
  return {root, body, spinAt: 99, update(t, k) {
    const o = Math.min(1, Math.max(0, (t - this.spinAt) / 0.7)), e = o * o * (3 - 2 * o);
    globe.scale.setScalar(0.001 + e); gm.rotation.y = t * 1.6; sf.material.opacity = k * (1 - e); sf.scale.setScalar(1 + e * 0.6); halo.material.opacity = 0.55 * k;
    ring.material.opacity = 0.7 * e; ring.scale.setScalar(0.4 + 0.6 * e);
    labs.forEach((l, i) => { const a = i / labs.length * 6.283 + (t - this.spinAt) * 1.5, r = 1.3 * (0.4 + 0.6 * e), z = Math.cos(a); l.position.set(Math.sin(a) * r, 0, z * r); const q = 0.75 + z * 0.3; l.scale.set(1.25 * q, 0.389 * q, 1); l.material.opacity = e * (0.45 + 0.55 * (z * 0.5 + 0.5)); });
  }};
}

// ---------- honey jar / tomb ----------
export function jar() {
  const root = new THREE.Group(), body = grp([0, 0, 0], root);
  const out = [[0, 0], [0.78, 0], [0.86, 0.08], [1.18, 0.6], [1.3, 1.15], [1.22, 1.68], [0.92, 2.08], [0.74, 2.24], [0.74, 2.42], [0.84, 2.48]];
  const inn = [[0, 0.1], [0.74, 0.12], [1.08, 0.62], [1.2, 1.15], [1.12, 1.64], [0.84, 2.0], [0.64, 2.2], [0.64, 2.44], [0.74, 2.48]];
  const am = new THREE.MeshPhysicalMaterial({color: 0xe07c06, roughness: 0.12, clearcoat: 1, metalness: 0.1, emissive: 0x8a3a00, emissiveIntensity: 0.25});
  const wallM = new THREE.MeshStandardMaterial({roughness: 0.8, map: tex(2048, 1024, (g, w, h) => { g.fillStyle = '#c98f3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,220,150' : '80,45,10'},.09)`; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 20, 4); }
    g.strokeStyle = g.fillStyle = '#4a2408'; g.lineWidth = 7; g.lineCap = 'round';
    for (let y = 130; y < h - 80; y += 150) { g.fillRect(0, y + 66, w, 6); for (let x = 40; x < w; x += 96) { const k = Math.floor(rnd() * 7); g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = ['#4a2408', '#14606a', '#8c2414'][Math.floor(rnd() * 3)]; g.beginPath();
      if (k === 0) { g.ellipse(0, -18, 11, 16, 0, 0, 7); g.moveTo(0, 0); g.lineTo(0, 42); g.moveTo(-20, 10); g.lineTo(20, 10); g.stroke(); }
      if (k === 1) { for (let q = 0; q < 3; q++) { g.moveTo(-32, q * 18 - 10); for (let i = 1; i < 9; i++) g.lineTo(-32 + i * 8, q * 18 - 10 + (i % 2 ? -8 : 0)); } g.stroke(); }
      if (k === 2) { g.ellipse(0, 0, 32, 14, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(-6, 14); g.lineTo(-12, 40); g.moveTo(10, 13); g.quadraticCurveTo(24, 40, 34, 30); g.stroke(); }
      if (k === 3) { g.ellipse(0, 6, 26, 14, 0.3, 0, 7); g.fill(); g.beginPath(); g.arc(22, -16, 9, 0, 7); g.fill(); g.beginPath(); g.moveTo(-4, 18); g.lineTo(-4, 42); g.moveTo(8, 18); g.lineTo(8, 42); g.moveTo(30, -16); g.lineTo(42, -12); g.stroke(); }
      if (k === 4) { g.arc(0, 0, 20, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); }
      if (k === 5) { g.moveTo(-26, 34); g.lineTo(0, -26); g.lineTo(26, 34); g.closePath(); g.stroke(); }
      if (k === 6) { for (let i = 0; i < 3; i++) { g.moveTo(-16 + i * 16, -24); g.lineTo(-16 + i * 16, 38); } g.stroke(); } g.restore(); } } })});
  wallM.map.wrapS = THREE.RepeatWrapping;
  const wallI = wallM; body.add(shell(out, inn, am, {inner: wallI, face: goldM.clone()}));
  const lid = mesh(new THREE.CylinderGeometry(0.9, 0.92, 0.26, 64), mat(0x6b3f1a, {roughness: 0.55}), [0, 2.6, 0], undefined, body); mesh(new THREE.TorusGeometry(0.91, 0.03, 8, 64), goldM, [0, 2.5, 0], undefined, body).rotation.x = Math.PI / 2; mesh(sph(0.13), goldM, [0, 2.8, 0], undefined, body);
  // drips
  const hm = new THREE.MeshPhysicalMaterial({color: 0xffb21c, roughness: 0.06, clearcoat: 1, emissive: 0xb06000, emissiveIntensity: 0.4});
  const drips = [[-0.75, 0.55], [-0.4, 0.95], [0.02, 0.7], [0.42, 1.1], [0.8, 0.6]].map(([a, l]) => { const g = grp([0, 0, 0], body); const c = new THREE.CatmullRomCurve3([[0.76, 2.42], [0.8, 2.22], [0.97, 2.08], [1.26, 1.7], [1.34, 1.2]].map(([r, y]) => new THREE.Vector3(0, y, r))); const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c.getPoints(30).slice(0, Math.max(6, Math.round(28 * l)))), 24, 0.065, 10), hm, undefined, undefined, g); const e = c.getPoints(30)[Math.max(6, Math.round(28 * l)) - 1]; mesh(sph(0.1), hm, [e.x, e.y, e.z], [1, 1.35, 0.8], g); g.rotation.y = a; return g; });
  // hex label on the front
  const lb = mesh(new THREE.CylinderGeometry(1.325, 1.335, 0.86, 48, 1, true, -0.42, 0.84), new THREE.MeshStandardMaterial({transparent: true, roughness: 0.6, map: tex(1024, 820, (g, w, h) => { const p = (R, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g.lineTo(w / 2 + R * 1.05 * Math.cos(a), h / 2 + R * Math.sin(a)); } g.fill(); }; p(400, '#1a1306'); p(365, '#ffc21a'); p(345, '#1a1306'); g.font = '900 270px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffc21a'; g.fillText('عسل', w / 2, h / 2 - 10); })}), [0, 0.98, 0.02], undefined, body); lb.castShadow = false;
  // tomb
  const w = grp([0, 0, 0], body); w.rotation.y = Math.PI;
  mesh(new THREE.CylinderGeometry(1.0, 0.8, 0.3, 48), mat(0x8a5e2a), [0, 0.22, 0], undefined, w); mesh(new THREE.BoxGeometry(0.72, 0.16, 0.5), mat(0x6e451b), [0, 0.44, -0.1], undefined, w);
  const m = grp([0, 0.5, -0.1], w), blue = mat(0x1a4fa0, {roughness: 0.35});
  mesh(new THREE.CapsuleGeometry(0.27, 0.72, 10, 32), goldM, [0, 0.52, 0], [1, 1, 0.75], m); for (let i = 0; i < 6; i++) mesh(new THREE.TorusGeometry(0.272, 0.016, 8, 40), blue, [0, 0.2 + i * 0.09, 0], [1, 0.76, 1], m).rotation.x = Math.PI / 2;
  const hd = grp([0, 1.02, 0.05], m); mesh(sph(0.24), blue, [0, 0.03, -0.04], [1.1, 1.05, 0.9], hd); for (let i = -3; i <= 3; i++) mesh(new THREE.TorusGeometry(0.25, 0.013, 6, 32), goldM, [0, 0.03 + i * 0.055, -0.04], [Math.sqrt(1 - (i / 4.4) ** 2) * 1.08, Math.sqrt(1 - (i / 4.4) ** 2) * 0.92, 1], hd).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) mesh(new THREE.CapsuleGeometry(0.06, 0.24, 6, 12), blue, [s * 0.19, -0.23, 0.08], undefined, hd);
  mesh(sph(0.165), goldM, [0, 0.0, 0.09], [0.95, 1.12, 0.8], hd); for (const s of [-1, 1]) { mesh(sph(0.036, 12, 8), mat(0xffffff, {roughness: 0.2}), [s * 0.062, 0.03, 0.208], [1.3, 0.7, 0.4], hd); mesh(sph(0.018, 10, 8), mat(0), [s * 0.062, 0.03, 0.222], undefined, hd); } mesh(new THREE.CapsuleGeometry(0.022, 0.12, 4, 8), blue, [0, -0.24, 0.17], undefined, hd); mesh(sph(0.03, 10, 8), mat(0xc22a1a, {emissive: 0x500000}), [0, 0.2, 0.17], undefined, hd);
  const fl = [-0.72, 0.72].map(x => { const g = grp([x, 0.42, 0.2], w); mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.62, 10), mat(0x3a220c), [0, 0.3, 0], undefined, g); mesh(new THREE.CylinderGeometry(0.09, 0.045, 0.1, 14), goldM, [0, 0.62, 0], undefined, g); const f = mesh(new THREE.ConeGeometry(0.065, 0.26, 14), new THREE.MeshBasicMaterial({color: 0xffc74a}), [0, 0.8, 0], undefined, g); f.castShadow = false; const gl = glow(0xff8a20, 0.9, [0, 0.8, 0], g, 0.9); const l = new THREE.PointLight(0xff9a3a, 4, 4, 1.7); l.position.set(0, 0.85, 0.25); g.add(l); return {f, gl, l}; });
  const pots = [[-0.42, 0.4], [0.42, 0.42], [-0.2, 0.62], [0.2, 0.62]].map(([x, z], i) => { const g = grp([x, 0.37, z], w); mesh(sph(0.1), am, [0, 0.09, 0], [1, 1.05, 1], g); mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.05, 16), mat(0x6b3f1a), [0, 0.2, 0], undefined, g); const q = glow(0xffc040, 0.5, [0, 0.1, 0.1], g, 0); return {g, q}; });
  return {root, body, potsAt: 99, update(t, k) {
    fl.forEach(({f, gl, l}, i) => { const n = Math.sin(t * 17 + i * 3) * 0.12 + Math.sin(t * 29 + i) * 0.08; f.scale.set(1 - n * 0.5, 1 + n, 1); gl.scale.setScalar(0.9 + n * 0.8); l.intensity = k * (4.2 + n * 6); });
    pots.forEach(({g, q}, i) => { const u = t - this.potsAt - i * 0.12, b = u > 0 && u < 0.5 ? Math.sin(u / 0.5 * Math.PI) : 0; g.position.y = 0.37 + b * 0.22; q.material.opacity = u > 0 ? 0.55 : 0; });
  }};
}

// ---------- hex coin with the channel mark on its back ----------
export function coin(brand) {
  const root = new THREE.Group(), body = grp([0, 1.35, 0], root), R = 1.35;
  const hs = new THREE.Shape(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; hs[k ? 'lineTo' : 'moveTo'](R * Math.cos(a), R * Math.sin(a)); } hs.closePath();
  mesh(new THREE.ExtrudeGeometry(hs, {depth: 0.24, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 6}), goldM, [0, 0, -0.12], undefined, body);
  const face = (draw, ry) => { const m = mesh(new THREE.PlaneGeometry(2.7, 2.7), new THREE.MeshStandardMaterial({transparent: true, roughness: 0.4, map: tex(1200, 1200, (g, w) => { g.fillStyle = '#1a1306'; g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g.lineTo(w / 2 + 545 * Math.cos(a), w / 2 + 545 * Math.sin(a)); } g.fill(); draw(g, w); })}), [0, 0, ry ? -0.215 : 0.215], undefined, body); m.rotation.y = ry; m.castShadow = false; };
  face((g, w) => { g.font = '900 640px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffc21a'; g.fillText('؟', w / 2, w / 2 + 10); }, 0);
  face((g, w) => { if (brand.logo) { g.save(); g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g.lineTo(w / 2 + 520 * Math.cos(a), w / 2 + 520 * Math.sin(a)); } g.clip(); g.drawImage(brand.logo, 60, 60, w - 120, w - 120); g.restore(); return; }
    g.fillStyle = '#ffc21a'; g.beginPath(); g.roundRect(215, 340, 770, 440, 130); g.fill(); g.beginPath(); g.moveTo(690, 760); g.lineTo(800, 930); g.lineTo(850, 740); g.fill(); g.font = '900 285px Cairo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a1306'; g.fillText(brand.name, w / 2, 545); }, Math.PI);
  const h = glow(0xffa820, 6, [0, 1.35, -0.9], root, 0);
  return {root, body, update(t, k) { h.material.opacity = 0.55 * k; }};
}

// ---------- any product ----------
// picture card: {"object":"card","image":"front.png","behind":"back.png"}: turns to show the second picture
export async function card(s) {
  const root = new THREE.Group(), body = grp([0, 1.5, 0], root), T = async u => { const t = await new THREE.TextureLoader().loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const f = await T(s.image), b = await T(s.behind || s.image), a = f.image.width / f.image.height, W = Math.min(2.5, 2.9 * a), Hh = W / a, r = 0.14;
  const sh = new THREE.Shape(); sh.moveTo(-W / 2 + r, -Hh / 2); sh.lineTo(W / 2 - r, -Hh / 2); sh.quadraticCurveTo(W / 2, -Hh / 2, W / 2, -Hh / 2 + r); sh.lineTo(W / 2, Hh / 2 - r); sh.quadraticCurveTo(W / 2, Hh / 2, W / 2 - r, Hh / 2); sh.lineTo(-W / 2 + r, Hh / 2); sh.quadraticCurveTo(-W / 2, Hh / 2, -W / 2, Hh / 2 - r); sh.lineTo(-W / 2, -Hh / 2 + r); sh.quadraticCurveTo(-W / 2, -Hh / 2, -W / 2 + r, -Hh / 2);
  const g = new THREE.ShapeGeometry(sh, 16), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / Hh + 0.5);
  mesh(new THREE.ExtrudeGeometry(sh, {depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 5}), goldM, [0, 0, -0.05], undefined, body);
  for (const [t, ry] of [[f, 0], [b, Math.PI]]) { const m = mesh(g, new THREE.MeshBasicMaterial({map: t, transparent: true, toneMapped: false}), [0, 0, ry ? -0.1 : 0.1], undefined, body); m.rotation.y = ry; m.castShadow = false; }
  const h = glow(0xffa820, 6, [0, 1.5, -0.9], root, 0); return {root, body, update(t, k) { h.material.opacity = 0.5 * k; }};
}
// 3D product: {"object":"model","model":"x.glb"}: fitted to the stage by itself
export async function model(s) {
  const {GLTFLoader} = await import('three/addons/loaders/GLTFLoader.js'), root = new THREE.Group(), body = grp([0, 0, 0], root), m = (await new GLTFLoader().loadAsync(s.model)).scene;
  const b = new THREE.Box3().setFromObject(m), z = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k0 = Math.min(2.8 / z.y, 2.5 / Math.max(z.x, z.z)), w = new THREE.Group(); m.position.set(-c.x, -b.min.y, -c.z); w.add(m); w.scale.setScalar(k0); body.add(w);
  m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); const h = glow(0xffa820, 6, [0, 1.5, -1.4], root, 0); return {root, body, update(t, k) { h.material.opacity = 0.5 * k; }};
}
