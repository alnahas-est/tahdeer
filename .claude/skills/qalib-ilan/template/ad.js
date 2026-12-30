import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const $ = i => document.getElementById(i);
const J = f => fetch(f).then(r => r.ok ? r.json() : null);
const cfg = await J('ad.json');
await Promise.all([400, 900].flatMap(w => [document.fonts.load(`${w} 60px Cairo`, 'حكاية'), document.fonts.load(`${w} 60px Cairo`, 'zero')]));
const O = await import('./objects.js'), H = await import('./hudrig.js');
const {mesh, mat, goldM, grp, sph, glow, tex} = O;
const words = {}, env = {}; for (const s of cfg.scenes) for (const [n] of s.voice) { words[n] = await J(`voice/${n}.json`); env[n] = await J(`voice/${n}.env.json`); }
if (cfg.logo) { const im = new Image(); im.src = cfg.logo; await im.decode(); cfg.logo = im; }

const q = +(new URLSearchParams(location.search).get('q') || 1);
const r = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
r.setSize(1080 * q, 1920 * q, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; $('gl').appendChild(r.domElement);
const S = new THREE.Scene(); S.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
const cam = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 100);
const key = new THREE.DirectionalLight(0xffe2b8, 2.6); key.position.set(-3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, {left: -3.2, right: 3.2, top: 4, bottom: -2}); S.add(key);
const rim = new THREE.DirectionalLight(0x7fd6ff, 2); rim.position.set(3, 3, -4); S.add(rim); const rim2 = new THREE.DirectionalLight(0xffb060, 1.6); rim2.position.set(-3.5, 2, -3); S.add(rim2);
const floor = mesh(new THREE.CircleGeometry(9, 64), new THREE.ShadowMaterial({opacity: 0.4}), [0, 0, 0], undefined, S); floor.rotation.x = -Math.PI / 2;
const pool = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), new THREE.MeshBasicMaterial({map: O.glowTex, color: 0xffb648, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.004; S.add(pool);
// dust
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const ND = 130, dp = new Float32Array(ND * 3), ds = [...Array(ND)].map(() => [rnd() * 6 - 3, rnd() * 5.5, rnd() * 4 - 2.5, rnd()]), dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
const dust = new THREE.Points(dg, new THREE.PointsMaterial({size: 0.055, map: O.glowTex, color: 0xffd27a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); S.add(dust);

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ez = x => { x = cl(x); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
const outBack = (x, c = 1.4) => { x = cl(x); return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; }, outEx = x => { x = cl(x); return 1 - Math.pow(2, -10 * x); };

// hoopoe scene: a wall of hexagons that falls away to show a kingdom
function hudhud() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.add(H.root); H.root.scale.setScalar(1.12);
  const st = mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.16, 72), new THREE.MeshPhysicalMaterial({color: 0x3a2a18, roughness: 0.35, clearcoat: 0.8}), [0, 0.02, 0], undefined, root); H.root.position.y = 0.1;
  mesh(new THREE.TorusGeometry(1.37, 0.022, 8, 96), new THREE.MeshStandardMaterial({color: 0xffc21a, emissive: 0xffa000, emissiveIntensity: 1.5}), [0, 0.1, 0], undefined, root).rotation.x = Math.PI / 2;
  const R = 0.52, dx = R * Math.sqrt(3), tiles = [], hm = [0x3a2810, 0x2a1c0a, 0x4a3212].map(c => mat(c, {metalness: 0.5, roughness: 0.4})), hg = new THREE.CylinderGeometry(R * 0.96, R * 0.96, 0.16, 6);
  for (let row = 0; row < 10; row++) for (let c = -4; c <= 4; c++) { const x = c * dx + (row % 2) * dx / 2, y = row * R * 1.5 - 0.3, m = mesh(hg, rnd() > 0.93 ? goldM : hm[Math.floor(rnd() * 3)], [x, y, -2.4], undefined, root); m.rotation.x = Math.PI / 2; m.castShadow = false; tiles.push({m, x, y, d: Math.hypot(x, y - 1.9) * 0.085 + rnd() * 0.08, r: rnd()}); }
  // the kingdom of Saba: pillars, steps, a throne in the sunrise
  const kg = grp([0, 0, -6.5], root), stone = mat(0xe2b26a, {roughness: 0.85}), dk = mat(0xb9803e, {roughness: 0.9});
  const skyM = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), new THREE.MeshBasicMaterial({map: tex(1024, 1024, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); ['#12305a', '#1d6a78', '#f0a03c', '#ffd98a', '#f3b65a'].forEach((c, i) => l.addColorStop([0, 0.28, 0.52, 0.66, 1][i], c)); g.fillStyle = l; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * 0.52); for (let i = 0; i < 28; i++) { g.rotate(Math.PI / 14); g.fillStyle = 'rgba(255,240,190,.10)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, -900); g.lineTo(26, -900); g.fill(); } g.restore(); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,225,180,.25)'; const x = rnd() * w, y = h * (0.2 + rnd() * 0.25); for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + k * 26, y + Math.sin(k) * 7, 34, 11, 0, 0, 7); g.fill(); } } })})); skyM.position.set(0, 3.2, -5); kg.add(skyM);
  const sun = glow(0xffe6a0, 9, [0, 3.3, -4.5], kg, 0.65), disc = mesh(sph(0.95, 48, 32), new THREE.MeshBasicMaterial({color: 0xfff3c4}), [0, 3.3, -4.6], [1, 1, 0.1], kg); disc.castShadow = false;
  for (const [x, z, a, b] of [[-5, -3.4, 5, 1.5], [5, -3.2, 5.5, 1.2], [0, -3.8, 6, 0.9]]) mesh(sph(1, 48, 20), mat(0xd99a4a, {roughness: 1}), [x, 0, z], [a, b, 1.2], kg);
  for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(6.4 - i * 0.62, 0.16, 2.2 - i * 0.2), i % 2 ? dk : stone, [0, 0.08 + i * 0.16, 0.7 - i * 0.12], undefined, kg);
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.92 + (i < 3 ? -0.3 : 0.3), p = grp([x, 0.9, -0.3], kg); mesh(new THREE.BoxGeometry(0.34, 3.3, 0.34), stone, [0, 1.65, 0], undefined, p); mesh(new THREE.BoxGeometry(0.46, 0.14, 0.46), goldM, [0, 3.32, 0], undefined, p); mesh(new THREE.BoxGeometry(0.4, 0.08, 0.4), dk, [0, 0.3, 0], undefined, p); for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(0.36, 0.05, 0.36), goldM, [0, 2.7 + k * 0.12, 0], undefined, p); }
  const th = grp([0, 0.98, 0.15], kg); mesh(new THREE.BoxGeometry(0.85, 0.28, 0.6), goldM, [0, 0.3, 0], undefined, th); mesh(new THREE.BoxGeometry(0.85, 1.45, 0.12), goldM, [0, 0.95, -0.28], undefined, th); mesh(new THREE.BoxGeometry(0.62, 0.95, 0.06), mat(0x1c8c86, {roughness: 0.6}), [0, 0.98, -0.2], undefined, th); mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 6), goldM, [0, 1.75, -0.28], undefined, th).rotation.x = Math.PI / 2; mesh(sph(0.13), new THREE.MeshPhysicalMaterial({color: 0xd6202a, emissive: 0x7a0a10, roughness: 0.1, clearcoat: 1}), [0, 1.75, -0.18], undefined, th); for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.13, 0.5, 0.6), goldM, [s * 0.43, 0.5, 0], undefined, th); mesh(sph(0.1), goldM, [s * 0.43, 0.8, 0.28], undefined, th); }
  const tg = glow(0xffd060, 4, [0, 1.1, 0.5], th, 0);
  const palms = [[-3.0, 1.4, 1.25], [3.05, 1.2, 1.35], [-3.7, 0.2, 1.0], [3.8, 0.1, 1.1]].map(([x, z, k]) => { const g = grp([x, 0, z], kg); g.scale.setScalar(k); mesh(new THREE.CylinderGeometry(0.06, 0.11, 2.2, 10), mat(0x7a5128), [0, 1.1, 0], undefined, g); const cr = grp([0, 2.2, 0], g); for (let i = 0; i < 11; i++) { const f = grp([0, 0, 0], cr); f.rotation.y = i * 0.571; mesh(sph(1, 14, 8), mat(i % 2 ? 0x2f8a46 : 0x3da455, {roughness: 0.7}), [0, 0.02, 0.5], [0.1, 0.03, 0.55], f); f.rotation.x = 0.25 + (i % 3) * 0.18; } return cr; });
  const kl = new THREE.PointLight(0xffd08a, 14, 14, 1.4); kl.position.set(0, 4, 3); kg.add(kl);
  return {root, body, kg, update(t, k, T, sc) {
    const n = sc.voice[0][0], st = T - sc.voice[0][1], talk = env[n]?.[Math.floor(st * 30)] || 0, tt = T - sc.turn, w = words[n], q = w[w.length - 1][1];
    const la = T - sc.from, y = la < 0.5 ? (1 - ez(la / 0.5)) * 2.6 : 0; H.root.position.y = 0.1 + y + (tt > 0 && tt < 0.45 ? Math.sin(tt / 0.45 * Math.PI) * 0.5 : 0);
    H.root.rotation.y = -0.35 + (tt > 0 ? outBack(tt / 0.7, 1) * Math.PI * 2 : 0) + ez((tt - 0.7) / 0.5) * -0.15;
    H.root.position.x = lerp(0, -0.55, ez((tt - 0.5) / 0.7)); H.root.position.z = ez((tt - 0.5) / 0.7) * 0.6;
    const sup = Math.exp(-(((st - 0.95) / 0.3) ** 2)) + Math.exp(-(((st - q - 0.4) / 0.35) ** 2)); const bl = [0.6, 2.0, 3.7].reduce((v, b) => Math.max(v, 1 - Math.abs(la - b) / 0.09), 0);
    H.pose({t: T, talk, open: outBack((la - 0.5) / 0.4), flap: la < 0.55 || (tt > 0 && tt < 0.5) ? 1 : 0, surprise: cl(sup), blink: cl(bl), tilt: st < 1.4 ? 0.16 * ez(st / 0.4) : -0.08, turn: 0.32, gest: ez((tt - 0.7) / 0.35) * (0.8 + Math.sin(T * 5) * 0.1)});
    for (const o of tiles) { const u = cl((tt - 0.12 - o.d * 1.3) / 0.75), e = u * u; o.m.visible = u < 1; o.m.position.set(o.x * (1 + e * 1.1), o.y + Math.sin(u * 3.1) * 0.35 - e * 4.5 * o.r, -2.4 + e * 4.2); o.m.rotation.set(Math.PI / 2 + e * 5 * (o.r - 0.3), e * 4 * (o.r - 0.5), 0); }
    kg.visible = tt > 0; tg.material.opacity = 0.5 * ez((st - q) / 0.35); sun.scale.setScalar(9 + Math.sin(T * 3) * 0.3); palms.forEach((p, i) => p.rotation.z = Math.sin(T * 1.7 + i) * 0.06);
  }};
}
const LIT = new Set(['zero', 'coin', 'card', 'model']);
const make = {cup: O.cup, zero: O.zero, jar: O.jar, coin: () => O.coin(cfg), hudhud, card: O.card, model: O.model};
const built = []; for (const s of cfg.scenes) built.push(await make[s.object](s));
const SC = cfg.scenes.map((s, i) => { const o = built[i]; S.add(o.root); o.root.visible = false;
  const lines = s.lines.map(([v, a, b, sm, bg]) => { const off = s.voice.find(x => x[0] === v)[1], w = words[v].slice(a, b), sn = sm ? sm.split(' ').length : 0; return {t0: off + w[0][1], sm: sm.split(' ').filter(Boolean).map((x, i) => [x, off + w[Math.min(i, w.length - 1)][1]]), bg: bg.split(' ').map((x, i) => [x, off + w[Math.min(sn + i, w.length - 1)][1]])}; });
  lines.forEach((l, i) => l.t1 = lines[i + 1] ? lines[i + 1].t0 - 0.06 : s.to + 1); return {...s, o, lines}; });
