import * as THREE from 'three';

/* ============================================================
   جولة ثلاثية الأبعاد — الدور الأرضي (أرض 13.24 × 36.02 م)
   إحداثيات المخطط: x من اليسار، y من الخلف (الجار) إلى الأمام.
   في المشهد: X = x ، Z = y ، والارتفاع Y. المتر = وحدة واحدة.
   ============================================================ */

const H = 3.2;                       // ارتفاع السقف
const PI = Math.PI, S = 0, E = PI / 2, N = PI, Wd = -PI / 2;
const isTouch = matchMedia('(pointer:coarse)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
document.body.appendChild(renderer.domElement);
const canvas = renderer.domElement;
canvas.id = 'view';

const scene = new THREE.Scene();
const roof = new THREE.Group();      // يُخفى في العرض العلوي
const labels = new THREE.Group();    // أسماء الغرف في العرض العلوي
labels.visible = false;
scene.add(roof, labels);

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ---------------- الخامات (Textures) ---------------- */
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const TEX = {
  // ألواح خشب: 2م × 2م ، عشرة صفوف
  planks: canvasTex(512, 512, (g, w) => {
    const r = rng(7), rows = 10, rh = w / rows;
    for (let i = 0; i < rows; i++) {
      let x = -r() * w * 0.5;
      while (x < w) {
        const len = w * (0.45 + r() * 0.4), v = 205 + r() * 45 | 0;
        g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(x, i * rh, len, rh);
        g.strokeStyle = 'rgba(60,40,20,0.35)'; g.lineWidth = 1; g.strokeRect(x + .5, i * rh + .5, len, rh);
        for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(90,60,30,${0.03 + r() * 0.07})`; const yy = i * rh + r() * rh; g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + len * .3, yy + r() * 4 - 2, x + len * .6, yy + r() * 4 - 2, x + len, yy); g.stroke(); }
        x += len;
      }
    }
  }),
  grain: canvasTex(256, 256, (g, w) => {
    const r = rng(3); g.fillStyle = '#ececec'; g.fillRect(0, 0, w, w);
    for (let k = 0; k < 160; k++) { g.strokeStyle = `rgba(70,45,25,${0.03 + r() * 0.08})`; g.lineWidth = 0.6 + r() * 1.4; const y = r() * w; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 10 - 5, w * .7, y + r() * 10 - 5, w, y); g.stroke(); }
  }),
  marble: canvasTex(512, 512, (g, w) => {
    const r = rng(11); g.fillStyle = '#f6f4f1'; g.fillRect(0, 0, w, w);
    for (let k = 0; k < 26; k++) {
      g.strokeStyle = `rgba(120,110,100,${0.05 + r() * 0.16})`; g.lineWidth = 0.5 + r() * 2.6;
      let x = r() * w, y = r() * w; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 5; s++) { x += (r() - .3) * 150; y += (r() - .5) * 120; g.lineTo(x, y); }
      g.stroke();
    }
    g.strokeStyle = 'rgba(90,85,80,0.35)'; g.lineWidth = 1;
    g.strokeRect(.5, .5, w / 2, w / 2); g.strokeRect(w / 2 + .5, .5, w / 2, w / 2); g.strokeRect(.5, w / 2 + .5, w / 2, w / 2); g.strokeRect(w / 2 + .5, w / 2 + .5, w / 2, w / 2);
  }),
  tile: canvasTex(512, 512, (g, w) => {
    const r = rng(5);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const v = 232 + r() * 16 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * w / 2, j * w / 2, w / 2, w / 2);
    }
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.03})`; g.fillRect(r() * w, r() * w, 2 + r() * 5, 2 + r() * 5); }
    g.strokeStyle = 'rgba(70,70,70,0.6)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 1); g.lineTo(w, 1); g.moveTo(0, w / 2); g.lineTo(w, w / 2); g.moveTo(1, 0); g.lineTo(1, w); g.moveTo(w / 2, 0); g.lineTo(w / 2, w); g.stroke();
  }),
  fabric: canvasTex(128, 128, (g, w) => {
    const r = rng(9); g.fillStyle = '#f0f0f0'; g.fillRect(0, 0, w, w);
    for (let y = 0; y < w; y += 2) for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(x, y, 2, 2); }
  }),
  paver: canvasTex(256, 256, (g, w) => {
    const r = rng(21);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const v = 170 + r() * 30 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(j * w / 2 + (i % 2 ? w / 4 : 0) - w / 2, i * w / 4, w / 2 - 2, w / 4 - 2); g.fillRect(j * w / 2 + (i % 2 ? w / 4 : 0) + w / 2, i * w / 4, w / 2 - 2, w / 4 - 2); g.fillRect(j * w / 2 + (i % 2 ? w / 4 : 0), i * w / 4, w / 2 - 2, w / 4 - 2); }
  }),
  grass: canvasTex(256, 256, (g, w) => {
    const r = rng(33); g.fillStyle = '#5f8a3c'; g.fillRect(0, 0, w, w);
    for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(${40 + r() * 70 | 0},${100 + r() * 70 | 0},${30 + r() * 40 | 0},0.5)`; g.fillRect(r() * w, r() * w, 1.5, 3); }
  }),
};
TEX.fabric.repeat.set(3, 3);

/* ---------------- المواد ---------------- */
const M = {};
const mk = (n, p) => (M[n] = new THREE.MeshStandardMaterial(p));
// تتغير مع النمط
mk('wall', { roughness: 0.92 }); mk('accentWall', { roughness: 0.9 }); mk('ceiling', { roughness: 0.95 });
mk('floor', { map: TEX.tile, roughness: 0.4 }); mk('floorWet', { map: TEX.tile, roughness: 0.3 });
mk('wood', { map: TEX.grain, roughness: 0.55 }); mk('woodDark', { map: TEX.grain, roughness: 0.5 });
mk('fabric', { map: TEX.fabric, roughness: 0.95 }); mk('fabricAlt', { map: TEX.fabric, roughness: 0.95 }); mk('majlis', { map: TEX.fabric, roughness: 0.9 });
mk('cushion', { map: TEX.fabric, roughness: 0.9 }); mk('cushion2', { map: TEX.fabric, roughness: 0.9 }); mk('throw', { map: TEX.fabric, roughness: 1 });
mk('stone', { map: TEX.marble, roughness: 0.2 }); mk('cabinet', { roughness: 0.5 }); mk('cabinetUp', { roughness: 0.5 });
mk('metal', { roughness: 0.3, metalness: 0.9 }); mk('curtain', { map: TEX.fabric, roughness: 1 }); mk('linen', { map: TEX.fabric, roughness: 1 });
mk('pot', { roughness: 0.7 }); mk('door', { map: TEX.grain, roughness: 0.5 }); mk('frame', { roughness: 0.4, metalness: 0.3 });
mk('lampShade', { roughness: 0.8, emissive: 0xffe2b0, emissiveIntensity: 1.6 });
mk('book0', { roughness: 0.8 }); mk('book1', { roughness: 0.8 }); mk('book2', { roughness: 0.8 }); mk('book3', { roughness: 0.8 });
// ثابتة
mk('white', { color: 0xf6f6f4, roughness: 0.5 }); mk('ceramic', { color: 0xfbfbfa, roughness: 0.12 });
mk('black', { color: 0x151517, roughness: 0.35 }); mk('chrome', { color: 0xd4d7da, roughness: 0.18, metalness: 1 });
mk('glass', { color: 0xbfdcea, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false });
mk('glassDark', { color: 0x1c2630, roughness: 0.08, metalness: 0.6 });
mk('mirror', { color: 0xdfe8ee, roughness: 0.03, metalness: 1 });
mk('winFrame', { color: 0x2b2d30, roughness: 0.4, metalness: 0.6 });
mk('plant', { color: 0x3f7a3a, roughness: 0.8 }); mk('plantDark', { color: 0x2a5a2e, roughness: 0.8 }); mk('olive', { color: 0x7d8f5a, roughness: 0.9 });
mk('soil', { color: 0x3b2c20, roughness: 1 }); mk('trunk', { color: 0x6b513a, roughness: 1 });
mk('paver', { color: 0xd9d2c4, map: TEX.paver, roughness: 0.9 }); mk('grass', { map: TEX.grass, roughness: 1 });
mk('gravel', { color: 0xb9b2a4, roughness: 1 }); mk('asphalt', { color: 0x4a4b4d, roughness: 0.95 }); mk('sand', { color: 0xcdbb9a, roughness: 1 });
mk('fence', { color: 0xe6dfd2, roughness: 0.95 }); mk('gate', { color: 0x33373c, roughness: 0.45, metalness: 0.7 });
mk('carPaint', { color: 0xe9eaec, roughness: 0.22, metalness: 0.6 }); mk('tire', { color: 0x161616, roughness: 0.9 });
mk('water', { color: 0x6fb7c9, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.8 });
mk('fruitA', { color: 0xd9822b, roughness: 0.6 }); mk('fruitB', { color: 0x9fb53a, roughness: 0.6 }); mk('fruitC', { color: 0xb3262b, roughness: 0.5 });
mk('skyGlass', { color: 0xd8ecf5, roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });

/* ---------------- الأنماط الثلاثة ---------------- */
const STYLES = {
  modern: {
    label: 'عصري', floorTex: 'tile', floorRough: 0.32, stoneRough: 0.18, light: 0xfff1dc, lightK: 1,
    c: { wall: '#f0efec', accentWall: '#3a3f47', ceiling: '#fbfbfa', floor: '#c9c9c5', floorWet: '#b9bcc0', wood: '#7a5539', woodDark: '#2b2725', fabric: '#868a90', fabricAlt: '#30343a', majlis: '#6f747b', cushion: '#c9a12c', cushion2: '#ebe8e1', throw: '#45566b', stone: '#f5f4f1', cabinet: '#2e3237', cabinetUp: '#ecebe7', metal: '#1d1d1f', curtain: '#d6d6d2', linen: '#f4f3ef', pot: '#2a2a2b', door: '#4a4038', frame: '#1b1b1c', lampShade: '#fff4e2', book0: '#1d1d1f', book1: '#c9a12c', book2: '#e6e3dc', book3: '#45566b' },
    art: ['#f0eee9', '#1d1d1f', '#c9a12c', '#45566b', '#9a9da1'], rug: ['#d8d6d1', '#3a3f47', '#c9a12c', '#f4f3ef'],
  },
  scandi: {
    label: 'إسكندنافي', floorTex: 'planks', floorRough: 0.6, stoneRough: 0.45, light: 0xfff6ea, lightK: 1.05,
    c: { wall: '#faf8f3', accentWall: '#dfe6df', ceiling: '#ffffff', floor: '#dcbf93', floorWet: '#e4e6e3', wood: '#d9bc90', woodDark: '#b08d62', fabric: '#e4ded2', fabricAlt: '#b9c4bd', majlis: '#d9d2c3', cushion: '#8ea6b2', cushion2: '#d9b3a2', throw: '#b9c4bd', stone: '#e9e9e6', cabinet: '#f4f3ef', cabinetUp: '#d9bc90', metal: '#b9a27a', curtain: '#ffffff', linen: '#fbfaf6', pot: '#e9e3d8', door: '#e9dcc4', frame: '#c9aa7c', lampShade: '#fff8ea', book0: '#8ea6b2', book1: '#d9b3a2', book2: '#f1ede4', book3: '#7f8f78' },
    art: ['#f4efe6', '#8ea6b2', '#d9b3a2', '#7f8f78', '#3d4347'], rug: ['#efe9dd', '#8ea6b2', '#3d4347', '#d9b3a2'],
  },
  luxe: {
    label: 'فاخر دافئ', floorTex: 'marble', floorRough: 0.12, stoneRough: 0.1, light: 0xffdfb0, lightK: 1.15,
    c: { wall: '#efe5d6', accentWall: '#5d4636', ceiling: '#f8f1e6', floor: '#eadcc6', floorWet: '#d8c6ab', wood: '#5a3520', woodDark: '#2e1a10', fabric: '#b58a55', fabricAlt: '#3f2a20', majlis: '#7a2f2a', cushion: '#c9a24a', cushion2: '#f1e6d2', throw: '#6b1f24', stone: '#3a332e', cabinet: '#2a3a33', cabinetUp: '#3b2619', metal: '#c8a24c', curtain: '#cdb892', linen: '#f6eede', pot: '#c8a24c', door: '#4a2c1b', frame: '#c8a24c', lampShade: '#ffe6ba', book0: '#6b1f24', book1: '#c8a24c', book2: '#2a3a33', book3: '#efe5d6' },
    art: ['#20302a', '#c8a24c', '#efe5d6', '#6b1f24', '#8a6a3a'], rug: ['#6b1f24', '#c8a24c', '#efe5d6', '#20302a'],
  },
};
let style = 'modern';

/* ---------------- السجاد واللوحات (ترسم حسب النمط) ---------------- */
const rugs = [], arts = [];
function drawRug(g, w, h, st, seed) {
  const r = rng(seed), p = STYLES[st].rug;
  g.fillStyle = p[0]; g.fillRect(0, 0, w, h);
  if (st === 'modern') {
    g.fillStyle = p[1]; g.fillRect(w * (0.06 + r() * 0.1), h * 0.12, w * 0.46, h * 0.52);
    g.fillStyle = p[3]; g.fillRect(w * 0.42, h * 0.38, w * 0.5, h * 0.5);
    g.fillStyle = p[2]; g.fillRect(w * 0.42, h * 0.38, w * 0.1, h * 0.26);
    g.strokeStyle = p[1]; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.1, h * 0.82); g.lineTo(w * 0.9, h * 0.82); g.moveTo(w * 0.72, h * 0.08); g.lineTo(w * 0.72, h * 0.92); g.stroke();
  } else if (st === 'scandi') {
    g.strokeStyle = p[2]; g.lineWidth = 2; const s = w / 7;
    for (let x = -h; x < w + h; x += s) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = p[0]; g.fillRect(0, 0, w * 0.07, h); g.fillRect(w * 0.93, 0, w * 0.07, h);
    g.fillStyle = p[1]; g.fillRect(w * 0.025, 0, w * 0.015, h); g.fillRect(w * 0.96, 0, w * 0.015, h);
    g.fillStyle = p[3]; g.fillRect(w * 0.05, 0, w * 0.008, h); g.fillRect(w * 0.942, 0, w * 0.008, h);
  } else {
    const b = Math.min(w, h) * 0.07;
    g.strokeStyle = p[1]; g.lineWidth = b * 0.35; g.strokeRect(b * 0.6, b * 0.6, w - b * 1.2, h - b * 1.2);
    g.fillStyle = p[3]; g.fillRect(b * 1.3, b * 1.3, w - b * 2.6, h - b * 2.6);
    g.strokeStyle = p[2]; g.lineWidth = 2; g.strokeRect(b * 1.7, b * 1.7, w - b * 3.4, h - b * 3.4);
    g.save(); g.translate(w / 2, h / 2);
    for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? p[0] : p[1]; const s = 1 - k * 0.24; g.beginPath(); g.moveTo(0, -h * 0.3 * s); g.lineTo(w * 0.22 * s, 0); g.lineTo(0, h * 0.3 * s); g.lineTo(-w * 0.22 * s, 0); g.closePath(); g.fill(); }
    g.restore();
    g.fillStyle = p[1]; for (let i = 0; i < 4; i++) { const cx = i % 2 ? w - b * 2.6 : b * 2.6, cy = i < 2 ? b * 2.6 : h - b * 2.6; g.beginPath(); g.arc(cx, cy, b * 0.6, 0, 7); g.fill(); }
  }
  for (let k = 0; k < 2500; k++) { g.fillStyle = `rgba(${r() > .5 ? 255 : 0},${r() > .5 ? 255 : 0},${r() > .5 ? 255 : 0},0.035)`; g.fillRect(r() * w, r() * h, 2, 2); }
}
function drawArt(g, w, h, st, seed) {
  const r = rng(seed), p = STYLES[st].art, pick = () => p[1 + (r() * 4 | 0)];
  g.fillStyle = p[0]; g.fillRect(0, 0, w, h);
  if (st === 'modern') {
    for (let k = 0; k < 4; k++) { g.fillStyle = pick(); const bw = w * (0.2 + r() * 0.4), bh = h * (0.15 + r() * 0.4); g.fillRect(r() * (w - bw), r() * (h - bh), bw, bh); }
    g.fillStyle = p[2]; g.beginPath(); g.arc(w * (0.3 + r() * 0.4), h * (0.3 + r() * 0.4), Math.min(w, h) * 0.16, 0, 7); g.fill();
    g.strokeStyle = p[1]; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.1, h * r()); g.lineTo(w * 0.9, h * r()); g.stroke();
  } else if (st === 'scandi') {
    for (let k = 0; k < 3; k++) { g.fillStyle = p[1 + k]; const cx = w * (0.25 + k * 0.25), rad = w * (0.26 - k * 0.04); g.beginPath(); g.arc(cx, h * 0.92, rad, PI, 0); g.fill(); }
    g.fillStyle = p[2]; g.beginPath(); g.arc(w * (0.3 + r() * 0.4), h * 0.28, w * 0.1, 0, 7); g.fill();
    g.strokeStyle = p[4]; g.lineWidth = 2; g.beginPath(); const sx = w * (0.2 + r() * 0.6); g.moveTo(sx, h * 0.9); g.quadraticCurveTo(sx + 12, h * 0.6, sx - 6, h * 0.4); g.stroke();
    for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(sx + (k % 2 ? 12 : -10), h * (0.82 - k * 0.09), 11, 5, k % 2 ? -0.6 : 0.6, 0, 7); g.stroke(); }
  } else {
    for (let k = 0; k < 6; k++) {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, p[1]); gr.addColorStop(0.5, p[4]); gr.addColorStop(1, p[2]);
      g.strokeStyle = gr; g.globalAlpha = 0.35 + r() * 0.5; g.lineWidth = 3 + r() * 16; g.beginPath(); g.moveTo(-10, h * r()); g.bezierCurveTo(w * 0.3, h * r(), w * 0.6, h * r(), w + 10, h * r()); g.stroke();
    }
    g.globalAlpha = 1; g.fillStyle = p[3]; g.beginPath(); g.arc(w * (0.25 + r() * 0.5), h * (0.25 + r() * 0.5), Math.min(w, h) * 0.09, 0, 7); g.fill();
    g.fillStyle = p[1]; for (let k = 0; k < 90; k++) g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
  }
}
function dynTex(list, w, h, seed, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  list.push({ c, t, seed, draw }); return t;
}

/* ---------------- أدوات البناء ---------------- */
function B(p, w, h, d, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof mat === 'string' ? M[mat] : mat);
  m.position.set(x, y + h / 2, z);
  if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; p.add(m); return m;
}
function C(p, rt, rb, h, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 20), typeof mat === 'string' ? M[mat] : mat);
  m.position.set(x, y + h / 2, z);
  if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.ry) m.rotation.y = o.ry;
  m.castShadow = o.cast !== false; m.receiveShadow = true; p.add(m); return m;
}
function Sp(p, r, mat, x, y, z, o = {}) {
  const m = new THREE.Mesh(o.ico ? new THREE.IcosahedronGeometry(r, 1) : new THREE.SphereGeometry(r, 14, 10), M[mat]);
  m.position.set(x, y, z); if (o.s) m.scale.set(...o.s); if (o.rot) m.rotation.set(...o.rot);
  m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
}
function grp(x, z, r = 0, parent = scene) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; parent.add(g); return g; }

const cols = [];
const solid = (x0, z0, x1, z1) => cols.push([x0, z0, x1, z1]);

function floorRect(x0, z0, x1, z1, mat, y = 0.02, scale = 2) {
  const w = x1 - x0, d = z1 - z0, geo = new THREE.PlaneGeometry(w, d), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * w) / scale, (z0 + (1 - uv.getY(i)) * d) / scale);
  const m = new THREE.Mesh(geo, M[mat]); m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.receiveShadow = true; scene.add(m); return m;
}

function doorLeaf(hz, op, tc, th) {
  const w = op.b - op.a, atA = op.hinge !== 'b', sw = op.sw || 1, dir = atA ? 1 : -1, ha = atA ? op.a : op.b;
  const pv = new THREE.Group(); hz ? pv.position.set(ha, 0, tc) : pv.position.set(tc, 0, ha);
  const lw = w - 0.06;
  if (hz) { B(pv, lw, 2.1, 0.045, 'door', dir * w / 2, 0.02, 0); B(pv, 0.03, 0.03, 0.16, 'metal', dir * (w - 0.12), 1.0, 0); }
  else { B(pv, 0.045, 2.1, lw, 'door', 0, 0.02, dir * w / 2); B(pv, 0.16, 0.03, 0.03, 'metal', 0, 1.0, dir * (w - 0.12)); }
  pv.rotation.y = (hz ? -1 : 1) * sw * dir * 1.72; scene.add(pv);
  for (const e of [op.a + 0.02, op.b - 0.02]) hz ? B(scene, 0.05, 2.15, th + 0.04, 'door', e, 0, tc) : B(scene, th + 0.04, 2.15, 0.05, 'door', tc, 0, e);
  hz ? B(scene, w, 0.05, th + 0.04, 'door', (op.a + op.b) / 2, 2.13, tc) : B(scene, th + 0.04, 0.05, w, 'door', tc, 2.13, (op.a + op.b) / 2);
}

function wall(x0, z0, x1, z1, ops = [], o = {}) {
  const h = o.h || H, mat = o.mat || 'wall', par = o.parent || scene;
  const hz = (x1 - x0) >= (z1 - z0);
  const a0 = hz ? x0 : z0, a1 = hz ? x1 : z1, t0 = hz ? z0 : x0, t1 = hz ? z1 : x1, tc = (t0 + t1) / 2, th = t1 - t0;
  const box = (a, b, y0, y1, m, thick = th, off = 0, extra = {}) => { const w = b - a, c = (a + b) / 2; return hz ? B(par, w, y1 - y0, thick, m, c, y0, tc + off, extra) : B(par, thick, y1 - y0, w, m, tc + off, y0, c, extra); };
  const piece = (a, b, y0, y1, col) => { if (b - a < 1e-3 || y1 - y0 < 1e-3) return; box(a, b, y0, y1, mat); if (col) hz ? solid(a, t0, b, t1) : solid(t0, a, t1, b); };
  let cur = a0;
  for (const op of [...ops].sort((p, q) => p.a - q.a)) {
    piece(cur, op.a, 0, h, true);
    if (op.t === 'open') piece(op.a, op.b, op.hd || 2.45, h, false);
    else if (op.t === 'door') { piece(op.a, op.b, 2.18, h, false); doorLeaf(hz, op, tc, th); }
    else if (op.t === 'slide') {
      piece(op.a, op.b, 2.45, h, false);
      const mid = (op.a + op.b) / 2;
      box(op.a, mid, 0.05, 2.4, 'glass', 0.02, -0.03, { cast: false, recv: false }); box(op.a + 0.06, mid + 0.06, 0.05, 2.4, 'glass', 0.02, 0.03, { cast: false, recv: false });
      box(op.a, op.b, 0, 0.05, 'winFrame', 0.14); box(op.a, op.b, 2.4, 2.45, 'winFrame', 0.14);
      for (const e of [op.a, mid, op.b - 0.05]) box(e, e + 0.05, 0.05, 2.4, 'winFrame', 0.1);
      hz ? solid(op.a, t0, mid, t1) : solid(t0, op.a, t1, mid);
    } else {
      const s = op.s ?? 0.9, hd = op.hd ?? 2.3;
      piece(op.a, op.b, 0, s, false); piece(op.a, op.b, hd, h, false);
      hz ? solid(op.a, t0, op.b, t1) : solid(t0, op.a, t1, op.b);
      box(op.a, op.b, s, hd, 'glass', 0.02, 0, { cast: false, recv: false });
      box(op.a, op.b, s, s + 0.05, 'winFrame', 0.09); box(op.a, op.b, hd - 0.05, hd, 'winFrame', 0.09);
      const n = Math.max(1, Math.round((op.b - op.a) / 1.1));
      for (let i = 0; i <= n; i++) { const e = op.a + (op.b - op.a - 0.05) * i / n; box(e, e + 0.05, s, hd, 'winFrame', 0.09); }
      box(op.a - 0.03, op.b + 0.03, s - 0.03, s, 'white', th + 0.08);
      if (op.cur) {
        const off = op.cur * (th / 2 + 0.1), top = Math.min(hd + 0.25, h - 0.1);
        box(op.a - 0.3, op.a + 0.22, 0.04, top, 'curtain', 0.09, off, { cast: false }); box(op.b - 0.22, op.b + 0.3, 0.04, top, 'curtain', 0.09, off, { cast: false });
        box(op.a - 0.4, op.b + 0.4, top, top + 0.03, 'metal', 0.03, off);
      }
    }
    cur = op.b;
  }
  piece(cur, a1, 0, h, true);
}

/* ============================================================
   الأرضيات
   ============================================================ */
const PW = 13.24, PD = 36.02;
// خارج الأرض
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), M.sand); g.rotation.x = -PI / 2; g.position.set(6, -0.03, 18); g.receiveShadow = true; scene.add(g); }
floorRect(-12, PD, 40, PD + 25, 'asphalt', -0.02);                // الشارع الأمامي
floorRect(0, 0, PW, PD, 'paver', 0, 1.2);                          // بلاط الفناء
// داخل المبنى
floorRect(0.2, 2.0, 11.74, 11.9, 'floor'); floorRect(3.99, 11.9, 11.74, 28.3, 'floor'); floorRect(2.0, 20.7, 3.99, 27.3, 'floor');
floorRect(3.99, 0.2, 13.04, 2.0, 'floor'); floorRect(7.34, 29.8, 11.74, 35.82, 'floor');
// مناطق رطبة
const wet = (a, b, c, d) => floorRect(a, b, c, d, 'floorWet', 0.026, 1);
wet(6.29, 2.2, 11.54, 7.7); wet(4.19, 0.2, 6.09, 2.0); wet(11.84, 0.2, 13.04, 2.0); wet(9.44, 7.9, 11.54, 9.5); wet(9.34, 20.9, 11.54, 22.9); wet(9.74, 30.0, 11.54, 31.8);
// حدائق
floorRect(0.2, 0.2, 3.99, 2.0, 'gravel', 0.01);                    // منور خلفي
floorRect(0.2, 16.4, 1.5, 20.7, 'grass', 0.012, 1); floorRect(2.6, 11.9, 3.99, 13.9, 'grass', 0.012, 1);
floorRect(5.4, 29.2, 7.2, 35.6, 'grass', 0.012, 1); floorRect(0.2, 20.9, 1.9, 29.6, 'grass', 0.012, 1);
floorRect(11.74, 2.2, 13.04, 29.8, 'gravel', 0.01);

/* ============================================================
   الجدران (حسب أبعاد المخطط)
   ============================================================ */
const FN = { h: 2.4, mat: 'fence' };
wall(0, 0, 13.24, 0.2);                                            // السور الخلفي
wall(0, 0.2, 0.2, 20.9);                                           // الجدار الأيسر (على حد الجار)
wall(0, 20.9, 0.2, 36.02, [], FN);
wall(13.04, 0.2, 13.24, 2.2);
wall(13.04, 2.2, 13.24, 36.02, [], FN);
wall(0.2, 35.82, 0.5, 36.02, [], FN); wall(3.5, 35.82, 3.9, 36.02, [], FN); wall(5.1, 35.82, 7.34, 36.02, [], FN); wall(11.74, 35.82, 13.04, 36.02, [], FN);
B(scene, 3.0, 2.1, 0.06, 'gate', 2.0, 0.05, 35.92); B(scene, 1.2, 2.1, 0.06, 'gate', 4.5, 0.05, 35.92);
for (let i = 0; i < 12; i++) B(scene, 0.02, 2.1, 0.08, 'black', 0.62 + i * 0.25, 0.05, 35.92);
solid(0.5, 35.82, 3.5, 36.02); solid(3.9, 35.82, 5.1, 36.02);

// الشريط الخلفي: منور · غسيل · موزع خدمة · غرفة العاملة · حمام
wall(0.2, 2.0, 13.04, 2.2, [{ a: 0.9, b: 3.3, t: 'win', s: 0.9, hd: 2.4, cur: 1 }, { a: 6.5, b: 7.5, t: 'open', hd: 2.3 }]);
wall(3.99, 0.2, 4.19, 2.0);
wall(6.09, 0.2, 6.29, 2.0, [{ a: 0.75, b: 1.55, t: 'door', sw: -1 }]);
wall(9.04, 0.2, 9.24, 2.0, [{ a: 1.05, b: 1.85, t: 'door', sw: 1, hinge: 'b' }]);
wall(11.64, 0.2, 11.84, 2.0, [{ a: 1.15, b: 1.85, t: 'door', sw: 1, hinge: 'b' }]);
// المعيشة / المطبخ / الدرج
wall(6.09, 2.2, 6.29, 13.7, [{ a: 8.0, b: 9.4, t: 'open' }]);
wall(6.29, 7.7, 11.54, 7.9, [{ a: 6.45, b: 7.35, t: 'door', sw: -1, hinge: 'a' }]);
wall(11.54, 2.2, 11.74, 28.3, [
  { a: 4.35, b: 5.55, t: 'win', s: 1.05, hd: 2.2 },                // W6 المطبخ
  { a: 8.4, b: 9.0, t: 'win', s: 1.6, hd: 2.2 },                   // W7 حمام
  { a: 10.2, b: 11.2, t: 'win', s: 1.0, hd: 2.3 },                 // W8 الدرج
  { a: 12.3, b: 13.2, t: 'door', sw: -1, hinge: 'b' },             // D3 مدخل جانبي
  { a: 21.6, b: 22.2, t: 'win', s: 1.6, hd: 2.2 },                 // W7 حمام الضيوف
]);
wall(9.24, 7.9, 9.44, 9.5, [{ a: 8.15, b: 8.85, t: 'door', sw: 1, hinge: 'a' }]);
wall(6.29, 9.5, 11.54, 9.7);
wall(6.29, 13.5, 11.54, 13.7);
wall(0.2, 11.7, 4.19, 11.9, [{ a: 0.9, b: 3.3, t: 'win', s: 0.45, hd: 2.5, cur: -1 }]);          // W4
wall(3.99, 11.9, 4.19, 20.7, [{ a: 14.3, b: 16.1, t: 'slide' }, { a: 17.45, b: 19.95, t: 'win', s: 0.6, hd: 2.4, cur: 1 }]); // D2 + W3
wall(4.19, 16.5, 11.54, 16.7, [{ a: 4.19, b: 5.69, t: 'open', hd: 2.5 }]);
wall(0.2, 20.7, 11.54, 20.9, [{ a: 4.19, b: 5.69, t: 'open', hd: 2.5 }]);
// المدخل والمجلس
wall(2.0, 20.9, 2.2, 27.3, [{ a: 21.4, b: 22.4, t: 'win', s: 0.9, hd: 2.3 }, { a: 24.6, b: 25.6, t: 'win', s: 0.9, hd: 2.3 }]); // W2
wall(2.2, 27.1, 3.99, 27.3, [{ a: 2.6, b: 3.8, t: 'door', sw: -1, hinge: 'a' }]);                 // D1
wall(3.99, 22.9, 4.19, 28.3, [{ a: 24.4, b: 26.8, t: 'open', hd: 2.5 }]);
wall(4.19, 22.9, 11.54, 23.1);
wall(9.14, 20.9, 9.34, 22.9, [{ a: 21.9, b: 22.6, t: 'door', sw: 1, hinge: 'b' }]);
wall(4.19, 28.1, 11.54, 28.3, [{ a: 6.37, b: 9.37, t: 'win', s: 0.8, hd: 2.6, cur: -1 }]);        // W1
// الملحق الخارجي
wall(7.34, 29.8, 11.74, 30.0);
wall(7.34, 30.0, 7.54, 35.82, [{ a: 30.3, b: 31.5, t: 'open', hd: 2.3 }, { a: 33.2, b: 35.0, t: 'win', s: 0.9, hd: 2.3, cur: 1 }]);
wall(7.54, 31.8, 11.54, 32.0, [{ a: 7.7, b: 8.6, t: 'door', sw: 1, hinge: 'a' }]);
wall(9.54, 30.0, 9.74, 31.8, [{ a: 30.7, b: 31.4, t: 'door', sw: 1, hinge: 'b' }]);
wall(11.54, 30.0, 11.74, 35.82, [{ a: 30.6, b: 31.2, t: 'win', s: 1.6, hd: 2.2 }]);
wall(7.34, 35.82, 11.74, 36.02);

/* ---------------- الأسقف ---------------- */
const ceil = (x0, z0, x1, z1) => B(roof, x1 - x0, 0.25, z1 - z0, 'ceiling', (x0 + x1) / 2, H, (z0 + z1) / 2);
ceil(3.99, 0, 13.24, 2.0); ceil(0, 2.0, 11.74, 7.9); ceil(0, 7.9, 2.15, 11.9); ceil(2.15, 11.7, 4.64, 11.9);
ceil(4.64, 7.9, 11.74, 9.7); ceil(4.64, 9.7, 6.29, 11.9); ceil(10.3, 9.7, 11.74, 11.8); ceil(6.29, 11.8, 11.74, 11.9);
ceil(3.99, 11.9, 11.74, 13.7); ceil(3.99, 13.7, 7.6, 16.5); ceil(3.99, 16.5, 11.74, 28.3); ceil(2.0, 20.7, 3.99, 27.3); ceil(7.34, 29.8, 11.74, 36.02);
function lantern(x0, z0, x1, z1, hh, glass) {
  const t = 0.15;
  B(roof, x1 - x0, hh, t, 'wall', (x0 + x1) / 2, H, z0 + t / 2); B(roof, x1 - x0, hh, t, 'wall', (x0 + x1) / 2, H, z1 - t / 2);
  B(roof, t, hh, z1 - z0 - 2 * t, 'wall', x0 + t / 2, H, (z0 + z1) / 2); B(roof, t, hh, z1 - z0 - 2 * t, 'wall', x1 - t / 2, H, (z0 + z1) / 2);
  if (glass) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), M.skyGlass); m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, H + hh, (z0 + z1) / 2); roof.add(m);
    for (let i = 1; i < 3; i++) B(roof, 0.05, 0.06, z1 - z0, 'winFrame', x0 + (x1 - x0) * i / 3, H + hh - 0.03, (z0 + z1) / 2, { cast: false });
    B(roof, x1 - x0, 0.06, 0.05, 'winFrame', (x0 + x1) / 2, H + hh - 0.03, (z0 + z1) / 2, { cast: false });
  } else B(roof, x1 - x0, 0.2, z1 - z0, 'ceiling', (x0 + x1) / 2, H + hh, (z0 + z1) / 2);
}
lantern(2.15, 7.9, 4.64, 11.7, 0.9, true);        // فراغ مزدوج الارتفاع (منور سماوي) فوق المعيشة
lantern(6.29, 9.7, 10.3, 11.8, 3.0, false);       // بيت الدرج
lantern(7.6, 13.7, 11.74, 16.5, 3.0, false);

/* ---------------- الأدراج والمصعد ---------------- */
function flight(xs, dir, z0, z1, n, y0) {
  for (let i = 0; i < n; i++) {
    const x = xs + dir * (i + 0.5) * 0.28, top = y0 + (i + 1) * 0.16;
    B(scene, 0.28, top, z1 - z0, 'wall', x, 0, (z0 + z1) / 2); B(scene, 0.31, 0.035, z1 - z0, 'wood', x - dir * 0.015, top, (z0 + z1) / 2);
  }
}
// درج الصالة (شكل U)
flight(7.6, 1, 15.15, 16.5, 10, 0); B(scene, 1.14, 1.6, 2.8, 'wall', 10.97, 0, 15.1); B(scene, 1.14, 0.035, 2.8, 'wood', 10.97, 1.6, 15.1);
flight(10.4, -1, 13.7, 15.1, 10, 1.6); solid(7.6, 13.7, 11.54, 16.5);
B(scene, 2.8, 0.9, 0.04, 'glass', 9.0, 0.2, 15.12, { cast: false, recv: false, rz: 0 });
// درج الشقق + مصعد
flight(10.3, -1, 9.7, 10.72, 10, 0); B(scene, 1.21, 1.6, 2.1, 'wall', 6.895, 0, 10.75); B(scene, 1.21, 0.035, 2.1, 'wood', 6.895, 1.6, 10.75);
flight(7.5, 1, 10.78, 11.8, 10, 1.6); solid(6.29, 9.7, 10.3, 11.8);
B(scene, 1.7, H, 1.7, 'wall', 7.14, 0, 12.65); solid(6.29, 11.8, 7.99, 13.5);
B(scene, 0.02, 2.1, 0.9, 'chrome', 8.0, 0, 12.65); B(scene, 0.02, 2.2, 1.0, 'winFrame', 7.995, 0, 12.65); B(scene, 0.02, 0.14, 0.07, 'black', 8.0, 1.1, 13.25);

/* ============================================================
   قطع الأثاث
   ============================================================ */
function rug(x0, z0, x1, z1, seed) {
  const w = x1 - x0, d = z1 - z0, px = 512, py = Math.max(64, Math.round(512 * d / w));
  const t = dynTex(rugs, px, py, seed, drawRug);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, 0.032, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m);
  B(scene, w, 0.012, d, 'linen', (x0 + x1) / 2, 0.019, (z0 + z1) / 2, { cast: false });
}
function painting(x, z, r, w, h, seed, cy = 1.6) {
  const g = grp(x, z, r); B(g, w + 0.07, h + 0.07, 0.035, 'frame', 0, cy - h / 2 - 0.035, 0.018, { cast: false });
  const t = dynTex(arts, 256, Math.round(256 * h / w), seed, drawArt);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })); m.position.set(0, cy, 0.037); g.add(m);
}
function sofa(g, w, o = {}) {
  const d = o.d || 0.95, mat = o.mat || 'fabric', n = Math.max(1, Math.round((w - 0.36) / 0.8)), sw = (w - 0.4) / n;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.05, 0.1, 0.05, 'woodDark', sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08));
  B(g, w, 0.2, d, mat, 0, 0.1, 0); B(g, w, 0.52, 0.2, mat, 0, 0.3, -d / 2 + 0.1);
  if (o.arms !== false) for (const s of [-1, 1]) B(g, 0.18, 0.36, d, mat, s * (w / 2 - 0.09), 0.3, 0);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.2 + sw * (i + 0.5);
    B(g, sw - 0.02, 0.15, d - 0.24, mat, x, 0.3, 0.1); B(g, sw - 0.04, 0.4, 0.15, mat, x, 0.45, -d / 2 + 0.3, { rx: -0.16 });
  }
  const cs = o.cushions ?? 2;
  for (let i = 0; i < cs; i++) { const x = (i % 2 ? 1 : -1) * (w / 2 - 0.42 - (i > 1 ? 0.5 : 0)); B(g, 0.4, 0.4, 0.12, i % 2 ? 'cushion2' : 'cushion', x, 0.46, -d / 2 + 0.44, { rx: -0.28, ry: (i % 2 ? -1 : 1) * 0.2 }); }
}
function majlisRun(g, w, o = {}) {       // جلسة عربية منخفضة متصلة — الظهر عند -z
  const d = 0.8, n = Math.max(1, Math.round(w / 0.9)), sw = w / n;
  B(g, w, 0.16, d, 'woodDark', 0, 0, 0); B(g, w, 0.2, d - 0.04, 'majlis', 0, 0.16, 0.02);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + sw * (i + 0.5);
    B(g, sw - 0.03, 0.42, 0.18, 'majlis', x, 0.36, -d / 2 + 0.12, { rx: -0.1 });
    if (i % 2 === 0) B(g, 0.38, 0.38, 0.1, i % 4 ? 'cushion2' : 'cushion', x, 0.42, -d / 2 + 0.32, { rx: -0.25 });
    if (i > 0) C(g, 0.11, 0.11, d - 0.25, 'cushion', x - sw / 2, 0.36, 0.1, { rx: PI / 2 });
  }
}
function chair(g, mat = 'fabric') {
  B(g, 0.46, 0.07, 0.46, mat, 0, 0.42, 0); B(g, 0.46, 0.46, 0.06, mat, 0, 0.5, -0.21, { rx: -0.1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.035, 0.42, 0.035, 'woodDark', sx * 0.19, 0, sz * 0.19);
}
function stool(g) { C(g, 0.18, 0.18, 0.06, 'fabricAlt', 0, 0.66, 0); C(g, 0.015, 0.015, 0.66, 'metal', 0, 0, 0); C(g, 0.17, 0.19, 0.02, 'metal', 0, 0, 0); C(g, 0.14, 0.14, 0.012, 'metal', 0, 0.25, 0, { seg: 16 }); }
function table(g, w, d, h, top, leg, th = 0.05) {
  B(g, w, th, d, top, 0, h - th, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.06, h - th, 0.06, leg, sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1));
}
function roundTable(g, r, h, top = 'stone') { C(g, r, r, 0.04, top, 0, h - 0.04, 0, { seg: 32 }); C(g, 0.03, 0.03, h - 0.06, 'metal', 0, 0.02, 0); C(g, r * 0.6, r * 0.6, 0.02, 'metal', 0, 0, 0, { seg: 32 }); }
function plant(x, z, type = 'bush', sc = 1, seed = 1, par = scene) {
  const g = grp(x, z, 0, par), r = rng(seed * 97 + 5);
  C(g, 0.2 * sc, 0.15 * sc, 0.36 * sc, 'pot'); C(g, 0.18 * sc, 0.18 * sc, 0.02, 'soil', 0, 0.35 * sc, 0);
  if (type === 'bush') for (let i = 0; i < 6; i++) Sp(g, (0.16 + r() * 0.1) * sc, i % 2 ? 'plant' : 'plantDark', (r() - .5) * 0.3 * sc, (0.55 + r() * 0.35) * sc, (r() - .5) * 0.3 * sc, { ico: true });
  else if (type === 'tall') {
    const hh = 1.5 * sc; C(g, 0.02, 0.03, hh, 'trunk', 0, 0.35 * sc, 0);
    for (let i = 0; i < 14; i++) { const a = r() * 6.3, y = 0.35 * sc + hh * (0.35 + r() * 0.7), rd = 0.12 + r() * 0.16; Sp(g, 0.2 * sc, i % 3 ? 'plant' : 'plantDark', Math.cos(a) * rd, y, Math.sin(a) * rd, { s: [1, 0.22, 0.62], rot: [r() - .5, a, 0.4 + r() * 0.5] }); }
  } else for (let i = 0; i < 9; i++) { const a = r() * 6.3, hh = (0.5 + r() * 0.5) * sc; B(g, 0.07 * sc, hh, 0.012, i % 2 ? 'plant' : 'plantDark', Math.cos(a) * 0.07, 0.34 * sc, Math.sin(a) * 0.07, { ry: a, rz: (r() - .5) * 0.3, rx: (r() - .5) * 0.3 }); }
  return g;
}
function floorLamp(x, z) { const g = grp(x, z); C(g, 0.15, 0.16, 0.02, 'metal'); C(g, 0.012, 0.012, 1.5, 'metal', 0, 0.02, 0); C(g, 0.17, 0.22, 0.3, 'lampShade', 0, 1.42, 0, { cast: false }); }
function tableLamp(g, x, y, z) { C(g, 0.06, 0.08, 0.2, 'pot', x, y, z); C(g, 0.1, 0.14, 0.18, 'lampShade', x, y + 0.2, z, { cast: false }); }
function vase(g, x, y, z, seed = 1) { const r = rng(seed); C(g, 0.05, 0.08, 0.26, 'pot', x, y, z); for (let i = 0; i < 5; i++) { const a = r() * 6.3; C(g, 0.004, 0.004, 0.3 + r() * 0.15, 'plantDark', x + Math.cos(a) * 0.03, y + 0.2, z + Math.sin(a) * 0.03, { rz: Math.cos(a) * 0.25, rx: Math.sin(a) * 0.25, seg: 5 }); Sp(g, 0.035, i % 2 ? 'cushion' : 'white', x + Math.cos(a) * 0.1, y + 0.52 + r() * 0.1, z + Math.sin(a) * 0.1, { ico: true }); } }
function pendant(x, z, drop, r = 0.16) {
  const g = grp(x, z, 0, scene); C(g, 0.004, 0.004, drop, 'metal', 0, H - drop, 0, { seg: 6, cast: false });
  C(g, 0.03, r, r * 0.9, 'metal', 0, H - drop - r * 0.9, 0, { cast: false }); Sp(g, r * 0.42, 'lampShade', 0, H - drop - r * 0.85, 0);
}
function chandelier(x, z, r, n, drop = 0.9) {
  const g = grp(x, z); const y = H - drop;
  const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 8, 40), M.metal); t.rotation.x = PI / 2; t.position.y = y; g.add(t);
  const t2 = new THREE.Mesh(new THREE.TorusGeometry(r * 0.55, 0.015, 8, 32), M.metal); t2.rotation.x = PI / 2; t2.position.y = y + 0.22; g.add(t2);
  for (let i = 0; i < 3; i++) { const a = i * 2.094; C(g, 0.004, 0.004, drop, 'metal', Math.cos(a) * r, y, Math.sin(a) * r, { seg: 5, cast: false }); }
  for (let i = 0; i < n; i++) { const a = i * 6.283 / n; Sp(g, 0.05, 'lampShade', Math.cos(a) * r, y - 0.06, Math.sin(a) * r); if (i % 2) Sp(g, 0.04, 'lampShade', Math.cos(a) * r * 0.55, y + 0.16, Math.sin(a) * r * 0.55); }
}
function books(g, x, y, z, len, seed, axis = 'x') { const r = rng(seed); let p = 0; while (p < len - 0.05) { const t = 0.025 + r() * 0.035, hh = 0.2 + r() * 0.09; axis === 'x' ? B(g, t, hh, 0.17, 'book' + (r() * 4 | 0), x + p + t / 2, y, z) : B(g, 0.17, hh, t, 'book' + (r() * 4 | 0), x, y, z + p + t / 2); p += t + 0.003; if (r() < 0.12) p += 0.12; } }
function toilet(x, z, r) { const g = grp(x, z, r); B(g, 0.38, 0.4, 0.17, 'ceramic', 0, 0.38, -0.2); C(g, 0.19, 0.15, 0.4, 'ceramic', 0, 0, 0.07); C(g, 0.2, 0.2, 0.03, 'white', 0, 0.4, 0.07); B(g, 0.1, 0.02, 0.04, 'chrome', 0, 0.79, -0.2); }
function vanity(x, z, r, w = 0.9) {
  const g = grp(x, z, r); B(g, w, 0.5, 0.46, 'wood', 0, 0.3, 0); B(g, w + 0.02, 0.04, 0.48, 'stone', 0, 0.8, 0);
  C(g, 0.19, 0.13, 0.12, 'ceramic', 0, 0.84, 0.02); C(g, 0.012, 0.012, 0.24, 'chrome', 0, 0.84, -0.17, { seg: 8 }); B(g, 0.02, 0.02, 0.12, 'chrome', 0, 1.06, -0.12);
  B(g, w * 0.85 + 0.05, 0.95, 0.02, 'frame', 0, 1.1, -0.225, { cast: false }); B(g, w * 0.85, 0.9, 0.02, 'mirror', 0, 1.125, -0.218, { cast: false });
  B(g, 0.07, 0.14, 0.07, 'pot', w / 2 - 0.12, 0.84, -0.1); B(g, 0.22, 0.05, 0.14, 'linen', -w / 2 + 0.16, 0.84, 0.08);
}
function palm(x, z, hh = 4, seed = 1) {
  const g = grp(x, z), r = rng(seed); let px = 0, pz = 0;
  for (let i = 0; i < 7; i++) { C(g, 0.13 - i * 0.008, 0.15 - i * 0.008, hh / 7 + 0.02, 'trunk', px, i * hh / 7, pz, { seg: 9 }); px += 0.03; pz += 0.015; }
  for (let i = 0; i < 11; i++) {
    const f = new THREE.Group(); f.position.set(px, hh, pz); f.rotation.y = i * 0.571 + r() * 0.3; g.add(f);
    B(f, 1.0, 0.02, 0.34, 'plant', 0.5, 0, 0, { rz: 0.25 - r() * 0.2 }); B(f, 1.0, 0.02, 0.26, 'plantDark', 1.38, -0.32, 0, { rz: -0.55 - r() * 0.3 });
  }
  Sp(g, 0.22, 'trunk', px, hh, pz, { ico: true });
}
function tree(x, z, sc = 1, seed = 2) {
  const g = grp(x, z), r = rng(seed); B(g, 0.9 * sc, 0.45, 0.9 * sc, 'fence', 0, 0, 0); B(g, 0.8 * sc, 0.02, 0.8 * sc, 'soil', 0, 0.45, 0);
  C(g, 0.06, 0.09, 1.3 * sc, 'trunk', 0, 0.45, 0, { rz: 0.08 });
  for (let i = 0; i < 7; i++) Sp(g, (0.38 + r() * 0.25) * sc, 'olive', (r() - .5) * 0.9 * sc, 1.9 * sc + r() * 0.7 * sc, (r() - .5) * 0.9 * sc, { ico: true });
}
function shrub(x, z, sc = 1, mat = 'plant') { Sp(scene, 0.32 * sc, mat, x, 0.26 * sc, z, { ico: true, s: [1, 0.85, 1] }); }

/* ============================================================
   تأثيث الغرف
   ============================================================ */
// ---------- المعيشة (5.89 × 9.50) ----------
B(scene, 0.04, 2.5, 3.4, 'accentWall', 0.22, 0.02, 5.0, { cast: false });                          // جدار التلفاز
for (let i = 0; i < 9; i++) B(scene, 0.03, 2.5, 0.05, 'wood', 0.255, 0.02, 3.2 + i * 0.09, { cast: false });
for (let i = 0; i < 9; i++) B(scene, 0.03, 2.5, 0.05, 'wood', 0.255, 0.02, 6.08 + i * 0.09, { cast: false });
B(scene, 0.42, 0.36, 2.4, 'wood', 0.46, 0.18, 5.0); B(scene, 0.44, 0.02, 2.44, 'stone', 0.46, 0.54, 5.0);
B(scene, 0.04, 0.95, 1.65, 'black', 0.3, 1.1, 5.0, { cast: false }); B(scene, 0.02, 0.9, 1.6, 'glassDark', 0.325, 1.125, 5.0, { cast: false });
{ const g = grp(0.46, 5.0); vase(g, 0, 0.56, -0.95, 4); B(g, 0.22, 0.05, 0.3, 'book1', 0, 0.56, 0.9); B(g, 0.2, 0.04, 0.26, 'book2', 0, 0.61, 0.9); }
sofa(grp(4.35, 5.0, Wd), 3.0, { cushions: 4 }); solid(3.87, 3.5, 4.83, 6.5);
sofa(grp(2.75, 2.95, S), 2.1, { cushions: 2 }); solid(1.7, 2.47, 3.8, 3.43);
rug(1.1, 3.55, 3.85, 6.6, 11);
{ const g = grp(2.45, 5.05); table(g, 1.25, 0.7, 0.4, 'stone', 'metal', 0.04); B(g, 0.3, 0.04, 0.22, 'book0', -0.3, 0.4, 0.05, { ry: 0.3 }); B(g, 0.26, 0.03, 0.2, 'book2', -0.3, 0.44, 0.05, { ry: 0.1 }); C(g, 0.16, 0.1, 0.07, 'pot', 0.3, 0.4, 0); Sp(g, 0.04, 'fruitA', 0.27, 0.48, 0.02); Sp(g, 0.04, 'fruitB', 0.34, 0.48, -0.03); Sp(g, 0.04, 'fruitC', 0.3, 0.49, 0.06); solid(1.85, 4.7, 3.05, 5.4); }
{ const g = grp(1.55, 6.85, N + 0.5); sofa(g, 0.9, { d: 0.85, cushions: 1, mat: 'fabricAlt' }); }
floorLamp(4.4, 2.7); plant(5.6, 2.75, 'tall', 1.2, 3); plant(0.55, 2.6, 'snake', 1, 8);
painting(6.07, 4.3, Wd, 1.0, 1.3, 101); painting(6.07, 5.7, Wd, 1.0, 1.3, 102);
// ركن القراءة تحت المنور السماوي
rug(1.5, 8.3, 4.5, 11.0, 12);
sofa(grp(2.2, 9.1, 0.35), 0.9, { d: 0.85, cushions: 1 }); sofa(grp(3.9, 9.1, -0.35), 0.9, { d: 0.85, cushions: 1 });
{ const g = grp(3.05, 9.9); roundTable(g, 0.38, 0.5); vase(g, 0, 0.5, 0, 9); }
{ const g = grp(0.2, 9.3); // مكتبة
  B(g, 0.34, 2.2, 0.04, 'wood', 0.19, 0, -1.1); B(g, 0.34, 2.2, 0.04, 'wood', 0.19, 0, 1.1); B(g, 0.34, 2.2, 0.04, 'wood', 0.19, 0, 0);
  B(g, 0.02, 2.2, 2.2, 'accentWall', 0.03, 0, 0, { cast: false });
  for (let i = 0; i < 6; i++) { B(g, 0.34, 0.035, 2.2, 'wood', 0.19, i * 0.43, 0); if (i < 5) { books(g, 0.19, i * 0.43 + 0.035, -1.05, 0.6 + (i % 2) * 0.3, 20 + i, 'z'); books(g, 0.19, i * 0.43 + 0.035, 0.05 + (i % 2) * 0.3, 0.6, 40 + i, 'z'); } }
  C(g, 0.09, 0.06, 0.2, 'pot', 0.19, 0.465, 0.75); Sp(g, 0.1, 'plant', 0.19, 0.74, 0.75, { ico: true }); solid(0.2, 8.2, 0.58, 10.4); }
plant(0.75, 11.15, 'tall', 1.5, 6); plant(5.55, 11.2, 'bush', 1.1, 2);
painting(6.07, 10.6, Wd, 0.9, 1.2, 103);

// ---------- المطبخ (5.25 × 5.50) ----------
B(scene, 0.6, 0.86, 5.5, 'cabinet', 11.24, 0.02, 4.95); B(scene, 0.64, 0.04, 5.5, 'stone', 11.22, 0.88, 4.95); B(scene, 0.02, 0.55, 5.5, 'stone', 11.53, 0.92, 4.95, { cast: false });
B(scene, 2.34, 0.86, 0.6, 'cabinet', 9.77, 0.02, 2.5); B(scene, 2.34, 0.04, 0.64, 'stone', 9.77, 0.88, 2.52); B(scene, 2.34, 0.55, 0.02, 'stone', 9.77, 0.92, 2.21, { cast: false });
for (let i = 0; i < 9; i++) B(scene, 0.02, 0.02, 0.36, 'metal', 10.93, 0.72, 2.6 + i * 0.6);
for (let i = 0; i < 4; i++) B(scene, 0.36, 0.02, 0.02, 'metal', 8.9 + i * 0.58, 0.72, 2.81);
B(scene, 0.35, 0.78, 1.95, 'cabinetUp', 11.365, 1.5, 3.175); B(scene, 0.35, 0.78, 1.95, 'cabinetUp', 11.365, 1.5, 6.725);
B(scene, 0.65, 0.78, 0.35, 'cabinetUp', 8.925, 1.5, 2.375); B(scene, 0.69, 0.78, 0.35, 'cabinetUp', 10.6, 1.5, 2.375);
B(scene, 0.9, 0.1, 0.5, 'chrome', 9.75, 1.6, 2.46); B(scene, 0.3, H - 1.7, 0.3, 'chrome', 9.75, 1.7, 2.36);
B(scene, 0.76, 0.012, 0.5, 'black', 9.75, 0.92, 2.5, { cast: false });
for (const [dx, dz] of [[-.2, -.12], [.2, -.12], [-.2, .12], [.2, .12]]) C(scene, 0.075, 0.075, 0.006, 'chrome', 9.75 + dx, 0.932, 2.5 + dz, { cast: false });
C(scene, 0.11, 0.11, 0.12, 'chrome', 9.55, 0.94, 2.38); C(scene, 0.115, 0.115, 0.012, 'black', 9.55, 1.06, 2.38); Sp(scene, 0.02, 'black', 9.55, 1.085, 2.38);
C(scene, 0.07, 0.1, 0.15, 'pot', 9.95, 0.94, 2.62); C(scene, 0.012, 0.02, 0.1, 'pot', 10.06, 1.0, 2.62, { rz: -0.9, seg: 8 });           // إبريق
B(scene, 0.9, 2.05, 0.7, 'chrome', 8.15, 0.02, 2.56); B(scene, 0.012, 2.0, 0.02, 'black', 8.15, 0.04, 2.915, { cast: false }); B(scene, 0.02, 0.7, 0.03, 'metal', 8.08, 0.9, 2.93); B(scene, 0.02, 0.7, 0.03, 'metal', 8.22, 0.9, 2.93);
B(scene, 0.44, 0.015, 0.72, 'black', 11.2, 0.915, 4.95, { cast: false }); C(scene, 0.014, 0.014, 0.3, 'chrome', 11.44, 0.92, 4.95, { seg: 8 }); B(scene, 0.18, 0.02, 0.02, 'chrome', 11.36, 1.22, 4.95);
{ const g = grp(11.22, 0); // أدوات على السطح الشرقي
  B(g, 0.14, 0.22, 0.1, 'wood', 0.05, 0.92, 3.0); for (let i = 0; i < 4; i++) B(g, 0.015, 0.08, 0.02, 'black', 0.0 + i * 0.03, 1.12, 3.0, { rx: 0.2 });
  for (let i = 0; i < 3; i++) { C(g, 0.055, 0.055, 0.16 + i * 0.03, 'ceramic', 0.08, 0.92, 3.4 + i * 0.15); C(g, 0.057, 0.057, 0.02, 'wood', 0.08, 1.08 + i * 0.03, 3.4 + i * 0.15); }
  B(g, 0.3, 0.02, 0.42, 'wood', -0.02, 0.92, 6.3, { ry: 0.15 }); Sp(g, 0.045, 'fruitC', -0.05, 0.985, 6.25); Sp(g, 0.045, 'fruitB', 0.03, 0.985, 6.38);
  C(g, 0.09, 0.06, 0.18, 'pot', 0.08, 0.92, 7.2); Sp(g, 0.11, 'plant', 0.08, 1.2, 7.2, { ico: true });
  B(g, 0.26, 0.3, 0.34, 'black', 0.05, 0.92, 2.5); B(g, 0.02, 0.2, 0.26, 'glassDark', -0.09, 0.97, 2.5); }
solid(10.94, 2.2, 11.54, 7.7); solid(7.7, 2.2, 10.94, 2.92);
// الجزيرة
B(scene, 2.2, 0.86, 1.0, 'cabinet', 9.0, 0.02, 5.1); B(scene, 2.32, 0.05, 1.12, 'stone', 9.0, 0.88, 5.1); B(scene, 0.05, 0.9, 1.12, 'stone', 7.865, 0.02, 5.1); B(scene, 0.05, 0.9, 1.12, 'stone', 10.135, 0.02, 5.1);
solid(7.84, 4.54, 10.16, 5.66);
for (const x of [8.3, 9.0, 9.7]) { stool(grp(x, 5.98)); pendant(x, 5.1, 1.05, 0.15); }
{ const g = grp(9.0, 5.1); C(g, 0.2, 0.12, 0.09, 'ceramic', 0.6, 0.93, 0); for (let i = 0; i < 6; i++) Sp(g, 0.05, ['fruitA', 'fruitB', 'fruitC'][i % 3], 0.6 + Math.cos(i) * 0.09, 1.03 + (i > 3 ? 0.05 : 0), Math.sin(i) * 0.09); vase(g, -0.55, 0.93, 0.05, 14); B(g, 0.42, 0.025, 0.28, 'wood', 0, 0.93, -0.15, { ry: 0.2 }); }
// خزائن طويلة على الجدار الجنوبي + ركن قهوة
B(scene, 2.74, 2.3, 0.6, 'cabinet', 9.57, 0.02, 7.4); for (let i = 1; i < 5; i++) B(scene, 0.012, 2.26, 0.02, 'black', 8.2 + i * 0.548, 0.04, 7.095, { cast: false });
for (let i = 0; i < 5; i++) B(scene, 0.02, 0.5, 0.03, 'metal', 8.2 + i * 0.548 + 0.46, 1.0, 7.085);
solid(8.2, 7.1, 10.94, 7.7);
// رفوف مفتوحة على الجدار الغربي
for (let i = 0; i < 2; i++) { B(scene, 0.24, 0.035, 2.2, 'wood', 6.41, 1.25 + i * 0.45, 4.9); }
{ const g = grp(6.41, 4.9); for (let i = 0; i < 4; i++) { C(g, 0.05, 0.05, 0.16, 'ceramic', 0, 1.285, -0.9 + i * 0.2); } C(g, 0.08, 0.06, 0.14, 'pot', 0, 1.285, 0.6); Sp(g, 0.1, 'plantDark', 0, 1.5, 0.6, { ico: true }); for (let i = 0; i < 5; i++) C(g, 0.09, 0.09, 0.015, 'white', 0, 1.735 + i * 0.017, -0.6); books(g, 0, 1.735, 0.2, 0.5, 77, 'z'); }
painting(6.31, 3.0, E, 0.6, 0.8, 110, 1.6);

// ---------- موزع الخدمة · الغسيل · غرفة العاملة · الحمام ----------
B(scene, 1.3, 2.1, 0.4, 'cabinetUp', 8.3, 0.02, 0.42); for (let i = 1; i < 3; i++) B(scene, 0.012, 2.06, 0.02, 'black', 7.65 + i * 0.433, 0.04, 0.625, { cast: false }); solid(7.65, 0.2, 8.95, 0.64);
for (const z of [0.62, 1.26]) { B(scene, 0.6, 0.85, 0.6, 'white', 4.5, 0.02, z); C(scene, 0.2, 0.2, 0.02, 'glassDark', 4.81, 0.25, z, { rz: PI / 2 }); C(scene, 0.23, 0.23, 0.015, 'chrome', 4.805, 0.22, z, { rz: PI / 2 }); B(scene, 0.01, 0.06, 0.3, 'black', 4.805, 0.74, z, { cast: false }); }
B(scene, 0.64, 0.04, 1.36, 'stone', 4.51, 0.88, 0.94); B(scene, 0.3, 0.03, 1.3, 'wood', 4.35, 1.6, 0.94);
{ const g = grp(4.35, 0.94); for (let i = 0; i < 3; i++) B(g, 0.22, 0.12, 0.3, 'linen', 0, 1.63, -0.45 + i * 0.4); C(g, 0.06, 0.06, 0.24, 'cushion', 0.1, 0.92, 0.5); C(g, 0.05, 0.05, 0.2, 'throw', 0.12, 0.92, 0.3); }
C(scene, 0.22, 0.18, 0.45, 'wood', 5.6, 0.02, 0.55); B(scene, 0.3, 0.08, 0.3, 'linen', 5.6, 0.45, 0.55, { ry: 0.4 }); solid(4.19, 0.3, 4.82, 1.6);
{ const g = grp(10.45, 0.72, E); // سرير غرفة العاملة — الرأس جهة الغرب
  B(g, 1.0, 0.22, 2.0, 'wood', 0, 0.06, 0); B(g, 0.92, 0.2, 1.92, 'white', 0, 0.28, 0); B(g, 0.96, 0.09, 1.25, 'linen', 0, 0.47, 0.34); B(g, 0.98, 0.045, 0.45, 'throw', 0, 0.555, 0.7);
  B(g, 0.62, 0.13, 0.38, 'white', 0, 0.48, -0.72, { rx: 0.12 }); B(g, 0.36, 0.34, 0.1, 'cushion', 0, 0.52, -0.5, { rx: -0.3 }); B(g, 1.0, 0.95, 0.07, 'fabric', 0, 0.06, -1.03); }
solid(9.42, 0.2, 11.5, 1.22);
B(scene, 0.9, 0.03, 0.2, 'wood', 10.4, 1.75, 0.31); { const g = grp(10.4, 0.31); books(g, -0.4, 1.78, 0, 0.4, 61); C(g, 0.05, 0.04, 0.1, 'pot', 0.3, 1.78, 0); Sp(g, 0.07, 'plant', 0.3, 1.94, 0, { ico: true }); }
painting(10.6, 1.98, N, 0.5, 0.4, 120, 1.5);
toilet(12.44, 0.5, S); { const g = grp(12.84, 1.7, Wd); B(g, 0.45, 0.04, 0.3, 'stone', 0, 0.8, 0); C(g, 0.13, 0.1, 0.1, 'ceramic', 0, 0.84, 0); B(g, 0.4, 0.5, 0.02, 'mirror', 0, 1.2, -0.17, { cast: false }); }

// ---------- موزع المغاسل + حمام ----------
vanity(8.35, 9.25, N, 1.3); solid(7.7, 9.0, 9.0, 9.5);
plant(6.55, 9.25, 'snake', 0.9, 5); painting(8.0, 7.92, S, 0.7, 0.5, 130, 1.55);
toilet(11.2, 8.7, Wd); { const g = grp(10.2, 9.34, N); B(g, 0.5, 0.04, 0.32, 'stone', 0, 0.8, 0); C(g, 0.14, 0.1, 0.1, 'ceramic', 0, 0.84, 0); B(g, 0.45, 0.6, 0.02, 'mirror', 0, 1.15, -0.15, { cast: false }); }

// ---------- الصالة ----------
{ const g = grp(6.75, 16.26, N); B(g, 1.3, 0.06, 0.42, 'fabricAlt', 0, 0.4, 0); B(g, 1.3, 0.34, 0.4, 'wood', 0, 0.06, 0); B(g, 0.36, 0.36, 0.1, 'cushion', -0.35, 0.48, 0.1, { rx: 0.25 }); solid(6.1, 16.05, 7.4, 16.5); }
painting(6.75, 16.48, N, 1.0, 0.75, 140, 1.6);
plant(7.2, 14.05, 'tall', 1.25, 12); painting(6.7, 13.72, S, 0.8, 1.0, 141, 1.6);
pendant(5.5, 15.0, 0.75, 0.24);

// ---------- الطعام (7.35 × 4.00) ----------
rug(6.3, 17.4, 10.1, 20.0, 13);
{ const g = grp(8.2, 18.7); table(g, 2.7, 1.1, 0.76, 'wood', 'woodDark', 0.06); solid(6.95, 18.2, 9.45, 19.2);
  for (let i = 0; i < 3; i++) { chair(grp(-0.85 + i * 0.85, -0.78, S, g)); chair(grp(-0.85 + i * 0.85, 0.78, N, g)); }
  chair(grp(-1.62, 0, E, g)); chair(grp(1.62, 0, Wd, g));
  const setting = (x, z) => { C(g, 0.14, 0.14, 0.012, 'ceramic', x, 0.76, z, { cast: false }); C(g, 0.09, 0.09, 0.02, 'cushion2', x, 0.772, z, { cast: false }); C(g, 0.03, 0.025, 0.11, 'glass', x + 0.19, 0.76, z - 0.08, { cast: false }); B(g, 0.015, 0.005, 0.18, 'chrome', x - 0.18, 0.76, z, { cast: false }); };
  for (let i = 0; i < 3; i++) { setting(-0.85 + i * 0.85, -0.34); setting(-0.85 + i * 0.85, 0.34); } setting(-1.12, 0); setting(1.12, 0);
  B(g, 1.5, 0.006, 0.34, 'throw', 0, 0.76, 0, { cast: false }); vase(g, 0, 0.766, 0, 31); C(g, 0.03, 0.04, 0.22, 'metal', -0.45, 0.766, 0); C(g, 0.03, 0.04, 0.16, 'metal', 0.45, 0.766, 0); }
chandelier(8.2, 18.7, 0.6, 10, 1.15);
{ const g = grp(11.3, 18.7, Wd); B(g, 2.2, 0.72, 0.44, 'wood', 0, 0.12, 0); B(g, 2.24, 0.03, 0.46, 'stone', 0, 0.84, 0); for (const s of [-1, 1]) B(g, 0.05, 0.12, 0.3, 'metal', s * 0.95, 0, 0); for (let i = 0; i < 4; i++) B(g, 0.012, 0.68, 0.01, 'black', -1.1 + i * 0.55 + 0.275, 0.14, 0.222, { cast: false }); tableLamp(g, -0.8, 0.87, 0); vase(g, 0.75, 0.87, 0, 33); B(g, 0.3, 0.04, 0.22, 'book1', 0.2, 0.87, 0); solid(11.06, 17.6, 11.54, 19.8); }
painting(11.52, 18.7, Wd, 1.3, 0.9, 150, 1.75); painting(8.6, 16.72, S, 1.8, 1.0, 151, 1.65);
plant(11.05, 20.25, 'tall', 1.3, 21); plant(6.2, 17.05, 'bush', 1.0, 22);

// ---------- الممر + حمام الضيوف ----------
rug(4.6, 21.45, 8.6, 22.35, 14);
{ const g = grp(7.0, 22.7, N); table(g, 1.4, 0.34, 0.82, 'stone', 'metal', 0.04); vase(g, -0.4, 0.82, 0, 41); tableLamp(g, 0.45, 0.82, 0); solid(6.3, 22.52, 7.7, 22.9); }
{ const g = grp(7.0, 22.88, N); C(g, 0.42, 0.42, 0.025, 'frame', 0, 1.6, 0.012, { rx: PI / 2, seg: 40, cast: false }); C(g, 0.38, 0.38, 0.028, 'mirror', 0, 1.6, 0.014, { rx: PI / 2, seg: 40, cast: false }); }
painting(5.0, 22.88, N, 0.7, 0.9, 160, 1.6);
vanity(10.2, 21.15, S, 0.9); toilet(11.15, 22.3, Wd);

// ---------- بهو المدخل (1.99 × 6.20) ----------
rug(2.7, 22.0, 3.7, 26.2, 15);
{ const g = grp(3.8, 23.65, Wd); table(g, 1.2, 0.32, 0.82, 'wood', 'metal', 0.04); tableLamp(g, -0.4, 0.82, 0); B(g, 0.3, 0.04, 0.2, 'book2', 0.3, 0.82, 0); C(g, 0.1, 0.07, 0.05, 'pot', 0.05, 0.82, 0); }
{ const g = grp(3.97, 23.65, Wd); C(g, 0.4, 0.4, 0.025, 'frame', 0, 1.65, 0.012, { rx: PI / 2, seg: 40, cast: false }); C(g, 0.36, 0.36, 0.028, 'mirror', 0, 1.65, 0.014, { rx: PI / 2, seg: 40, cast: false }); }
{ const g = grp(2.42, 23.5, E); B(g, 1.3, 0.4, 0.4, 'wood', 0, 0.04, 0); B(g, 1.3, 0.07, 0.42, 'fabric', 0, 0.44, 0); B(g, 0.36, 0.36, 0.1, 'cushion', 0.4, 0.52, -0.08, { rx: -0.25 }); }
plant(2.5, 26.65, 'tall', 1.35, 31); plant(3.75, 27.0 - 0.3, 'snake', 0.9, 32);
painting(2.22, 23.5, E, 0.6, 0.8, 170, 1.7); pendant(3.2, 22.0, 0.6, 0.18); pendant(3.2, 25.6, 0.6, 0.18);

// ---------- مجلس الرجال (7.35 × 5.00) ----------
majlisRun(grp(8.27, 23.5, S), 6.54); majlisRun(grp(11.14, 25.6, Wd), 3.4); majlisRun(grp(8.27, 27.7, N), 6.54);
solid(5.0, 23.1, 11.54, 23.9); solid(10.74, 23.9, 11.54, 27.3); solid(5.0, 27.3, 11.54, 28.1);
rug(5.5, 24.3, 10.3, 26.9, 16);
for (const x of [6.9, 9.0]) { const g = grp(x, 25.6); table(g, 1.1, 0.6, 0.36, 'stone', 'metal', 0.04); solid(x - 0.55, 25.3, x + 0.55, 25.9);
  B(g, 0.5, 0.015, 0.32, 'metal', 0, 0.36, 0, { cast: false });                                    // صينية + دلة وفناجين
  C(g, 0.045, 0.07, 0.12, 'metal', -0.12, 0.375, 0); C(g, 0.02, 0.045, 0.08, 'metal', -0.12, 0.495, 0); C(g, 0.008, 0.012, 0.1, 'metal', -0.05, 0.47, 0, { rz: -1.0, seg: 6 });
  for (let i = 0; i < 3; i++) C(g, 0.025, 0.018, 0.035, 'ceramic', 0.06 + i * 0.07, 0.375, 0.05 - (i % 2) * 0.1);
  C(g, 0.09, 0.06, 0.04, 'ceramic', 0.36, 0.36, 0.1); for (let i = 0; i < 5; i++) Sp(g, 0.018, 'trunk', 0.36 + Math.cos(i * 1.3) * 0.04, 0.41, 0.1 + Math.sin(i * 1.3) * 0.04); }
for (const [x, z] of [[4.6, 23.5], [4.6, 27.7]]) { const g = grp(x, z); B(g, 0.5, 0.5, 0.5, 'wood', 0, 0, 0); B(g, 0.54, 0.03, 0.54, 'stone', 0, 0.5, 0); tableLamp(g, 0, 0.53, 0); solid(x - 0.27, z - 0.27, x + 0.27, z + 0.27); }
chandelier(7.9, 25.6, 0.8, 12, 1.0);
painting(6.3, 23.12, S, 1.0, 1.0, 180, 1.9); painting(8.27, 23.12, S, 1.5, 1.0, 181, 1.9); painting(10.2, 23.12, S, 1.0, 1.0, 182, 1.9);
B(scene, 0.04, 1.6, 2.6, 'accentWall', 11.52, 1.05, 25.6, { cast: false }); for (let i = 0; i < 5; i++) B(scene, 0.03, 1.6, 0.04, 'metal', 11.49, 1.05, 24.45 + i * 0.575, { cast: false });

// ---------- الملحق الخارجي ----------
majlisRun(grp(11.14, 33.6, Wd), 3.2); majlisRun(grp(9.55, 35.42, N), 2.38); solid(10.74, 32.0, 11.54, 35.82); solid(8.36, 35.02, 10.74, 35.82);
rug(8.0, 32.7, 10.4, 34.7, 17);
{ const g = grp(9.3, 33.7); roundTable(g, 0.45, 0.36, 'wood'); vase(g, 0, 0.36, 0, 51); solid(8.9, 33.3, 9.7, 34.1); }
painting(10.0, 32.02, S, 1.2, 0.8, 190, 1.7); floorLamp(7.85, 35.45); pendant(9.4, 33.7, 0.6, 0.26);
vanity(8.55, 30.25, S, 0.9); toilet(11.1, 30.9, Wd);

// ---------- الفناء الداخلي ----------
{ const g = grp(1.35, 13.4); C(g, 0.75, 0.8, 0.4, 'fence', 0, 0, 0, { seg: 32 }); C(g, 0.66, 0.66, 0.02, 'water', 0, 0.36, 0, { seg: 32, cast: false }); C(g, 0.12, 0.18, 0.7, 'fence', 0, 0, 0); C(g, 0.3, 0.1, 0.1, 'fence', 0, 0.7, 0, { seg: 24 }); C(g, 0.26, 0.26, 0.015, 'water', 0, 0.79, 0, { cast: false }); solid(0.6, 12.65, 2.1, 14.15); }
sofa(grp(0.72, 18.0, E), 2.2, { d: 0.9, mat: 'linen', cushions: 3 }); solid(0.25, 16.9, 1.2, 19.1);
{ const g = grp(2.0, 18.0); table(g, 0.7, 1.0, 0.36, 'wood', 'woodDark', 0.04); C(g, 0.1, 0.08, 0.1, 'pot', 0, 0.36, 0.1); Sp(g, 0.09, 'plant', 0, 0.53, 0.1, { ico: true }); }
tree(1.0, 20.0, 1.0, 5); solid(0.55, 19.55, 1.45, 20.45);
for (let i = 0; i < 4; i++) { B(scene, 0.4, 0.5, 0.9, 'fence', 0.42, 0, 14.9 + i * 0.0 + 0, {}); }
B(scene, 0.4, 0.5, 2.0, 'fence', 0.42, 0, 15.6); for (let i = 0; i < 5; i++) Sp(scene, 0.26, i % 2 ? 'plant' : 'plantDark', 0.42, 0.68, 14.8 + i * 0.4, { ico: true }); solid(0.2, 14.6, 0.62, 16.6);
plant(3.6, 16.6, 'bush', 1.3, 41); plant(3.55, 20.3, 'snake', 1.2, 42); shrub(3.3, 12.5, 1.2); shrub(3.5, 13.3, 0.9, 'plantDark');
// منور خلفي
plant(1.0, 1.1, 'tall', 1.3, 51); plant(2.1, 1.3, 'bush', 1.2, 52); plant(3.2, 1.0, 'snake', 1.3, 53);

// ---------- الحديقة الأمامية والموقف ----------
{ const g = grp(2.0, 32.8, N); // سيارة
  B(g, 1.86, 0.5, 4.5, 'carPaint', 0, 0.3, 0); B(g, 1.8, 0.14, 4.3, 'carPaint', 0, 0.78, 0); B(g, 1.6, 0.46, 2.3, 'glassDark', 0, 0.9, -0.25); B(g, 1.56, 0.05, 1.9, 'carPaint', 0, 1.36, -0.25);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { C(g, 0.34, 0.34, 0.24, 'tire', sx * 0.84, 0, sz * 1.45, { rz: PI / 2 }); C(g, 0.19, 0.19, 0.25, 'chrome', sx * 0.84, 0.15, sz * 1.45, { rz: PI / 2 }); }
  B(g, 0.4, 0.1, 0.04, 'lampShade', -0.6, 0.62, 2.25, { cast: false }); B(g, 0.4, 0.1, 0.04, 'lampShade', 0.6, 0.62, 2.25, { cast: false }); B(g, 1.5, 0.08, 0.04, 'fruitC', 0, 0.66, -2.25, { cast: false }); }
solid(1.0, 30.5, 3.0, 35.1);
for (const [x, z] of [[0.45, 30.1], [3.55, 30.1], [0.45, 35.5], [3.55, 35.5]]) B(scene, 0.12, 2.5, 0.12, 'gate', x, 0, z);
B(scene, 3.3, 0.1, 0.14, 'gate', 2.0, 2.5, 30.1); B(scene, 3.3, 0.1, 0.14, 'gate', 2.0, 2.5, 35.5);
for (let i = 0; i < 14; i++) B(scene, 3.3, 0.04, 0.22, 'wood', 2.0, 2.6, 30.2 + i * 0.4, { rx: 0.5 });
palm(6.3, 30.6, 4.2, 3); palm(6.4, 34.3, 3.4, 7); solid(6.1, 30.4, 6.5, 30.8); solid(6.2, 34.1, 6.6, 34.5);
B(scene, 6.0, 0.4, 0.55, 'fence', 7.4, 0, 28.62); for (let i = 0; i < 11; i++) Sp(scene, 0.27, i % 2 ? 'plant' : 'plantDark', 4.7 + i * 0.54, 0.58, 28.62, { ico: true }); solid(4.4, 28.3, 10.4, 28.9);
for (let i = 0; i < 9; i++) shrub(0.9 + (i % 2) * 0.4, 21.6 + i * 0.9, 0.9 + (i % 3) * 0.2, i % 2 ? 'plant' : 'plantDark');
for (let i = 0; i < 6; i++) B(scene, 0.6, 0.03, 0.4, 'fence', 12.39, 0.01, 4 + i * 4.3);
B(scene, 1.6, 0.12, 1.0, 'stone', 3.2, 0, 27.8);                                                   // عتبة المدخل
plant(2.35, 27.75, 'bush', 1.2, 61); plant(3.95 + 0.1, 28.75, 'bush', 1.0, 62);
B(scene, 0.03, 0.26, 0.26, 'lampShade', 4.2, 1.9, 27.75, { cast: false });

/* ============================================================
   الإضاءة والسماء
   ============================================================ */
const skyTex = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3f7fc9'); gr.addColorStop(0.45, '#9cc6ea'); gr.addColorStop(0.5, '#e8eef2'); gr.addColorStop(0.52, '#cdbfa6'); gr.addColorStop(1, '#b9a98c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
sky.position.set(6, 0, 18); scene.add(sky);
{ const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(sky.clone()); scene.environment = pm.fromScene(es, 0.04, 0.1, 500).texture; pm.dispose(); }
scene.environmentIntensity = 0.5;

const hemi = new THREE.HemisphereLight(0xdfeaf5, 0xb9a98c, 0.4); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 3.4);
sun.position.set(6.6 - 18, 21, 18 + 12); sun.target.position.set(6.6, 0, 18); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(isTouch ? 2048 : 4096, isTouch ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;

const lamps = [];
for (const [x, y, z, k] of [[3.0, 2.6, 5.0, 1.2], [9.0, 2.2, 5.1, 1.1], [8.2, 2.0, 18.7, 1.2], [5.5, 2.4, 15.0, 0.8], [6.2, 2.6, 21.9, 0.7], [3.2, 2.5, 24.2, 0.8], [7.9, 2.2, 25.6, 1.4], [9.4, 2.5, 33.7, 0.9], [8.2, 2.6, 1.1, 0.6], [8.0, 2.6, 8.7, 0.6], [9.6, 2.6, 12.6, 0.5], [3.4, 2.6, 9.6, 0.5]]) {
  const l = new THREE.PointLight(0xfff1dc, 9 * k, 11, 1.8); l.position.set(x, y, z); l.userData.k = k; scene.add(l); lamps.push(l);
}

/* ---------------- أسماء الغرف (العرض العلوي + الشريط) ---------------- */
const ROOMS = [
  ['المعيشة', 0.2, 2.2, 6.09, 11.7], ['المطبخ', 6.29, 2.2, 11.54, 7.7], ['الغسيل', 4.19, 0.2, 6.09, 2.0], ['موزع الخدمة', 6.29, 0.2, 9.04, 2.0],
  ['غرفة العاملة', 9.24, 0.2, 11.64, 2.0], ['حمام', 11.84, 0.2, 13.04, 2.0], ['المغاسل', 6.29, 7.9, 9.24, 9.5], ['حمام', 9.44, 7.9, 11.54, 9.5],
  ['الدرج والمصعد', 6.29, 9.7, 11.54, 13.5], ['الصالة', 4.19, 11.7, 11.54, 16.5], ['الطعام', 4.19, 16.7, 11.54, 20.7], ['الفناء الداخلي', 0.2, 11.9, 3.99, 20.7],
  ['حمام الضيوف', 9.34, 20.9, 11.54, 22.9], ['الممر', 4.19, 20.9, 9.14, 22.9], ['بهو المدخل', 2.2, 20.9, 4.19, 27.1], ['مجلس الرجال', 4.19, 23.1, 11.54, 28.1],
  ['مجلس خارجي', 7.54, 32.0, 11.54, 35.82], ['مغاسل الملحق', 7.54, 30.0, 11.54, 31.8], ['المنور', 0.2, 0.2, 3.99, 2.0], ['موقف السيارة', 0.3, 30.0, 3.7, 35.8],
  ['الحديقة الأمامية', 0.2, 27.3, 13.04, 35.82], ['الارتداد الجانبي', 11.74, 2.2, 13.04, 30], ['الارتداد الجانبي', 0.2, 20.9, 2.0, 27.3],
];
function label(text, x, z, big) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.font = '600 ' + (big ? 58 : 50) + 'px "Readex Pro","Segoe UI",Tahoma,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  const tw = Math.min(490, g.measureText(text).width + 56);
  g.fillStyle = 'rgba(16,32,58,0.86)'; g.beginPath(); g.roundRect(256 - tw / 2, 20, tw, 88, 44); g.fill();
  g.fillStyle = '#f6f1e4'; g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); const k = big ? 3.6 : 2.6;
  s.scale.set(k, k / 4, 1); s.position.set(x, 4.2, z); s.renderOrder = 10; labels.add(s);
}
ROOMS.slice(0, 20).forEach(([n, x0, z0, x1, z1]) => { if (n === 'حمام' || n === 'حمام الضيوف' || n === 'مغاسل الملحق' || n === 'المغاسل') return; label(n, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) * (z1 - z0) > 20); });
const marker = new THREE.Group(); { const m = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 20), new THREE.MeshBasicMaterial({ color: 0xe0562f, depthTest: false })); m.rotation.x = -PI / 2; m.renderOrder = 11; marker.add(m); const d = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 28), new THREE.MeshBasicMaterial({ color: 0xe0562f, depthTest: false, side: THREE.DoubleSide })); d.rotation.x = -PI / 2; d.renderOrder = 11; marker.add(d); }
marker.visible = false; scene.add(marker);

/* ============================================================
   تبديل النمط
   ============================================================ */
function applyStyle(name) {
  style = name; const s = STYLES[name];
  for (const k in s.c) M[k].color.set(s.c[k]);
  M.floor.map = TEX[s.floorTex]; M.floor.roughness = s.floorRough; M.floor.needsUpdate = true;
  M.stone.roughness = s.stoneRough; M.metal.metalness = 0.9; M.metal.roughness = name === 'luxe' ? 0.22 : 0.35;
  M.lampShade.emissive.set(s.light);
  for (const l of lamps) { l.color.set(s.light); l.intensity = 9 * l.userData.k * s.lightK; }
  for (const r of rugs) { r.draw(r.c.getContext('2d'), r.c.width, r.c.height, name, r.seed); r.t.needsUpdate = true; }
  for (const a of arts) { a.draw(a.c.getContext('2d'), a.c.width, a.c.height, name, a.seed); a.t.needsUpdate = true; }
  document.querySelectorAll('[data-style]').forEach(b => b.setAttribute('aria-pressed', b.dataset.style === name));
}

/* ============================================================
   الحركة والتحكم
   ============================================================ */
const cam = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 400);
const topCam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 1, 400); topCam.up.set(0, 0, -1);
const pos = new THREE.Vector3(4.6, 1.62, 33.6); let yaw = 0.22, pitch = -0.02;
let topMode = false; const top = { x: PW / 2, z: PD / 2, h: 60 };
const keys = new Set(); let started = false;
const joy = { id: null, sx: 0, sy: 0, x: 0, y: 0 }, look = { id: null, x: 0, y: 0 };
const $ = id => document.getElementById(id);

const SPOTS = {
  entry: [4.6, 33.6, 0.22], hall: [3.2, 26.4, 0], majlis: [4.8, 25.6, -PI / 2], living: [5.4, 10.9, 0.55], reading: [5.3, 8.7, 1.9], kitchen: [6.95, 7.0, -0.75],
  dining: [4.95, 20.2, -0.9], court: [3.3, 20.0, 0.5], maid: [9.5, 1.6, -1.1], annex: [8.1, 32.6, -2.2], stairs: [5.2, 14.6, -1.45],
};
function goTo(k) { const s = SPOTS[k]; if (!s) return; pos.x = s[0]; pos.z = s[1]; yaw = s[2]; pitch = -0.04; if (topMode) setTop(false); }

function blocked(x, z) { const r = 0.2; if (x < 0.4 || x > PW - 0.4 || z < 0.4 || z > PD - 0.4) return true; for (const c of cols) if (x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r) return true; return false; }
function fitTop() { const t = Math.tan(topCam.fov * PI / 360); top.h = Math.max((PD + 3) / (2 * t), (PW + 3) / (2 * t * topCam.aspect)); top.x = PW / 2; top.z = PD / 2; }
function setTop(v) {
  topMode = v; roof.visible = !v; labels.visible = v; marker.visible = v;
  if (v) { fitTop(); if (document.pointerLockElement) document.exitPointerLock(); }
  renderer.shadowMap.needsUpdate = true;
  $('topBtn').setAttribute('aria-pressed', v); $('topBtn').querySelector('span').textContent = v ? 'العودة للتجول' : 'عرض علوي';
  document.body.classList.toggle('top', v);
}

addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT') return;
  keys.add(e.code);
  if (e.code === 'KeyT') setTop(!topMode);
  if (e.code === 'Digit1') applyStyle('modern'); if (e.code === 'Digit2') applyStyle('scandi'); if (e.code === 'Digit3') applyStyle('luxe');
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

let dragging = false, lastX = 0, lastY = 0, pinch = 0, lastTap = 0; const touches = new Map();
function lockPointer() { if (isTouch || topMode) return; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (topMode) { const now = performance.now(); if (touches.size === 1 && now - lastTap < 320) teleportAt(e.clientX, e.clientY); lastTap = now; if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } return; }
    if (e.clientX < innerWidth * 0.45 && joy.id === null) { joy.id = e.pointerId; joy.sx = e.clientX; joy.sy = e.clientY; joy.x = joy.y = 0; const j = $('joy'); j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.classList.add('on'); }
    else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
  } else { dragging = true; lastX = e.clientX; lastY = e.clientY; if (!topMode) lockPointer(); }
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') {
    const t = touches.get(e.pointerId); if (!t) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; t.x = e.clientX; t.y = e.clientY;
    if (topMode) {
      if (touches.size >= 2) { const [a, b] = [...touches.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) top.h = THREE.MathUtils.clamp(top.h * pinch / d, 8, 110); pinch = d; }
      else panTop(dx, dy); return;
    }
    if (e.pointerId === joy.id) { let jx = e.clientX - joy.sx, jy = e.clientY - joy.sy; const m = Math.hypot(jx, jy), mx = 55; if (m > mx) { jx *= mx / m; jy *= mx / m; } joy.x = jx / mx; joy.y = jy / mx; $('knob').style.transform = `translate(${jx}px,${jy}px)`; }
    else if (e.pointerId === look.id) { yaw -= dx * 0.005; pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -1.3, 1.3); }
    return;
  }
  if (topMode) { if (dragging) panTop(e.clientX - lastX, e.clientY - lastY); lastX = e.clientX; lastY = e.clientY; return; }
  let dx, dy; if (document.pointerLockElement === canvas) { dx = e.movementX; dy = e.movementY; } else if (dragging) { dx = e.clientX - lastX; dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; } else return;
  yaw -= dx * 0.0023; pitch = THREE.MathUtils.clamp(pitch - dy * 0.0023, -1.4, 1.4);
});
const up = e => { touches.delete(e.pointerId); pinch = 0; dragging = false; if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joy').classList.remove('on'); $('knob').style.transform = ''; } if (e.pointerId === look.id) look.id = null; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { if (topMode) { top.h = THREE.MathUtils.clamp(top.h * (1 + Math.sign(e.deltaY) * 0.1), 8, 110); e.preventDefault(); } }, { passive: false });
canvas.addEventListener('dblclick', e => { if (topMode) teleportAt(e.clientX, e.clientY); });
function panTop(dx, dy) { const k = 2 * top.h * Math.tan(topCam.fov * PI / 360) / innerHeight; top.x = THREE.MathUtils.clamp(top.x - dx * k, -4, PW + 4); top.z = THREE.MathUtils.clamp(top.z - dy * k, -4, PD + 4); }
const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
function teleportAt(cx, cy) {
  ray.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1), topCam);
  if (!ray.ray.intersectPlane(ground, hit)) return;
  let best = null, bd = 1e9; for (let a = 0; a < 6.3; a += 0.4) for (let r = 0; r < 1.6; r += 0.2) { const x = hit.x + Math.cos(a) * r, z = hit.z + Math.sin(a) * r; if (!blocked(x, z) && r < bd) { bd = r; best = [x, z]; } }
  if (best) { pos.x = best[0]; pos.z = best[1]; setTop(false); }
}

$('topBtn').addEventListener('click', () => setTop(!topMode));
document.querySelectorAll('[data-style]').forEach(b => b.addEventListener('click', () => applyStyle(b.dataset.style)));
$('rooms').addEventListener('change', e => { goTo(e.target.value); e.target.value = ''; e.target.blur(); });
$('go').addEventListener('click', () => { started = true; document.body.classList.add('started'); lockPointer(); });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = topCam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); topCam.updateProjectionMatrix(); if (topMode) fitTop(); });

let roomName = '';
function currentRoom() { for (const [n, x0, z0, x1, z1] of ROOMS) if (pos.x >= x0 && pos.x <= x1 && pos.z >= z0 && pos.z <= z1) return n; return 'خارج المنزل'; }

const clock = new THREE.Clock(); let acc = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!topMode) {
    let f = 0, s = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
    if (keys.has('KeyD')) s += 1; if (keys.has('KeyA')) s -= 1;
    if (keys.has('ArrowLeft')) yaw += dt * 1.8; if (keys.has('ArrowRight')) yaw -= dt * 1.8;
    f -= joy.y; s += joy.x;
    const m = Math.hypot(f, s);
    if (m > 0.01) {
      const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.2 : 2.7) * Math.min(1, m) / m * dt;
      const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp, dz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp;
      const free = blocked(pos.x, pos.z);
      if (free || !blocked(pos.x + dx, pos.z)) pos.x += dx;
      if (free || !blocked(pos.x, pos.z + dz)) pos.z += dz;
    }
    cam.position.copy(pos); cam.rotation.set(pitch, yaw, 0, 'YXZ');
    renderer.render(scene, cam);
  } else {
    topCam.position.set(top.x, top.h, top.z + 0.001); topCam.lookAt(top.x, 0, top.z);
    marker.position.set(pos.x, 3.6, pos.z); marker.rotation.y = yaw;
    renderer.render(scene, topCam);
  }
  acc += dt; if (acc > 0.25) { acc = 0; const n = currentRoom(); if (n !== roomName) { roomName = n; $('room').textContent = n; } }
  requestAnimationFrame(frame);
}

applyStyle('modern');
renderer.shadowMap.needsUpdate = true;
if (location.hash === '#top') setTop(true);
window.__tour = { goTo, setTop, applyStyle, pos, set: (x, z, y, p = 0) => { pos.x = x; pos.z = z; yaw = y; pitch = p; } };
frame();
