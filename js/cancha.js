// Cancha de arcilla, red, letreros, público, jueza de silla y la cordillera al fondo.
import * as T from 'three';
import { ANCHO, LARGO, SAQUE, RED } from './fisica.js';

const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.95, ...o });
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const caja = (padre, m, w, h, d, x, y, z, sombra = true) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o; };
const semilla = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

function arcilla() {
  const r = semilla(9);
  return lienzo(1024, 2048, (g, w, h) => {
    g.fillStyle = '#b75330'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.globalAlpha = 0.035; g.fillStyle = r() < 0.5 ? '#8c3416' : '#e58a57'; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 190, 20 + r() * 90, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 9000; i++) { g.globalAlpha = 0.1 + r() * 0.14; g.fillStyle = r() < 0.55 ? '#97401f' : '#eaa070'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
    g.globalAlpha = 0.07; g.strokeStyle = '#f2b58d'; for (let i = 0; i < 90; i++) { g.lineWidth = 1 + r() * 2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r() * 80 - 40, y + 40, x + r() * 120 - 60, y + 60 + r() * 90); g.stroke(); }
  });
}
function cielo() {
  const r = semilla(4);
  return lienzo(4096, 512, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#3f8fd0'); d.addColorStop(0.55, '#a9d6ea'); d.addColorStop(0.8, '#ffe3b8'); d.addColorStop(1, '#ffd39a'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { const x = r() * w, y = 40 + r() * 110; g.globalAlpha = 0.5; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(x + k * 24 - 70, y + Math.sin(k * 1.3) * 7, 38, 13, 0, 0, 7); g.fill(); } } g.globalAlpha = 1;
    const sierra = (base, alto, col, nieve, paso) => { const P = []; let y = base - alto * 0.5; for (let x = -paso; x <= w + paso; x += paso) { y += (r() - 0.5) * alto * 0.75; y = Math.max(base - alto, Math.min(base - alto * 0.18, y)); P.push([x, y]); } P[P.length - 1][1] = P[1][1]; P[P.length - 2][1] = P[0][1];
      g.fillStyle = col; g.beginPath(); g.moveTo(-paso, h); for (const p of P) g.lineTo(...p); g.lineTo(w + paso, h); g.fill();
      if (nieve) for (let i = 1; i < P.length - 1; i++) if (P[i][1] < P[i - 1][1] && P[i][1] < P[i + 1][1]) { const [x, y0] = P[i], q = 0.62, a = P[i - 1], b = P[i + 1]; g.fillStyle = '#fdfaf4'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (b[0] - x) * q, y0 + (b[1] - y0) * q); g.lineTo(x + (b[0] - x) * 0.18, y0 + (b[1] - y0) * 0.3 + 6); g.lineTo(x, y0 + 26); g.lineTo(x + (a[0] - x) * 0.2, y0 + (a[1] - y0) * 0.28); g.lineTo(x + (a[0] - x) * q, y0 + (a[1] - y0) * q); g.fill(); } };
    sierra(415, 215, '#8f97bd', true, 58); sierra(430, 130, '#73799f', true, 44); sierra(450, 80, '#5c6f6a', false, 30);
  });
}
const AVISOS = ['QUESOS LA CABRA', 'WHISKY EL PRIMATE', 'PASTO FRESCO', 'BASTONES McGORILA', 'COPA CABRA Y GORILA', 'MOSTACHOS FINOS'];
const letrero = (i, w, h) => lienzo(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = ['#123f33', '#0f3630'][i % 2]; g.fillRect(0, 0, W, H); g.fillStyle = '#fff2d8'; let s = H * 0.62; g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = `${s}px "Alfa Slab One",Impact,sans-serif`; s *= 0.95; } while (g.measureText(AVISOS[i % 6]).width > W * 0.88); g.fillText(AVISOS[i % 6], W / 2, H * 0.54); });

