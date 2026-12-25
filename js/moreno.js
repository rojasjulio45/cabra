// El Moreno: chico, del lago Tahoe. Trenzas, camisa de cintas y vincha tejida con triángulos, como los canastos washoe.
import * as T from 'three';
import { mat, V, malla, bola, caps, cuerno, grupo, lienzo, raqueta } from './piezas.js';

/** Una sola pieza, para que no se marque la unión de la mandíbula. */
function craneo() {
  const g = new T.SphereGeometry(1, 40, 30), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), b = Math.max(0, -y - 0.15) / 0.85, r = Math.pow(1 - y * y + 1e-6, -0.13 * Math.min(1, b * 1.6)); a.setXYZ(i, x * 0.2 * (1 - 0.1 * b) * r, y * (y < 0 ? 0.238 : 0.225), z * (z > 0 ? 0.2 + 0.012 * b : 0.2 - 0.05 * b) * r); }
  g.computeVertexNormals(); return g;
}

export function moreno() {
  const piel = mat('#9a6240', { roughness: 0.7 }), labio = mat('#7f4433', { roughness: 0.6 }), pelo = mat('#17120f', { roughness: 0.42 }), blanco = mat('#ffffff', { roughness: 0.65 }), negro = mat('#120e0c', { roughness: 0.2 }), iris = mat('#4a2a17', { roughness: 0.3 }), agua = mat('#12808c', { roughness: 0.75 }), rojo = mat('#c8372b', { roughness: 0.7 }), ama = mat('#f2b631', { roughness: 0.7 }), cuero = mat('#c99a63', { roughness: 0.9 });
  const raiz = new T.Group(), H = 0.68, cuerpo = grupo(raiz, 0, H, 0);
  const trama = lienzo(512, 64, g => { g.fillStyle = '#f3e3c0'; g.fillRect(0, 0, 512, 64); for (let i = 0; i < 16; i++) { const x = i * 32; g.fillStyle = i % 2 ? '#a92f24' : '#1b1512'; g.beginPath(); g.moveTo(x, 54); g.lineTo(x + 16, 10); g.lineTo(x + 32, 54); g.fill(); } g.fillStyle = '#1b1512'; g.fillRect(0, 0, 512, 5); g.fillRect(0, 59, 512, 5); });
  // camisa de cintas, con el nombre en la espalda
  const tela = lienzo(1024, 512, g => { g.fillStyle = '#12808c'; g.fillRect(0, 0, 1024, 512); const cinta = (y, c, h) => { g.fillStyle = c; g.fillRect(0, y, 1024, h); }; cinta(150, '#c8372b', 20); cinta(174, '#f2b631', 20); cinta(198, '#f7ead0', 14); g.fillStyle = '#fff4dc'; g.font = '76px "Alfa Slab One",Impact,sans-serif'; g.textAlign = 'center'; g.fillText('MORENO', 512, 318); });
  const perfil = [[0.212, -0.08], [0.205, 0.02], [0.2, 0.14], [0.236, 0.27], [0.258, 0.355], [0.205, 0.43], [0.09, 0.475]].map(([x, y]) => new T.Vector2(x, y)), geo = new T.LatheGeometry(new T.SplineCurve(perfil).getPoints(28), 36, 0), uv = geo.attributes.uv, ps = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, (ps.getY(i) + 0.08) / 0.555);
  const pecho = malla(geo, new T.MeshStandardMaterial({ map: tela, roughness: 0.75, side: T.DoubleSide }), 0, 0, 0, cuerpo); pecho.scale.z = 0.76; pecho.name = 'camisa';
  for (const [s, c] of [[-1, rojo], [1, rojo], [-1, ama], [1, ama]]) { const x = s * (c === rojo ? 0.1 : 0.135); cuerno(cuerpo, c, [[x, 0.3, 0.168], [x * 1.05, 0.18, 0.165], [x * 1.12, 0.06, 0.17]], 0.012, 0.009); }
  const pantalon = malla(new T.CylinderGeometry(0.19, 0.192, 0.13, 26), blanco, 0, -0.085, 0, cuerpo); pantalon.scale.z = 0.72;
  for (let i = 0; i < 13; i++) { const a = -1.25 + (i * 2.5) / 12; bola(cuerpo, i % 3 === 0 ? rojo : i % 3 === 1 ? blanco : ama, Math.sin(a) * 0.12, 0.44 - Math.cos(a) * 0.06, Math.cos(a) * 0.12 + 0.02, 0.016); }
  const cab = grupo(cuerpo, 0, 0.48, 0); malla(new T.CylinderGeometry(0.068, 0.08, 0.13, 18), piel, 0, 0.02, 0, cab);
  const cr = grupo(cab, 0, 0.255, 0.015); cr.scale.setScalar(0.95); malla(craneo(), piel, 0, 0, 0, cr);
  // pelo partido al medio y dos trenzas largas
  for (const s of [-1, 1]) { const m = bola(cr, pelo, s * 0.045, 0.055, -0.03, 0.182, 0.212, 0.205); m.rotation.z = -s * 0.1; } bola(cr, pelo, 0, -0.03, -0.085, 0.19, 0.2, 0.15);
  const trenzas = [-1, 1].map(s => { const t = grupo(cr, s * 0.185, -0.07, 0.03); for (let i = 0; i < 7; i++) bola(t, pelo, (i % 2 ? 0.014 : -0.014) + s * 0.006 * i, -0.055 * i, 0.012 * i, 0.044 - i * 0.002, 0.04, 0.042 - i * 0.002); malla(new T.CylinderGeometry(0.036, 0.036, 0.055, 14), rojo, s * 0.042, -0.385, 0.085, t); bola(t, pelo, s * 0.045, -0.435, 0.09, 0.03, 0.045, 0.03); return t; });
  const vin = malla(new T.CylinderGeometry(0.238, 0.246, 0.068, 40, 1, true), new T.MeshStandardMaterial({ map: trama, roughness: 0.85, side: T.DoubleSide }), 0, 0.112, -0.022, cr); vin.scale.z = 1.0; vin.rotation.x = -0.1;
  for (const s of [-1, 1]) {
    const oj = grupo(cr, s * 0.074, 0.018, 0.172); bola(oj, blanco, 0, 0, 0, 0.04, 0.034, 0.028); bola(oj, iris, 0, 0, 0.018, 0.022, 0.024, 0.014); bola(oj, negro, 0, 0, 0.027, 0.012, 0.013, 0.008); bola(oj, blanco, 0.008, 0.009, 0.033, 0.005); bola(oj, piel, 0, 0.034, 0.002, 0.044, 0.014, 0.03);
    const ceja = malla(new T.CapsuleGeometry(0.0145, 0.06, 4, 8), pelo, s * 0.08, 0.066, 0.186, cr); ceja.rotation.z = Math.PI / 2 + s * 0.2; bola(cr, piel, s * 0.2, -0.01, -0.005, 0.024, 0.045, 0.034);
  }
  cuerno(cr, piel, [[0, 0.03, 0.188], [0, -0.012, 0.215], [0, -0.05, 0.222]], 0.018, 0.028); for (const s of [-1, 1]) bola(cr, piel, s * 0.02, -0.055, 0.205, 0.02, 0.017, 0.02);
  const risa = malla(new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), blanco, 0, -0.108, 0.163, cr); risa.scale.set(0.062, 0.034, 0.036); cuerno(cr, labio, [[-0.068, -0.103, 0.172], [-0.03, -0.108, 0.2], [0.03, -0.108, 0.2], [0.068, -0.103, 0.172]], 0.007, 0.007); cuerno(cr, labio, [[-0.064, -0.108, 0.172], [-0.03, -0.142, 0.19], [0.03, -0.142, 0.19], [0.064, -0.108, 0.172]], 0.008, 0.008);
  const brazo = s => { const b = grupo(cuerpo, s * 0.258, 0.37, 0); bola(b, agua, 0, -0.02, 0, 0.082, 0.095, 0.085); malla(new T.CylinderGeometry(0.072, 0.088, 0.15, 18), agua, 0, -0.085, 0, b); malla(new T.CylinderGeometry(0.0885, 0.09, 0.022, 18), rojo, 0, -0.15, 0, b); caps(b, piel, 0.056, 0.17, 0, -0.17, 0); const c = grupo(b, 0, -0.28, 0); caps(c, piel, 0.044, 0.17, 0, -0.11, 0); malla(new T.CylinderGeometry(0.056, 0.056, 0.065, 14), blanco, 0, -0.19, 0, c); bola(c, piel, 0, -0.275, 0, 0.052, 0.062, 0.05); return { b, codo: c }; };
  const pierna = s => { const p = grupo(raiz, s * 0.108, H, 0); malla(new T.CylinderGeometry(0.092, 0.101, 0.27, 20), blanco, 0, -0.13, 0, p); malla(new T.CylinderGeometry(0.1025, 0.1035, 0.03, 20), agua, 0, -0.245, 0, p); caps(p, piel, 0.069, 0.2, 0, -0.2, 0); const r = grupo(p, 0, -0.33, 0); bola(r, piel, 0, 0, 0, 0.066); cuerno(r, piel, [[0, 0.02, 0], [0, -0.1, -0.014], [0, -0.27, 0]], 0.064, 0.044); malla(new T.CylinderGeometry(0.058, 0.055, 0.1, 16), cuero, 0, -0.235, 0, r); bola(r, cuero, 0, -0.3, 0.05, 0.068, 0.05, 0.13); bola(r, rojo, 0, -0.262, 0.1, 0.03, 0.012, 0.035); return { p, rodilla: r }; };
  const A = { raiz, cuerpo, pecho, cab, cr, trenzas, H, der: brazo(-1), izq: brazo(1), pd: pierna(-1), pi: pierna(1), paso: 1.45, est: { salto: 0.62, codo: 0.9, fase: 3, mano: 0.27, vaso: [0, 0.05, 0.045], bebe: [0.0, 0.5, 0.33], saca: 'whisky', desde: 0.15 } };
  raqueta(A.der.codo, -0.32, '#f2b631'); const bot = A.vaso = grupo(A.izq.codo); malla(new T.CylinderGeometry(0.045, 0.045, 0.19, 18), new T.MeshStandardMaterial({ color: '#37b7c9', roughness: 0.15, transparent: true, opacity: 0.85 }), 0, 0.02, 0, bot); malla(new T.CylinderGeometry(0.02, 0.036, 0.05, 14), blanco, 0, 0.14, 0, bot); return A;
}
