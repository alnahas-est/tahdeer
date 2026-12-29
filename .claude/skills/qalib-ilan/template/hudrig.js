import * as THREE from 'three';
// ---------- textures ----------
function canvasTex(w, h, draw, srgb = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// overlapping feather scallops -> bump map (soft feather look)
const featherBump = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const cw = 44, ch = 30;
  for (let row = -1; row < h / ch + 1; row++) for (let col = -1; col < w / cw + 1; col++) {
    const x = col * cw + (row % 2 ? cw / 2 : 0), y = row * ch;
    const gr = g.createRadialGradient(x, y + ch * 0.2, 1, x, y, cw * 0.62);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.7, '#888'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, cw * 0.56, ch * 0.9, 0, 0, Math.PI); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1;
    for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + k * 4, y + ch * 0.8); g.stroke(); }
  }
});
featherBump.repeat.set(2.5, 1.6);

// ---------- materials ----------
const orng = new THREE.MeshPhysicalMaterial({color: 0xec9248, roughness: 0.78, sheen: 1, sheenColor: 0xffd2a0, sheenRoughness: 0.45, bumpMap: featherBump, bumpScale: 0.35});
const orngHead = orng.clone(); orngHead.bumpMap = featherBump.clone(); orngHead.bumpMap.repeat.set(2, 1.2); orngHead.bumpMap.needsUpdate = true; orngHead.bumpScale = 0.2;
const cream = new THREE.MeshPhysicalMaterial({color: 0xfadcb0, roughness: 0.85, sheen: 1, sheenColor: 0xffffff, sheenRoughness: 0.5, bumpMap: featherBump, bumpScale: 0.15});
const blackF = new THREE.MeshPhysicalMaterial({color: 0x1d1714, roughness: 0.6, sheen: 0.8, sheenColor: 0x6a5a50, sheenRoughness: 0.4, bumpMap: featherBump, bumpScale: 0.3});
const white = new THREE.MeshPhysicalMaterial({color: 0xfaf4ea, roughness: 0.7, sheen: 1, sheenColor: 0xffffff});
const teal = new THREE.MeshPhysicalMaterial({color: 0x25a39c, roughness: 0.55, sheen: 1, sheenColor: 0x9ff5ee, sheenRoughness: 0.3});
const gold = new THREE.MeshStandardMaterial({color: 0xf2c14a, metalness: 0.9, roughness: 0.25});
const beakM = new THREE.MeshPhysicalMaterial({color: 0x2e2522, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3});
const mouthM = new THREE.MeshStandardMaterial({color: 0x8a2f3a, roughness: 0.6});
const legM = new THREE.MeshStandardMaterial({color: 0x5b4a4a, roughness: 0.6});
const sclera = new THREE.MeshPhysicalMaterial({color: 0xffffff, roughness: 0.15, clearcoat: 1});
const irisTex = canvasTex(256, 256, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 10, w / 2, w / 2, w / 2);
  gr.addColorStop(0, '#2a1608'); gr.addColorStop(0.35, '#6b3a12'); gr.addColorStop(0.75, '#c98a2a'); gr.addColorStop(0.92, '#3a200c'); gr.addColorStop(1, '#1a0d05');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
  g.strokeStyle = 'rgba(255,220,150,0.25)'; for (let a = 0; a < 60; a++) { const t = a / 60 * Math.PI * 2; g.beginPath(); g.moveTo(w / 2 + Math.cos(t) * 30, w / 2 + Math.sin(t) * 30); g.lineTo(w / 2 + Math.cos(t) * 110, w / 2 + Math.sin(t) * 110); g.stroke(); }
}, true);
const irisM = new THREE.MeshPhysicalMaterial({map: irisTex, roughness: 0.1, clearcoat: 1});
const pupilM = new THREE.MeshStandardMaterial({color: 0x050302, roughness: 0.1});
const glintM = new THREE.MeshBasicMaterial({color: 0xffffff});

