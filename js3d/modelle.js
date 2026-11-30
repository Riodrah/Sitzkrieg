// Sitzkrieg 3D – Figuren und Fahrzeuge im Klemmbaustein-Stil (wie die physische Version des Spiels)
// Glänzender Kunststoff, abgerundete Steine mit Noppen, Minifiguren mit aufgedrucktem Gesicht. Alles aus Grundformen.
import * as THREE from '../vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { GF, SCALE as GS } from './glbfig.js';
export { THREE };

// ---------- Kunststoff ----------
const MATS = new Map();
export function plastic(c, o = {}) {
  const k = c + JSON.stringify(o);
  if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: .3, metalness: 0, envMapIntensity: .55, ...o }));
  return MATS.get(k);
}
const GEO = new Map();
const cached = (k, f) => { if (!GEO.has(k)) GEO.set(k, f()); return GEO.get(k); };
let LOD = 0; export function lowDetail(v) { LOD = v ? 1 : 0; }   // 3D-Karte: viele Steine aus der Ferne – weniger Rundungs-Segmente
const RB = (w, h, d, r = .025) => cached(`rb${w},${h},${d},${r},${LOD}`, () => new RoundedBoxGeometry(w, h, d, LOD ? 1 : 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)));
const CY = (rt, rb, h, s = 24, ...a) => { if (LOD) s = Math.max(8, s >> 1); return cached(`cy${rt},${rb},${h},${s},${a}`, () => new THREE.CylinderGeometry(rt, rb, h, s, 1, ...a)); };
const SP = (r, ...a) => cached(`sp${r},${a}`, () => new THREE.SphereGeometry(r, 24, 16, ...a));
const TO = (r, t, arc = Math.PI * 2) => cached(`to${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 10, 24, arc));
const HALF = Math.PI / 2;
const G = () => new THREE.Group();
function P(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, typeof mat === 'number' ? plastic(mat) : mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; parent.add(m); return m;
}

// ---------- Farben (typische Steinfarben) ----------
const COL = {
  mod: { uni: 0xa99b6e, uni2: 0x8d7f55, helm: 0xc4a574, veh: 0xc4a574, veh2: 0x8c6f3a, cam: 0x5d6b3a, legs: 0xa99b6e },
  de: { uni: 0x6b7062, uni2: 0x4f5449, helm: 0x5a5e55, veh: 0xc9a35a, veh2: 0x8c6f3a, cam: 0x5d6b3a, legs: 0x5b5f53 },
  al: { uni: 0x8f8455, uni2: 0x6e6640, helm: 0x6b6a3c, veh: 0x5f6b3a, veh2: 0x434c27, cam: 0x7d6a45, legs: 0x7a7048 },
};
const YEL = 0xf0c39c, GLOVE = 0x5f6366, BLK = 0x1b1b1b, DGR = 0x3e4044, LGR = 0xa3a8ab, BRN = 0x6b3f22, WHT = 0xf4f4f0, RED = 0xc91a1a, TAN = 0xd9c08a, GOLD = 0xd8a63a;

// ---------- Drucke (Canvas-Texturen) ----------
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const hex = n => '#' + n.toString(16).padStart(6, '0');
const FACES = {};
function faceTex(kind) {
  const k = kind === 'general' ? 'gen' : kind === 'medic' ? 'med' : 'std';
  if (FACES[k]) return FACES[k];
  return FACES[k] = tex(2048, 1024, (x, W, H) => {
    x.fillStyle = hex(YEL); x.fillRect(0, 0, W, H);
    const cx = W / 2, S = H / 256;          // Gesicht in Pixeln eines 512er-Rasters gedacht, hochskaliert
    x.save(); x.translate(cx, 140 * S); x.scale(S * 1.6, S * 1.14); x.translate(0, -140); x.lineCap = 'round'; x.lineJoin = 'round';
    const ink = '#141210';
    const ey = 117;
    // Augen: schlichte schwarze Ovale mit Glanzpunkt (Druckstil)
    for (const s of [-1, 1]) { x.fillStyle = ink; x.beginPath(); x.ellipse(s * 22, ey + 2, 6.5, 8, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(s * 22 - 2, ey - 1.5, 2.2, 0, 7); x.fill(); }
    // Augenbrauen: dick und böse
    x.fillStyle = ink;
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 7, ey - 9); x.lineTo(s * 36, ey - 21); x.lineTo(s * 37, ey - 14); x.lineTo(s * 9, ey - 3); x.closePath(); x.fill(); }
    if (k === 'gen') {
      x.fillStyle = '#3e2818'; x.beginPath(); x.moveTo(0, 160); x.quadraticCurveTo(-18, 155, -30, 166); x.quadraticCurveTo(-16, 165, 0, 168); x.quadraticCurveTo(16, 165, 30, 166); x.quadraticCurveTo(18, 155, 0, 160); x.fill();
      x.strokeStyle = ink; x.lineWidth = 3; x.beginPath(); x.moveTo(-13, 176); x.quadraticCurveTo(0, 173, 13, 176); x.stroke();
    } else if (k === 'med') {
      x.strokeStyle = ink; x.lineWidth = 3; x.beginPath(); x.moveTo(-15, 166); x.quadraticCurveTo(0, 177, 15, 166); x.stroke();
    } else {
      x.fillStyle = ink; x.beginPath(); x.roundRect(-21, 160, 42, 19, 6); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-17.5, 163, 35, 13, 3); x.fill();
      x.fillStyle = ink; x.fillRect(-17.5, 168.8, 35, 1.6); for (const tx of [-9, 0, 9]) x.fillRect(tx - .8, 163, 1.6, 13);
    }
    x.restore();
  });
}
const TORSO = {};
function torsoTex(side, kind) {
  const k = side + kind; if (TORSO[k]) return TORSO[k];
  const c = COL[side];
  return TORSO[k] = tex(256, 256, (x, W, H) => {
    if (kind === 'general') { x.fillStyle = hex(c.uni2); x.fillRect(0, 0, W, H); } else x.drawImage(camoTex(side).image, 0, 0, W, H);
    x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 5; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(W * .3, 0); x.lineTo(W * .5, H * .22); x.lineTo(W * .7, 0); x.stroke();            // Kragen
    x.beginPath(); x.moveTo(W * .5, H * .22); x.lineTo(W * .5, H * .78); x.stroke();
    x.fillStyle = hex(GOLD); for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(W * .55, H * (.3 + i * .12), 6, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 4;
    for (const px of [.18, .62]) { x.strokeRect(W * px, H * .34, W * .2, H * .16); x.beginPath(); x.moveTo(W * px, H * .38); x.lineTo(W * (px + .2), H * .38); x.stroke(); }
    if (kind !== 'general') { x.fillStyle = '#3b2a1a'; x.save(); x.translate(W * .25, 0); x.rotate(-.42); x.fillRect(0, 0, 18, H * 1.1); x.restore(); }   // Riemen
    x.fillStyle = '#3b2a1a'; x.fillRect(0, H * .8, W, H * .13); x.fillStyle = hex(GOLD); x.fillRect(W * .44, H * .8, W * .12, H * .13); // Koppel
    if (kind === 'general') { const m = [RED, GOLD, WHT]; m.forEach((cc, i) => { x.fillStyle = hex(cc); x.fillRect(W * (.16 + i * .07), H * .22, W * .055, H * .07); }); x.fillStyle = '#111'; x.beginPath(); x.moveTo(W * .25, H * .34); x.lineTo(W * .3, H * .42); x.lineTo(W * .25, H * .5); x.lineTo(W * .2, H * .42); x.fill(); }
    if (kind === 'medic') { x.fillStyle = '#fff'; x.beginPath(); x.arc(W * .3, H * .6, 26, 0, 7); x.fill(); x.fillStyle = hex(RED); x.fillRect(W * .3 - 18, H * .6 - 6, 36, 12); x.fillRect(W * .3 - 6, H * .6 - 18, 12, 36); }
    if (side === 'de') { x.fillStyle = '#ddd'; x.fillRect(W * .64, H * .18, 34, 8); x.fillStyle = '#222'; x.fillRect(W * .64, H * .2, 34, 3); }    // Brustadler, vereinfacht
    if (side === 'mod') { x.drawImage(camoTex('mod').image, 0, 0, W, H); x.fillStyle = '#3b2a1a'; x.fillRect(0, H * .85, W, H * .15); }
  });
}
const CAMO = {};
function camoTex(side) {
  if (CAMO[side]) return CAMO[side];
  const t = tex(256, 256, (x, W) => {
    if (side === 'de') {           // Splittertarn: kantige Flächen + Regenstriche
      x.fillStyle = '#86815f'; x.fillRect(0, 0, W, W);
      for (const [c, n] of [['#4f5a2c', 16], ['#5e4128', 12]]) for (let i = 0; i < n; i++) { x.fillStyle = c; x.beginPath(); const cx = Math.random() * W, cy = Math.random() * W; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + Math.random(), r = 14 + Math.random() * 30; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r * .7); } x.fill(); }
      x.strokeStyle = 'rgba(40,50,25,.8)'; x.lineWidth = 2; for (let i = 0; i < 140; i++) { const px = Math.random() * W, py = Math.random() * W; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 1, py + 8); x.stroke(); }
    } else if (side === 'mod') {   // Multicam (Vorlage)
      x.fillStyle = '#958758'; x.fillRect(0, 0, W, W);
      for (const [c, n, r0] of [['#7d8a4e', 26, 12], ['#5d6b34', 22, 10], ['#8a6a44', 20, 9], ['#d4c9a0', 18, 7], ['#3f4a26', 14, 5]]) for (let i = 0; i < n; i++) { x.fillStyle = c; x.beginPath(); const cx = Math.random() * W, cy = Math.random() * W; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, r = r0 * (.6 + Math.random() * .9); x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r); } x.fill(); }
    } else {                       // Fleckentarn der Alliierten
      x.fillStyle = '#665e36'; x.fillRect(0, 0, W, W);
      for (const [c, n, r0] of [['#9b8c58', 26, 10], ['#4f5530', 30, 9], ['#4a3a26', 18, 6]]) for (let i = 0; i < n; i++) { x.fillStyle = c; x.beginPath(); x.ellipse(Math.random() * W, Math.random() * W, r0 + Math.random() * 12, r0 + Math.random() * 9, Math.random() * 3, 0, 7); x.fill(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return CAMO[side] = t;
}
let NET = null;
function netTex() { return NET || (NET = tex(128, 128, (x, W) => { x.fillStyle = hex(COL.al.helm); x.fillRect(0, 0, W, W); x.strokeStyle = 'rgba(30,30,15,.75)'; x.lineWidth = 2; for (let i = -W; i < W * 2; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + W, W); x.moveTo(i, W); x.lineTo(i + W, 0); x.stroke(); } })); }
const CAMOM = {};
const camo = (side, rep = 1) => CAMOM[side + rep] || (CAMOM[side + rep] = new THREE.MeshStandardMaterial({ map: (() => { const t = camoTex(side).clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return t; })(), roughness: .32 }));
const INS = {};
function insigniaTex(side) {
  if (INS[side]) return INS[side];
  return INS[side] = tex(128, 128, (x, W) => {
    x.clearRect(0, 0, W, W);
    if (side === 'de') { x.fillStyle = '#fff'; x.fillRect(W * .42, W * .08, W * .16, W * .84); x.fillRect(W * .08, W * .42, W * .84, W * .16); x.fillRect(W * .3, W * .2, W * .4, W * .6); x.fillRect(W * .2, W * .3, W * .6, W * .4); x.fillStyle = '#111'; x.fillRect(W * .38, W * .14, W * .24, W * .72); x.fillRect(W * .14, W * .38, W * .72, W * .24); }
    else { x.fillStyle = '#fff'; x.beginPath(); x.arc(W / 2, W / 2, W * .46, 0, 7); x.fill(); x.fillStyle = hex(COL.al.veh); x.beginPath(); x.arc(W / 2, W / 2, W * .4, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? W * .15 : W * .38, a = -HALF + i * Math.PI / 5; x[i ? 'lineTo' : 'moveTo'](W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); } x.fill(); }
  });
}
// bedruckte Fliese (flach) mit Abzeichen
function insignia(parent, side, s, x, y, z, ry = 0, rx = 0) {
  const m = new THREE.Mesh(cached('pl', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshStandardMaterial({ map: insigniaTex(side), transparent: true, roughness: .35, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); parent.add(m); return m;
}

// ---------- Steine mit Noppen ----------
const STUD = .2;   // Rastermaß
function brick(parent, w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
  const g = G(); g.position.set(x, y, z); if (o.rot) g.rotation.set(...o.rot); parent.add(g); g.userData.brick = true;   // ganzer Stein = ein Bruchstück
  P(g, RB(w, h, d, o.r ?? .03), color);
  if (o.studs !== false) {
    const nx = Math.max(1, Math.round(w / STUD)), nz = Math.max(1, Math.round(d / STUD));
    const im = new THREE.InstancedMesh(CY(.06, .06, .05, 16), plastic(color), nx * nz), mm = new THREE.Matrix4();
    let i = 0; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { mm.makeTranslation(-w / 2 + w / nx * (a + .5), h / 2 + .025, -d / 2 + d / nz * (b + .5)); im.setMatrixAt(i++, mm); }
    im.castShadow = true; g.add(im);
  }
  return g;
}
// Schräger Stein (Dachstein)
function slope(parent, w, h, d, color, x, y, z, ry = 0) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, -h / 2 + h * .25); s.lineTo(-w / 2 + w * .25, h / 2); s.lineTo(-w / 2, h / 2); s.closePath();
  const geo = cached(`sl${w},${h},${d}`, () => { const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 2 }); e.translate(0, 0, -d / 2); return e; });
  return P(parent, geo, color, x, y, z, 0, ry, 0);
}

// ---------- Zubehör (zeigt nach +Z, Mündung = userData.muzzle) ----------
function rifle(len = 1, scope = false) {
  const g = G(), K = 0x1d1d1d, K2 = 0x2c2c2c;
  P(g, RB(.065, .13, .24, .02), K, 0, -.05, -.17);
  P(g, RB(.06, .08, .48 * len, .02), K, 0, 0, .17 * len);
  P(g, RB(.07, .05, .2, .012), K2, 0, .055, .05);
  P(g, CY(.02, .02, .14, 8), K2, .05, .07, .0, 0, 0, HALF);   // Kammerstängel
  P(g, SP(.025), K2, .11, .07, 0);
  P(g, RB(.05, .1, .06, .01), K, 0, -.08, .07);                // Abzugsbügel
  P(g, CY(.022, .022, .4 * len, 12), K2, 0, .03, .54 * len, HALF);
  P(g, RB(.02, .05, .02, .005), K, 0, .07, .7 * len);          // Korn
  P(g, cached('sling', () => new THREE.TorusGeometry(.28, .01, 6, 24, Math.PI)), 0x4a3424, -.035, -.06, .14, 0, HALF, Math.PI);
  if (scope) { P(g, CY(.04, .04, .26, 14), K, 0, .13, .12, HALF); for (const z of [.02, .22]) P(g, CY(.05, .05, .03, 14), K2, 0, .13, z, HALF); }
  g.userData.muzzle = new THREE.Vector3(0, .03, .74 * len); return g;
}
function shotgun() { const g = G(); P(g, RB(.07, .12, .24, .02), BRN, 0, -.04, -.14); P(g, RB(.06, .07, .22, .02), BRN, 0, 0, .1); for (const s of [-1, 1]) P(g, CY(.025, .025, .42, 12), DGR, s * .022, .03, .34, HALF); g.userData.muzzle = new THREE.Vector3(0, .03, .56); return g; }
function mgun() {
  const g = G();
  P(g, RB(.08, .12, .28, .02), BLK, 0, -.02, -.2); P(g, RB(.1, .13, .42, .02), DGR, 0, 0, .13);
  P(g, CY(.045, .045, .42, 14), 0x4a4c4f, 0, .02, .52, HALF); P(g, CY(.018, .018, .2, 10), BLK, 0, .02, .82, HALF);
  for (const s of [-1, 1]) P(g, CY(.014, .014, .3, 8), BLK, s * .05, -.12, .66, .5, 0, s * .3);
  for (let i = 0; i < 6; i++) P(g, RB(.03, .05, .035, .008), GOLD, .09, -.06 - i * .045, .1 - i * .02);
  g.userData.muzzle = new THREE.Vector3(0, .02, .93); return g;
}
function panzerfaust() { const g = G(); g.userData.grip = new THREE.Vector3(0, -.045, -.05); P(g, CY(.04, .04, .88, 14), 0x6a6a45, 0, 0, 0, HALF); P(g, SP(.1), 0x4b4b35, 0, 0, .48); P(g, cached('pzc', () => new THREE.ConeGeometry(.1, .16, 16)), 0x4b4b35, 0, 0, .62, HALF); g.userData.muzzle = new THREE.Vector3(0, 0, .72); g.userData.back = new THREE.Vector3(0, 0, -.46); return g; }
function pistol() { const g = G(); g.userData.grip = new THREE.Vector3(0, -.06, 0); P(g, RB(.045, .11, .055, .012), BLK, 0, -.05, 0, -.2); P(g, RB(.045, .055, .18, .012), DGR, 0, .02, .06); g.userData.muzzle = new THREE.Vector3(0, .02, .16); return g; }

// ---------- Minifigur ----------
function trapezoid(w0, w1, h, d) {      // Rumpf: oben schmaler
  return cached(`tz${w0},${w1},${h},${d}`, () => { const g = new THREE.BoxGeometry(w0, h, d); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) * w1 / w0); g.computeVertexNormals(); return g; });
}
function headGeo() {
  return cached('head', () => {
    const R = .2, H = .17, rc = .07, pts = [new THREE.Vector2(0, -H)];
    for (let i = 0; i <= 5; i++) { const a = -HALF + i / 5 * HALF; pts.push(new THREE.Vector2(R - rc + Math.cos(a) * rc, -H + rc + Math.sin(a) * rc)); }
    for (let i = 1; i < 10; i++) { const y = -H + rc + i / 10 * (2 * H - 2 * rc); pts.push(new THREE.Vector2(R + .012 * Math.cos(y / H * HALF), y)); }
    for (let i = 0; i <= 5; i++) { const a = i / 5 * HALF; pts.push(new THREE.Vector2(R - rc + Math.cos(a) * rc, H - rc + Math.sin(a) * rc)); }
    pts.push(new THREE.Vector2(0, H));
    return new THREE.LatheGeometry(pts, 48, Math.PI);
  });
}
function hand(parent, col = GLOVE) {
  const h = G(); parent.add(h);
  P(h, CY(.038, .038, .07, 14), col, 0, -.02, 0);
  P(h, TO(.062, .03, Math.PI * 1.5), col, 0, -.1, 0, 0, HALF, -Math.PI * .25);
  return h;
}
const ARMGEO = {};
function armGeo(sx) {                 // ein glatt gebogenes Rohr: Schulter -> Ellbogen -> Handgelenk (wie ein Minifigur-Arm)
  if (ARMGEO[sx]) return ARMGEO[sx];
  const c = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * -.03, .03, 0), new THREE.Vector3(sx * .02, -.08, 0), new THREE.Vector3(sx * .045, -.19, .02), new THREE.Vector3(sx * .05, -.24, .1), new THREE.Vector3(sx * .05, -.255, .16)]);
  const g = new THREE.TubeGeometry(c, 40, .088, 20, false);
  return ARMGEO[sx] = g;
}
function arm(parent, sx, col, rx, rz = 0) {
  if (parent.userData.glb) {
    const geo = sx > 0 ? GF.armR : GF.armL, sh = sx > 0 ? GF.shR : GF.shL, hc = sx > 0 ? GF.hR : GF.hL;
    let ax = rx + .75; if (sx < 0 && ax < 0 && ax > -1) ax *= .45;   // freie Hand hängt locker, nur leicht nach vorn
    const p = G(); p.position.set(sh.x * GS, GS + sh.y * GS, sh.z * GS); p.rotation.set(ax, 0, rz * .25); parent.add(p);
    const m = new THREE.Mesh(geo, parent.userData.glbArm || parent.userData.glb); m.scale.setScalar(GS); m.castShadow = true; p.add(m);
    const hd = G(); hd.position.copy(hc).multiplyScalar(GS); hd.userData.clip = new THREE.Vector3(); p.add(hd); p.userData.hand = hd;
    return p;
  }
  const p = G(); p.position.set(sx * .325, 1.0, 0); p.rotation.set(rx + .55, 0, rz * .5); parent.add(p);
  P(p, armGeo(sx), col);
  P(p, SP(.088), col, sx * -.03, .03, 0);                              // runder Abschluss oben
  P(p, CY(.088, .088, .02, 20), col, sx * .05, -.255, .16, 1.35, 0, 0); // Abschluss am Handgelenk
  const hd = G(); hd.position.set(sx * .05, -.27, .2); hd.rotation.x = 1.25; p.add(hd); hand(hd, parent.userData.bare ? YEL : GLOVE); p.userData.hand = hd;
  return p;
}
function headwear(h, side, kind) {
  const c = COL[side];
  if (kind === 'medic-only') kind = 'medic';
  else if (kind === 'general') {
    if (h.parent && h.parent.userData.glb) {   // Modell-Figur (Stahlhelm im Modell ausgeblendet): normale Schirmmütze, sitzt auf dem Kopf
      P(h, CY(.245, .245, .09, 32), c.uni2, 0, .08, -.01);                  // Mützenband
      P(h, CY(.29, .245, .1, 32), c.uni, 0, .17, -.025).scale.set(1, 1, 1.06);   // Deckel, vorn leicht hochgezogen
      P(h, CY(.292, .292, .018, 32), c.uni2, 0, .225, -.025).scale.set(1, 1, 1.06);
      P(h, RB(.3, .022, .14, .01), BLK, 0, .045, .23, -.18);               // Schirm
      P(h, RB(.085, .05, .015, .006), GOLD, 0, .17, .265); P(h, RB(.28, .018, .015, .005), GOLD, 0, .08, .243);   // Abzeichen, Kordel
    } else {
      P(h, CY(.2, .2, .08, 28), c.uni2, 0, .2, 0); P(h, CY(.26, .21, .11, 28), c.uni, 0, .27, -.01);
      P(h, RB(.3, .025, .13, .01), BLK, 0, .17, .17, -.25); P(h, RB(.08, .05, .02, .008), GOLD, 0, .27, .25);
    }
  } else if (h.parent && h.parent.userData.glb) {
  } else if (side === 'de') {
    P(h, SP(.235, 0, Math.PI * 2, 0, HALF), c.helm, 0, .14, -.01);
    P(h, CY(.24, .29, .12, 28), c.helm, 0, .11, -.035);
    for (const sx of [-1, 1]) P(h, RB(.02, .26, .03, .006), 0x1e1c19, sx * .2, -.06, .02, 0, 0, sx * .12);
  } else {
    P(h, SP(.2, 0, Math.PI * 2, 0, HALF), new THREE.MeshStandardMaterial({ map: netTex(), roughness: .5 }), 0, .12, 0);
    P(h, CY(.33, .33, .03, 32), c.helm, 0, .13, 0);
  }
  if (kind === 'medic') { const m = new THREE.Mesh(cached('pl', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshStandardMaterial({ map: tex(64, 64, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = hex(RED); x.fillRect(12, 25, 40, 14); x.fillRect(25, 12, 14, 40); }), transparent: true, roughness: .3 })); m.scale.setScalar(.13); const deg = side === 'de' && h.parent && h.parent.userData.glb; m.position.set(0, deg ? .2 : .22, deg ? .275 : .2); m.rotation.x = -.6; h.add(m); }
  if (kind === 'mine') { P(h, TO(.215, .022, Math.PI), BLK, 0, .06, 0); for (const s of [-1, 1]) P(h, CY(.065, .065, .05, 16), BLK, s * .21, 0, 0, 0, 0, HALF); }
}
function soldier(side, kind = 'rif', opt = {}) {
  const g = G(), c = COL[side], body = G(); g.add(body); g.userData.body = body;
  const gen = kind === 'general', LEG = gen ? c.legs : camo(side, .5), ARM = gen ? c.uni2 : camo(side, .35); body.userData.bare = gen;
  let h;
  if (GF.ok && side !== 'mod') {
    const mat = (gen && GF.mats[side + 'G']) || GF.mats[side]; body.userData.glb = mat;   // Generäle: Modell ohne Stahlhelm body.userData.glbArm = GF.armMats[side];
    for (const pg of GF.pieces) { const bm = new THREE.Mesh(pg, mat); bm.scale.setScalar(GS); bm.position.y = GS; bm.castShadow = true; body.add(bm); }   // Beine, Rumpf, Kopf einzeln
    h = G(); h.position.y = GS + .66 * GS; body.add(h); g.userData.head = h;
    if (side === 'de' && !gen) { P(h, SP(.27, 0, Math.PI * 2, 0, HALF), c.helm, 0, .1, -.01).scale.set(1, .95, 1.02); P(h, CY(.27, .32, .12, 32), c.helm, 0, .07, -.04); }
    else if (gen) headwear(h, side, kind);
    if (kind === 'medic' || kind === 'mine') headwear(h, side, kind === 'medic' ? 'medic-only' : kind);
    if (!gen) glbGear(body, side, kind);
  } else {
  // Beine
  P(body, RB(.6, .1, .3, .02), LEG, 0, .45, 0);
  for (const s of [-1, 1]) { P(body, RB(.295, .34, .3, .025), LEG, s * .1525, .27, 0); P(body, RB(.3, side === 'de' || gen ? .2 : .13, .31, .02), side === 'de' || gen ? 0x22201c : 0xb39b6a, s * .1525, side === 'de' || gen ? .14 : .17, 0); P(body, RB(.295, .1, .36, .025), side === 'de' || gen ? 0x22201c : 0x5a3a22, s * .1525, .05, .03); }
  // Rumpf mit Aufdruck
  const tg = trapezoid(.6, .44, .58, .3);
  const side_m = gen ? plastic(c.uni2) : camo(side, .5), front = new THREE.MeshStandardMaterial({ map: torsoTex(side, kind), roughness: .28 });
  const torso = new THREE.Mesh(tg, [side_m, side_m, side_m, side_m, front, side_m]); torso.position.y = .79; torso.castShadow = true; body.add(torso);
  if (kind === 'general') { for (const s of [-1, 1]) P(body, RB(.14, .035, .18, .01), GOLD, s * .22, 1.08, 0); P(body, RB(.62, .32, .34, .04), c.uni2, 0, .32, 0); }
  // Kopf
  P(body, CY(.1, .1, .06, 20), YEL, 0, 1.11, 0);
  h = G(); h.position.y = 1.32; body.add(h); g.userData.head = h;
  const hm = new THREE.Mesh(headGeo(), new THREE.MeshStandardMaterial({ map: faceTex(kind), roughness: .3 })); hm.castShadow = true; h.add(hm);
  P(h, CY(.105, .105, .08, 24), YEL, 0, .2, 0); P(h, CY(.09, .105, .015, 24), YEL, 0, .245, 0);
  headwear(h, side, kind);
  if (!gen) {
    if (kind !== 'flame') P(body, RB(.4, .38, .16, .05), side === 'de' ? 0x5b4a33 : 0x8a7a4e, 0, .8, -.24);   // Tornister
    if (side === 'de') {           // schwarze Patronentaschen am Koppel, Brotbeutel
      for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) P(body, RB(.07, .1, .07, .015), 0x1e1c19, sx * (.1 + i * .075), .58, .17);
      P(body, RB(.16, .16, .08, .03), 0x6a6448, .3, .5, .02);
    } else {                       // Gurtweste mit Magazintaschen
      P(body, RB(.44, .34, .05, .03), 0xb39b6a, 0, .8, .165);
      for (let i = 0; i < 3; i++) P(body, RB(.11, .15, .07, .02), 0xa58e5e, -.13 + i * .13, .7, .2);
      for (const sx of [-1, 1]) P(body, RB(.07, .3, .04, .01), 0xb39b6a, sx * .16, .95, .16, 0, 0, sx * -.12);
    }
  }
  }
  const u = g.userData;
  const hold = (w, x, y, z, rx = 0) => { w.position.set(x, y, z); w.rotation.x = rx; if (body.userData.glb) w.scale.setScalar(1.4); body.add(w); u.weapon = w; return w; };   // Waffen gut sichtbar
  switch (kind) {
    case 'flame': {
      for (const s of [-1, 1]) P(body, CY(.1, .1, .5, 18), 0x4b4b35, s * .12, .85, -.26);
      const w = G(); P(w, CY(.03, .03, .52, 12), DGR, 0, 0, .24, HALF); P(w, CY(.05, .04, .12, 14), BLK, 0, 0, .52, HALF); P(w, RB(.04, .12, .05, .01), BRN, 0, -.07, .04);
      w.userData.muzzle = new THREE.Vector3(0, 0, .6); hold(w, .1, .82, .3, -.1);
      u.armL = arm(body, -1, ARM, -1.15, .2); u.armR = arm(body, 1, ARM, -.8);
      if (body.userData.glb) {   // Griff fest in der rechten Hand, Rohr zeigt nach vorn; die Hand führt das Rohr
        g.updateMatrixWorld(true); const hR = u.armR.userData.hand, hp = hR.localToWorld(new THREE.Vector3()); body.worldToLocal(hp);
        w.position.copy(hp).sub(new THREE.Vector3(0, -.07, .04).multiplyScalar(w.scale.x)); w.rotation.set(-.05, 0, 0); g.updateMatrixWorld(true); hR.attach(w);
      }
      break;
    }
    case 'mg': hold(mgun(), .04, .8, .24, -.05); u.armL = arm(body, -1, ARM, -1.2, .2); u.armR = arm(body, 1, ARM, -.75); break;
    case 'shotgun': hold(shotgun(), .1, .98, .22, -.06); u.armL = arm(body, -1, ARM, -1.4, .25); u.armR = arm(body, 1, ARM, -1.0); break;
    case 'sniper': hold(rifle(1.15, true), .12, 1.14, .2, 0); u.armL = arm(body, -1, ARM, -1.55, .25); u.armR = arm(body, 1, ARM, -1.25); break;
    case 'pzf': { const w = hold(panzerfaust(), .36, 1.22, .02, -.03); w.userData.shoulder = true; u.armR = arm(body, 1, ARM, -2.4); u.armL = arm(body, -1, ARM, -.75); break; }   // Rohr auf der Schulter, rechte Hand hält es vorn von unten
    case 'grenade': {
      const r = rifle(); r.position.set(0, .82, -.3); r.rotation.set(-1.2, 0, .6); body.add(r);
      u.armR = arm(body, 1, ARM, -2.7); u.armL = arm(body, -1, ARM, -1.0, .2);
      const gr = G(); if (side === 'de') { P(gr, CY(.025, .025, .26, 10), BRN, 0, .1, 0); P(gr, CY(.06, .06, .11, 16), 0x5d6a4a, 0, .27, 0); } else { P(gr, CY(.05, .05, .13, 18), 0x55603a, 0, .07, 0); P(gr, CY(.053, .053, .015, 18), 0x444c30, 0, .02, 0); P(gr, CY(.053, .053, .015, 18), 0x444c30, 0, .12, 0); P(gr, CY(.02, .02, .04, 10), DGR, 0, .155, 0); }   // Alliierte: kleine zylindrische Granate mit Ringen
      if (body.userData.glb) {   // Granate groß und sichtbar oben aus der Faust
        gr.scale.setScalar(side === 'de' ? 2.3 : 1.75); g.updateMatrixWorld(true);
        const hp = u.armR.userData.hand.localToWorld(new THREE.Vector3()); body.worldToLocal(hp);
        gr.position.copy(hp).add(new THREE.Vector3(0, .02, .04)); body.add(gr); g.updateMatrixWorld(true); u.armR.userData.hand.attach(gr);
      } else u.armR.userData.hand.add(gr);
      u.grenade = gr; break;
    }
    case 'mortar': {
      const m = G(); m.position.set(.6, 0, .4); body.add(m);
      P(m, RB(.42, .04, .42, .01), DGR, 0, .035, 0);   // leicht über der Bauplatte (kein Flackern)
      P(m, CY(.075, .075, .74, 18), 0x4d5240, 0, .4, .06, .55); P(m, CY(.015, .015, .5, 8), DGR, 0, .22, .3, -.5);   // Rohr zeigt nach vorn (zum Gegner), Zweibein stützt es von vorn
      if (body.userData.glb) m.scale.setScalar(1.3);
      u.mortar = m; m.userData.muzzle = new THREE.Vector3(0, .72, .27);
      u.armR = arm(body, 1, ARM, -1.8); u.armL = arm(body, -1, ARM, -.4);
      const sh = G(); P(sh, CY(.055, .055, .2, 14), 0x5b5b3e); P(sh, cached('shc', () => new THREE.ConeGeometry(.055, .1, 14)), 0x5b5b3e, 0, .15, 0); u.armR.userData.hand.add(sh); u.shell = sh; break;
    }
    case 'mine': {
      u.armR = arm(body, 1, ARM, -1.25); u.armL = arm(body, -1, ARM, -.5);
      g.updateMatrixWorld(true);
      const hp = u.armR.userData.hand.localToWorld((u.armR.userData.hand.userData.clip || new THREE.Vector3(0, -.1, 0)).clone()); body.worldToLocal(hp);
      const gp = new THREE.Vector3(hp.x + .06, .05, hp.z + .55), dir = gp.clone().sub(hp), len = dir.length();
      const d = G(); d.position.copy(hp); d.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize()); body.add(d);
      P(d, CY(.022, .022, len, 10), DGR, 0, -len / 2, 0);                       // Stange
      P(d, RB(.06, .14, .06, .015), BLK, 0, .02, 0);                             // Griff in der Hand
      P(d, RB(.1, .07, .05, .015), 0x4d5240, 0, -.22, .04);                      // Anzeigekasten
      const disc = P(d, CY(.17, .17, .035, 24), 0x4d5240, 0, -len, 0); disc.quaternion.copy(d.quaternion).invert();   // Suchscheibe liegt flach über dem Boden, egal wie die Stange geneigt ist
      u.armR.userData.hand.attach(d); d.userData.disc = disc; d.userData.rx0 = d.rotation.x; u.detector = d; break;
    }
    case 'mech': {
      u.armR = arm(body, 1, ARM, -2.4); u.armL = arm(body, -1, ARM, -.3);
      // großer Schraubenschlüssel: langer Griff, offenes Maul oben, Ringende unten
      const w = G(); P(w, RB(.075, .62, .04, .015), LGR, 0, .26, 0);
      P(w, TO(.11, .04, Math.PI * 1.45), LGR, 0, .64, 0, 0, 0, .85); P(w, TO(.065, .03), LGR, 0, -.07, 0);
      w.userData.muzzle = new THREE.Vector3(0, .68, 0);   // Spitze (Maul) – dort glitzert das Reparieren
      if (body.userData.glb) w.scale.setScalar(1.3); w.rotation.x = 1.0; u.armR.userData.hand.add(w); u.tool = w; break;   // nach oben gehalten, gut sichtbar
    }
    case 'medic': {
      u.armR = arm(body, 1, ARM, -1.9); u.armL = arm(body, -1, ARM, -.25);
      // Mullbinde: weiße Rolle quer in der Hand, loses Ende hängt herab (dreifach groß, keine Waffe)
      const s = G(); P(s, CY(.035, .035, .05, 16), 0xf2f2ee, 0, .02, 0, 0, 0, HALF); P(s, CY(.012, .012, .052, 10), 0xd8d8d2, 0, .02, 0, 0, 0, HALF);
      P(s, RB(.045, .1, .004, .002), 0xf2f2ee, 0, -.03, .035, .15, 0, 0); s.scale.setScalar(3); u.armR.userData.hand.add(s); u.bandage = s;
      // roter Sanitätskoffer mit weißem Plus, hängt am Griff in der anderen Hand
      g.updateMatrixWorld(true); const hl = u.armL.userData.hand, hp = hl.localToWorld((hl.userData.clip || new THREE.Vector3(0, -.1, 0)).clone()); body.worldToLocal(hp);
      const kit = G(); kit.position.set(hp.x, hp.y - .02, hp.z); body.add(kit);
      P(kit, RB(.1, .19, .27, .02), 0xc0141a, 0, -.12, 0);                                    // Koffer
      P(kit, RB(.03, .05, .1, .01), 0x1b1b1b, 0, .0, 0);                                      // Griff
      for (const sx of [-1, 1]) { P(kit, RB(.006, .12, .035, .002), WHT, sx * .052, -.12, 0); P(kit, RB(.006, .035, .12, .002), WHT, sx * .052, -.12, 0); }   // weißes Plus auf beiden Seiten
      kit.scale.setScalar((body.userData.glb ? 1.2 : 1) * 2.2); hl.attach(kit); u.kit = kit; break;   // Koffer gut doppelt groß (hängt am Griff, bleibt in der Hand)
    }
    case 'general': {
      if (opt.veteran) { hold(mgun(), .04, .8, .24, -.05); u.armL = arm(body, -1, ARM, -1.2, .2); u.armR = arm(body, 1, ARM, -.75); break; }
      const pw = hold(pistol(), 0, 0, 0, 0); pw.scale.setScalar(body.userData.glb ? 2.6 : 1.6); u.armR = arm(body, 1, ARM, -2.05); u.armL = arm(body, -1, ARM, -.6); break;   // Pistole gut sichtbar
    }
    default: hold(rifle(), .1, .96, .22, -.08); u.armL = arm(body, -1, ARM, -1.35, .25); u.armR = arm(body, 1, ARM, -.95);
  }
  gripWeapon(g, u, kind);
  if (kind === 'general' && opt.abil) generalGear(g, u, body, side, opt.abil);
  body.scale.x = -1;   // seitlich gespiegelt: Waffe liegt in der rechten Hand der Figur (sie schaut nach +z, ihre Rechte ist -x)
  shadow(g, .42); u.type = 'inf';
  return g;
}
const GRIP = new THREE.Vector3(0, -.08, -.08);
function gripWeapon(g, u, kind) {           // Waffe so verschieben, dass der Griff genau in der rechten C-Hand liegt
  const w = u.weapon; if (!w || !u.armR || w.parent !== u.body || kind === 'flame' || w.userData.shoulder) return;
  g.updateMatrixWorld(true);
  const clip = u.armR.userData.hand.localToWorld((u.armR.userData.hand.userData.clip || new THREE.Vector3(0, -.1, 0)).clone()); u.body.worldToLocal(clip);
  w.position.copy(clip).sub((w.userData.grip || GRIP).clone().multiplyScalar(w.scale.x).applyEuler(w.rotation));
  g.updateMatrixWorld(true); u.armR.userData.hand.attach(w);
}

// ---------- Ausrüstung der Soldaten (Modell-Figuren) ----------
function glbGear(body, side, kind) {
  const de = side === 'de', K = 0x1e1c19, LTH = de ? 0x4a3a28 : 0x8a7a4e, WEB = de ? 0x1e1c19 : 0xb39b6a;
  const pack = kind !== 'flame' && kind !== 'mine';
  if (pack) {                                                                                   // Tornister / Rucksack
    P(body, RB(.36, .34, .14, .04), LTH, 0, .86, -.25);
    P(body, RB(.3, .05, .02, .01), WEB, 0, .96, -.325); P(body, RB(.05, .3, .02, .01), WEB, -.1, .86, -.325);
    if (de) { P(body, RB(.07, .26, .03, .01), 0x6e7270, .12, .86, -.33, 0, 0, .1); P(body, RB(.14, .1, .025, .01), 0x6e7270, .14, .72, -.34); }   // Spaten
    else P(body, cached('roll', () => new THREE.CapsuleGeometry(.065, .3, 6, 12)), 0x6f6a48, 0, 1.06, -.25, 0, 0, HALF);   // Schlafrolle
  }
  for (const sx of [-1, 1]) P(body, RB(.05, .36, .02, .01), WEB, sx * .13, .84, .2, 0, 0, sx * -.1);   // Trageriemen vorn
  if (de) {
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) P(body, RB(.065, .09, .06, .015), K, sx * (.08 + i * .07), .58, .2);   // Patronentaschen
    const gm = P(body, CY(.065, .065, .26, 16), 0x5f6650, .14, .52, -.2, 0, 0, .25);                // Gasmaskenbüchse
    for (let i = 0; i < 3; i++) P(gm, CY(.068, .068, .012, 16), 0x4e5442, 0, -.08 + i * .08, 0);
    P(body, RB(.16, .14, .07, .03), 0x6a6448, -.2, .5, -.06);                                       // Brotbeutel
    P(body, CY(.05, .05, .13, 14), 0x3a3a30, -.2, .52, -.16); P(body, CY(.02, .02, .03, 8), K, -.2, .6, -.16);   // Feldflasche
  } else {
    for (let i = 0; i < 4; i++) P(body, RB(.08, .1, .06, .015), WEB, -.15 + i * .1, .58, .2);       // Magazintaschen
    P(body, CY(.055, .055, .14, 14), 0x5a5a3a, -.21, .52, -.12); P(body, CY(.02, .02, .03, 8), K, -.21, .61, -.12);   // Feldflasche
    P(body, RB(.1, .09, .06, .02), WEB, .2, .55, -.1); P(body, RB(.03, .03, .005, .004), RED, .2, .56, -.068);   // Verbandstasche
    if (!pack) {} else { P(body, RB(.07, .24, .03, .01), 0x6e7270, -.12, .7, -.33); }
  }
}

// ---------- Generäle: Ausrüstung passend zur Fähigkeit ----------
function generalGear(g, u, body, side, abil) {
  const L = u.armL.userData.hand, h = u.head, c = COL[side], DK = 0x1d1d1d;
  // Gegenstand in die linke Hand: bei der Modell-Figur relativ zum Körper ausrichten (tilt: nach vorn geneigt), Griff sitzt in der Faust
  const inHand = (obj, rx = 0, tilt = 0, sc = 2.1) => { obj.scale.setScalar(sc); u.armL.rotation.x = -1.15; L.add(obj);
    if (body.userData.glb) { g.updateMatrixWorld(true); const bq = body.getWorldQuaternion(new THREE.Quaternion()), hq = L.getWorldQuaternion(new THREE.Quaternion()).invert();
      obj.quaternion.copy(hq.multiply(bq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0))))); }
    else obj.rotation.x = rx;
    return obj; };
  const splat = (par, x, y, z, r = .045) => { const m = P(par, SP(r), 0x8a0f0f, x, y, z); m.scale.set(1, 1, .35); return m; };   // Blutfleck (flach, sitzt auf der Oberfläche)
  const GLB = body.userData.glb;
  switch (abil) {
    case 'Besetzen': { const f = G(); P(f, CY(.02, .02, 1.4, 8), 0x6b4a2a, 0, .5, 0); const cl = new THREE.Mesh(cached('pl', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshStandardMaterial({ color: side === 'de' ? 0x8a8f78 : 0x6f7841, side: THREE.DoubleSide, roughness: .6 })); cl.scale.set(.5, .34, 1); cl.position.set(0, 1.0, .26); cl.rotation.y = HALF; f.add(cl); const ins = insignia(f, side, .24, .006, 1.0, .26, HALF); inHand(f, -.6, .08, body.userData.glb ? 1.15 : 2.1); u.flag = cl; break; }
    case 'Kartograf': { const mp = G(); const m = new THREE.Mesh(cached('pl', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshStandardMaterial({ map: tex(128, 96, x => { x.fillStyle = '#e8dcb0'; x.fillRect(0, 0, 128, 96); x.strokeStyle = '#6a8a4a'; x.lineWidth = 3; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(0, 15 + i * 18); x.bezierCurveTo(40, i * 18, 80, 30 + i * 18, 128, 10 + i * 18); x.stroke(); } x.strokeStyle = '#3a6ab0'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 80); x.bezierCurveTo(30, 60, 50, 90, 128, 70); x.stroke(); x.strokeStyle = '#b0302a'; x.lineWidth = 4; x.beginPath(); x.moveTo(20, 70); x.lineTo(60, 40); x.lineTo(100, 55); x.stroke(); x.fillStyle = '#b0302a'; x.beginPath(); x.arc(100, 55, 6, 0, 7); x.fill(); }), side: THREE.DoubleSide, roughness: .7 }));
      m.scale.set(.4, .3, 1); m.position.set(.13, .1, .02); mp.add(m); for (const sx of [-.07, .33]) P(mp, CY(.018, .018, .31, 10), 0xd8c890, sx, .1, .02); inHand(mp, 0, -.35, GLB ? 1.5 : 2.1); u.armL.rotation.x = -1.35; break; }   // große Karte, mit beiden Rollen, im Griff
    case 'Feldherr': { const sw = G(); P(sw, CY(.025, .025, .14, 8), 0x5a3a22, 0, -.02, 0); P(sw, RB(.12, .03, .06, .01), 0xd8a63a, 0, .06, 0); P(sw, RB(.025, .7, .05, .008), 0xc9cdd0, 0, .42, 0); P(sw, RB(.02, .08, .04, .006), 0xc9cdd0, 0, .8, .01); inHand(sw, 0, .45, GLB ? 1.4 : 2.1); break; }   // Säbel erhoben in der Faust
    case 'Taktiker': { const bn = G(); for (const sx of [-.065, .065]) { P(bn, CY(.05, .058, .2, 16), DK, sx, .08, .06, HALF, 0, 0); P(bn, CY(.045, .045, .205, 16), 0x6fa8c8, sx, .08, .06, HALF, 0, 0); } P(bn, RB(.16, .05, .08, .01), DK, 0, .08, .06); P(bn, RB(.05, .08, .05, .01), DK, 0, .02, 0); inHand(bn, 0, 0, GLB ? 1.9 : 2.1); u.armL.rotation.x = -1.4; break; }   // großes Fernglas, Rohre nach vorn
    case 'Improvisieren': { const d = G(); P(d, RB(.13, .13, .13, .025), 0xf4f0e6, 0, .1, 0); const pip = (x, y, z, rx, ry) => P(d, CY(.014, .014, .006, 10), DK, x, y, z, rx, ry, 0);
      pip(0, .1, .066, HALF, 0); for (const [a, b] of [[-.03, .03], [.03, -.03]]) pip(a, .166, b, 0, 0); for (const [a, b] of [[-.03, -.03], [0, 0], [.03, .03]]) pip(.066, .1 + b, a, 0, 0).rotation.z = HALF; inHand(d, 0, .25, GLB ? 1.5 : 2.1); break; }   // Würfel in der Hand
    case 'Flankieren': { P(body, RB(.42, .46, .22, .04), 0x4a4a38, 0, .82, -.3); P(body, CY(.016, .016, 1.3, 6), DK, .14, 1.6, -.32); P(body, SP(.03), DK, .14, 2.26, -.32); P(body, RB(.1, .06, .02, .01), 0x8a8a7a, -.08, .9, -.375); break; }
    case 'Unsterblich': { P(h, TO(.215, .04, Math.PI * 2), WHT, 0, .16, 0, HALF, 0, 0); P(h, RB(.06, .06, .02, .01), RED, .1, .17, .2, 0, 0, 0); for (let i = 0; i < 4; i++) P(body, CY(.045, .045, .015, 14), [GOLD, LGR, GOLD, RED][i], -.16 + i * .1, .92, .23, HALF, 0, 0);
      const BW = 0xf2efe4; P(u.armR, CY(.105, .105, .12, 16), BW, 0, -.2, 0); P(u.armR, RB(.03, .05, .02, .006), RED, .05, -.2, .09);   // Verband rechter Arm
      P(body, RB(.2, .09, .25, .03), BW, -.11, .3, .005); P(body, RB(.04, .05, .02, .006), RED, -.07, .32, .13);   // linkes Bein
      const bd = P(body, RB(.62, .09, .34, .03), BW, 0, .8, 0); bd.rotation.z = .5; P(body, RB(.62, .06, .345, .025), BW, 0, .66, 0); break; }   // Verband um den Körper
    case 'Blutrausch': { for (const [x, y] of [[.14, .92], [-.1, .78], [.05, .64], [-.18, .58], [.2, .7]]) splat(body, x, y, .19, .05); for (const [x, y] of [[-.11, .36], [.12, .22], [.1, .44]]) splat(body, x, y, .12, .04);
      for (const [x, y, r] of [[.08, -.02, .025], [-.06, .06, .02], [.02, .1, .015]]) splat(h, x, y, .2, r); splat(u.armR, .02, -.25, .085, .03); splat(u.armL, -.02, -.18, .085, .03); break; }   // Blutflecken auf Kleidung und Gesicht
    case 'Monster': { // Geist: durchscheinender, größerer Doppelgänger hinter dem General
      g.updateMatrixWorld(true); const gm = new THREE.MeshStandardMaterial({ color: 0xcfeaff, emissive: 0x6a9ac0, emissiveIntensity: .7, transparent: true, opacity: .3, depthWrite: false, roughness: .4 });
      const gh = body.clone(true); gh.traverse(o => { if (o.isMesh) { o.material = gm; o.castShadow = false; } }); gh.scale.set(-1.3, 1.3, 1.3); gh.position.set(0, .05, -.38); g.add(gh); u.ghost = gh; break; }
    case 'Blitz': { body.rotation.x = .22; u.armL.rotation.x = -1.7; u.armR.rotation.x += .5;   // rennt: nach vorn gelehnt, Arme schwingen
      const boltG = cached('bolt3', () => { const sh = new THREE.Shape(); sh.moveTo(0, .3); sh.lineTo(-.12, 0); sh.lineTo(0, 0); sh.lineTo(-.09, -.3); sh.lineTo(.15, .06); sh.lineTo(.03, .06); sh.lineTo(.12, .3); return new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false }); });
      for (const [x, y, z, s2, rz] of [[-.35, 1.2, -.45, 1.2, .3], [.3, .95, -.55, 1, -.25], [-.05, 1.6, -.6, .9, .1], [.45, 1.45, -.4, .7, -.4]]) { const b = new THREE.Mesh(boltG, plastic(0xffd23a, { emissive: 0xffb000, emissiveIntensity: .5 })); b.position.set(x, y, z); b.scale.setScalar(s2); b.rotation.z = rz; g.add(b); }
      for (const y of [.35, .6, .85]) P(g, RB(.5, .02, .02, .008), 0xf4f0e0, 0, y, -.45).rotation.y = .1; break; }   // Blitze und Speedlines dahinter
    case 'Schussbefehl': { const rd = G(); P(rd, RB(.22, .28, .12, .02), 0x4a4e38, 0, .14, 0); P(rd, RB(.18, .08, .02, .008), 0x2a2c22, 0, .2, .062); for (let i = 0; i < 3; i++) P(rd, CY(.018, .018, .02, 10), 0xd8c890, -.06 + i * .06, .08, .065, HALF, 0, 0);
      P(rd, CY(.008, .008, .5, 6), DK, .08, .52, 0); P(rd, SP(.02), DK, .08, .78, 0); P(rd, RB(.05, .14, .04, .01), DK, -.14, .16, .03); inHand(rd, 0, .05, GLB ? 1.6 : 2.1); u.flare = rd; break; }   // großes Funkgerät mit Antenne und Hörer
    case 'Erstschlag': { for (const sx of [-1, 1]) { P(h, SP(.05), WHT, sx * .075, .0, .2).scale.set(1, 1.15, .6); P(h, SP(.024), DK, sx * .075, .0, .23); }   // große Augen
      P(h, RB(.1, .34, .1, .03), 0xffd23a, -.5, .42, 0).rotation.z = -.15; P(h, SP(.06), 0xffd23a, -.47, .15, 0); break; }   // gelbes ! neben dem Kopf
    case 'Rage': { P(h, CY(.018, .018, .12, 8), 0x6b4a2a, .07, -.08, .26, HALF, .3, 0); P(h, SP(.022), 0xff6a2a, .1, -.08, .32); const p2 = pistol(); inHand(p2, -1.5, 0); break; }
    case 'Verschanzen': {   // Sandsackmauer vor dem General: 3 Lagen, versetzt
      for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - (row === 2 ? 1 : 0); i++) { const m = new THREE.Mesh(cached('sbag2', () => new THREE.CapsuleGeometry(.1, .2, 6, 12)), plastic(row % 2 ? 0xbfa66e : 0xc9b07a)); m.rotation.z = HALF; m.scale.set(1, 1, .8); m.position.set(-.58 + i * .29 + (row % 2) * .145, .09 + row * .17, .5); m.castShadow = true; body.add(m); }
      const sp = G(); P(sp, CY(.02, .02, .55, 8), 0x6b4a2a, 0, 0, 0); P(sp, RB(.15, .17, .02, .02), 0x6e7270, 0, -.33, 0); sp.position.set(.05, .85, -.25); sp.rotation.z = .5; body.add(sp); break; }
    case 'Anführer': { const st = new THREE.Mesh(cached('star', () => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .03 : .075, a = HALF + i * Math.PI / 5; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(sh); }), plastic(0xffd23a)); st.scale.setScalar(1.5); st.position.set(0, .3, .29); h.add(st); const bt = G(); P(bt, CY(.022, .022, .36, 10), 0x2a2a2a, 0, .12, 0); P(bt, CY(.026, .026, .04, 10), GOLD, 0, .3, 0); inHand(bt, -1.0, .55); break; }
    case 'Unbeugsam': { const sh = G(); P(sh, RB(.34, .46, .04, .02), 0x5d6670, 0, .02, .07); P(sh, RB(.24, .05, .045, .01), 0x3c4650, 0, .14, .07); P(sh, RB(.24, .05, .045, .01), 0x3c4650, 0, -.1, .07); P(sh, RB(.07, .03, .05, .01), 0x9aa6b0, 0, .2, .07); P(sh, RB(.05, .12, .07, .01), 0x3c4650, 0, 0, .025); inHand(sh, -1.1, .05, body.userData.glb ? 1.5 : 2.1); break; }   // Stahlschild: er selbst ist Deckung
    case 'Veteran': { const k = G(); P(k, RB(.05, .1, .055, .012), 0x3a2a1a, 0, 0, 0); P(k, RB(.08, .02, .06, .006), 0x5a5f63, 0, .06, 0); P(k, RB(.014, .16, .04, .006), 0xc9cdd0, 0, .15, 0); P(k, RB(.015, .04, .026, .005), 0xc9cdd0, 0, .245, -.005); L.add(k); k.scale.setScalar(GLB ? 2.2 : 2.1); k.rotation.x = .4; break; }   // Kampfmesser zusätzlich in der linken Hand
    case 'Hüne': { const t = body.children.find(o => o.isMesh && GF.pieces && o.geometry === GF.pieces[1]); if (t) t.scale.set(GS * 1.32, GS * 1.04, GS * 1.25);   // breiter Oberkörper, gleiche Größe
      for (const a of [u.armL, u.armR]) { a.scale.setScalar(1.3); a.position.x *= 1.3; } break; }   // dicke Arme, weiter außen
    case 'Killer': { const k = G(); P(k, RB(.05, .1, .055, .012), 0x2a2420, 0, 0, 0); P(k, TO(.035, .01, Math.PI), 0xb08a3a, 0, -.02, .035, HALF, 0, 0); P(k, RB(.055, .018, .055, .006), 0xb08a3a, 0, .058, 0); P(k, RB(.014, .12, .04, .006), 0x5a5f63, 0, .125, 0); P(k, RB(.015, .04, .026, .005), 0x5a5f63, 0, .195, -.005); inHand(k, -1.3, .3); break; }   // Kampfmesser mit Schlagring
    case 'Unbarmherzig': { for (const sx of [-1, 1]) P(body, RB(.29, .36, .04, .02), 0x1d1d1d, sx * .15, .3, .17); P(body, RB(.6, .1, .32, .02), 0x1d1d1d, 0, .47, 0); const cr = G(); P(cr, CY(.012, .008, .5, 6), 0x3a2a1a, 0, .2, 0); inHand(cr, -1.1, .45); break; }
  }
}

// ---------- Nachbau der Vorlage: moderner Soldat ----------
function flagTex() { return tex(64, 40, (x) => { x.fillStyle = '#2a2a24'; x.fillRect(0, 0, 64, 40); for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#55554c' : '#8e8e80'; x.fillRect(0, 6 + i * 5, 64, 5); } x.fillStyle = '#3a3a33'; x.fillRect(0, 0, 26, 22); }); }
function carbine() {
  const g = G(), K = 0x1d1d1d, K2 = 0x2e2e2e;
  P(g, RB(.06, .1, .2, .02), K, 0, .01, -.28); P(g, RB(.05, .05, .12, .01), K, 0, .03, -.16);      // Schulterstütze
  P(g, RB(.075, .13, .3, .02), K, 0, .02, -.02);                                                 // Gehäuse
  P(g, RB(.06, .17, .08, .015), K, 0, -.13, .0, -.25);                                           // Magazin
  P(g, RB(.05, .12, .06, .015), K, 0, -.1, -.13, .35);                                           // Griff
  P(g, RB(.085, .1, .34, .02), K2, 0, .03, .27);                                                 // Handschutz
  for (let i = 0; i < 6; i++) P(g, RB(.09, .02, .025, .005), K, 0, .09, .14 + i * .05);           // Schienen
  for (let i = 0; i < 5; i++) P(g, RB(.092, .025, .02, .005), K, 0, .0, .15 + i * .055);
  P(g, CY(.02, .02, .18, 10), K, 0, .03, .52, HALF); P(g, CY(.03, .03, .07, 10), K, 0, .03, .62, HALF);
  P(g, CY(.035, .035, .15, 14), K, 0, .14, .0, HALF); P(g, RB(.05, .05, .08, .01), K2, 0, .1, .0);  // Visier
  g.userData.muzzle = new THREE.Vector3(0, .03, .67); return g;
}
function modern() {
  const side = 'mod', c = COL.mod, g = G(), body = G(); g.add(body); g.userData.body = body;
  const LEG = camo(side, .5), ARM = camo(side, .35);
  P(body, RB(.6, .1, .3, .02), LEG, 0, .45, 0);
  for (const s of [-1, 1]) { P(body, RB(.295, .34, .3, .025), LEG, s * .1525, .27, 0); P(body, RB(.3, .14, .31, .02), 0xb69a68, s * .1525, .15, 0); P(body, RB(.295, .1, .36, .025), 0x8f7650, s * .1525, .05, .03); P(body, RB(.2, .1, .02, .01), 0x7a6a50, s * .1525, .33, .155); }
  const tg = trapezoid(.6, .44, .58, .3), side_m = camo(side, .5), front = new THREE.MeshStandardMaterial({ map: torsoTex(side, 'modern'), roughness: .3 });
  const torso = new THREE.Mesh(tg, [side_m, side_m, side_m, side_m, front, side_m]); torso.position.y = .79; body.add(torso);
  // Plattenträger mit Taschen, Flaggen-Patch
  const TAN = 0xc7a873, TAN2 = 0xb39463;
  P(body, RB(.5, .46, .07, .03), TAN, 0, .8, .175); P(body, RB(.5, .46, .07, .03), TAN, 0, .8, -.175);
  for (const sx of [-1, 1]) P(body, RB(.12, .1, .36, .02), TAN, sx * .19, 1.04, 0);
  for (let i = 0; i < 3; i++) { P(body, RB(.13, .17, .08, .02), TAN2, -.14 + i * .14, .66, .225); P(body, RB(.12, .04, .085, .01), TAN, -.14 + i * .14, .755, .227); }
  const fl = new THREE.Mesh(cached('pl', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshStandardMaterial({ map: flagTex(), roughness: .5 })); fl.scale.set(.14, .09, 1); fl.position.set(-.09, .93, .212); body.add(fl);
  P(body, RB(.34, .3, .16, .05), TAN2, 0, .78, -.27);                                         // Rückentasche
  // Kopf
  P(body, CY(.1, .1, .06, 20), YEL, 0, 1.11, 0);
  const h = G(); h.position.y = 1.32; body.add(h); g.userData.head = h;
  h.add(new THREE.Mesh(headGeo(), new THREE.MeshStandardMaterial({ map: faceTex('rif'), roughness: .3 })));
  P(h, CY(.105, .105, .08, 24), YEL, 0, .2, 0);
  P(h, SP(.235, 0, Math.PI * 2, 0, HALF * .95), c.helm, 0, .1, -.015).scale.set(1, 1.05, 1.05);          // Gefechtshelm
  P(h, RB(.12, .08, .05, .015), 0x1d1d1d, 0, .24, .2, -.4);                                     // Halterung
  for (const sx of [-1, 1]) P(h, CY(.055, .06, .2, 16), 0x1d1d1d, sx * .065, .35, .16, -.25);   // Nachtsicht
  for (const sx of [-1, 1]) { P(h, CY(.09, .09, .07, 20), 0x1d1d1d, sx * .23, 0, 0, 0, 0, HALF); P(h, RB(.02, .2, .02, .006), 0x1d1d1d, sx * .2, .14, 0); }   // Headset
  P(h, CY(.012, .012, .26, 6), 0x1d1d1d, .2, -.1, .13, 0, -.6, HALF); P(h, SP(.025), 0x1d1d1d, .1, -.11, .22);           // Mikrofon
  const u = g.userData;
  u.armR = arm(body, 1, ARM, -1.1, 0); u.armL = arm(body, -1, ARM, -.6);
  const w = carbine(); w.rotation.set(-.05, -.25, 0); body.add(w); u.weapon = w; u.body = body; gripWeapon(g, u, 'modern');
  const kn = G(); P(kn, RB(.04, .1, .05, .01), 0x1d1d1d, 0, -.02, 0); P(kn, RB(.015, .24, .05, .006), 0x2a2a2a, 0, .15, .01); kn.rotation.set(-1.2, 0, 0); u.armL.userData.hand.add(kn);
  body.scale.x = -1; fl.scale.x *= -1;   // Waffe in der rechten Hand; Flaggen-Patch dabei nicht spiegeln
  shadow(g, .42); u.type = 'inf';
  return g;
}

// ---------- Fahrzeuge ----------
function shadow(g, r) { const m = new THREE.Mesh(cached('sh', () => new THREE.CircleGeometry(1, 32)), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .22, depthWrite: false })); m.rotation.x = -HALF; m.position.y = .004; m.scale.set(r, r * .7, 1); m.renderOrder = -1; g.add(m); g.userData.shadow = m; return m; }
function wheel(parent, r, w, x, y, z, rim = LGR) { const g = G(); g.position.set(x, y, z); g.rotation.x = HALF; parent.add(g); P(g, CY(r, r, w, 28), BLK); P(g, CY(r * .6, r * .6, w + .01, 24), rim); P(g, CY(r * .2, r * .2, w + .03, 12), DGR); return g; }
function trackUnit(parent, len, z, r, n, side) {
  const t = G(); t.position.z = z; parent.add(t);
  P(t, RB(len, r * 2.2, .36, r), BLK, 0, r * 1.1, 0);
  for (let i = 0; i < Math.round(len / .12); i++) P(t, RB(.05, .03, .37, .008), DGR, -len / 2 + .08 + i * .12, .015, 0);
  for (let i = 0; i < n; i++) wheel(t, r * .78, .04, -len / 2 + r * 1.2 + i * (len - r * 2.4) / (n - 1), r * 1.1, Math.sign(z) * .19, LGR);
  const sz = Math.sign(z) * .2;
  const sp = G(); sp.position.set(len / 2 - r * .95, r * 1.25, sz); t.add(sp);          // Antriebsrad vorn mit Zähnen
  P(sp, CY(r * .7, r * .7, .05, 20), DGR, 0, 0, 0, HALF, 0, 0); P(sp, CY(r * .25, r * .25, .07, 12), 0x2a2a2a, 0, 0, 0, HALF, 0, 0);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; P(sp, RB(.05, .05, .05, .01), DGR, Math.cos(a) * r * .75, Math.sin(a) * r * .75, 0, 0, 0, a); }
  wheel(t, r * .62, .05, -len / 2 + r * .95, r * 1.3, sz, DGR);                         // Leitrad hinten
  for (let i = 0; i < 3; i++) wheel(t, r * .22, .05, -len / 4 + i * len / 4, r * 2.0, sz, DGR);   // Stützrollen
  return t;
}
function crew(parent, side, x, y, z, kind = 'rif') {   // Kommandant schaut aus der Luke
  const f = soldier(side, kind); f.remove(f.userData.shadow); f.scale.setScalar(.75); f.position.set(x, y - .55 * .75, z); f.rotation.y = HALF * .9;
  f.userData.weapon && (f.userData.weapon.visible = false); f.userData.armL.rotation.set(-.3, 0, .4); f.userData.armR.rotation.set(-.2, 0, -.4);
  parent.add(f); return f;
}
function tank(side, heavy) {
  const g = G(), c = COL[side], u = g.userData, hull = G(); g.add(hull); u.body = hull;
  const L = heavy ? 3.2 : 2.4, Wd = heavy ? 1.0 : .82, r = heavy ? .22 : .18;
  for (const s of [-1, 1]) trackUnit(hull, L, s * Wd, r, heavy ? 6 : 4, side);
  const hy = r * 2.2;
  brick(hull, L * .98, .4, Wd * 2.3, c.veh, 0, hy + .2, 0);
  if (side === 'al' && heavy) { slope(hull, .7, .5, Wd * 2.1, c.veh, L * .4, hy + .62, 0, Math.PI); brick(hull, L * .55, .4, Wd * 1.9, c.veh, -.3, hy + .62, 0); }
  else { slope(hull, .6, .36, Wd * 2.1, c.veh, L * .42, hy + .55, 0, Math.PI); brick(hull, L * .6, .3, Wd * 1.8, c.veh, -.25, hy + .55, 0, { studs: true }); }
  if (side === 'de') for (const [x, z, w] of [[-.7, 1, .5], [.4, -1, .4], [.9, 1, .3]]) P(hull, RB(w * L / 3.2, .16, .02, .006), c.cam, x * L / 3.2, hy + .2, z * Wd * 1.155);
  const tur = G(); tur.position.set(heavy ? -.15 : 0, hy + .7 + (side === 'al' && heavy ? .12 : 0), 0); hull.add(tur); u.turret = tur;
  if (side === 'al') { P(tur, SP(heavy ? .62 : .48, 0, Math.PI * 2, 0, HALF), c.veh, 0, .02, 0).scale.set(1.15, .9, 1); brick(tur, .3, .1, .3, c.veh2, -.15, heavy ? .58 : .45, 0); }
  else { brick(tur, heavy ? 1.3 : .9, heavy ? .5 : .38, heavy ? 1.3 : .9, c.veh, 0, .25, 0); brick(tur, .3, .1, .3, c.veh2, -.3, heavy ? .55 : .48, .25); }
  const bx = heavy ? .65 : .45, br = G(); br.position.set(bx, .25, 0); tur.add(br);
  const bl = heavy ? (side === 'de' ? 1.9 : 1.4) : 1.0;
  P(br, CY(heavy ? .075 : .05, heavy ? .085 : .06, bl, 18), DGR, bl / 2, 0, 0, 0, 0, HALF);
  if (heavy && side === 'de') P(br, CY(.13, .13, .24, 16), DGR, bl - .05, 0, 0, 0, 0, HALF);
  brick(br, .3, .3, .36, c.veh2, 0, 0, 0, { studs: false });
  br.userData.muzzle = new THREE.Vector3(bl + .12, 0, 0); u.barrel = br; u.muzzles = [br];
  u.crew = crew(tur, side, heavy ? -.3 : -.25, heavy ? .6 : .5, heavy ? .25 : .2);
  insignia(hull, side, heavy ? .42 : .34, -L * .2, hy + .2, Wd * 1.151 + .001);
  insignia(tur, side, heavy ? .34 : .26, 0, .25, (side === 'al' ? (heavy ? .66 : .52) : (heavy ? .652 : .452)));
  tankDetails(hull, tur, br, side, heavy, L, Wd, r, hy, c, u);
  shadow(g, L * .5); u.type = 'veh';
  return g;
}
// Klassische Panzerteile: Bug-MG, Scheinwerfer, Haken, Werkzeug, Ersatzketten, Auspuff, Gitter, Antenne, Kuppel, Koax-MG, Nebelwerfer, Staukasten, Kanister …
function tankDetails(hull, tur, br, side, heavy, L, Wd, r, hy, c, u) {
  const DK = 0x2a2a2a, MT = 0x5a5e62, sherman = side === 'al' && heavy, deckY = sherman ? hy + .82 : hy + .7, front = L * .49, sideZ = Wd * 1.15;
  // Bug-MG in Kugelblende
  P(hull, SP(.07), c.veh2, front + .01, hy + .3, Wd * .55); P(hull, CY(.022, .022, .26, 10), DK, front + .13, hy + .3, Wd * .55, 0, 0, HALF);
  // Scheinwerfer und Abschlepphaken
  for (const sz of [-1, 1]) { P(hull, CY(.06, .055, .08, 16), DK, front - .05, hy + .46, sz * Wd * .85, 0, 0, HALF); P(hull, CY(.045, .045, .02, 16), 0xfff2b0, front - .005, hy + .46, sz * Wd * .85, 0, 0, HALF);
    P(hull, TO(.05, .016, Math.PI * 2), MT, front + .02, hy + .08, sz * Wd * .6, 0, HALF, 0); }
  // Werkzeug an der rechten Seite: Spaten, Axt, Abschleppseil
  const tz = sideZ + .03, ty = hy + .28;
  P(hull, CY(.03, .03, .6, 10), 0x8a5a32, L * .12, ty + .06, tz, 0, 0, HALF); P(hull, RB(.16, .14, .025, .01), MT, L * .12 + .34, ty + .06, tz);          // Spaten
  P(hull, CY(.03, .03, .5, 10), 0x8a5a32, L * .14, ty - .07, tz, 0, 0, HALF); P(hull, RB(.08, .16, .025, .01), MT, L * .14 - .27, ty - .07, tz);           // Axt
  for (let i = 0; i < 2; i++) P(hull, TO(.11, .02, Math.PI * 2), 0x3a3a38, -L * .38 + i * .04, ty, tz + .006 * i, 0, 0, 0).scale.set(1.7, 1, 1);         // Abschleppseil
  // Ersatzkettenglieder
  const link = (par, x, y, z, ry = 0, n = 4, dx = .1) => { for (let i = 0; i < n; i++) P(par, RB(.08, .03, .3, .008), DK, x + i * dx, y, z, 0, ry, 0); };
  // Auspuff und Motorgitter hinten
  for (const sz of [-1, 1]) {
    if (side === 'de') { P(hull, CY(.06, .06, .38, 14), 0x4a3a2e, -front - .02, hy + .5, sz * Wd * .45); P(hull, CY(.075, .075, .14, 14), MT, -front - .02, hy + .62, sz * Wd * .45); }
    else P(hull, RB(.1, .14, Wd * .7, .03), MT, -front - .03, hy + .25, sz * Wd * .4);
    P(hull, RB(.5, .025, .42, .01), 0x3e4246, -L * .3, deckY + .015, sz * Wd * .42);
    for (let i = 0; i < 5; i++) P(hull, RB(.48, .015, .02, .004), 0x1b1b1b, -L * .3, deckY + .03, sz * Wd * .42 - .16 + i * .08);
  }
  // Antenne
  P(hull, CY(.008, .012, 1.4, 6), DK, -L * .36, deckY + .7, -Wd * .75); P(hull, CY(.03, .03, .06, 10), DK, -L * .36, deckY + .03, -Wd * .75);
  // Koax-MG an der Blende
  P(br, CY(.018, .018, .32, 8), DK, .3, .06, .12, 0, 0, HALF);
  if (side === 'de') {
    const w = heavy ? 1.3 : .9, h = heavy ? .5 : .38;
    // Kommandantenkuppel mit Sehschlitzen und offenem Deckel
    const cu = G(); cu.position.set(-.3, h, .25); tur.add(cu);
    P(cu, CY(.19, .21, .14, 24), c.veh, 0, .07, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P(cu, RB(.06, .035, .02, .006), 0x1b1b1b, Math.cos(a) * .2, .09, Math.sin(a) * .2, 0, -a + HALF, 0); }
    const lid = P(cu, CY(.17, .17, .03, 24), c.veh, -.16, .3, 0, 0, 0, 1.3);
    // Nebelwurfbecher, Ersatzketten am Turm, Staukasten hinten
    for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) P(tur, CY(.035, .035, .14, 10), DK, w / 2 - .12 - i * .07, h * .75, sz * (w / 2 + .03), .6 * sz, 0, -.35);
    link(tur, -w / 2 + .15, h * .45, w / 2 + .02, HALF, 4, .14);
    if (heavy) { brick(tur, .38, .36, w * .78, c.veh, -w / 2 - .19, .22, 0, { studs: true }); P(tur, RB(.1, .04, .05, .01), MT, -w / 2 - .39, .3, 0); }
    link(hull, front - .42, hy + .46, 0, 0, 3, .1);
  } else {
    // Sherman/Stuart: Kuppel, schweres MG auf dem Dach, Kanister und Schlafrolle hinten, Kettenglieder auf dem Bug
    const top = heavy ? .58 : .45;
    const cu = G(); cu.position.set(-.15, top, -.18); tur.add(cu);
    P(cu, CY(.17, .19, .1, 24), c.veh, 0, .05, 0); P(cu, CY(.16, .16, .03, 24), c.veh, -.12, .25, 0, 0, 0, 1.3);
    const m = mgun(); m.scale.setScalar(heavy ? .8 : .65); m.position.set(.05, top + .2, .25); m.rotation.y = HALF; tur.add(m);
    P(tur, CY(.02, .02, .2, 8), DK, .05, top + .08, .25);
    for (let i = 0; i < 3; i++) { const j = G(); j.position.set(-front - .07, hy + .3, -Wd * .6 + i * Wd * .6); hull.add(j); P(j, RB(.1, .26, .18, .02), heavy ? 0x4a5530 : 0x55603a, 0, 0, 0); P(j, RB(.11, .03, .12, .01), 0x3a4426, 0, .14, 0); }
    P(hull, cached('bedroll', () => new THREE.CapsuleGeometry(.08, Wd * 1.2, 6, 14)), 0x8a7a52, -L * .42, deckY + .09, 0, HALF, 0, 0);
    link(hull, front - .55, hy + .52, 0, 0, 4, .09);
    if (heavy) for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) P(hull, RB(.32, .14, .06, .02), MT, -L * .33 + i * L * .33, r * 1.55, sz * (Wd + .22));   // Laufwerksträger (VVSS)
  }
}
// Schwerer Panzer der Deutschen nach Foto (Tiger im Klemmbaustein-Stil): Dreifarb-Tarnung aus einzelnen Steinen (grün, rotbraun, sand),
// große überlappende Laufrollen mit Ringen, Speichen-Antriebsrad, Hufeisen-Turm, langes gestreiftes Rohr mit Mündungsbremse, „114“, Abschleppseile
function tiger(side) {
  const g = G(), u = g.userData, hull = G(); g.add(hull); u.body = hull;
  const GN = 0x5d784a, BR = 0x7a3e1c, SA = 0xc9b574, CAMO = [GN, BR, SA, GN, BR], TR = 0x6a6e74, K = 0x161616, GY = 0x8c9094, L = 3.2, TZ = .78, TW = .34;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = () => CAMO[Math.floor(rnd() * CAMO.length)];
  // Fläche aus einzelnen Tarnsteinen zusammensetzen (Klemmbaustein-Look): Box w×h×d an (x,y,z), in Stücke entlang x geteilt
  const camoBox = (par, w, h, d, x, y, z, seg = .3) => { const n = Math.max(1, Math.round(w / seg)); for (let i = 0; i < n; i++) brick(par, w / n + .002, h, d, pick(), x - w / 2 + (i + .5) * w / n, y, z, { studs: false, r: .012 }); };
  for (const s of [-1, 1]) {
    const t = G(); t.position.z = s * TZ; hull.add(t);
    P(t, RB(L * .86, .05, TW, .02), TR, 0, .02, 0); P(t, RB(L * .86, .05, TW, .02), TR, 0, .58, 0);
    for (let i = 0; i < 34; i++) { P(t, RB(.05, .035, TW + .03, .006), 0x55595f, -L * .43 + i * L * .86 / 33, .005, 0); P(t, RB(.05, .035, TW + .03, .006), 0x55595f, -L * .43 + i * L * .86 / 33, .6, 0); }
    for (const ex of [-1, 1]) P(t, cached('tgTube', () => new THREE.CylinderGeometry(.3, .3, TW, 26, 1, true)), new THREE.MeshStandardMaterial({ color: TR, roughness: .55, side: THREE.DoubleSide }), ex * L * .43, .3, 0, HALF, 0, 0);
    for (let i = 0; i < 8; i++) { const out = i % 2, w = G(); w.position.set(-1.12 + i * .3, .27, s * (out ? TW / 2 + .02 : TW / 2 - .07)); t.add(w);   // überlappende Laufrollen
      const c = [GN, BR, SA][i % 3]; P(w, CY(.25, .25, .06, 30), c, 0, 0, 0, HALF, 0, 0);
      for (const rr of [.19, .13]) P(w, TO(rr, .012, Math.PI * 2), c === SA ? 0xb8a466 : c === GN ? 0x5a7446 : 0x6e3a1a, 0, 0, s * .032);
      P(w, CY(.05, .05, .07, 14), c, 0, 0, 0, HALF, 0, 0); P(w, RB(.06, .015, .075, .004), K, 0, 0, 0); }
    const sp = G(); sp.position.set(L * .43, .32, s * .02); t.add(sp); P(sp, TO(.22, .03), GN); P(sp, CY(.07, .07, .12, 14), GN, 0, 0, 0, HALF, 0, 0);   // Speichen-Antriebsrad
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; P(sp, RB(.2, .035, .05, .006), GN, Math.cos(a) * .11, Math.sin(a) * .11, 0, 0, 0, a + .4); }
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; P(sp, RB(.04, .04, .06, .006), GN, Math.cos(a) * .25, Math.sin(a) * .25, 0, 0, 0, a); }
    const id = G(); id.position.set(-L * .43, .3, s * .02); t.add(id); P(id, CY(.22, .22, .07, 24), BR, 0, 0, 0, HALF, 0, 0); P(id, TO(.15, .012), 0x6e3a1a, 0, 0, s * .04);
    // Seitenwand der Wanne über den Ketten (Aufbau ragt über die Ketten), aus Tarnsteinen
    camoBox(hull, L * .96, .28, .1, -.02, .82, s * (TZ + TW / 2 + .02), .34);
    insignia(hull, side, .16, -.7, .86, s * (TZ + TW / 2 + .072), s > 0 ? 0 : Math.PI);
    // graue Abschleppseile in Wellen an der Seite
    const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push(new THREE.Vector3(-1.3 + k * 2.4, 1.02 + Math.sin(k * Math.PI * 2) * .05, s * (TZ + TW / 2 - .05 + Math.sin(k * 7) * .02))); }
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .028, 8), plastic(GY)); cable.castShadow = true; hull.add(cable);
    for (const ex of [-1.3, 1.1]) P(hull, CY(.042, .042, .14, 10), GY, ex, 1.02, s * (TZ + TW / 2 - .05), 0, 0, HALF);
  }
  // Wanne: Unterwanne, breiter Aufbau aus Tarnsteinen, Deck, Bugplatte, Fahrersehschlitz, Bug-MG, Haken
  brick(hull, L * .9, .45, 1.2, GN, 0, .48, 0, { studs: false });
  for (let r = 0; r < 4; r++) camoBox(hull, L * .96, .06, .56, -.02, .97 + .001 * r, -.84 + r * .56, .4);   // Deck in Streifen
  P(hull, RB(.18, .42, 2.0, .03), BR, L * .48, .78, 0);
  brick(hull, .24, .14, .42, GN, L * .44, .97, -.36, { studs: false }); P(hull, RB(.02, .04, .2, .005), K, L * .5 + .002, .98, -.36);
  P(hull, SP(.07), GN, L * .5, .9, .34); P(hull, CY(.018, .018, .2, 8), K, L * .5 + .1, .9, .34, 0, 0, HALF);
  for (const s of [-1, 1]) P(hull, TO(.05, .018), BR, L * .5 + .04, .55, s * .78, 0, HALF, 0);
  P(hull, CY(.16, .16, .05, 22), BR, .55, 1.02, .4); P(hull, CY(.14, .14, .05, 22), BR, -.9, 1.02, .42); P(hull, SP(.1, 0, Math.PI * 2, 0, HALF), GN, -1.25, 1.0, .42);
  for (const s of [-1, 1]) { P(hull, CY(.13, .13, .3, 20), s > 0 ? GN : BR, -L * .5 - .06, .7, s * .42, 0, 0, HALF); P(hull, CY(.135, .135, .02, 20), K, -L * .5 - .21, .7, s * .42, 0, 0, HALF); }   // runde Luftfilter am Heck
  P(hull, RB(.04, .25, .4, .02), GN, -L * .5 - .03, .45, .7, 0, 0, .3);
  // Turm: Hufeisenform (hinten rund) aus Tarnsteinen, Blende, Kuppel, Luken, „114“
  const tur = G(); tur.position.set(.1, 1.0, 0); hull.add(tur); u.turret = tur;
  const ring = cached('tgTur', () => { const sh = new THREE.Shape(); sh.moveTo(.5, -.62); sh.lineTo(-.15, -.62); sh.absarc(-.15, 0, .62, -HALF, HALF, true); sh.lineTo(.5, .62); sh.closePath();
    const e = new THREE.ExtrudeGeometry(sh, { depth: .42, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2, curveSegments: 24 }); e.rotateX(-HALF); return e; });
  const shell = new THREE.Mesh(ring, plastic(SA)); shell.castShadow = true; tur.add(shell);
  for (let i = 0; i < 14; i++) { const a = HALF + (i + .5) / 14 * Math.PI, c = pick(); if (c === SA) continue; P(tur, RB(.14, .44, .03, .01), c, -.15 + Math.cos(a) * .625, .21, Math.sin(a) * .625, 0, -a + HALF, 0); }   // Tarnflecken rund
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P(tur, RB(.22, .14, .03, .01), pick(), .35 - i * .22, .12 + (i % 2) * .16, s * .632);
  P(tur, RB(.66, .02, 1.26, .01), GN, .15, .44, 0); for (let i = 0; i < 4; i++) P(tur, RB(.2, .025, .3, .01), pick(), .3 - i * .2, .455, -.4 + (i % 2) * .7);
  const num = (() => { const c = document.createElement('canvas'); c.width = 192; c.height = 96; const x = c.getContext('2d'); x.font = '700 76px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = 6; x.strokeStyle = '#fff'; x.strokeText('114', 96, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }); })();
  for (const s of [-1, 1]) { P(tur, RB(.46, .26, .02, .01), GN, .12, .22, s * .642); const m = new THREE.Mesh(cached('pl', () => new THREE.PlaneGeometry(1, 1)), num); m.scale.set(.42, .21, 1); m.position.set(.12, .22, s * .654); m.rotation.y = s > 0 ? 0 : Math.PI; tur.add(m); }
  const cu = G(); cu.position.set(-.35, .44, -.28); tur.add(cu); P(cu, CY(.2, .2, .1, 26), BR, 0, .05, 0); P(cu, SP(.19, 0, Math.PI * 2, 0, HALF * .7), GN, 0, .1, 0); P(cu, CY(.04, .04, .08, 10), GN, .1, .26, .1);
  P(tur, CY(.13, .13, .05, 20), SA, -.3, .47, .3); P(tur, CY(.06, .06, .06, 14), SA, .25, .48, .4); P(tur, RB(.16, .06, .22, .01), GN, .2, .48, -.25);
  P(tur, CY(.008, .016, 1.1, 6), K, -.55, .98, .25, .1, 0, .15);                                    // Antenne
  const br = G(); br.position.set(.55, .22, 0); tur.add(br);
  P(br, RB(.18, .38, .74, .04), BR, 0, 0, 0); P(br, RB(.06, .34, .7, .02), SA, -.08, 0, 0);          // Blende
  const seg = [[.04, .46, BR, .1], [.5, .3, GN, .085], [.8, .25, BR, .075], [1.05, .3, GN, .07], [1.35, .3, SA, .07], [1.65, .3, GN, .07], [1.95, .3, SA, .07]];
  for (const [x, len, c, r] of seg) P(br, CY(r, r, len, 18), c, x + len / 2, 0, 0, 0, 0, HALF);   // gestreiftes Rohr
  P(br, CY(.12, .12, .1, 18), BR, 2.15, 0, 0, 0, 0, HALF); P(br, CY(.12, .12, .1, 18), BR, 2.32, 0, 0, 0, 0, HALF); P(br, CY(.07, .07, .08, 14), BR, 2.24, 0, 0, 0, 0, HALF);   // Mündungsbremse
  for (const s of [-1, 1]) P(br, RB(.16, .06, .02, .005), K, 2.24, 0, s * .1);
  br.userData.muzzle = new THREE.Vector3(2.4, 0, 0); u.barrel = br; u.muzzles = [br];
  shadow(g, L * .5); u.type = 'veh';
  return g;
}
// Leichter Panzer der Deutschen nach Foto (Panzer II im Klemmbaustein-Stil): grau, fünf große Laufrollen, gezahntes Antriebsrad vorn,
// Speichen-Leitrad hinten, Stützrollen, flacher Rumpf mit Kettenblechen, kantiger Turm mit „61“, runde Kuppel, dünnes schwarzes Rohr
function panzer2(side) {
  const g = G(), u = g.userData, hull = G(); g.add(hull); u.body = hull;
  const GR = 0x63686d, GR2 = 0x50555a, LG2 = 0xb4b8bb, K = 0x161616, OR = 0xa8501c, L = 2.5, TZ = .66, TW = .26;
  const decal = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }); };
  const num = decal(128, 128, (x, w, h) => { x.font = '700 90px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = 16; x.strokeStyle = '#fff'; x.strokeText('61', w / 2, h / 2 + 4); x.lineWidth = 8; x.strokeStyle = '#111'; x.strokeText('61', w / 2, h / 2 + 4); x.fillStyle = '#fff'; x.fillText('61', w / 2, h / 2 + 4); });   // weiße Zahl mit schwarzem Rand
  const quad = (mat, sx, sy, x, y, z, ry, par) => { const m = new THREE.Mesh(cached('pl', () => new THREE.PlaneGeometry(1, 1)), mat); m.scale.set(sx, sy, 1); m.position.set(x, y, z); m.rotation.y = ry; par.add(m); return m; };
  for (const s of [-1, 1]) {
    const t = G(); t.position.z = s * TZ; hull.add(t);
    P(t, RB(L * .8, .06, TW, .02), K, -.05, .02, 0);                                        // Kette unten
    P(t, RB(L * .86, .05, TW, .02), K, -.02, .5, 0);                                        // Kette oben
    for (let i = 0; i < 26; i++) { P(t, RB(.04, .03, TW + .02, .006), 0x2a2a2a, -L * .42 + i * L * .82 / 25, .005, 0); P(t, RB(.04, .03, TW + .02, .006), 0x2a2a2a, -L * .42 + i * L * .82 / 25, .53, 0); }
    for (const ex of [-1, 1]) { const tb = P(t, cached('p2tube', () => new THREE.CylinderGeometry(.27, .27, TW, 26, 1, true)), new THREE.MeshStandardMaterial({ color: K, roughness: .5, side: THREE.DoubleSide }), ex * L * .43, .27, 0, HALF, 0, 0); }   // Kette um Antriebs- und Leitrad (hohl, Räder bleiben sichtbar)
    for (let i = 0; i < 5; i++) { const w = G(); w.position.set(-.78 + i * .36, .2, s * (TW / 2 + .01)); t.add(w);   // große Laufrollen
      P(w, CY(.18, .18, .07, 26), GR, 0, 0, 0, HALF, 0, 0); P(w, CY(.165, .165, .075, 26), GR2, 0, 0, 0, HALF, 0, 0).scale.set(1, 1, 1); P(w, CY(.15, .15, .078, 26), GR, 0, 0, 0, HALF, 0, 0);
      P(w, CY(.05, .05, .09, 14), GR2, 0, 0, 0, HALF, 0, 0); P(w, RB(.06, .015, .095, .004), K, 0, 0, 0);
      P(t, RB(.05, .2, .05, .01), GR2, -.78 + i * .36 + .1, .32, s * .02, 0, 0, .7); }        // Schwingarme
    for (let i = 0; i < 4; i++) { P(t, CY(.05, .05, .09, 14), GR, -.66 + i * .4, .46, s * .02, HALF, 0, 0); P(t, CY(.02, .02, .1, 8), GR2, -.66 + i * .4, .46, s * .02, HALF, 0, 0); }   // Stützrollen
    const sp = G(); sp.position.set(L * .43, .3, s * .02); t.add(sp); P(sp, CY(.22, .22, .07, 24), GR, 0, 0, 0, HALF, 0, 0);   // Antriebsrad vorn
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; P(sp, RB(.04, .04, .075, .008), GR, Math.cos(a) * .23, Math.sin(a) * .23, 0, 0, 0, a); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; P(sp, SP(.012), GR2, Math.cos(a) * .17, Math.sin(a) * .17, s * .04); }
    P(sp, CY(.07, .07, .09, 14), GR2, 0, 0, 0, HALF, 0, 0);
    const id = G(); id.position.set(-L * .43, .28, s * .02); t.add(id); P(id, TO(.17, .025), GR, 0, 0, 0); P(id, CY(.06, .06, .1, 14), GR, 0, 0, 0, HALF, 0, 0);   // Speichen-Leitrad
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P(id, RB(.11, .025, .04, .005), GR2, Math.cos(a) * .1, Math.sin(a) * .1, 0, 0, 0, a); }
    P(hull, RB(L * .98, .04, .36, .01), GR, 0, .6, s * .66);                                // Kettenblech
    P(hull, RB(.24, .04, .36, .01), GR, L * .5, .55, s * .66, 0, 0, -.35);                  // Kotflügel vorn abgeschrägt
    P(hull, RB(.8, .12, .14, .02), GR, -.15, .68, s * .76);                                   // Kasten auf dem Kettenblech
    insignia(hull, side, .12, .05, .68, s * .832, s > 0 ? 0 : Math.PI);                    // Balkenkreuz auf dem Seitenkasten
  }
  // Rumpf
  brick(hull, L * .9, .42, .86, GR, -.05, .48, 0, { studs: false });
  P(hull, RB(.34, .32, .86, .04), GR, L * .44, .44, 0, 0, 0, -.55);                         // runder/schräger Bug
  brick(hull, L * .9, .1, 1.1, GR, -.05, .73, 0, { studs: false });                          // Oberdeck (breiter als der Rumpf)
  brick(hull, .5, .1, .9, GR, .62, .82, 0, { studs: false });                                // Fahrerplatte
  P(hull, RB(.14, .1, .2, .03), GR2, .88, .84, .18);                                        // Sehklappe
  for (const s of [-1, 1]) { P(hull, SP(.065), GR, 1.12, .82, s * .44); P(hull, CY(.05, .05, .02, 14), 0xf0efe6, 1.17, .82, s * .44, 0, 0, HALF); }   // Scheinwerfer
  P(hull, CY(.13, .13, .04, 20), GR, 1.0, .8, -.34);                                         // Bremsluke
  for (const s of [-1, 1]) P(hull, TO(.04, .01, Math.PI), 0x9aa0a4, 1.24, .58, s * .3, 0, HALF, 0);   // Haken vorn
  // Heck: Lüftungsgitter, Kanister, oranger Abschlepphaken, Balkenkreuz, Antenne
  for (const [x, z] of [[-.45, .25], [-.95, -.25]]) { P(hull, RB(.3, .015, .26, .005), 0x2e3236, x, .79, z); for (let i = 0; i < 6; i++) P(hull, RB(.28, .02, .012, .003), K, x, .8, z - .11 + i * .044); }
  brick(hull, .3, .08, .38, GR2, -.68, .82, .12, { studs: false });
  for (const [x, z] of [[-.9, .3], [-.9, .48]]) { P(hull, RB(.18, .16, .14, .02), LG2, x, .86, z); P(hull, CY(.03, .03, .04, 10), LG2, x + .1, .93, z); }
  P(hull, CY(.06, .06, .1, 14), LG2, -.8, .88, .58, 0, 0, HALF);
  P(hull, RB(.1, .18, .14, .02), OR, -L * .5 - .02, .6, -.3); P(hull, TO(.03, .01), OR, -L * .5 - .04, .73, -.3, 0, HALF, 0);
  insignia(hull, side, .24, -L * .5 - .025, .58, .15, -HALF);
  P(hull, CY(.008, .008, 1.4, 6), K, -.25, .86, -.5, 0, 0, HALF - .08);                     // umgelegte Antenne
  P(hull, CY(.03, .03, .08, 10), K, -.93, .84, -.5);
  // Turm: links versetzt, kantig mit abgeschrägten Ecken, Nummer 61, runde Kuppel mit Sehschlitzen, Rohr und MG
  const tur = G(); tur.position.set(.15, .78, .12); hull.add(tur); u.turret = tur;
  P(tur, CY(.36, .36, .05, 24), GR2, 0, .025, 0);                                             // Drehkranz
  brick(tur, .9, .32, .66, GR, -.02, .21, 0, { studs: false });
  for (const s of [-1, 1]) P(tur, RB(.22, .32, .14, .03), GR, .42, .21, s * .26, 0, s * .6, 0);   // abgeschrägte Vorderecken
  P(tur, RB(.86, .06, .6, .02), GR, -.02, .4, 0);
  for (const s of [-1, 1]) { quad(num, .22, .22, .18, .2, s * .332, s > 0 ? 0 : Math.PI, tur); P(tur, RB(.14, .07, .01, .004), 0x2e3236, -.2, .22, s * .331); }
  quad(num, .2, .2, -.441, .21, 0, -HALF, tur);
  const cu = G(); cu.position.set(-.18, .43, .02); tur.add(cu);
  P(cu, CY(.17, .17, .1, 24), GR, 0, .05, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P(cu, RB(.05, .03, .012, .004), K, Math.cos(a) * .172, .05, Math.sin(a) * .172, 0, -a + HALF, 0); }
  P(cu, CY(.16, .16, .04, 24), GR, 0, .12, 0); P(cu, RB(.08, .08, .06, .01), GR2, -.16, .14, 0);
  P(tur, RB(.16, .12, .1, .02), GR, .2, .46, -.16);
  const br = G(); br.position.set(.46, .2, -.06); tur.add(br);
  P(br, RB(.12, .2, .3, .03), GR2, 0, 0, 0);
  P(br, CY(.03, .035, .9, 12), K, .5, .02, -.06, 0, 0, HALF); for (let i = 0; i < 4; i++) P(br, CY(.04, .04, .03, 12), 0x2a2a2a, .85 - i * .04, .02, -.06, 0, 0, HALF);   // Rohr mit Mündung
  P(br, CY(.018, .018, .5, 8), K, .3, .02, .08, 0, 0, HALF); for (let i = 0; i < 6; i++) P(br, CY(.026, .026, .015, 8), 0x2a2a2a, .3 + i * .035, .02, .08, 0, 0, HALF);   // MG mit Kühlrippen
  br.userData.muzzle = new THREE.Vector3(.96, .02, -.06); u.barrel = br; u.muzzles = [br];
  shadow(g, L * .5); u.type = 'veh';
  return g;
}
// Schwerer Panzer der Alliierten nach Foto (Churchill im Klemmbaustein-Stil): dunkelgrün, graue Ketten laufen ganz um den Rumpf,
// viele kleine Laufrollen, Seitenkästen mit Schlammrinne, Luke und weiß-rot-weißem Streifen, kantiger Turm mit gelbem Quadrat
function churchill(side) {
  const g = G(), u = g.userData, hull = G(); g.add(hull); u.body = hull;
  const DG = 0x173d29, DG2 = 0x10301f, TR = 0x5a5e66, TR2 = 0x43474e, K = 0x161616, BRN = 0x86602a, TANS = 0xd9c9a0, GRY = 0x8a8c84, YEL = 0xa8843a;
  const L = 3.3, TZ = .8, TW = .34, TH = .95;
  const decal = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }); };
  const flash = decal(96, 96, (x, w, h) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0281c'; x.fillRect(w / 3, 0, w / 3, h); });
  const square = decal(96, 96, (x, w, h) => { x.strokeStyle = '#f0d020'; x.lineWidth = 10; x.strokeRect(10, 10, w - 20, h - 20); x.strokeStyle = '#111'; x.lineWidth = 2; x.strokeRect(4, 4, w - 8, h - 8); x.strokeRect(17, 17, w - 34, h - 34); });
  const rr = (sh, x0, y0, x1, y1, r) => { sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.absarc(x1 - r, y0 + r, r, -HALF, 0, false); sh.lineTo(x1, y1 - r); sh.absarc(x1 - r, y1 - r, r, 0, HALF, false); sh.lineTo(x0 + r, y1); sh.absarc(x0 + r, y1 - r, r, HALF, Math.PI, false); sh.lineTo(x0, y0 + r); sh.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false); };
  const ring = cached('chTrack', () => { const sh = new THREE.Shape(); rr(sh, -L / 2, 0, L / 2, TH, .36); const ho = new THREE.Path(); rr(ho, -L / 2 + .07, .07, L / 2 - .07, TH - .07, .3); sh.holes.push(ho);
    const e = new THREE.ExtrudeGeometry(sh, { depth: TW, bevelEnabled: false, curveSegments: 14 }); e.translate(0, 0, -TW / 2); return e; });
  for (const s of [-1, 1]) {
    const t = G(); t.position.z = s * TZ; hull.add(t);
    P(t, ring, TR);                                                                            // Kette rundum
    for (let i = 0; i < 30; i++) P(t, RB(.05, .03, TW + .02, .006), TR2, -L / 2 + .4 + i * (L - .8) / 29, TH + .005, 0);   // Stollen oben
    for (let i = 0; i < 30; i++) P(t, RB(.05, .03, TW + .02, .006), TR2, -L / 2 + .4 + i * (L - .8) / 29, -.005, 0);       // Stollen unten
    for (let i = 0; i < 11; i++) { const w = G(); w.position.set(-1.25 + i * .25, .14, s * (TW / 2 - .02)); t.add(w);    // kleine Laufrollen
      P(w, CY(.11, .11, .06, 20), DG, 0, 0, 0, HALF, 0, 0); P(w, CY(.05, .05, .07, 14), DG2, 0, 0, 0, HALF, 0, 0); P(w, CY(.02, .02, .075, 8), K, 0, 0, 0, HALF, 0, 0); }
    for (const ex of [-1, 1]) { P(t, CY(.24, .24, TW - .06, 22), DG, ex * (L / 2 - .36), .36, 0, HALF, 0, 0); P(t, CY(.1, .1, TW - .04, 14), DG2, ex * (L / 2 - .36), .36, 0, HALF, 0, 0); }   // Antriebs- und Leitrad
    // Seitenkasten außen über dem Laufwerk: Platte, helle Schlammrinne, Luke, Erkennungsstreifen
    const pz = s * (TZ + TW / 2 + .03);
    P(t.parent, RB(L - .9, .5, .06, .02), DG, -.05, .52, pz);
    P(t.parent, RB(.55, .08, .065, .01), GRY, -.45, .66, pz);
    P(t.parent, RB(.42, .3, .065, .02), DG2, .2, .5, pz).scale.set(1, 1, .98);
    P(t.parent, RB(.36, .24, .07, .02), DG, .2, .5, pz);
    P(t.parent, RB(.06, .5, .065, .02), DG, L / 2 - .5, .52, pz, 0, 0, -.45);                 // schräge Front des Seitenkastens
    const m = new THREE.Mesh(cached('pl', () => new THREE.PlaneGeometry(1, 1)), flash); m.scale.set(.24, .22, 1); m.position.set(.95, .5, pz + s * .036); m.rotation.y = s > 0 ? 0 : Math.PI; hull.add(m);
    for (let i = 0; i < 3; i++) P(t.parent, RB(.3, .015, .01, .004), K, -.8 + i * .35, .4, pz + s * .035);
  }
  // Rumpf zwischen den Ketten
  brick(hull, L - .3, .7, 1.24, DG, -.05, .58, 0, { studs: false });
  P(hull, RB(.3, .5, 1.1, .05), DG, L / 2 - .3, .5, 0, 0, 0, -.25);                         // Bugplatte
  P(hull, SP(.07), DG2, L / 2 - .22, .66, .3); P(hull, CY(.018, .018, .28, 8), K, L / 2 - .08, .66, .3, 0, 0, HALF);   // Bug-MG
  P(hull, RB(.05, .2, .2, .02), DG, L / 2 - .1, .3, -.3);
  // Heck: Holzkiste, Sandsack, Kanister, Abschleppösen, Gitter
  const dy = .93;
  const bx = G(); bx.position.set(-L / 2 + .55, dy + .1, -.3); hull.add(bx); brick(bx, .34, .18, .55, BRN, 0, 0, 0, { studs: false });
  for (const zz of [-.15, .15]) P(bx, RB(.35, .02, .03, .005), 0x6e4a1c, 0, .09, zz); P(bx, RB(.03, .19, .56, .005), 0x6e4a1c, .06, 0, 0);
  P(hull, cached('sbag', () => new THREE.CapsuleGeometry(.1, .24, 6, 12)), TANS, -L / 2 + .3, dy + .08, .3, 0, .2, HALF).scale.set(1, .6, 1.2);
  P(hull, RB(.26, .26, .1, .02), GRY, -L / 2 + .62, dy + .13, .28, -HALF, 0, 0);
  for (let i = 0; i < 5; i++) P(hull, RB(.5, .015, .03, .005), K, -.65, dy + .01, -.36 + i * .18);
  for (const s of [-1, 1]) P(hull, TO(.06, .018), DG, -L / 2 + .02, .8, s * .5, 0, HALF, 0);
  // Turm: kantig, oben abgeschrägt, kurze Kanone mit Koax-MG, Kuppel, Luke, Antenne, Zylinder hinten, gelbes Quadrat
  const tur = G(); tur.position.set(.3, dy, 0); hull.add(tur); u.turret = tur;
  brick(tur, 1.05, .38, .95, DG, 0, .19, 0, { studs: false });
  brick(tur, .95, .12, .8, DG, -.02, .44, 0, { studs: false });                               // abgesetztes Turmdach
  for (const s of [-1, 1]) P(tur, RB(.95, .03, .04, .01), DG2, -.02, .385, s * .4);
  brick(tur, .2, .3, .7, DG2, .6, .2, 0, { studs: false });                                    // Blende
  for (const s of [-1, 1]) { const sq = new THREE.Mesh(cached('pl', () => new THREE.PlaneGeometry(1, 1)), square); sq.scale.setScalar(.2); sq.position.set(.05, .2, s * .476); sq.rotation.y = s > 0 ? 0 : Math.PI; tur.add(sq); }
  P(tur, CY(.14, .16, .1, 22), DG, -.15, .55, -.18); P(tur, CY(.12, .12, .03, 22), DG2, -.15, .61, -.18);
  P(tur, RB(.28, .05, .22, .02), DG, .15, .53, .2); P(tur, CY(.03, .03, .1, 8), DG, .3, .58, .2);
  P(tur, CY(.008, .014, 1.2, 6), K, -.42, 1.08, .32); P(tur, CY(.035, .035, .08, 10), DG, -.42, .52, .32);
  P(tur, CY(.06, .06, .3, 14), YEL, -.4, .26, .53); P(tur, RB(.12, .04, .06, .01), DG, -.4, .1, .5);   // Zylinder hinten an der Seite
  const br = G(); br.position.set(.7, .22, 0); tur.add(br);
  P(br, CY(.07, .07, .14, 16), DG, .05, 0, 0, 0, 0, HALF); P(br, CY(.045, .05, .9, 16), DG, .5, 0, 0, 0, 0, HALF); P(br, CY(.055, .055, .06, 16), DG2, .94, 0, 0, 0, 0, HALF);
  P(br, CY(.016, .016, .3, 8), K, .2, -.04, .17, 0, 0, HALF);
  br.userData.muzzle = new THREE.Vector3(.98, 0, 0); u.barrel = br; u.muzzles = [br];
  shadow(g, L * .5); u.type = 'veh';
  return g;
}
// Leichter Panzer der Alliierten nach Foto (Sherman im Klemmbaustein-Stil): olivgrün, drei Laufwerksgruppen mit Federn,
// runde Getriebenase, schräger Bug mit Kisten, rundlicher Turm mit langem Rohr, Heck mit grauen Platten, Holzkiste, Sandsack
function sherman(side) {
  const g = G(), u = g.userData, hull = G(); g.add(hull); u.body = hull;
  const OL = 0x4f6a3a, OL2 = 0x405830, K = 0x161616, GRY = 0x8e9089, BRN = 0x94642a, TANS = 0xd9c9a0, RD = 0xd8401c, L = 2.6, TZ = .7, hy = .34;
  // Laufwerk je Seite: Kette, drei Drehgestelle mit je zwei Rädern, Federn und Stützrolle, gezahntes Antriebsrad, Leitrad
  for (const s of [-1, 1]) {
    const t = G(); t.position.z = s * TZ; hull.add(t);
    P(t, RB(L * .88, .3, .3, .05), K, 0, .16, 0);                                                       // Kette (flach, Ketten-Glieder darunter)
    for (const ex of [-1, 1]) P(t, CY(.15, .15, .3, 18), K, ex * L * .44, .17, 0, HALF, 0, 0);          // runde Kettenenden um Antriebs- und Leitrad
    for (let i = 0; i < 34; i++) P(t, RB(.035, .03, .31, .006), 0x2a2a2a, -L * .44 + i * L * .88 / 33, .015, 0);
    for (const bx of [-.72, 0, .72]) {
      const bg = G(); bg.position.set(bx, 0, s * .17); t.add(bg);
      for (const wx of [-.17, .17]) { const w = G(); w.position.set(wx, .14, 0); bg.add(w); P(w, CY(.12, .12, .06, 22), OL, 0, 0, 0, HALF, 0, 0); P(w, CY(.05, .05, .08, 12), OL2, 0, 0, 0, HALF, 0, 0);
        for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; P(w, CY(.016, .016, .065, 8), OL2, Math.cos(a) * .08, Math.sin(a) * .08, 0, HALF, 0, 0); } }
      P(bg, RB(.42, .07, .05, .02), OL, 0, .2, s * .03);
      for (const sx of [-.06, .06]) P(bg, RB(.05, .2, .05, .01), OL, sx, .3, s * .04);
      P(bg, RB(.22, .06, .06, .01), OL, 0, .41, s * .04); P(bg, CY(.04, .04, .1, 10), OL2, -.05, .43, s * .08, HALF, 0, 0);
    }
    const sp = G(); sp.position.set(L * .45, .3, s * .17); t.add(sp); P(sp, CY(.16, .16, .07, 20), OL, 0, 0, 0, HALF, 0, 0);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; P(sp, RB(.045, .045, .07, .01), OL, Math.cos(a) * .17, Math.sin(a) * .17, 0, 0, 0, a); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P(sp, CY(.015, .015, .08, 8), OL2, Math.cos(a) * .1, Math.sin(a) * .1, 0, HALF, 0, 0); }
    const id = G(); id.position.set(-L * .45, .22, s * .17); t.add(id); P(id, CY(.14, .14, .06, 20), OL, 0, 0, 0, HALF, 0, 0);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; P(id, RB(.11, .03, .065, .008), OL2, Math.cos(a) * .06, Math.sin(a) * .06, 0, 0, 0, a); }
  }
  // Wanne: Unterteil, runde Getriebenase, breite Oberwanne mit gerundeten Kanten, schräger Bug
  brick(hull, L * .86, .3, 1.15, OL, -.05, hy + .15, 0, { studs: false });
  P(hull, CY(.17, .17, 1.15, 22), OL, L * .37, hy + .14, 0, HALF, 0, 0);
  brick(hull, L * .62, .3, 1.5, OL, -.34, hy + .45, 0, { studs: false });
  for (const s of [-1, 1]) P(hull, RB(L * .62, .3, .3, .1), OL, -.34, hy + .45, s * .72);   // Seitenkästen: flache Außenseite für die Aufschrift
  const gl = new THREE.Shape(); gl.moveTo(0, 0); gl.lineTo(.62, 0); gl.lineTo(0, .3); gl.closePath();   // schräger Bug (Glacis) vom Turm zur Getriebenase
  const glm = new THREE.Mesh(cached('glacis', () => { const e = new THREE.ExtrudeGeometry(gl, { depth: 1.74, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 }); e.translate(0, 0, -.87); return e; }), plastic(OL));
  glm.position.set(-.34 + L * .31, hy + .3, 0); glm.castShadow = true; hull.add(glm);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P(hull, RB(.28, .012, .012, .003), OL2, -1.05 + i * .3, hy + .55, s * .872);   // Plattenfugen an der Seite
  // Bug: Kisten links, Bug-MG, Scheinwerfer mit Schutzbügel, Haken
  brick(hull, .26, .26, .42, BRN, L * .44, hy + .32, -.5, { studs: false }); brick(hull, .22, .22, .36, GRY, L * .4, hy + .43, -.45, { studs: false });
  for (let i = 0; i < 6; i++) P(hull, SP(.012), 0x7a521e, L * .44 + .132, hy + .2 + (i % 3) * .1, -.62 + Math.floor(i / 3) * .2);
  P(hull, SP(.06), OL2, .62, hy + .52, .3); P(hull, CY(.02, .02, .2, 8), K, .72, hy + .5, .3, 0, 0, HALF - .3);
  for (const s of [-1, 1]) { P(hull, CY(.05, .05, .06, 14), OL2, L * .45, hy + .36, s * .62, 0, 0, HALF); P(hull, TO(.06, .012, Math.PI), OL, L * .46, hy + .38, s * .62, 0, HALF, 0); }
  // Heck: graue Platten, Holzkiste, Sandsack, Werkzeugkasten, Axt, rote Rücklichter, Schmutzfänger
  const dy = hy + .61;
  brick(hull, .5, .06, .45, GRY, -L * .3, dy, .22, { studs: false }); brick(hull, .5, .06, .45, GRY, -L * .3, dy, -.24, { studs: false });
  const box2 = G(); box2.position.set(-L * .16, dy + .14, -.22); hull.add(box2); brick(box2, .32, .24, .6, BRN, 0, 0, 0, { studs: false });
  for (const zz of [-.18, .18]) P(box2, RB(.33, .02, .03, .005), 0x7a521e, 0, .12, zz); P(box2, RB(.04, .04, .1, .01), 0x7a521e, .17, .03, 0);
  P(hull, cached('sbag', () => new THREE.CapsuleGeometry(.1, .24, 6, 12)), TANS, -L * .44, dy + .1, .38, 0, .3, HALF).scale.set(1, .6, 1.2);
  const tb = G(); tb.position.set(-L * .22, dy + .07, .5); hull.add(tb); brick(tb, .28, .1, .24, OL, 0, 0, 0, { studs: false }); P(tb, TO(.045, .01, Math.PI), OL2, 0, .06, 0, 0, HALF, 0);
  P(hull, CY(.018, .018, .44, 8), 0xb8822e, -L * .08, dy + .02, .62, 0, 0, HALF); P(hull, RB(.1, .02, .1, .01), WHT, -L * .08 - .22, dy + .02, .62);
  for (const s of [-1, 1]) { P(hull, CY(.04, .04, .03, 14), RD, -L * .45, dy - .04, s * .66, 0, 0, HALF); P(hull, RB(.04, .24, .3, .01), OL, -L * .47, hy + .2, s * .72); }
  // Seitenaufschrift: Stern und „USA 3174062“
  const lab = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '700 50px Arial,sans-serif'; x.textAlign = 'center'; x.fillText('USA', 128, 52); x.fillText('3174062', 128, 108); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(cached('pl', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshStandardMaterial({ map: lab, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.scale.set(.46, .23, 1); m.position.set(-.55, hy + .45, s * .873); m.rotation.y = s > 0 ? 0 : Math.PI; hull.add(m);
    insignia(hull, side, .24, .2, hy + .45, s * .873, s > 0 ? 0 : Math.PI);
  }
  // Turm: rundlich, Blende mit langem Rohr, Kuppel mit Luke, zweite Luke, Periskop, Antenne
  const tur = G(); tur.position.set(.05, hy + .6, 0); hull.add(tur); u.turret = tur;
  P(tur, CY(.5, .55, .4, 28), OL, 0, .2, 0).scale.set(1.08, 1, 1);
  P(tur, CY(.46, .5, .08, 28), OL2, 0, .44, 0).scale.set(1.08, 1, 1);
  for (let i = 0; i < 4; i++) P(tur, RB(.3, .1, .02, .01), OL2, -.15 + (i % 2) * .2, .12 + Math.floor(i / 2) * .14, (i < 2 ? 1 : -1) * .54);   // Steinfugen
  const cu = G(); cu.position.set(-.12, .46, -.2); tur.add(cu); P(cu, CY(.18, .2, .1, 24), OL, 0, .05, 0); P(cu, CY(.15, .15, .03, 24), OL2, 0, .11, 0); P(cu, CY(.06, .06, .02, 16), OL, 0, .13, 0);
  P(tur, CY(.1, .1, .05, 18), OL, .12, .49, .22); P(tur, CY(.04, .04, .12, 10), OL, -.32, .54, .25); P(tur, CY(.02, .02, .06, 8), K, -.32, .63, .25);
  P(tur, CY(.008, .014, 1.1, 6), K, -.4, 1.0, -.36); P(tur, CY(.035, .035, .1, 10), OL, -.4, .5, -.36);
  const br = G(); br.position.set(.56, .22, 0); tur.add(br);
  P(br, RB(.18, .28, .42, .05), OL, 0, 0, 0); P(br, RB(.1, .2, .16, .03), OL2, .1, 0, 0);
  P(br, CY(.05, .055, 1.2, 18), OL, .7, 0, 0, 0, 0, HALF); P(br, CY(.06, .06, .06, 18), OL2, 1.28, 0, 0, 0, 0, HALF);
  br.userData.muzzle = new THREE.Vector3(1.33, 0, 0); u.barrel = br; u.muzzles = [br];
  shadow(g, L * .5); u.type = 'veh';
  return g;
}
// Transporter nach Foto (offene Zugmaschine mit Halbketten im Klemmbaustein-Stil): sandfarben, lange Motorhaube mit Lüftungsschlitzen,
// Kotflügel über den Vorderrädern, schräge Windschutzscheibe, drei schwarze Sitzbänke, Kasten mit Gepäckgitter hinten, Speichen-Laufrollen
function halftrack(side) {
  const g = G(), u = g.userData, b = G(); g.add(b); u.body = b;
  const S = side === 'de' ? 0xc9b781 : COL[side].veh, S2 = side === 'de' ? 0xb3a26c : COL[side].veh2, K = 0x161616, VENT = 0x2e2a1e;
  for (const s of [-1, 1]) {
    trackUnit(b, 2.1, s * .68, .2, 4, side).position.x = -.5;
    for (let i = 0; i < 4; i++) { const wx = -1.3 + i * .48, wz = s * (.84 + (i % 2) * .06), wg = G(); wg.position.set(wx, .26, wz); b.add(wg);   // versetzte Laufrollen mit Speichen
      P(wg, CY(.22, .22, .06, 24), S, 0, 0, 0, HALF, 0, 0); P(wg, CY(.06, .06, .08, 12), S2, 0, 0, 0, HALF, 0, 0);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P(wg, RB(.025, .14, .02, .005), S2, Math.cos(a) * .1, Math.sin(a) * .1, s * .035, 0, 0, a + HALF); } }
    const sp = G(); sp.position.set(.45, .3, s * .8); b.add(sp); P(sp, CY(.2, .2, .08, 20), S, 0, 0, 0, HALF, 0, 0);   // Antriebsrad mit Zähnen
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; P(sp, RB(.05, .05, .08, .01), S, Math.cos(a) * .21, Math.sin(a) * .21, 0, 0, 0, a); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; P(sp, CY(.025, .025, .09, 10), S2, Math.cos(a) * .1, Math.sin(a) * .1, 0, HALF, 0, 0); }
    // Vorderrad: schwarzer Reifen, sandfarbene Speichenfelge, großer geschwungener Kotflügel
    const fw = G(); fw.position.set(1.35, .3, s * .62); b.add(fw);
    P(fw, cached('htire', () => new THREE.TorusGeometry(.22, .085, 14, 30)), K);
    P(fw, CY(.16, .16, .1, 24), S, 0, 0, 0, HALF, 0, 0); P(fw, CY(.05, .05, .12, 12), S2, 0, 0, 0, HALF, 0, 0);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P(fw, RB(.025, .13, .02, .005), S2, Math.cos(a) * .08, Math.sin(a) * .08, s * .055, 0, 0, a + HALF); }
    fender(b, .33, .26, 1.35, .3, s * .62, S, 1.25);
    fender(b, .26, .2, -1.55, .3, s * .7, S, .6).rotation.z = .7;                                    // Heckschürze
  }
  brick(b, 3.3, .16, 1.36, S, -.05, .56, 0, { studs: false });                                     // Wanne
  for (const s of [-1, 1]) brick(b, .6, .05, .26, S, .9, .5, s * .62, { studs: false });            // Trittbrett zwischen Kotflügel und Kette
  // Lange Motorhaube: Unterteil, abgeschrägte Oberkante, schmalere Nase vorn
  brick(b, 1.0, .3, .96, S, 1.12, .79, 0, { studs: false });
  brick(b, 1.0, .1, .62, S, 1.12, .99, 0, { studs: false });
  for (const s of [-1, 1]) slope(b, .17, .1, 1.0, S, 1.12, .99, s * .395, s > 0 ? -HALF : HALF);    // schräge Haubenkanten
  slope(b, .22, .14, .62, S, 1.73, .97, 0, Math.PI); brick(b, .14, .3, .7, S, 1.7, .79, 0, { studs: false });   // Nase
  for (const s of [-1, 1]) for (let i = 0; i < 20; i++) P(b, RB(.016, .2, .012, .004), VENT, .85 + i * .028, .79, s * .482);   // Lüftungsschlitze seitlich
  for (let i = 0; i < 6; i++) P(b, RB(.012, .2, .05, .004), VENT, 1.775, .78, -.2 + i * .08);      // Kühlergrill
  for (const s of [-1, 1]) { P(b, CY(.06, .06, .05, 16), S, 1.62, .98, s * .44, 0, 0, HALF); P(b, CY(.045, .045, .052, 16), 0xf2efe0, 1.645, .98, s * .44, 0, 0, HALF); }   // Scheinwerfer
  P(b, CY(.03, .03, .06, 10), S, 1.83, .68, .2, 0, 0, HALF);                                       // Abschleppöse
  // Senkrechte Windschutzscheibe mit Rahmen und Teilung
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xe8e2c8, roughness: .05, transmission: .6, transparent: true, opacity: .4, clearcoat: 1 });
  P(b, RB(.03, .5, .96, .01), glass, .6, 1.24, 0, 0, 0, .06);
  for (const s of [-1, 1]) P(b, RB(.045, .55, .04, .01), S2, .6, 1.24, s * .48, 0, 0, .06);
  P(b, RB(.045, .04, .98, .01), S2, .615, 1.5, 0); P(b, RB(.04, .5, .03, .008), S2, .6, 1.24, 0, 0, 0, .06);
  P(b, TO(.08, .015), K, .42, .98, .22, 0, HALF, -.6);                                              // Lenkrad
  // Seitenwände aus Steinen, dazwischen schwarze Sitze mit sandfarbenen Armlehnen
  for (const s of [-1, 1]) { brick(b, 2.0, .14, .12, S, -.45, .7, s * .62, { studs: false }); for (let i = 0; i < 8; i++) brick(b, .24, .07, .12, i % 2 ? S : S2, -1.32 + i * .25, .8, s * .62, { studs: false }); }
  const seat = (x, z, w) => { brick(b, .3, .1, w, K, x, .7, z, { studs: false, r: .03 }); brick(b, .08, .28, w, K, x - .15, .86, z, { studs: false, r: .03 }); };
  seat(.25, -.25, .36); seat(.25, .25, .36); brick(b, .26, .2, .12, S, .22, .82, 0, { studs: false });   // zwei Vordersitze, Mittellehne
  seat(-.35, 0, 1.0); seat(-.9, 0, 1.0);                                                            // zwei Sitzbänke
  for (const x of [.22, -.38, -.93]) for (const s of [-1, 1]) brick(b, .26, .24, .14, S, x, .84, s * .56, { studs: false });   // Armlehnen
  // Heckkasten mit Gepäckgitter aus kleinen Stäben, Klappen seitlich
  brick(b, .62, .5, 1.36, S, -1.42, .89, 0, { studs: false });
  brick(b, .58, .05, 1.28, S2, -1.42, 1.165, 0, { studs: false });
  for (const [dx, dz, w2, d2] of [[0, .6, .6, .06], [0, -.6, .6, .06], [.28, 0, .06, 1.2], [-.28, 0, .06, 1.2]]) brick(b, w2, .06, d2, S, -1.42 + dx, 1.22, dz, { studs: false });
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) P(b, CY(.016, .016, .08, 6), S, -1.67 + i * .1, 1.28, s * .6);
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) P(b, CY(.016, .016, .08, 6), S, -1.42 + s * .28, 1.28, -.55 + i * .11);
  for (const s of [-1, 1]) { P(b, RB(.22, .2, .02, .01), S2, -1.3, .9, s * .685); P(b, TO(.04, .008, Math.PI), VENT, -1.25, .9, s * .69); }   // Klappen mit Griff
  // Kleines MG an der Scheibe (für die Schussanimation im Spiel)
  const w = mgun(); w.scale.setScalar(.55); w.position.set(.66, 1.56, .34); w.rotation.y = HALF; b.add(w); u.weapon = w;
  shadow(g, 1.7); u.type = 'veh'; u.exhaust = new THREE.Vector3(-1.7, .6, -.6);
  return g;
}
// Kraftrad mit Beiwagen (nach Foto der echten Klemmbaustein-Version): Schutzbleche, Speichenräder, Scheinwerfer, Gepäckgitter, Ersatzrad, MG am Beiwagen
// Kraftrad im Klemmbaustein-Look (nach Foto): dicke Schutzblech-Formteile, Reifen mit Profil, Noppen, transparenter Rundstein als Scheinwerfer
function fender(parent, r, wdt, x, y, z, col, arc = 1.15) {   // dickes, abgerundetes Formteil über dem Rad
  const geo = cached(`fdk${r},${wdt},${arc}`, () => {
    const sh = new THREE.Shape(), a0 = HALF - arc * HALF, a1 = HALF + arc * HALF, t = .06;
    sh.absarc(0, 0, r + t, a0, a1, false); sh.absarc(0, 0, r, a1, a0, true); sh.closePath();
    const e = new THREE.ExtrudeGeometry(sh, { depth: wdt, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 3, curveSegments: 28 }); e.translate(0, 0, -wdt / 2); return e;
  });
  const m = new THREE.Mesh(geo, plastic(col)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
function brickTire(parent, r, w, x, y, z) {   // Reifen mit rundem Profil + Rillen, Felge mit Löchern und Achse
  const g = G(); g.position.set(x, y, z); parent.add(g);
  P(g, cached(`tire${r},${w}`, () => new THREE.TorusGeometry(r - w * .45, w * .5, 16, 36)), BLK);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; P(g, RB(.03, .03, w * .9, .008), 0x111111, Math.cos(a) * (r - .005), Math.sin(a) * (r - .005), 0, 0, 0, a); }
  P(g, CY(r * .55, r * .55, w * .8, 28), 0xa3a8ab, 0, 0, 0, HALF, 0, 0);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P(g, CY(r * .1, r * .1, w * .82, 12), 0x6f7578, Math.cos(a) * r * .32, Math.sin(a) * r * .32, 0, HALF, 0, 0); }
  P(g, CY(r * .14, r * .14, w * .9, 16), 0x3e4246, 0, 0, 0, HALF, 0, 0);
  P(g, RB(r * .16, r * .05, w * .92, .004), 0x1b1b1b, 0, 0, 0); P(g, RB(r * .05, r * .16, w * .92, .004), 0x1b1b1b, 0, 0, 0);   // Achsloch (Kreuz)
  return g;
}
function krad(side) {
  const g = G(), u = g.userData, b = G(); g.add(b); u.body = b;
  const OL = side === 'de' ? 0x6e7175 : 0x5c6436, DG = 0x4a4e52;   // deutsches Kraftrad grau
  // Motorrad
  brickTire(b, .27, .16, .72, .27, 0); brickTire(b, .27, .16, -.6, .27, 0);
  fender(b, .29, .2, .72, .27, 0, OL, 1.05); fender(b, .29, .2, -.6, .27, 0, OL, 1.15).rotation.z = .25;
  brick(b, 1.0, .14, .24, OL, .06, .62, 0, { studs: false, r: .05 });               // Rahmen
  P(b, RB(.5, .26, .3, .11), OL, .2, .78, 0);                                       // Tank (rund)
  P(b, RB(.4, .24, .28, .05), DG, .08, .44, 0);                                     // Motorblock
  for (const sz of [-1, 1]) { P(b, CY(.085, .085, .12, 18), 0xc4c8ca, .1, .44, sz * .2, HALF, 0, 0); for (let i = 0; i < 3; i++) P(b, CY(.095, .095, .012, 18), 0x9aa0a3, .1, .44, sz * (.16 + i * .035), HALF, 0, 0); }
  P(b, RB(.32, .08, .22, .04), BLK, -.24, .76, 0);                                  // Sattel
  brick(b, .4, .04, .26, 0xc9cdd0, -.6, .64, 0, { studs: false });                 // Gepäckgitter (Gitterfliese)
  for (let i = 0; i < 4; i++) P(b, RB(.4, .025, .02, .005), 0xa3a8ab, -.6, .67, -.09 + i * .06);
  for (const sz of [-.08, .08]) P(b, CY(.028, .028, .76, 12), DG, .64, .635, sz, 0, 0, .215);   // Gabel: von der Vorderachse leicht nach hinten zum Lenker
  P(b, RB(.12, .08, .22, .03), DG, .56, 1.02, 0);                                   // Lenkerklemme
  P(b, CY(.024, .024, .3, 12), DG, .56, 1.07, 0, HALF, 0, 0);                      // Lenker: Mittelstück
  for (const sz of [-1, 1]) { const arm = G(); arm.position.set(.56, 1.07, sz * .15); arm.rotation.y = Math.atan2(-.14, sz * .16); b.add(arm);   // Lenkerhörner nach hinten zum Fahrer gebogen
    P(arm, CY(.024, .024, .22, 12), DG, 0, .015, .11, HALF - .14, 0, 0); P(arm, CY(.034, .034, .11, 12), BLK, 0, .035, .25, HALF - .14, 0, 0); }
  P(b, CY(.1, .09, .1, 24), OL, .7, .88, 0, 0, 0, HALF);                           // Scheinwerfergehäuse
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, transmission: .85, thickness: .1, transparent: true, opacity: .75, ior: 1.5, clearcoat: 1 });
  P(b, CY(.085, .085, .05, 24), glass, .78, .88, 0, 0, 0, HALF); P(b, CY(.045, .045, .04, 20), glass, .825, .88, 0, 0, 0, HALF);   // transparenter 1x1-Rundstein mit Noppe
  // Beiwagen (rechts vom Fahrer)
  const sc = G(); sc.position.set(.05, 0, .74); b.add(sc);
  brickTire(sc, .24, .15, -.1, .24, .28); fender(sc, .26, .19, -.1, .24, .28, OL, 1.1);
  P(sc, cached('sct', () => new THREE.CapsuleGeometry(.27, .62, 10, 24)), OL, 0, .56, 0, 0, 0, HALF).scale.set(1, .85, 1);
  P(sc, RB(.4, .05, .34, .03), 0x2a2a28, -.14, .78, 0);                             // Sitzöffnung
  brick(sc, .4, .06, .2, OL, .3, .8, 0, { r: .02 });                                // Platte mit Noppen vorn
  brick(sc, .2, .06, .16, OL, -.18, .3, -.33, { studs: false });                    // Verbindung
  const sp = G(); sp.position.set(-.6, .62, 0); sp.rotation.y = HALF; sc.add(sp); brickTire(sp, .19, .12, 0, 0, 0);   // Ersatzrad
  P(sc, RB(.2, .2, .1, .02), BLK, .22, .48, .3); P(sc, RB(.1, .03, .04, .01), BLK, .22, .6, .3);   // Munitionskiste mit Griff
  P(sc, CY(.03, .03, .26, 12), BLK, .3, .96, 0);                                    // MG-Halterung auf der Noppe
  const w = mgun(); w.scale.setScalar(.85); w.position.set(.3, 1.1, 0); w.rotation.y = HALF; sc.add(w); u.weapon = w;
  // Besatzung (größer, wie echte Minifiguren auf dem Motorrad)
  const rider = soldier(side, 'rif'); rider.remove(rider.userData.shadow); rider.scale.setScalar(.8); rider.position.set(-.28, .4, 0); rider.rotation.y = HALF; b.add(rider);
  if (rider.userData.weapon) rider.userData.weapon.visible = false; rider.userData.armL.rotation.x = -1.4; rider.userData.armR.rotation.x = -1.4;
  const gun = soldier(side, 'rif'); gun.remove(gun.userData.shadow); gun.scale.setScalar(.8); gun.position.set(-.12, .12, 0); gun.rotation.y = HALF; sc.add(gun); u.gunner = gun;
  if (gun.userData.weapon) gun.userData.weapon.visible = false; gun.userData.armL.rotation.x = -1.2; gun.userData.armR.rotation.x = -1.2;
  insignia(sc, side, .22, -.1, .58, .256, 0);
  shadow(g, 1.15); u.type = 'veh';
  return g;
}
function fieldGun(side, flak) {
  const g = G(), c = COL[side], u = g.userData, b = G(); g.add(b); u.body = b;
  if (flak) { for (const a of [.6, -.6]) brick(b, 2.4, .1, .24, c.veh2, 0, .2, 0, { rot: [0, a, 0] }); for (const [x, z] of [[1, .65], [1, -.65], [-1, .65], [-1, -.65]]) P(b, CY(.1, .1, .3, 14), DGR, x, .1, z); P(b, CY(.55, .62, .22, 28), c.veh, 0, .36, 0); }
  else { for (const s of [-1, 1]) wheel(b, .45, .12, -.1, .45, s * .72, DGR); for (const s of [-1, 1]) brick(b, 1.8, .12, .16, c.veh2, -1.0, .24, s * .3, { rot: [0, s * .25, .12], studs: false }); }
  const cr = G(); cr.position.set(flak ? 0 : -.1, flak ? .66 : .62, 0); b.add(cr); u.turret = cr;
  brick(cr, .8, .3, .6, c.veh, 0, 0, 0);
  const sh = G(); cr.add(sh); P(sh, RB(.08, 1.0, 1.4, .02), c.veh, .45, .3, 0, 0, 0, -.12); if (flak) sh.scale.set(1, .55, .75);
  insignia(sh, side, .36, .5, .35, 0, HALF);
  const el = G(); el.position.set(.1, .15, 0); el.rotation.z = flak ? .95 : .3; cr.add(el); u.barrel = el; u.muzzles = [];
  if (flak) for (const z of [-.13, .13]) { const br = G(); br.position.z = z; el.add(br); P(br, CY(.045, .05, 1.7, 14), DGR, .85, 0, 0, 0, 0, HALF); P(br, CY(.08, .06, .22, 14), BLK, 1.62, 0, 0, 0, 0, HALF); br.userData.muzzle = new THREE.Vector3(1.8, 0, 0); u.muzzles.push(br); }
  else { const br = G(); el.add(br); P(br, CY(.08, .09, 2.1, 18), DGR, 1.05, 0, 0, 0, 0, HALF); P(br, CY(.14, .14, .28, 16), DGR, 2.0, 0, 0, 0, 0, HALF); P(br, CY(.16, .16, .7, 18), c.veh2, .1, 0, 0, 0, 0, HALF); br.userData.muzzle = new THREE.Vector3(2.2, 0, 0); u.muzzles.push(br); }
  const f = soldier(side, 'rif'); f.remove(f.userData.shadow); f.scale.setScalar(.7); f.position.set(-.75, 0, flak ? .7 : -.75); f.rotation.y = flak ? .3 : HALF * .6; f.userData.weapon.visible = false; f.userData.armR.rotation.x = -1.7; b.add(f);
  shadow(g, 1.4); u.type = 'veh';
  return g;
}
// Artillerie nach Foto der echten Klemmbaustein-Version: olivgrün, genieteter Schild aus zwei Hälften mit Scharnieren,
// geripptes Rohr mit Mündungsbremse, Rohrrücklauf darunter, Gummireifen mit Silberfelge, gespreizte Lafette mit Spaten
function howitzer(side) {
  const g = G(), u = g.userData, b = G(); g.add(b); u.body = b;
  const OL = side === 'de' ? 0x77741f : 0x5c6436;
  for (const s of [-1, 1]) brickTire(b, .34, .2, -.05, .34, s * .66);
  P(b, CY(.06, .06, 1.34, 14), DGR, -.05, .34, 0, HALF, 0, 0);                          // Achse
  brick(b, .5, .2, .9, OL, -.05, .5, 0, { studs: false });                              // Achsträger
  for (const s of [-1, 1]) {                                                             // Holme mit Spaten
    const leg = G(); leg.position.set(-.2, .46, s * .16); leg.rotation.set(0, s * .2, .2); b.add(leg);
    brick(leg, 1.9, .1, .12, OL, -.95, 0, 0, { studs: false, r: .02 });
    for (let i = 0; i < 4; i++) P(leg, CY(.025, .025, .03, 10), OL, -.4 - i * .38, .06, 0);
    brick(leg, .1, .28, .26, OL, -1.86, -.12, 0, { studs: false, r: .02, rot: [0, 0, -.25] });
  }
  const cr = G(); cr.position.set(-.05, .72, 0); b.add(cr); u.turret = cr;
  brick(cr, .7, .26, .5, OL, -.1, 0, 0, { studs: false });                               // Wiege
  brick(cr, .3, .2, .3, OL, -.25, .23, .02);                                            // Richtaufsatz
  for (const s of [-1, 1]) {                                                             // Schild: zwei Hälften, nach außen abgewinkelt
    const hg = G(); hg.position.set(.32, .3, s * .3); hg.rotation.y = s * -.32; cr.add(hg);
    P(hg, RB(.05, 1.0, .52, .015), OL, 0, 0, s * .06);
    P(hg, RB(.05, .2, .2, .015), OL, 0, .58, s * .2);                                    // Stufe oben außen
    for (let i = 0; i < 5; i++) P(hg, CY(.025, .025, .14, 10), OL, .03, -.36 + i * .18, -s * .2);   // Scharnier innen
    for (let i = 0; i < 6; i++) for (const zz of [-.18, .3]) P(hg, SP(.022), OL, .03, -.44 + i * .17, s * zz);   // Nieten
    for (const yy of [-.46, .46]) for (let i = 0; i < 3; i++) P(hg, SP(.022), OL, .03, yy, s * (-.06 + i * .12));
    if (s > 0) insignia(hg, side, .22, .03, .1, .08, HALF);
  }
  const el = G(); el.position.set(.15, .1, 0); el.rotation.z = .2; cr.add(el); u.barrel = el; u.muzzles = [];
  const br = G(); el.add(br);
  P(br, CY(.14, .14, .5, 18), OL, -.2, 0, 0, 0, 0, HALF);                               // Verschluss
  for (let i = 0; i < 6; i++) { P(br, CY(.095, .095, .26, 18), OL, .2 + i * .28, 0, 0, 0, 0, HALF); P(br, CY(.108, .108, .035, 18), OL, .33 + i * .28, 0, 0, 0, 0, HALF); }   // geripptes Rohr
  P(br, CY(.075, .075, .18, 18), OL, 1.85, 0, 0, 0, 0, HALF);
  P(br, CY(.15, .13, .34, 20), OL, 2.08, 0, 0, 0, 0, HALF);                              // Mündungsbremse
  P(br, CY(.16, .16, .04, 20), OL, 2.24, 0, 0, 0, 0, HALF);
  for (const sz of [-1, 1]) P(br, RB(.14, .08, .02, .005), 0x1e1e12, 2.07, 0, sz * .145);   // Schlitze
  P(br, CY(.09, .09, .02, 18), 0x1e1e12, 2.265, 0, 0, 0, 0, HALF);                       // Mündung
  for (let i = 0; i < 3; i++) P(br, CY(.08, .08, .3, 16), OL, .25 + i * .32, -.2, 0, 0, 0, HALF);   // Rohrrücklauf darunter
  P(br, CY(.065, .065, .06, 16), OL, 1.2, -.2, 0, 0, 0, HALF);
  br.userData.muzzle = new THREE.Vector3(2.3, 0, 0); u.muzzles.push(br);
  const f = soldier(side, 'rif'); f.remove(f.userData.shadow); f.scale.setScalar(.7); f.position.set(-.85, 0, -.75); f.rotation.y = HALF * .6; f.userData.weapon.visible = false; f.userData.armR.rotation.x = -1.7; b.add(f);
  shadow(g, 1.4); u.type = 'veh';
  return g;
}
// Flak nach Foto (8,8-cm-Flak im Klemmbaustein-Stil): sandfarben, Kreuzlafette mit vier Auslegern und Stützfüßen,
// Sockel, hoher Schild mit Keil vorn, langes steiles Rohr mit weißen Ringen und Rücklaufzylindern obenauf
function flak88(side) {
  const g = G(), u = g.userData, b = G(); g.add(b); u.body = b;
  const S = side === 'de' ? 0xb4a66a : COL[side].veh, S2 = side === 'de' ? 0x9c8f58 : COL[side].veh2;
  for (const a of [Math.PI / 4, -Math.PI / 4]) brick(b, 3.0, .14, .24, S, 0, .14, 0, { rot: [0, a, 0], studs: false, r: .02 });   // Kreuzlafette
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const x = sx * 1.06, z = sz * 1.06;
    brick(b, .4, .06, .4, S, x, .03, z);                                                                     // Stützteller
    P(b, CY(.09, .09, .26, 16), S, x, .19, z); P(b, CY(.12, .12, .05, 16), S, x, .33, z);                   // Spindel
    for (const t of [.45, .7]) P(b, CY(.035, .035, .3, 10), S2, sx * t, .27, sz * t, 0, sx * sz > 0 ? -Math.PI / 4 : Math.PI / 4, HALF);   // Rohre an den Auslegern
  }
  P(b, CY(.36, .42, .34, 24), S, 0, .38, 0);                                                                // Sockel
  const cr = G(); cr.position.set(0, .62, 0); b.add(cr); u.turret = cr;
  brick(cr, .9, .16, .8, S, 0, 0, 0, { studs: false });
  for (const sz of [-1, 1]) brick(cr, .7, .55, .1, S, -.05, .33, sz * .27, { studs: false });              // Lagerböcke
  const sh = G(); sh.position.set(.5, .38, 0); cr.add(sh);                                                  // Schild: hoher Block + Keil mit Balkenkreuz
  P(sh, RB(.14, 1.05, .5, .02), S, 0, .1, .27);
  P(sh, CY(.13, .13, .06, 20), S, .08, .32, .3, 0, 0, HALF);                                                // Rundplatte
  P(sh, RB(.32, .9, .5, .02), S, .1, 0, -.22, 0, 0, -.18);                                                  // Keil
  insignia(sh, side, .26, .33, .12, -.22, HALF);
  for (let i = 0; i < 6; i++) P(sh, SP(.018), S2, .08, -.4 + i * .1, .03);                                  // Nietreihe
  const el = G(); el.position.set(0, .45, 0); el.rotation.z = .85; cr.add(el); u.barrel = el; u.muzzles = [];
  const br = G(); el.add(br);
  P(br, RB(.7, .26, .3, .03), S, .05, 0, 0);                                                               // Verschluss / Wiege
  P(br, CY(.08, .08, 1.0, 18), S, .9, 0, 0, 0, 0, HALF);
  P(br, CY(.1, .1, .08, 18), S, 1.42, 0, 0, 0, 0, HALF);                                                    // Ring
  for (let i = 0; i < 3; i++) P(br, CY(.088, .088, .04, 18), WHT, 1.52 + i * .05, 0, 0, 0, 0, HALF);        // weiße Abschussringe
  P(br, CY(.075, .075, 1.1, 18), S, 2.2, 0, 0, 0, 0, HALF); P(br, CY(.09, .09, .06, 18), S, 2.1, 0, 0, 0, 0, HALF);
  P(br, CY(.08, .08, .12, 18), S, 2.78, 0, 0, 0, 0, HALF); P(br, CY(.05, .05, .02, 14), 0x1e1e12, 2.845, 0, 0, 0, 0, HALF);
  for (const [y, z, l] of [[.17, .07, 1.0], [.17, -.09, .8]]) { P(br, CY(.07, .07, l, 16), S, .35 + l / 2, y, z, 0, 0, HALF); P(br, CY(.075, .075, .03, 16), S2, .35 + l, y, z, 0, 0, HALF); }   // Rücklaufzylinder
  br.userData.muzzle = new THREE.Vector3(2.9, 0, 0); u.muzzles.push(br, br);
  const f = soldier(side, 'rif'); f.remove(f.userData.shadow); f.scale.setScalar(.7); f.position.set(-.7, .18, .75); f.rotation.y = .3; f.userData.weapon.visible = false; f.userData.armR.rotation.x = -1.7; b.add(f);
  shadow(g, 1.5); u.type = 'veh';
  return g;
}
// Kampfflieger nach Foto (Jagdflugzeug im Klemmbaustein-Stil): elliptische Flügel, Wüstentarnung aus zwei Brauntönen,
// hellblaue Unterseite, roter Spinner, schwarzer Dreiblattpropeller mit gelben Spitzen, Glaskanzel, Antenne, Bordkanonen
const ELL = (rx, ry, d, half = false) => cached(`ell${rx},${ry},${d},${half}`, () => { const s = new THREE.Shape(); if (half) { s.absellipse(0, 0, rx, ry, 0, Math.PI, false); s.closePath(); } else s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false); const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 40 }); e.translate(0, 0, -d / 2); return e; });
function plane(side) {
  const g = G(), u = g.userData, b = G(); b.position.y = 1.25; g.add(b); u.body = b;
  const al = side !== 'de', C1 = al ? 0xe2d39a : 0x8b98a3, C2 = al ? 0x8f6430 : 0x5f6b74, UND = al ? 0xa9cde0 : 0xb9cad6;
  // Rumpf
  P(b, RB(1.9, .5, .5, .1), C1, .1, 0, 0);
  for (const [x, w] of [[.45, .5], [-.35, .4]]) P(b, RB(w, .505, .505, .1), C2, x, 0, 0);                  // Tarnflecken
  P(b, RB(.55, .46, .46, .14), C1, 1.3, -.01, 0);                                                           // Motorhaube
  P(b, RB(1.1, .34, .3, .1), C1, -1.35, .06, 0); P(b, RB(.4, .345, .305, .1), C2, -1.2, .06, 0);            // Heck
  P(b, RB(2.6, .06, .44, .03), UND, -.1, -.24, 0);                                                          // Unterseite
  for (const sz of [-1, 1]) for (let i = 0; i < 5; i++) P(b, CY(.028, .028, .07, 10), BLK, 1.12 + i * .1, .04, sz * .25, HALF, 0, 0);   // Auspuffstutzen
  // Spinner + Propeller
  P(b, cached('spin', () => new THREE.ConeGeometry(.2, .38, 24)), al ? RED : 0xf0d040, 1.75, 0, 0, 0, 0, -HALF);
  const pr = G(); pr.position.set(1.68, 0, 0); b.add(pr); u.prop = pr;
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, bl = G(); bl.rotation.x = a; pr.add(bl); P(bl, RB(.04, .95, .13, .02), BLK, 0, .55, 0); P(bl, RB(.042, .12, .132, .02), 0xf0d040, 0, 1.0, 0); }
  // Kanzel + Antenne
  P(b, cached('canopy', () => new THREE.CapsuleGeometry(.17, .45, 8, 16)), new THREE.MeshPhysicalMaterial({ color: 0xcfe8f0, roughness: .05, transmission: .7, transparent: true, opacity: .55, clearcoat: 1 }), .15, .27, 0, 0, 0, HALF).scale.set(1, 1, .9);
  P(b, CY(.015, .02, .4, 8), C1, -.45, .45, 0, 0, 0, .2);
  // Elliptische Flügel (Oberseite sand mit Braunflecken, Unterseite hellblau)
  const wing = G(); wing.position.set(.25, -.15, 0); wing.rotation.x = -HALF; b.add(wing);
  P(wing, ELL(.5, 2.35, .08), C1, 0, 0, 0);
  P(wing, ELL(.5, 2.35, .01), UND, 0, 0, -.05);
  for (const sz of [-1, 1]) {
    for (const [x, z, w, d] of [[.05, 1.5, .5, .5], [-.15, .55, .45, .45], [.22, 1.0, .25, .3]]) P(b, RB(w, .015, d, .005), C2, .25 + x, -.1, sz * z);
    P(b, CY(.025, .025, .45, 10), C2, .78, -.13, sz * .95, 0, 0, HALF);                                     // Bordkanone
    insignia(b, side, .5, .2, -.095, sz * 1.15, 0, -HALF);
  }
  // Leitwerk
  const fin = G(); fin.position.set(-1.85, .2, 0); b.add(fin); P(fin, ELL(.32, .5, .05, true), C1, 0, 0, 0);
  if (al) for (const [i, col] of [[0, RED], [1, WHT], [2, 0x23306e]]) for (const sz of [-1, 1]) P(fin, RB(.07, .3, .01, .003), col, .12 - i * .07, .18, sz * .032);   // Seitenruderstreifen
  const tp = G(); tp.position.set(-1.85, .05, 0); tp.rotation.x = -HALF; b.add(tp); P(tp, ELL(.25, .8, .05), C1, 0, 0, 0);
  insignia(b, side, .34, -.75, 0, .256); insignia(b, side, .34, -.75, 0, -.256, Math.PI);
  // Fahrwerk
  for (const z of [-.55, .55]) { P(b, CY(.03, .03, .42, 8), DGR, .45, -.4, z); wheel(b, .12, .06, .45, -.62, z, DGR).rotation.set(HALF, 0, 0); }
  u.bombs = []; for (const z of [-1.05, 1.05]) { const bm = G(); P(bm, cached('bomb', () => new THREE.CapsuleGeometry(.09, .32, 6, 14)), 0x3a3a30, 0, 0, 0, 0, 0, HALF); bm.position.set(.25, -.3, z); b.add(bm); u.bombs.push(bm); }
  shadow(g, 1.5); u.type = 'air';
  return g;
}

// ---------- Fabrik ----------
export const VEHICLES = ['schwer', 'leicht', 'trans', 'krad', 'art', 'flak', 'flieger'];
export function buildUnit(key, side) {
  let g;
  switch (key) {
    case 'schwer': g = side === 'al' ? churchill(side) : tiger(side); break;
    case 'leicht': g = side === 'al' ? sherman(side) : panzer2(side); break;
    case 'trans': g = halftrack(side); break;
    case 'krad': g = krad(side); break;
    case 'art': g = howitzer(side); break;
    case 'flak': g = flak88(side); break;
    case 'flieger': g = plane(side); break;
    case 'modern': g = modern(); break;
    case 'general-veteran': g = soldier(side, 'general', { veteran: true, abil: 'Veteran' }); break;
    default: if (key.startsWith('general:')) { const ab = key.slice(8); g = soldier(side, 'general', { abil: ab, veteran: ab === 'Veteran' }); break; }
      g = soldier(side, key);
  }
  g.userData.key = key; g.userData.side = side;
  return g;
}
export { brick, slope, insignia, COL };
