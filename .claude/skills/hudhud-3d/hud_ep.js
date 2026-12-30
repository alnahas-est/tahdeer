import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const QS = new URLSearchParams(location.search), ROOM = QS.get('mode') === 'room', KIND = QS.get('kind') || 'room';
const W = ROOM ? (KIND === 'thumb' ? 1100 : 720) : 1920, H = W === 1920 ? 1080 : W, FPS = 24;
if (ROOM) document.body.style.background = 'transparent';
const TL = await (await fetch('tl.json')).json();
const BY = {}; TL.lines.forEach(l => BY[l.tag] = l);
const S = g => BY[g].start, EN = g => BY[g].start + BY[g].dur;
const r = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true, alpha: ROOM});
r.setSize(W, H); r.setPixelRatio(1);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
r.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(r.domElement);
const s = new THREE.Scene();
const pm = new THREE.PMREMGenerator(r);
s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.45;
s.fog = new THREE.Fog(0x1a1306, 7, 16);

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
const root = new THREE.Group(); s.add(root);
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

// ---------- set ----------
// back wall: hex pattern in channel colors
const hexTex = canvasTex(2400, 1000, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h * 0.55, 20, w / 2, h / 2, w * 0.6);
  gr.addColorStop(0, '#5a3a12'); gr.addColorStop(0.5, '#2a1b08'); gr.addColorStop(1, '#120c04');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const R = 34, dx = R * Math.sqrt(3);
  for (let y = 0, row = 0; y < h + R; y += R * 1.5, row++) for (let x = (row % 2) * dx / 2; x < w + dx; x += dx) {
    const d = Math.hypot(x - w / 2, y - h * 0.55) / (w * 0.55);
    g.strokeStyle = `rgba(255,194,26,${Math.max(0, 0.35 - d * 0.35)})`; g.lineWidth = 2;
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g.lineTo(x + R * 0.9 * Math.cos(a), y + R * 0.9 * Math.sin(a)); } g.closePath(); g.stroke();
    if (Math.sin(x * 13.1 + y * 7.7) > 0.93) { g.fillStyle = `rgba(255,170,40,${0.25 - d * 0.15})`; g.fill(); }
  }
}, true);
const hexTeal = canvasTex(2400, 1000, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h * 0.55, 20, w / 2, h / 2, w * 0.6);
  gr.addColorStop(0, '#16706b'); gr.addColorStop(0.5, '#0a3a37'); gr.addColorStop(1, '#031413');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const R = 34, dx = R * Math.sqrt(3);
  for (let y = 0, row = 0; y < h + R; y += R * 1.5, row++) for (let x = (row % 2) * dx / 2; x < w + dx; x += dx) {
    const d = Math.hypot(x - w / 2, y - h * 0.55) / (w * 0.55);
    g.strokeStyle = `rgba(255,214,90,${Math.max(0, 0.3 - d * 0.3)})`; g.lineWidth = 2;
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g.lineTo(x + R * 0.9 * Math.cos(a), y + R * 0.9 * Math.sin(a)); } g.closePath(); g.stroke();
    if (Math.sin(x * 13.1 + y * 7.7) > 0.93) { g.fillStyle = `rgba(120,255,235,${0.14 - d * 0.08})`; g.fill(); }
  }
}, true);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), new THREE.MeshBasicMaterial({map: hexTex, fog: false}));
wall.position.set(0, 2.2, -5); s.add(wall);
// round stage
const stage = mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.18, 96), new THREE.MeshPhysicalMaterial({color: 0x3a2a18, roughness: 0.35, clearcoat: 0.8}), [0, -0.09, 0], [1, 1, 1], s);
mesh(new THREE.TorusGeometry(1.52, 0.025, 8, 128), new THREE.MeshStandardMaterial({color: 0xffc21a, emissive: 0xffa000, emissiveIntensity: 1.5}), [0, 0.0, 0], [1, 1, 1], s).rotation.x = Math.PI / 2;
const floor = mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({color: 0x22170b, roughness: 0.85}), [0, -0.18, 0], [1, 1, 1], s); floor.rotation.x = -Math.PI / 2;
// floating gold dust
const NP = 260, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3), seed = [];
for (let i = 0; i < NP; i++) { seed.push([Math.random() * 8 - 4, Math.random() * 4, Math.random() * 5 - 4, Math.random()]); }
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
const dot = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,140,1)'); gr.addColorStop(1, 'rgba(255,180,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, true);
const dust = new THREE.Points(pg, new THREE.PointsMaterial({size: 0.07, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); s.add(dust);
// sparkle burst when crest opens
const NS = 40, sg = new THREE.BufferGeometry(), spk = new Float32Array(NS * 3), sdir = [];
for (let i = 0; i < NS; i++) { const a = Math.random() * Math.PI * 2, b = Math.random() * 0.9 + 0.2; sdir.push([Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b) * 0.5, 0.6 + Math.random()]); }
sg.setAttribute('position', new THREE.BufferAttribute(spk, 3));
const sparkM = new THREE.PointsMaterial({size: 0.12, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0});
s.add(new THREE.Points(sg, sparkM));

// lights
const key = new THREE.DirectionalLight(0xffd9a0, 2.8); key.position.set(-3, 5, 4); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.camera.left = key.shadow.camera.bottom = -3; key.shadow.camera.right = key.shadow.camera.top = 3; s.add(key);
const rim = new THREE.DirectionalLight(0x7fd6ff, 2.6); rim.position.set(3, 3, -4); s.add(rim);
const rim2 = new THREE.DirectionalLight(0xffb060, 1.4); rim2.position.set(-3.5, 2, -3); s.add(rim2);
const fill = new THREE.HemisphereLight(0xffe8c8, 0x3a2410, 0.5); s.add(fill);
const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
if (ROOM) { r.setClearColor(0x000000, 0); s.fog = null; for (const o of [wall, stage, floor, dust]) o.visible = false; s.children.forEach(o => { if (o.geometry && o.geometry.type === 'TorusGeometry') o.visible = false; }); key.color.set(0xffc890); key.intensity = 3.0; rim.intensity = 2.2; }

// ---------- animation ----------
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = cl(x); return x * x * (3 - 2 * x); };
const outBack = x => { x = cl(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a, b, t) => a + (b - a) * t;
const bump = (t, a, b) => (t > a && t < b) ? Math.sin((t - a) / (b - a) * Math.PI) : 0;
function blinkAt(t, times) { let v = 0; for (const b of times) { const d = Math.abs(t - b); if (d < 0.09) v = Math.max(v, 1 - d / 0.09); } return v; }
// scene times, same formulas as ep.js
const T_ROOM = 10.0, T_FACTS = (EN('jaddu-15') + S('hudhud-05')) / 2, T_END = (EN('layan-06') + S('faris-07')) / 2;
const HL = TL.lines.filter(l => l.char === 'bee');
function talkAt(t) { for (const l of HL) { if (t >= l.start && t < l.start + l.dur) { const v = l.lv[Math.floor((t - l.start) * FPS)] || 0; return cl(v * 1.25); } } return 0; }
function speaking(t) { return HL.some(l => t >= l.start - .05 && t < l.start + l.dur + .05); }
// periodic blinks that stay away from given moments
function blinks(t0, t1, avoid) { const r = []; let x = t0 + 1.3; while (x < t1) { if (!avoid.some(a => Math.abs(a - x) < .5)) r.push(x); x += 2.6 + ((x * 7.3) % 1.4); } return r; }
// green stink puffs (fact 3)
const NG = 26, gg = new THREE.BufferGeometry(), gp = new Float32Array(NG * 3), gseed = [];
for (let i = 0; i < NG; i++) gseed.push([Math.random() * 2 - 1, Math.random(), Math.random() * 2 - 1, Math.random()]);
gg.setAttribute('position', new THREE.BufferAttribute(gp, 3));
const puffTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(150,230,80,.9)'); gr.addColorStop(.6, 'rgba(110,200,60,.45)'); gr.addColorStop(1, 'rgba(90,170,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, true);
const puffM = new THREE.PointsMaterial({size: 0.75, map: puffTex, transparent: true, depthWrite: false, opacity: 0});
s.add(new THREE.Points(gg, puffM));
const ringM = s.children.find(o => o.geometry && o.geometry.type === 'TorusGeometry' && o.material.emissive);

function pose(t) {
  const facts = t > 40;
  wall.material.map = facts ? hexTeal : hexTex;
  const talk = talkAt(t);
  let seg0 = facts ? T_FACTS - .7 : 0;
  const lt = t - seg0;              // local time in segment
  // ---- fly-in & land
  const flyA = facts ? T_FACTS - .2 : .7, land = flyA + .6;
  let y = 0, sq = 0, flying = t < land + .08;
  if (t < land) { const u = cl((t - flyA) / .6); y = lerp(3.4, 0, ease(u) * ease(u)); if (t < flyA) y = 6; }
  const imp = t - land; if (imp > 0 && imp < .5) sq = Math.sin(imp / .5 * Math.PI) * Math.exp(-imp * 4) * 1.6;
  // ---- events
  let crestPop = land + .15, crestBig = 0, surpriseT = [], peck = 0, embarrassed = 0, laugh = 0, hopT = [land + .2];
  if (!facts) { surpriseT = [S('hudhud-01') + 2.0]; laugh = ease((t - 6.6) / .3); }
  else {
    const f1 = S('hudhud-06'), f2 = S('hudhud-07'), f3 = S('hudhud-08');
    crestBig = ease((t - (f1 + BY['hudhud-06'].dur * .45)) / .35) * (1 - ease((t - (EN('hudhud-06') + .4)) / .5));
    surpriseT = [f1 + BY['hudhud-06'].dur * .45, S('faris-06') + .2];
    hopT.push(f1 + BY['hudhud-06'].dur * .45);
    const pk = t - (f2 + BY['hudhud-07'].dur * .5); peck = pk > 0 && pk < 1.8 ? Math.pow(Math.max(0, Math.sin(pk / 1.8 * Math.PI * 3)), 2) : 0;
    embarrassed = ease((t - f3) / .4) * (1 - ease((t - EN('layan-06') - .3) / .5));
    laugh = Math.max(bump(t, S('faris-06'), EN('faris-06') + .6), bump(t, S('layan-06'), EN('layan-06') + .5)) ;
  }
  let hop = 0; for (const h of hopT) hop = Math.max(hop, bump(t, h, h + .4) * .12);
  const surprise = Math.max(...surpriseT.map(s0 => Math.exp(-Math.pow((t - s0) / .3, 2))), 0);
  // ---- body placement: facts moves bird to the left after the intro line
  const toSide = facts ? ease((t - (S('hudhud-06') - 1.2)) / .9) : ease((t - 6.7) / .7);
  root.position.x = 0;
  root.position.y = y + hop + (facts ? 0 : 0);
  root.rotation.y = -0.5 + Math.sin(t * .7) * .08 + toSide * .18;
  bodyG.scale.set(1 + sq * .12 + talk * .03, 1 - sq * .15 + talk * .02 - peck * .04, 1 + sq * .12);
  bodyG.rotation.x = peck * .35 + embarrassed * .06;
  // ---- wings
  for (const w of wings) {
    let a = flying ? Math.sin(t * 38) * 1.0 + .9 : .05 + Math.sin(t * 2) * .03;
    a += bump(t, crestPop - .05, crestPop + .4) * .9 + crestBig * .5 * (.6 + .4 * Math.sin(t * 9));
    if (speaking(t) && !flying) a += Math.pow(Math.max(0, Math.sin(t * 2.1 + (w.sd > 0 ? 0 : 1.4))), 6) * .45 * (w.sd > 0 ? 1 : .5);
    a += talk * .12 + laugh * .25 * Math.abs(Math.sin(t * 12));
    if (embarrassed > 0) a = lerp(a, .02, embarrassed * .7);           // wings tucked in, shy
    w.sh.rotation.z = w.sd * a; w.sh.rotation.x = flying ? Math.sin(t * 38 + 1) * .3 : 0;
  }
  // ---- crest
  let open = outBack((t - crestPop) / .45); if (t < crestPop) open = 0;
  open = Math.min(1.25, open + crestBig * .35 + surprise * .15 + talk * .1);
  if (embarrassed > 0) open = lerp(open, .35, embarrassed);
  for (const c of crest) {
    c.pv.rotation.x = lerp(-1.35, -.12 - Math.abs(c.u) * .1, open) + Math.sin(t * 3 + c.u * 4) * .03;
    c.pv.rotation.z = lerp(c.u * .25, c.u * 2.1, open);
    c.f.rotation.x = Math.sin(t * 6 + c.u * 5) * .03 * open;
  }
  // ---- head
  head.rotation.x = -talk * .12 + Math.sin(t * 1.3) * .03 + (flying ? -.25 : 0) + peck * .55 - laugh * .12 * Math.abs(Math.sin(t * 10));
  head.rotation.z = Math.sin(t * .9) * .05 + embarrassed * .14 + (speaking(t) ? Math.sin(t * 1.7) * .05 : 0);
  head.rotation.y = .32 + Math.sin(t * .6) * .08 - toSide * .1;
  jawL.rotation.x = talk * .42 + bump(t, crestPop, crestPop + .35) * .25 + laugh * .3 * Math.abs(Math.sin(t * 11));
  jawU.rotation.x = -talk * .06;
  // ---- eyes
  const avoid = [...surpriseT, crestPop];
  const segEnd = facts ? T_END + .5 : T_ROOM + .5;
  const blink = blinkAt(t, blinks(seg0, segEnd, avoid));
  const happyEyes = Math.max(laugh * .75, 0);
  const wink = !facts ? bump(t, 6.9, 7.6) : 0;
  for (const e of eyes) {
    const shut = Math.max(blink, happyEyes, e.sd > 0 ? wink : 0, embarrassed * .35);
    e.lidU.rotation.x = lerp(-.25, -1.5, 1 - shut) - surprise * .2;
    e.lidL.rotation.x = lerp(.35, 1.45, 1 - shut * .6) + surprise * .1 - happyEyes * .3;
    e.eg.scale.setScalar(1 + surprise * .12);
    e.pupil.scale.setScalar(1 - surprise * .25);
    e.look.rotation.y = Math.sin(t * .5) * .12 + embarrassed * .25 * e.sd * 0 - embarrassed * .3;
    e.look.rotation.x = flying ? -.3 : .05 + peck * .3 - embarrassed * .15;
    e.brow.position.y = .2 + surprise * .05 + talk * .012;
    e.brow.rotation.z = e.sd * (-.15 + surprise * .3 - embarrassed * .5) + (e.sd > 0 ? wink * -.3 : 0);
  }
  ends.forEach((e, k) => { e.rotation.z = .3 + k * .35 + Math.sin(t * 5 + k) * .12 + (flying ? .6 : 0); e.rotation.x = Math.sin(t * 4 + k) * .15 - (flying ? .5 : 0); });
  // ---- particles
  for (let i = 0; i < NP; i++) { const [x0, y0, z0, q] = seed[i]; pp[i * 3] = x0 + Math.sin(t * .3 + q * 9) * .3; pp[i * 3 + 1] = (y0 + t * (.1 + q * .15)) % 4; pp[i * 3 + 2] = z0; }
  pg.attributes.position.needsUpdate = true;
  const sparkT = Math.max(...[crestPop, ...(facts ? [surpriseT[0]] : [])].map(s0 => t - s0).filter(x => x > 0), -1);
  sparkM.opacity = sparkT > 0 && sparkT < 1.2 ? (1 - sparkT / 1.2) : 0;
  for (let i = 0; i < NS; i++) { const [dx, dy, dz, v] = sdir[i], d = Math.max(0, sparkT) * v * 1.2; spk[i * 3] = root.position.x + dx * d; spk[i * 3 + 1] = 2.3 + dy * d - d * d * .3; spk[i * 3 + 2] = dz * d; }
  sg.attributes.position.needsUpdate = true;
  // stink puffs
  puffM.opacity = facts ? embarrassed * .8 : 0;
  for (let i = 0; i < NG; i++) { const [a, b, c, q] = gseed[i], k = ((t * (.25 + q * .2)) + q) % 1; gp[i * 3] = root.position.x + a * (.5 + k * 1.1) - .3; gp[i * 3 + 1] = .3 + k * 2.4 + b * .3; gp[i * 3 + 2] = -.4 + c * .6; }
  gg.attributes.position.needsUpdate = true;
  if (ringM) ringM.material.emissiveIntensity = 1.2 + talk * 1.5 + surprise * 2;
  // ---- camera
  let dist, camY, lookY, ang, lookX = 0;
  if (!facts) {
    const push = ease(t / 6.5); dist = lerp(8.0, 5.6, push); camY = lerp(2.0, 1.6, push); lookY = lerp(1.15, 1.25, push); ang = lerp(.35, -.05, ease(t / 9));
    const side = toSide; dist += side * 1.2; lookX = lerp(0, 1.75, side); camY += side * .15;
  } else {
    const big = 1 - toSide; ang = lerp(.2, -.12, ease(lt / 30)) + Math.sin(t * .2) * .03;
    dist = lerp(8.2, 6.6, ease(lt / 3)) + toSide * .3 - crestBig * .7 - peck * .2; camY = 1.65 + toSide * .15; lookY = 1.3 + crestBig * .25;
    lookX = lerp(0, 1.7, toSide);
  }
  cam.position.set(Math.sin(ang) * dist + lookX, camY, Math.cos(ang) * dist);
  cam.lookAt(lookX, lookY, 0);
}

function poseRoom(t) {
  const talk = talkAt(t);
  const tin = S('hudhud-02') - .9, endIn = T_END - .4;
  // fly in at its first line; at the end scene it is already there
  const k = ease((t - tin) / .9), fly = t < tin + .9 && t < 100;
  const surprise = Math.max(Math.exp(-Math.pow((t - S('hudhud-02') - .15) / .3, 2)), Math.exp(-Math.pow((t - S('faris-07') - .4) / .35, 2)));
  const laugh = Math.max(bump(t, S('layan-03') - .1, EN('layan-03') + .6) * .8, bump(t, S('hudhud-09') - .05, EN('hudhud-09') + .5), bump(t, S('faris-08'), EN('layan-08') + .4) * .5);
  const hopT = [S('hudhud-09'), S('hudhud-02') + .05];
  let hop = 0; for (const h of hopT) hop = Math.max(hop, bump(t, h, h + .4) * .18);
  root.position.set(0, .15 + Math.sin(t * 3) * .05 + hop, 0);
  root.rotation.y = .5 + Math.sin(t * .7) * .07; root.rotation.z = Math.sin(t * 2.3) * .04;
  bodyG.scale.set(1 + talk * .03, 1 + talk * .02, 1); bodyG.rotation.x = 0;
  const hz = fly ? 5 : 3.2;
  for (const w of wings) {
    let a = fly ? Math.sin(t * 2 * Math.PI * hz) * 1.0 + .9 : Math.sin(t * 2 * Math.PI * hz) * .45 + .55;
    a += talk * .15 + laugh * .2 * Math.abs(Math.sin(t * 12)) + surprise * .6;
    w.sh.rotation.z = w.sd * a; w.sh.rotation.x = Math.sin(t * 2 * Math.PI * hz + 1) * (fly ? .3 : .15);
  }
  let open = .7 + talk * .2 + surprise * .5 + laugh * .2 + .05 * Math.sin(t * 2);
  for (const c of crest) {
    c.pv.rotation.x = lerp(-1.35, -.12 - Math.abs(c.u) * .1, open) + Math.sin(t * 3 + c.u * 4) * .03;
    c.pv.rotation.z = lerp(c.u * .25, c.u * 2.1, open);
    c.f.rotation.x = Math.sin(t * 6 + c.u * 5) * .03 * open;
  }
  head.rotation.x = -talk * .12 + Math.sin(t * 1.3) * .03 + (fly ? -.2 : 0) - laugh * .12 * Math.abs(Math.sin(t * 10));
  head.rotation.z = Math.sin(t * .9) * .05 + (speaking(t) ? Math.sin(t * 1.7) * .05 : 0);
  head.rotation.y = -.3 + Math.sin(t * .6) * .1;
  jawL.rotation.x = talk * .42 + laugh * .3 * Math.abs(Math.sin(t * 11)) + surprise * .2;
  jawU.rotation.x = -talk * .06;
  const blink = blinkAt(t, blinks(tin, 300, [S('hudhud-02'), S('faris-07') + .4]));
  for (const e of eyes) {
    const shut = Math.max(blink, laugh * .75);
    e.lidU.rotation.x = lerp(-.25, -1.5, 1 - shut) - surprise * .2;
    e.lidL.rotation.x = lerp(.35, 1.45, 1 - shut * .6) + surprise * .1 - laugh * .25;
    e.eg.scale.setScalar(1 + surprise * .12); e.pupil.scale.setScalar(1 - surprise * .25);
    e.look.rotation.y = .15 + Math.sin(t * .5) * .1; e.look.rotation.x = .05;
    e.brow.position.y = .2 + surprise * .05 + talk * .012; e.brow.rotation.z = e.sd * (-.15 + surprise * .3);
  }
  ends.forEach((e, q) => { e.rotation.z = .3 + q * .35 + Math.sin(t * 5 + q) * .12 + (fly ? .6 : .2); e.rotation.x = Math.sin(t * 4 + q) * .15 - (fly ? .5 : .1); });
  cam.position.set(-.6, 1.75, 6.0); cam.lookAt(0, 1.22, 0);
  // fly-in path is done in the page (the img moves); here only the pose
}

function poseFly(t, profile) {
  const fl = Math.sin(t * 2 * Math.PI * 4.5);
  root.position.set(0, .2, 0); root.rotation.set(0, profile ? 1.25 : .25, profile ? -.08 : 0);
  bodyG.scale.set(1, 1, 1); bodyG.rotation.x = .3;
  for (const w of wings) { w.sh.rotation.z = w.sd * (fl * 1.05 + .95); w.sh.rotation.x = Math.sin(t * 2 * Math.PI * 4.5 + 1) * .35; }
  const open = profile ? .45 : .85 + .05 * Math.sin(t * 3);
  for (const c of crest) { c.pv.rotation.x = lerp(-1.35, -.12 - Math.abs(c.u) * .1, open) - .15; c.pv.rotation.z = lerp(c.u * .25, c.u * 2.1, open); c.f.rotation.x = 0; }
  head.rotation.set(-.3 + Math.sin(t * 2) * .03, profile ? -.1 : -.15, 0);
  jawL.rotation.x = 0; jawU.rotation.x = 0;
  const blink = blinkAt(t, blinks(0, 300, []));
  for (const e of eyes) { e.lidU.rotation.x = lerp(-.25, -1.5, 1 - blink); e.lidL.rotation.x = lerp(.35, 1.45, 1 - blink * .6); e.eg.scale.setScalar(1); e.pupil.scale.setScalar(1); e.look.rotation.set(.05, .1, 0); e.brow.position.y = .2; e.brow.rotation.z = e.sd * -.15; }
  ends.forEach((e, q) => { e.rotation.z = .9 + q * .35 + Math.sin(t * 9 + q) * .2; e.rotation.x = -.6 + Math.sin(t * 7 + q) * .2; });
  cam.position.set(profile ? 0 : -.5, 1.6, 6.4); cam.lookAt(0, 1.15, 0);
}
function poseIns(t) {
  const l3 = t < (S('hudhud-03') + S('hudhud-04')) / 2, tag = l3 ? 'hudhud-03' : 'hudhud-04', talk = talkAt(t);
  const worried = l3 ? 1 : 0, proud = l3 ? 0 : 1, st = t - S(tag);
  root.position.set(0, 0, 0); root.rotation.set(0, -.35, 0); bodyG.rotation.x = 0; bodyG.scale.set(1, 1, 1);
  for (const w of wings) { let a = .1 + talk * .2; if (proud) a += Math.pow(Math.max(0, Math.sin(st * 3)), 4) * .7 * (w.sd > 0 ? 1 : .3); if (worried) a = .02 + Math.abs(Math.sin(t * 18)) * .1; w.sh.rotation.z = w.sd * a; w.sh.rotation.x = 0; }
  const open = worried ? .35 + .3 * Math.exp(-Math.pow(st / .3, 2)) : 1.0 + talk * .15;
  for (const c of crest) { c.pv.rotation.x = lerp(-1.35, -.12 - Math.abs(c.u) * .1, open) + Math.sin(t * 3 + c.u * 4) * .03; c.pv.rotation.z = lerp(c.u * .25, c.u * 2.1, open); c.f.rotation.x = 0; }
  head.rotation.set(-talk * .12 + (proud ? -.15 : .05), .3, worried ? .12 * Math.sin(t * 2) : Math.sin(t * 1.5) * .06);
  jawL.rotation.x = talk * .42 + proud * .1; jawU.rotation.x = -talk * .06;
  const blink = blinkAt(t, [S(tag) + 1.6]), sur = worried ? Math.exp(-Math.pow((st - .1) / .35, 2)) : 0;
  for (const e of eyes) {
    const shut = Math.max(blink, proud * .45);
    e.lidU.rotation.x = lerp(-.25, -1.5, 1 - shut) - sur * .25; e.lidL.rotation.x = lerp(.35, 1.45, 1 - shut * .6) - proud * .25;
    e.eg.scale.setScalar(1 + sur * .15); e.pupil.scale.setScalar(1 - sur * .3); e.look.rotation.set(.05, worried ? -.15 : .1, 0);
    e.brow.position.y = .2 + sur * .06 + proud * .03; e.brow.rotation.z = e.sd * (worried ? -.55 : -.1);
  }
  ends.forEach((e, q) => { e.rotation.z = .3 + q * .35 + Math.sin(t * 5 + q) * .12; e.rotation.x = Math.sin(t * 4 + q) * .15; });
  cam.position.set(-.35, 1.78, 3.7); cam.lookAt(0, 1.62, 0);
}
function poseThumb() {
  poseRoom(500);
  root.position.set(0, .1, 0); root.rotation.set(0, .55, 0);
  for (const w of wings) { w.sh.rotation.z = w.sd * 1.25; w.sh.rotation.x = .1; }
  for (const c of crest) { c.pv.rotation.x = -.12 - Math.abs(c.u) * .1 - .05; c.pv.rotation.z = c.u * 2.4; c.f.rotation.x = 0; }
  head.rotation.set(-.05, -.35, .08); jawL.rotation.x = .38; jawU.rotation.x = -.05;
  for (const e of eyes) { e.lidU.rotation.x = -1.75; e.lidL.rotation.x = 1.55; e.eg.scale.setScalar(1.14); e.pupil.scale.setScalar(.72); e.look.rotation.set(.05, .2, 0); e.brow.position.y = .26; e.brow.rotation.z = e.sd * .2; }
  cam.position.set(-.6, 1.6, 6.3); cam.lookAt(0, 1.25, 0);
}
function poseSprite(t) {
  if (KIND === 'thumb') return poseThumb();
  if (KIND === 'ins') return poseIns(t);
  const retA = S('jaddu-07') - .3, retB = S('layan-04') - .3, letA = S('jaddu-12') - .3, letB = S('jaddu-13') - .3;
  if (t >= retA - .1 && t <= retB + .7) return poseFly(t, false);
  if (t >= letA - .1 && t <= letB + .7) return poseFly(t, true);
  return poseRoom(t);
}
cam.fov = 30; cam.aspect = W / H; cam.updateProjectionMatrix();
window.renderAt = (t) => { (ROOM ? poseSprite : pose)(t); r.render(s, cam); };
window.ready = 1;