const sph = (r = 1, ws = 48, hs = 32) => new THREE.SphereGeometry(r, ws, hs);
function mesh(geo, mat, p = [0, 0, 0], sc = [1, 1, 1], parent) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...sc);
  m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m;
}
function grp(p, parent) { const g = new THREE.Group(); g.position.set(...p); parent.add(g); return g; }
// tapered tube along a curve
function taper(points, r0, r1, seg = 40) {
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(c, seg, 1, 20, false), pos = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, cp = c.getPointAt(u), rad = r0 + (r1 - r0) * Math.pow(u, 1.2);
    for (let j = 0; j <= 20; j++) { const k = i * 21 + j; v.fromBufferAttribute(pos, k).sub(cp).multiplyScalar(rad).add(cp); pos.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals();
  const cap = new THREE.Mesh(sph(r1, 12, 8)); cap.position.copy(c.getPointAt(1));
  return {g, tip: c.getPointAt(1)};
}

// ---------- rig ----------
const root = new THREE.Group(); 0;
const bodyG = grp([0, 0, 0], root);           // squash/stretch pivot at feet
const body = mesh(sph(), orng, [0, 0.78, 0], [0.56, 0.6, 0.5], bodyG);
mesh(sph(), cream, [0, 0.7, 0.22], [0.4, 0.46, 0.32], bodyG);
// wings with white bars
const wings = [];
for (const sd of [-1, 1]) {
  const sh = grp([sd * 0.46, 1.0, -0.02], bodyG);
  const w = mesh(sph(), blackF, [sd * 0.08, -0.3, -0.05], [0.11, 0.42, 0.3], sh); w.rotation.z = sd * 0.15;
  for (let k = 0; k < 3; k++) mesh(sph(1, 24, 12), white, [sd * 0.12, -0.12 - k * 0.17, -0.05], [0.05, 0.055, 0.29], sh).rotation.z = sd * 0.15;
  wings.push({sh, sd});
}
// tail
const tailG = grp([0, 0.5, -0.42], bodyG);
mesh(sph(), blackF, [0, -0.08, -0.25], [0.24, 0.07, 0.38], tailG).rotation.x = 0.5;
mesh(sph(1, 24, 12), white, [0, -0.07, -0.3], [0.25, 0.075, 0.05], tailG).rotation.x = 0.5;
// legs / feet
for (const sd of [-1, 1]) {
  mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.3, 12), legM, [sd * 0.17, 0.17, 0.02], [1, 1, 1], bodyG);
  for (const a of [-0.5, 0, 0.5]) { const t = mesh(new THREE.CapsuleGeometry(0.025, 0.12, 4, 8), legM, [sd * 0.17 + Math.sin(a) * 0.07, 0.025, 0.02 + Math.cos(a) * 0.07], [1, 1, 1], bodyG); t.rotation.x = Math.PI / 2; t.rotation.z = -a; }
}
// scarf + knot + ends
const scarfG = grp([0, 1.2, 0.0], bodyG);
mesh(new THREE.TorusGeometry(0.34, 0.075, 20, 64), teal, [0, 0, 0], [1, 1, 0.9], scarfG).rotation.x = Math.PI / 2;
mesh(sph(0.09), teal, [0.16, -0.03, 0.3], [1, 0.9, 0.8], scarfG);
mesh(new THREE.TorusGeometry(0.34, 0.012, 8, 64), gold, [0, -0.05, 0], [1.02, 1.02, 0.92], scarfG).rotation.x = Math.PI / 2;
const ends = [];
for (const k of [0, 1]) { const e = grp([0.18 + k * 0.04, -0.05, 0.32], scarfG); mesh(new THREE.BoxGeometry(0.1, 0.3, 0.025), teal, [0, -0.15, 0], [1, 1, 1], e); e.rotation.z = 0.3 + k * 0.35; ends.push(e); }

