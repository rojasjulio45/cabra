// El Refrigerador: dos puertas, la de arriba es la cara y la de abajo se abre de verdad.
import * as T from 'three';
import { mat, V, malla, bola, caps, cuerno, grupo, lienzo, raqueta } from './piezas.js';

/** Caja de esquinas redondas, centrada en x y z y apoyada en y = 0. */
function caja(w, h, f, r, b = 0.03) {
  const s = new T.Shape(), x = w / 2 - b, y0 = b, y1 = h - b; s.moveTo(-x + r, y0); s.lineTo(x - r, y0); s.quadraticCurveTo(x, y0, x, y0 + r); s.lineTo(x, y1 - r); s.quadraticCurveTo(x, y1, x - r, y1); s.lineTo(-x + r, y1); s.quadraticCurveTo(-x, y1, -x, y1 - r); s.lineTo(-x, y0 + r); s.quadraticCurveTo(-x, y0, -x + r, y0);
  const g = new T.ExtrudeGeometry(s, { depth: f - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 8 }); g.translate(0, 0, -f / 2 + b); return g;
}
const placa = (padre, t, w, h, x, y, z, giro = 0) => { const m = malla(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 0.8, transparent: true, side: T.DoubleSide }), x, y, z, padre); m.castShadow = false; m.rotation.z = giro; return m; };