const wt = (v, i) => { const s = SC.find(x => x.voice.some(y => y[0] === v)); return s.voice.find(y => y[0] === v)[1] + words[v][i][1]; };
SC.forEach(s => { if (s.object === 'zero') s.o.spinAt = (s.cue ? wt(...s.cue) : s.turn + 2.7) - s.from; if (s.object === 'jar') s.o.potsAt = (s.cue ? wt(...s.cue) : s.turn + 3.4) - s.from; });
$('pill').textContent = cfg.end.text; $('sub').textContent = cfg.end.sub;
const C = cfg.colors, BG = {cream: `radial-gradient(90% 60% at 50% 58%,#fffaf0,${C.cream} 55%,#dcc79a)`, gold: `radial-gradient(90% 60% at 50% 58%,#ffe28a,${C.gold} 50%,#d98a06)`, teal: `radial-gradient(90% 60% at 50% 58%,#6fe0d6,${C.teal} 50%,#0d5c5c)`, dark: `radial-gradient(80% 50% at 50% 60%,#5a3a12,#2a1b08 50%,${C.dark})`};
const gc = $('grain').getContext('2d');

window.renderAt = T => {
  scrollTo(0, 0);
  const i = Math.max(0, SC.findIndex(s => T < s.to)), s = SC[i] || SC[SC.length - 1], t = T - s.from, tt = T - s.turn;
  const k = ez((tt - 0.12) / 0.45), spin = tt < 0 ? -0.05 * Math.sin(cl((tt + 0.28) / 0.28) * Math.PI) * (tt > -0.28 ? 6 : 0) : 0;
  SC.forEach(x => x.o.root.visible = x === s);
  const b = s.o.body, hud = s.object === 'hudhud';
  if (!hud) { const inn = i ? 1 : outBack(t / 0.6, 1.2); s.o.root.scale.setScalar(Math.max(0.001, inn)); b.rotation.y = -0.32 + ez(t / 3) * 0.3 + spin + (tt > 0 ? outBack(tt / 0.85, 1.1) * (Math.PI - 0.0) : 0) + Math.sin(T * 0.8) * 0.05 * k; const j = tt > 0 && tt < 0.6 ? Math.sin(tt / 0.6 * Math.PI) * 0.28 : 0; b.position.y = (b.userData.y0 ??= b.position.y) + j; }
  const last = s.object === 'coin' && cfg.end.peek != null, pk = last ? T - cfg.end.peek : 0;
  const hp = last ? s.o.root : SC.find(x => x.object === 'hudhud')?.o.body; if (hp && H.root.parent !== hp) hp.add(H.root);
  if (s.object === 'coin') { const e = ez((T - (cfg.end.peek ?? cfg.end.at) + 0.45) / 0.5); s.o.root.scale.multiplyScalar(1 - 0.27 * e); s.o.root.position.set(last ? -0.2 * e : 0, 0.66 * e, 0); }
  if (last) { H.root.visible = pk > 0;
    { const u = outBack(pk / 0.5, 1.6); H.root.position.set(lerp(-0.7, 0.3, u), lerp(0.9, 1.42, u), -0.75); H.root.rotation.set(0, 0, -0.8 + Math.sin(pk * 3) * 0.05); H.root.scale.setScalar(1.0); }
    H.pose({t: T, open: outBack((pk - 0.35) / 0.4), surprise: Math.exp(-(((pk - 0.5) / 0.3) ** 2)), blink: cl(1 - Math.abs(pk - 1.0) / 0.09), wink: pk > 1.5 && pk < 2.2 ? Math.sin((pk - 1.5) / 0.7 * Math.PI) : 0, tilt: 0.45, turn: -0.15}); }
  else { H.root.rotation.z = 0; H.root.visible = true; H.root.scale.setScalar(1.12); }
  s.o.update(t, hud ? 1 : k, T, s);
  const dk = s.front === 'dark' ? 1 : k;
  key.intensity = lerp(2.7, hud ? 2.4 : LIT.has(s.object) ? 1.9 : 0.85, dk); rim.intensity = lerp(0.8, 2.4, dk); S.environmentIntensity = lerp(0.75, LIT.has(s.object) ? 0.7 : 0.3, dk); pool.material.opacity = dk * 0.33; dust.material.opacity = dk * 0.9; floor.material.opacity = lerp(0.32, 0.55, dk);
  for (let n = 0; n < ND; n++) { const [x, y, z, o] = ds[n]; dp[n * 3] = x + Math.sin(T * 0.4 + o * 9) * 0.3; dp[n * 3 + 1] = (y + T * (0.12 + o * 0.2)) % 5.5; dp[n * 3 + 2] = z; } dg.attributes.position.needsUpdate = true;
  // camera: slow push, closer once the hidden world is showing
  const L = s.to - s.from, near = ez((tt - 0.25) / 0.9), punch = tt > 0 ? Math.exp(-tt * 5) * Math.sin(tt * 40) * 0.03 : 0;
  let d = lerp(11.0, 10.5, t / L) - near * (hud ? 0 : s.object === 'coin' ? 0.6 : s.object === 'zero' || s.object === 'card' || s.object === 'model' ? 0.1 : 1.45) - (tt > 0 ? (T - s.turn) / (s.to - s.turn) * 0.5 : 0), ang = lerp(-0.12, 0.12, t / L), ly = 2.12 + near * (hud ? 0.35 : 0);
  cam.position.set(Math.sin(ang) * d + punch, 2.7 - near * (hud ? 0.5 : 0.25) + punch, Math.cos(ang) * d); cam.lookAt(0, ly, 0);
  r.render(S, cam);
  // background layers
  $('bgA').style.background = BG[s.front]; $('bgB').style.background = BG.dark; $('bgB').style.opacity = dk;
  const g = $('ghost'); g.textContent = s.ghost[tt > 0.15 ? 1 : 0]; g.style.color = dk > 0.5 ? '#ffc21a' : '#1a1306'; g.style.opacity = hud && tt > 0 ? 0 : 0.075; g.style.transform = `translateX(${lerp(90, -90, t / L)}px)`; g.style.fontSize = s.ghost[tt > 0.15 ? 1 : 0].length < 3 ? '1000px' : '500px';
  const bm = $('beam'); bm.style.opacity = hud ? 0.25 * (1 - near) : dk * (0.8 + Math.sin(T * 2.3) * 0.08); bm.style.background = 'conic-gradient(from 162deg at 50% -12%,rgba(255,205,110,0) 0deg,rgba(255,215,130,.13) 9deg,rgba(255,215,130,.34) 18deg,rgba(255,215,130,.13) 27deg,rgba(255,205,110,0) 36deg)';
  $('vig').style.opacity = 0.35 + dk * 0.55;
  // words, each on its own moment in the voice
  const ln = s.lines.findLast(l => T >= l.t0 - 0.08); let h = '';
  if (ln) { const o = cl((T - ln.t1) / 0.12), f = (x, big) => { const u = outEx((T - x[1] + 0.05) / 0.4), v = 1 - u; return `<span style="opacity:${(u * (1 - o)).toFixed(3)};filter:blur(${(v * 22 + o * 14).toFixed(1)}px);transform:translateY(${(v * (big ? 70 : 34) - o * 40).toFixed(1)}px) scale(${(1 + v * (big ? 0.25 : 0)).toFixed(3)})">${x[0]}</span>`; };
    const n = ln.bg.map(x => x[0]).join(' ').length, sz = n > 8 ? 150 : n > 6 ? 180 : 215, dark = dk > 0.45, sky = hud && tt > 0.4;
    h = `<div class="a" style="color:${dark ? '#f6ecd6' : '#3a2a12'}">${ln.sm.map(x => f(x)).join('')}</div><div class="b" style="font-size:${sz}px;color:${sky ? '#fff8e4' : dark ? '#ffc21a' : s.front === 'cream' ? '#c4240f' : s.front === 'gold' ? '#1a1306' : '#fff6de'};text-shadow:${sky ? '0 6px 34px rgba(30,12,0,.75),0 2px 4px rgba(30,12,0,.6)' : dark ? '0 0 46px rgba(255,170,30,.45)' : 'none'}">${ln.bg.map(x => f(x, 1)).join('')}</div>`; if (sky) h = h.replace('class="a" style="', 'class="a" style="text-shadow:0 3px 18px rgba(20,8,0,.8);'); }
  $('txt').innerHTML = h;
  const e = outBack((T - cfg.end.at) / 0.45), e2 = ez((T - cfg.end.at - 0.3) / 0.4); $('end').style.opacity = T > cfg.end.at ? 1 : 0; $('pill').style.transform = `scale(${e})`; $('sub').style.opacity = e2;
  // whip-pan between scenes
  let x = 0, bl = 0; const W = 0.17; if (i < SC.length - 1 && s.to - T < W) { const u = 1 - (s.to - T) / W; x = u * u * 1080 * (i % 2 ? -1 : 1); bl = u * 85; } if (i > 0 && t < W * 1.5) { const u = 1 - t / (W * 1.5); x = -u * u * 1080 * ((i - 1) % 2 ? -1 : 1); bl = u * 85; }
  if (tt > 0 && tt < 0.3 && !hud) bl = Math.max(bl, Math.sin(tt / 0.3 * Math.PI) * 16);
  $('stage').style.transform = `translateX(${x}px)`; $('mbg').setAttribute('stdDeviation', `${bl} 0`); $('stage').style.filter = bl > 0.5 ? 'url(#mb)' : 'none';
  document.body.style.background = i < SC.length - 1 && s.to - T < W ? BG[SC[i + 1].front] : i > 0 ? BG.dark : C.dark;
  $('flash').style.opacity = tt > 0.08 && tt < 0.35 ? (1 - (tt - 0.08) / 0.27) * 0.3 : 0;
  let gs = Math.floor(T * 24) * 7919 + 13; const im = gc.createImageData(540, 960), D = im.data; for (let n = 0; n < D.length; n += 4) { gs = (gs * 1103515245 + 12345) & 0x7fffffff; const v = gs >> 23; D[n] = D[n + 1] = D[n + 2] = v; D[n + 3] = 255; } gc.putImageData(im, 0, 0);
};
window.ready = 1;
