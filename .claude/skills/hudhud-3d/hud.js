import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const W = 1280, H = 720, FPS = 30;
const AUD = 1.6;                  // line starts here (s)
const env = await (await fetch('env.json')).json();
const r = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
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

// ---------- animation ----------
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = cl(x); return x * x * (3 - 2 * x); };
const outBack = x => { x = cl(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a, b, t) => a + (b - a) * t;
function blinkAt(t, times) { let v = 0; for (const b of times) { const d = Math.abs(t - b); if (d < 0.09) v = Math.max(v, 1 - d / 0.09); } return v; }

function pose(t) {
  const sp = t - AUD, fi = Math.floor(sp * FPS);
  const talk = (fi >= 0 && fi < env.length) ? env[fi] : 0;
  // 1) fly-in & land (0 - 0.9s)
  const land = 0.85;
  let y = 0, sq = 0;
  if (t < land) { const u = t / land; y = lerp(3.2, 0, ease(u) * ease(u)); }
  const imp = t - land; if (imp > 0 && imp < 0.5) sq = Math.sin(imp / 0.5 * Math.PI) * Math.exp(-imp * 4) * 1.6;
  // excited hop when crest opens
  const hop = t > 1.05 && t < 1.45 ? Math.sin((t - 1.05) / 0.4 * Math.PI) * 0.12 : 0;
  root.position.y = y + hop;
  root.rotation.y = -0.5 + Math.sin(t * 0.7) * 0.08 + (t > 9.6 ? ease((t - 9.6) / 0.6) * -0.25 : 0);
  bodyG.scale.set(1 + sq * 0.12 + talk * 0.03, 1 - sq * 0.15 + talk * 0.02, 1 + sq * 0.12);
  // 2) wings: flap hard while flying, gestures while talking
  const flying = t < land + 0.1;
  for (const w of wings) {
    let a = flying ? Math.sin(t * 38) * 1.0 + 0.9 : 0.05 + Math.sin(t * 2) * 0.03;
    if (t > 1.05 && t < 1.5) a += Math.sin((t - 1.05) / 0.45 * Math.PI) * 0.9;      // "ta-da"
    if (sp > 5.0 && sp < 6.4) a += Math.sin((sp - 5.0) / 1.4 * Math.PI * 3) ** 2 * 0.5 * (w.sd > 0 ? 1 : 0.3); // gesture on question
    a += talk * 0.12;
    w.sh.rotation.z = w.sd * a; w.sh.rotation.x = flying ? Math.sin(t * 38 + 1) * 0.3 : 0;
  }
  // 3) crest: closed while flying, pops open with overshoot, breathes with speech, folds at end
  let open = outBack((t - 1.0) / 0.45);
  if (t > 10.0) open = lerp(open, 0.15, ease((t - 10.0) / 0.5));
  open += talk * 0.12;
  for (const c of crest) {
    c.pv.rotation.x = lerp(-1.35, -0.12 - Math.abs(c.u) * 0.1, open) + Math.sin(t * 3 + c.u * 4) * 0.03;
    c.pv.rotation.z = lerp(c.u * 0.25, c.u * 2.1, open);
    c.f.rotation.x = Math.sin(t * 6 + c.u * 5) * 0.03 * open;
  }
  // 4) head: bob with syllables, tilt on question, look around
  head.rotation.x = -talk * 0.12 + Math.sin(t * 1.3) * 0.03 + (t < land ? -0.25 : 0);
  head.rotation.z = (sp > 4.2 && sp < 6.6 ? Math.sin(ease((sp - 4.2) / 0.5) * Math.PI / 2) * 0.18 * (1 - ease((sp - 6.2) / 0.4)) : 0) + Math.sin(t * 0.9) * 0.04;
  head.rotation.y = 0.32 + Math.sin(t * 0.6) * 0.08;
  // 5) beak follows the voice
  jawL.rotation.x = talk * 0.42 + (t > 1.05 && t < 1.4 ? 0.25 : 0);
  jawU.rotation.x = -talk * 0.06;
  // 6) eyes: widen on crest pop and on "عجيبة", blinks, wink at end, look at camera
  const surprise = Math.max(Math.exp(-Math.pow((t - 1.2) / 0.25, 2)), sp > 6.9 && sp < 7.8 ? Math.sin((sp - 6.9) / 0.9 * Math.PI) : 0);
  const blink = blinkAt(t, [2.4, 4.9, 9.95]);
  const wink = t > 10.2 && t < 10.9 ? Math.sin((t - 10.2) / 0.7 * Math.PI) : 0;
  for (const e of eyes) {
    const shut = Math.max(blink, e.sd > 0 ? wink : 0);
    const upOpen = lerp(-0.25, -1.5, 1 - shut) - surprise * 0.2;   // rotate shell up to open
    e.lidU.rotation.x = upOpen; e.lidL.rotation.x = lerp(0.35, 1.45, 1 - shut * 0.6) + surprise * 0.1;
    e.eg.scale.setScalar(1 + surprise * 0.1);
    e.pupil.scale.setScalar(1 - surprise * 0.25);
    e.look.rotation.y = Math.sin(t * 0.5) * 0.12; e.look.rotation.x = (t < land ? -0.3 : 0.05);
    e.brow.position.y = 0.2 + surprise * 0.05 + talk * 0.012;
    e.brow.rotation.z = e.sd * (-0.15 + surprise * 0.3) + (e.sd > 0 ? wink * -0.3 : 0);
  }
  // 7) scarf ends flutter
  ends.forEach((e, k) => { e.rotation.z = 0.3 + k * 0.35 + Math.sin(t * 5 + k) * 0.12 + (flying ? 0.6 : 0); e.rotation.x = Math.sin(t * 4 + k) * 0.15 - (flying ? 0.5 : 0); });
  // particles
  for (let i = 0; i < NP; i++) { const [x0, y0, z0, q] = seed[i]; pp[i * 3] = x0 + Math.sin(t * 0.3 + q * 9) * 0.3; pp[i * 3 + 1] = (y0 + t * (0.1 + q * 0.15)) % 4; pp[i * 3 + 2] = z0; }
  pg.attributes.position.needsUpdate = true;
  const bt = t - 1.0;
  sparkM.opacity = bt > 0 && bt < 1.2 ? (1 - bt / 1.2) : 0;
  for (let i = 0; i < NS; i++) { const [dx, dy, dz, v] = sdir[i], d = Math.max(0, bt) * v * 1.2; spk[i * 3] = dx * d; spk[i * 3 + 1] = 2.3 + dy * d - d * d * 0.3; spk[i * 3 + 2] = dz * d; }
  sg.attributes.position.needsUpdate = true;
  // camera: starts wide, slow push in, slight orbit; close-up on "عجيبة"
  const push = ease(t / 6), close = ease((sp - 6.6) / 0.6) * (1 - ease((sp - 8.6) / 0.8));
  const dist = lerp(7.2, 5.6, push) - close * 1.4, ang = lerp(0.35, -0.1, ease(t / 11));
  cam.position.set(Math.sin(ang) * dist, lerp(1.9, 1.6, push) + close * 0.15, Math.cos(ang) * dist);
  cam.lookAt(0, lerp(1.1, 1.25, push) + close * 0.25, 0);
  // stage ring pulse with voice
}

window.renderAt = (t) => { pose(t); r.render(s, cam); };
window.ready = 1;