export function creaCancha(escena) {
  const g = new T.Group(); escena.add(g); const r = semilla(21);
  const suelo = new T.Mesh(new T.PlaneGeometry(26, 52), new T.MeshStandardMaterial({ map: arcilla(), roughness: 1 })); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; g.add(suelo);
  const cal = new T.MeshStandardMaterial({ color: '#fff8ea', roughness: 1 }), L = (w, d, x, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), cal); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.receiveShadow = true; g.add(m); }, e = 0.09;
  for (const s of [-1, 1]) { L(e, LARGO * 2 + e, s * ANCHO, 0); L(ANCHO * 2, e * 1.4, 0, s * LARGO); L(ANCHO * 2, e, 0, s * SAQUE); L(e, 0.25, 0, s * (LARGO - 0.15)); } L(e, SAQUE * 2, 0, 0);
  // red
  const tex = lienzo(64, 64, c => { c.clearRect(0, 0, 64, 64); c.strokeStyle = '#1c1c1c'; c.lineWidth = 5; c.strokeRect(0, 0, 64, 64); }); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(74, 7);
  const an = ANCHO * 2 + 1.7, malla = new T.Mesh(new T.PlaneGeometry(an, RED), new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, opacity: 0.8 })); malla.position.y = RED / 2; g.add(malla);
  caja(g, mat('#ffffff', { roughness: 0.7 }), an, 0.09, 0.035, 0, RED, 0); caja(g, mat('#ffffff'), 0.06, RED, 0.03, 0, RED / 2, 0);
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, RED + 0.12, 14), mat('#1c4a3a', { roughness: 0.5 })); p.position.set(s * an / 2, RED / 2, 0); p.castShadow = true; g.add(p); }
  // letreros y tribunas
  const verde = mat('#123f33'), cemento = mat('#d9cbb4'), fondo = -19.5; let n = 0;
  const panel = (w, x, z, ry) => { const m = new T.Mesh(new T.BoxGeometry(w, 1.15, 0.12), [verde, verde, verde, verde, new T.MeshStandardMaterial({ map: letrero(n, w, 1.15), roughness: 0.8 }), verde]); n++; m.position.set(x, 0.575, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); };
  for (let i = -1; i <= 1; i++) panel(6.6, i * 6.7, fondo, 0); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) panel(6.6, s * 10.2, -15.6 + i * 6.7, -s * Math.PI / 2);
  const sitios = []; for (let f = 0; f < 5; f++) { caja(g, cemento, 24, 0.75, 1.15, 0, 0.6 + f * 0.62, fondo - 0.9 - f * 1.15, false); for (let i = 0; i < 25; i++) if (r() < 0.86) sitios.push([-11.4 + i * 0.95 + r() * 0.2, 0.98 + f * 0.62, fondo - 0.9 - f * 1.15, 0]); }
  for (const s of [-1, 1]) for (let f = 0; f < 4; f++) { const x = s * (11.1 + f * 1.15); caja(g, cemento, 1.15, 0.75, 36, x, 0.6 + f * 0.62, -3, false); for (let i = 0; i < 34; i++) if (r() < 0.84) sitios.push([x, 0.98 + f * 0.62, -20 + i * 1.02 + r() * 0.2, -s * Math.PI / 2]); }
  const N = sitios.length, cuerpos = new T.InstancedMesh(new T.CapsuleGeometry(0.23, 0.34, 4, 10), mat('#ffffff'), N), caras = new T.InstancedMesh(new T.SphereGeometry(0.17, 12, 10), mat('#ffffff'), N), ropa = ['#f4efe3', '#2f5f9e', '#e0b53c', '#c43d33', '#27323f', '#8fb8d6', '#e98e6b', '#5f8f5a'], piel = ['#f0c9a4', '#d9a273', '#a86d45', '#6f452c', '#e6b98f'], c = new T.Color();
  sitios.forEach((_, i) => { cuerpos.setColorAt(i, c.set(ropa[(r() * ropa.length) | 0])); caras.setColorAt(i, c.set(piel[(r() * piel.length) | 0])); }); cuerpos.frustumCulled = caras.frustumCulled = false; g.add(cuerpos, caras);
  const M = new T.Matrix4(), fase = sitios.map(() => r() * 6.28), gana = sitios.map(() => 0.6 + r() * 0.8);
  const publico = (t, euforia, bx = 0) => { sitios.forEach(([x, y, z], i) => { const s = Math.max(0, Math.sin(t * 9 * gana[i] + fase[i])) * 0.42 * euforia + Math.sin(t * 1.6 + fase[i]) * 0.012, m = (bx - x) * 0.004; M.makeRotationZ(z < fondo ? -m : 0).setPosition(x, y + s, z); cuerpos.setMatrixAt(i, M); M.identity().setPosition(x + m * 3, y + s + 0.5, z); caras.setMatrixAt(i, M); }); cuerpos.instanceMatrix.needsUpdate = caras.instanceMatrix.needsUpdate = true; };
  // jueza de silla: una tortuga, sin apuro
  const silla = new T.Group(); silla.position.set(-6.3, 0, 0); silla.rotation.y = Math.PI / 2; g.add(silla); const fierro = mat('#f5efe0', { roughness: 0.5 });
  for (const [x, z] of [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.4], [0.4, 0.4]]) caja(silla, fierro, 0.07, 1.9, 0.07, x, 0.95, z); for (let i = 0; i < 4; i++) caja(silla, fierro, 0.8, 0.05, 0.05, 0, 0.35 + i * 0.4, 0.42); caja(silla, verde, 0.95, 0.09, 0.9, 0, 1.92, 0); caja(silla, verde, 0.95, 0.8, 0.08, 0, 2.3, -0.42);
  const e2 = (m, x, y, z, sx, sy, sz, p = silla) => { const o = new T.Mesh(new T.SphereGeometry(1, 20, 14), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; }, pielT = mat('#8fae5b'), capa = mat('#5a6b34');
  e2(capa, 0, 2.3, -0.06, 0.38, 0.42, 0.3); e2(mat('#e6d9a4'), 0, 2.28, 0.1, 0.29, 0.34, 0.2); const cab = new T.Group(); cab.position.set(0, 2.82, 0.1); silla.add(cab); e2(pielT, 0, -0.1, -0.02, 0.09, 0.16, 0.09, cab); e2(pielT, 0, 0.1, 0.03, 0.16, 0.14, 0.19, cab);
  for (const s of [-1, 1]) { e2(mat('#ffffff'), s * 0.085, 0.15, 0.15, 0.045, 0.045, 0.04, cab); e2(mat('#15150f'), s * 0.088, 0.145, 0.186, 0.02, 0.024, 0.014, cab); e2(pielT, s * 0.32, 2.12, 0.28, 0.08, 0.07, 0.17); } const vis = new T.Mesh(new T.CylinderGeometry(0.17, 0.24, 0.05, 20), mat('#ffffff')); vis.position.set(0, 0.2, 0.09); cab.add(vis);
  // bastón apoyado en la silla y cordillera
  const madera = mat('#6e4022', { roughness: 0.45 }), bas = new T.Group(); bas.position.set(-5.7, 0, 0.62); bas.rotation.z = 0.28; g.add(bas); const palo = new T.Mesh(new T.CylinderGeometry(0.03, 0.025, 1.25, 10), madera); palo.position.y = 0.63; palo.castShadow = true; const mango = new T.Mesh(new T.TorusGeometry(0.11, 0.03, 8, 18, Math.PI), madera); mango.position.set(0.11, 1.25, 0); bas.add(palo, mango);
  const domo = new T.Mesh(new T.CylinderGeometry(90, 90, 62, 48, 1, true), new T.MeshBasicMaterial({ map: cielo(), side: T.BackSide, fog: false })); domo.position.y = 22; domo.rotation.y = 0.9; g.add(domo);
  const pasto = new T.Mesh(new T.PlaneGeometry(180, 180), mat('#5f7f49')); pasto.rotation.x = -Math.PI / 2; pasto.position.y = -0.05; g.add(pasto);
  return { publico, jueza: cab };
}