export function refri() {
  const lata = mat('#8fcfd3', { roughness: 0.28, metalness: 0.08 }), borde = mat('#6fb3b9', { roughness: 0.4 }), cromo = mat('#e6ecee', { roughness: 0.2, metalness: 0.75 }), goma = mat('#26343a', { roughness: 0.9 }), blanco = mat('#ffffff', { roughness: 0.6 }), negro = mat('#14171a', { roughness: 0.25 }), rojo = mat('#d5392c', { roughness: 0.7 }), ducto = mat('#aeb9bd', { roughness: 0.45, metalness: 0.35 });
  const raiz = new T.Group(), H = 0.6, cuerpo = grupo(raiz, 0, H, 0), W = 1.04, F = 0.66, AB = 1.12;
  const pecho = malla(caja(W, AB, F, 0.1), lata, 0, -0.08, -0.05, cuerpo);
  // adentro: luz, repisas y lo que todo refrigerador deportista guarda
  const luz = new T.MeshStandardMaterial({ color: '#f7fbff', emissive: '#dff3ff', emissiveIntensity: 0, roughness: 0.6 }), dentro = grupo(cuerpo, 0, -0.08, 0.285); malla(new T.PlaneGeometry(W - 0.14, AB - 0.14), luz, 0, AB / 2, 0, dentro).castShadow = false;
  for (const y of [0.34, 0.66]) malla(new T.BoxGeometry(W - 0.16, 0.018, 0.09), cromo, 0, y, 0.05, dentro);
  const pel = mat('#d9ee3f', { roughness: 0.7 }), queso = mat('#f2b83a'), vidrio = mat('#2f7a4b', { roughness: 0.2 }), leche = mat('#fdfdf8');
  for (const [x, y] of [[-0.34, 0.4], [-0.24, 0.4], [-0.29, 0.485]]) bola(dentro, pel, x, y, 0.05, 0.048); for (const x of [0.05, 0.16]) { malla(new T.CylinderGeometry(0.04, 0.04, 0.16, 14), vidrio, x, 0.43, 0.05, dentro); malla(new T.CylinderGeometry(0.015, 0.028, 0.08, 12), vidrio, x, 0.54, 0.05, dentro); }
  malla(new T.BoxGeometry(0.1, 0.2, 0.08), leche, 0.32, 0.45, 0.05, dentro); malla(new T.CylinderGeometry(0.1, 0.1, 0.08, 20, 1, false, 0, 4.9), queso, -0.22, 0.72, 0.05, dentro).scale.z = 0.45; for (let i = 0; i < 5; i++) malla(new T.BoxGeometry(0.075, 0.075, 0.075), new T.MeshStandardMaterial({ color: '#d4f3ff', roughness: 0.1, transparent: true, opacity: 0.75 }), 0.06 + (i % 3) * 0.1, 0.72 + (i > 2) * 0.08, 0.05, dentro).rotation.y = i;
  for (const x of [-0.28, -0.1, 0.1, 0.28]) bola(dentro, x > 0 ? rojo : vidrio, x, 0.14, 0.04, 0.07, 0.07, 0.05);
  const puerta = grupo(cuerpo, W / 2 - 0.02, -0.08, 0.35), hoja = malla(caja(W - 0.02, AB - 0.02, 0.13, 0.1), lata, -(W / 2 - 0.02), 0.01, 0, puerta); hoja.name = 'hoja'; malla(caja(W - 0.05, AB - 0.05, 0.03, 0.1, 0.01), goma, -(W / 2 - 0.02), 0.025, -0.07, puerta);
  const man = grupo(puerta, -(W - 0.13), 0, 0.075); caps(man, cromo, 0.026, 0.34, 0, 0.72, 0.045); for (const y of [0.56, 0.88]) malla(new T.CylinderGeometry(0.02, 0.02, 0.06, 10), cromo, 0, y, 0.02, man).rotation.x = Math.PI / 2;
  // imanes y el papelito de la puerta
  placa(puerta, lienzo(256, 300, g => { g.fillStyle = '#fff7cf'; g.fillRect(0, 0, 256, 300); g.fillStyle = '#2a3d8f'; g.font = '600 42px "Barlow Semi Condensed",sans-serif'; ['Comprar:', 'hielo', 'pelotas', 'más hielo'].forEach((t, i) => g.fillText(t, 26, 62 + i * 62)); g.strokeStyle = '#d5392c'; g.lineWidth = 7; g.beginPath(); g.moveTo(20, 172); g.lineTo(150, 168); g.stroke(); }), 0.27, 0.32, -0.36, 0.56, 0.072, -0.07); bola(puerta, rojo, -0.35, 0.71, 0.08, 0.03, 0.03, 0.018);
  bola(puerta, pel, -0.7, 0.36, 0.075, 0.07, 0.07, 0.025); bola(puerta, mat('#ef8a2c'), -0.2, 0.25, 0.075, 0.055, 0.055, 0.025); bola(puerta, vidrio, -0.17, 0.31, 0.078, 0.028, 0.012, 0.012);
  // espalda: rejilla, motor, nombre y el cable que hace de cola
  for (let i = 0; i < 7; i++) malla(new T.BoxGeometry(W - 0.26, 0.018, 0.02), goma, 0, 0.26 + i * 0.065, -0.395, cuerpo).castShadow = false; for (const x of [-0.36, 0, 0.36]) malla(new T.BoxGeometry(0.018, 0.44, 0.02), goma, x, 0.455, -0.4, cuerpo).castShadow = false;
  const motor = malla(new T.CylinderGeometry(0.1, 0.1, 0.4, 18), goma, 0, 0.08, -0.38, cuerpo); motor.rotation.z = Math.PI / 2; const nom = placa(cuerpo, lienzo(512, 160, g => { g.clearRect(0, 0, 512, 160); g.fillStyle = '#d5392c'; g.font = '124px "Alfa Slab One",Impact,sans-serif'; g.textAlign = 'center'; g.fillText('REFRI', 256, 124); }), 0.78, 0.25, 0, 0.85, -0.386); nom.rotation.y = Math.PI;
  const cola = grupo(cuerpo, 0.2, 0.05, -0.42); cuerno(cola, negro, [[0, 0, 0], [0.02, -0.18, -0.14], [0.05, -0.12, -0.34], [0, 0.1, -0.42], [-0.05, 0.24, -0.36]], 0.018, 0.018); const ench = grupo(cola, -0.05, 0.25, -0.355); ench.rotation.x = 0.5; malla(new T.CylinderGeometry(0.05, 0.035, 0.09, 14), negro, 0, 0.03, 0, ench); for (const x of [-0.02, 0.02]) malla(new T.CylinderGeometry(0.007, 0.007, 0.07, 8), cromo, x, 0.1, 0, ench);
  // la cara es el congelador
  const cab = grupo(cuerpo, 0, AB - 0.06, 0), cr = grupo(cab, 0, 0, 0), hc = 0.62; malla(caja(W, hc, F, 0.1), lata, 0, 0, -0.05, cr); malla(caja(W - 0.02, hc - 0.02, 0.13, 0.1), lata, 0, 0.01, 0.35, cr); malla(caja(W - 0.05, hc - 0.04, 0.03, 0.1, 0.01), goma, 0, 0.02, 0.28, cr); malla(new T.BoxGeometry(W - 0.16, 0.03, F - 0.12), goma, 0, -0.005, -0.03, cr);
  const vin = malla(caja(W + 0.035, 0.12, F + 0.18, 0.05, 0.02), rojo, 0, hc - 0.2, 0.035, cr); vin.name = 'vincha'; malla(caja(W + 0.045, 0.03, F + 0.19, 0.013, 0.006), blanco, 0, hc - 0.155, 0.035, cr);
  for (const s of [-1, 1]) {
    const oj = grupo(cr, s * 0.17, 0.285, 0.415); bola(oj, blanco, 0, 0, 0, 0.095, 0.105, 0.045); bola(oj, negro, -s * 0.018, -0.01, 0.035, 0.046, 0.052, 0.018); bola(oj, blanco, -s * 0.018 + 0.018, 0.015, 0.05, 0.014, 0.014, 0.006); const par = bola(oj, borde, 0, 0.052, 0.006, 0.102, 0.062, 0.05); par.rotation.z = s * 0.12;
    bola(cr, mat('#f0a7a0'), s * 0.33, 0.17, 0.41, 0.055, 0.035, 0.012);
  }
  cuerno(cr, negro, [[-0.15, 0.13, 0.42], [-0.06, 0.085, 0.428], [0.06, 0.085, 0.428], [0.17, 0.15, 0.42]], 0.016, 0.016); const mc = grupo(cr, -(W / 2 - 0.09), 0, 0.42); caps(mc, cromo, 0.022, 0.15, 0, 0.2, 0.04); for (const y of [0.13, 0.27]) malla(new T.CylinderGeometry(0.016, 0.016, 0.05, 10), cromo, 0, y, 0.015, mc).rotation.x = Math.PI / 2;
  const tubo = (p, r, l, n) => { caps(p, ducto, r, l, 0, -l / 2 - 0.02, 0); const g = new T.TorusGeometry(r, 0.016, 8, 20); for (let i = 0; i <= n; i++) malla(g, ducto, 0, -0.02 - (l * i) / n, 0, p).rotation.x = Math.PI / 2; };
  const brazo = s => { const b = grupo(cuerpo, s * (W / 2 + 0.06), 0.8, 0); bola(b, borde, 0, 0, 0, 0.11, 0.12, 0.12); tubo(b, 0.07, 0.36, 6); const c = grupo(b, 0, -0.42, 0); tubo(c, 0.066, 0.26, 5); malla(new T.CylinderGeometry(0.098, 0.098, 0.09, 18), rojo, 0, -0.27, 0, c); bola(c, blanco, 0, -0.4, 0, 0.1, 0.115, 0.1); return { b, codo: c }; };
  const pierna = s => { const p = grupo(raiz, s * 0.27, H, 0); tubo(p, 0.085, 0.16, 3); const r = grupo(p, 0, -0.24, 0); malla(new T.CylinderGeometry(0.1, 0.095, 0.2, 18), blanco, 0, -0.1, 0, r); malla(new T.CylinderGeometry(0.103, 0.103, 0.035, 18), rojo, 0, -0.05, 0, r); bola(r, blanco, 0, -0.27, 0.07, 0.14, 0.09, 0.23); malla(new T.BoxGeometry(0.25, 0.035, 0.42), rojo, 0, -0.335, 0.07, r); return { p, rodilla: r }; };
  const frio = Array.from({ length: 6 }, () => { const m = malla(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: '#eefaff', transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0, cuerpo); m.castShadow = m.receiveShadow = false; m.visible = false; return m; });
  const A = { raiz, cuerpo, pecho, cab, cr, cola, puerta, dentro, luz, frio, H, der: brazo(-1), izq: brazo(1), pd: pierna(-1), pi: pierna(1), paso: 0.8, est: { salto: 0.24, codo: 0.8, fase: 2, cuello: 0.35, mano: 0.42, saca: 'hielo', desde: 1 } };
  raqueta(A.der.codo, -0.46, '#d5392c'); A.vaso = grupo(A.izq.codo); const cubo = malla(caja(0.17, 0.17, 0.17, 0.03, 0.02), new T.MeshStandardMaterial({ color: '#cdf1ff', roughness: 0.08, transparent: true, opacity: 0.8 }), 0, 0.02, 0, A.vaso); cubo.rotation.y = 0.5; return A;
}