// head
const neck = grp([0, 1.28, 0.02], bodyG);
const head = grp([0, 0.3, 0], neck);
mesh(sph(0.43), orngHead, [0, 0, 0], [1, 0.98, 0.95], head);
// cheeks
for (const sd of [-1, 1]) { const ck = mesh(sph(0.06, 16, 12), new THREE.MeshStandardMaterial({color: 0xff8a80, transparent: true, opacity: 0.55, roughness: 1}), [sd * 0.27, -0.12, 0.3], [1, 0.6, 0.3], head); ck.castShadow = false; }
// eyes
const eyes = [];
for (const sd of [-1, 1]) {
  const eg = grp([sd * 0.165, 0.06, 0.33], head);
  mesh(sph(0.135), sclera, [0, 0, 0], [1, 1.12, 0.7], eg);
  const look = grp([0, 0, 0], eg);
  mesh(sph(0.085), irisM, [0, 0, 0.055], [1, 1.08, 0.5], look).rotation.y = 0;
  const pupil = mesh(sph(0.045), pupilM, [0, 0, 0.088], [1, 1.1, 0.45], look);
  mesh(sph(0.022, 12, 8), glintM, [0.03, 0.04, 0.105], [1, 1, 1], look).castShadow = false;
  mesh(sph(0.011, 12, 8), glintM, [-0.028, -0.03, 0.105], [1, 1, 1], look).castShadow = false;
  // eyelids: upper and lower shells
  const lidU = grp([0, 0, 0], eg), lidL = grp([0, 0, 0], eg);
  mesh(new THREE.SphereGeometry(0.142, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), orngHead, [0, 0, 0], [1, 1.12, 0.76], lidU);
  mesh(new THREE.SphereGeometry(0.142, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), orngHead, [0, 0, 0], [1, 1.12, 0.76], lidL);
  // brow
  const brow = grp([0, 0.2, 0.06], eg);
  mesh(new THREE.CapsuleGeometry(0.025, 0.11, 4, 12), blackF, [0, 0, 0], [1, 1, 1], brow).rotation.z = Math.PI / 2;
  eyes.push({eg, look, lidU, lidL, brow, pupil, sd});
}
// beak: upper + lower jaw
const jawU = grp([0, -0.06, 0.38], head), jawL = grp([0, -0.1, 0.36], head);
const bu = taper([[0, 0, 0], [0, -0.02, 0.3], [0, -0.09, 0.6], [0, -0.21, 0.86]], 0.075, 0.012);
mesh(bu.g, beakM, [0, 0, 0], [1, 0.8, 1], jawU);
const bl = taper([[0, 0, 0], [0, -0.03, 0.28], [0, -0.1, 0.56], [0, -0.21, 0.79]], 0.055, 0.01);
mesh(bl.g, beakM, [0, 0, 0], [1, 0.75, 1], jawL);
mesh(sph(0.06), mouthM, [0, -0.02, 0.04], [0.8, 0.5, 1], jawL);
// crest: fan of feathers with white band + black tip
const crest = [];
const NC = 9;
for (let i = 0; i < NC; i++) {
  const u = i / (NC - 1) - 0.5;
  const pv = grp([0, 0.36, -0.02 - Math.abs(u) * 0.02], head);
  const f = grp([0, 0, 0], pv);
  const L = 0.58 - Math.abs(u) * 0.22;
  mesh(sph(), orng, [0, L * 0.5, 0], [0.065, L * 0.55, 0.03], f);
  mesh(sph(1, 20, 12), white, [0, L * 0.86, 0], [0.06, 0.035, 0.032], f);
  mesh(sph(1, 20, 12), blackF, [0, L * 1.0, 0], [0.058, 0.08, 0.03], f);
  crest.push({pv, f, u});
}


export {root, bodyG, wings, tailG, crest, eyes, jawU, jawL, head, neck, ends, scarfG};
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); const lerp = (a, b, t) => a + (b - a) * t;
// p: {talk, open, flap, surprise, blink, wink, tilt, turn, look, t}
export function pose(p) {
  const {t, talk = 0, open = 1, flap = 0, surprise = 0, blink = 0, wink = 0, tilt = 0, turn = 0.32, gest = 0} = p;
  bodyG.scale.set(1 + talk * 0.03, 1 + talk * 0.02, 1);
  for (const w of wings) { const a = 0.05 + Math.sin(t * 2) * 0.03 + flap * (Math.sin(t * 38) + 0.9) + gest * (w.sd > 0 ? 1.7 : 0.5) + talk * 0.15; w.sh.rotation.z = w.sd * a; w.sh.rotation.x = flap * Math.sin(t * 38 + 1) * 0.3; }
  const o = open + talk * 0.12;
  for (const c of crest) { c.pv.rotation.x = lerp(-1.35, -0.12 - Math.abs(c.u) * 0.1, o) + Math.sin(t * 3 + c.u * 4) * 0.03; c.pv.rotation.z = lerp(c.u * 0.25, c.u * 2.1, o); }
  head.rotation.set(-talk * 0.12 + Math.sin(t * 1.3) * 0.03, turn + Math.sin(t * 0.6) * 0.08, tilt + Math.sin(t * 0.9) * 0.04);
  jawL.rotation.x = talk * 0.42; jawU.rotation.x = -talk * 0.06;
  for (const e of eyes) { const shut = Math.max(blink, e.sd > 0 ? wink : 0); e.lidU.rotation.x = lerp(-0.25, -1.5, 1 - shut) - surprise * 0.2; e.lidL.rotation.x = lerp(0.35, 1.45, 1 - shut * 0.6) + surprise * 0.1; e.eg.scale.setScalar(1 + surprise * 0.12); e.pupil.scale.setScalar(1 - surprise * 0.25); e.look.rotation.set(0.05, Math.sin(t * 0.5) * 0.12, 0); e.brow.position.y = 0.2 + surprise * 0.05 + talk * 0.012; e.brow.rotation.z = e.sd * (-0.15 + surprise * 0.3); }
  ends.forEach((e, k) => { e.rotation.z = 0.3 + k * 0.35 + Math.sin(t * 5 + k) * 0.12 + flap * 0.6; });
}
