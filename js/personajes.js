// La Cabra y el Gorila, y la forma de moverse de todos. Miran hacia +z; su mano derecha queda en -x.
import * as T from 'three';
import { mat, V, malla, bola, caps, cuerno, grupo, lienzo, tartan, raqueta } from './piezas.js';
import { refri } from './refri.js';
import { moreno } from './moreno.js';

function cabra() {
  const pelo = mat('#cfa878'), claro = mat('#f0dfc2'), blanco = mat('#ffffff', { roughness: 0.7 }), casco = mat('#3b2c25', { roughness: 0.5 }), cacho = mat('#6d5a48', { roughness: 0.6 }), rosa = mat('#dc9a8c'), negro = mat('#17130f', { roughness: 0.25 });
  const raiz = new T.Group(), H = 1.06, cuerpo = grupo(raiz, 0, H, 0);
  const perfil = [[0.215, -0.06], [0.212, 0.02], [0.196, 0.16], [0.222, 0.34], [0.252, 0.5], [0.24, 0.6], [0.17, 0.685], [0.095, 0.72]].map(([x, y]) => new T.Vector2(x, y));
  const pecho = malla(new T.LatheGeometry(new T.SplineCurve(perfil).getPoints(30), 34), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, side: T.DoubleSide }), 0, 0, 0, cuerpo); pecho.scale.z = 0.76;
  const pantalon = malla(new T.CylinderGeometry(0.2, 0.228, 0.2, 28), blanco, 0, -0.1, 0, cuerpo); pantalon.scale.z = 0.8;
  const dorsal = lienzo(512, 160, g => { g.clearRect(0, 0, 512, 160); g.fillStyle = '#b8431f'; g.font = '108px "Alfa Slab One",Impact,sans-serif'; g.textAlign = 'center'; g.fillText('CABRA', 256, 118); });
  const esp = malla(new T.CylinderGeometry(0.256, 0.245, 0.145, 24, 1, true, Math.PI * 0.66, Math.PI * 0.68), new T.MeshStandardMaterial({ map: dorsal, roughness: 0.8, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0.47, 0, cuerpo); esp.scale.z = 0.77; esp.castShadow = false;
  const gris = mat('#cfd3d6'); for (const y of [0.6, 0.53, 0.46]) bola(cuerpo, gris, 0, y, 0.19 - (y - 0.46) * 0.12, 0.012); const cu = malla(new T.TorusGeometry(0.112, 0.032, 10, 24), blanco, 0, 0.7, 0.012, cuerpo); cu.rotation.x = Math.PI / 2 + 0.18;
  for (const q of [-1, 1]) { const p = malla(new T.ConeGeometry(0.05, 0.12, 4), blanco, q * 0.052, 0.665, 0.125, cuerpo); p.rotation.set(0.5, 0, Math.PI - q * 0.25); }
  const cola = grupo(cuerpo, 0, 0.1, -0.15); cuerno(cola, claro, [[0, 0, 0], [0, 0.12, -0.09], [0, 0.24, -0.08]], 0.055, 0.02);
  const cab = grupo(cuerpo, 0, 0.7, 0.01); cuerno(cab, pelo, [[0, -0.12, -0.02], [0, 0.06, 0.0], [0, 0.22, 0.07]], 0.118, 0.098); cuerno(cab, claro, [[0, 0.12, 0.09], [0, 0.0, 0.125], [0, -0.1, 0.13]], 0.05, 0.02);
  const cr = grupo(cab, 0, 0.27, 0.09); cr.scale.setScalar(1.12); bola(cr, pelo, 0, 0.03, 0, 0.15, 0.165, 0.18); bola(cr, pelo, 0, -0.03, 0.17, 0.095, 0.1, 0.18); bola(cr, claro, 0, -0.055, 0.29, 0.082, 0.075, 0.09);
  for (const s of [-1, 1]) {
    bola(cr, casco, s * 0.03, -0.03, 0.372, 0.013, 0.01, 0.01);
    const oj = grupo(cr, s * 0.095, 0.075, 0.13); bola(oj, blanco, 0, 0, 0, 0.058, 0.062, 0.05); bola(oj, mat('#e0a93a', { roughness: 0.3 }), s * 0.012, 0, 0.026, 0.036, 0.038, 0.03); const pu = malla(new T.BoxGeometry(0.044, 0.014, 0.01), negro, s * 0.014, 0, 0.056, oj); pu.castShadow = false;
    const ceja = malla(new T.CapsuleGeometry(0.012, 0.07, 4, 8), casco, s * 0.1, 0.155, 0.165, cr); ceja.rotation.z = Math.PI / 2 + s * 0.38;
    cuerno(cr, cacho, [[s * 0.07, 0.15, 0.03], [s * 0.12, 0.36, -0.04], [s * 0.17, 0.46, -0.22], [s * 0.2, 0.36, -0.4]], 0.05, 0.012, 9);
    const or = grupo(cr, s * 0.14, 0.05, -0.03); or.rotation.set(0.1, 0, -s * 0.35); bola(or, pelo, s * 0.12, 0, 0, 0.135, 0.05, 0.028); bola(or, rosa, s * 0.12, 0, 0.014, 0.1, 0.032, 0.02);
  }
  const vin = malla(new T.TorusGeometry(0.158, 0.026, 10, 30), blanco, 0, 0.115, 0.01, cr); vin.rotation.x = Math.PI / 2 - 0.12; vin.scale.set(1, 1.12, 1.5);
  cuerno(cr, claro, [[0, -0.1, 0.25], [0, -0.22, 0.27], [0, -0.33, 0.23]], 0.05, 0.006);
  const brazo = s => { const b = grupo(cuerpo, s * 0.25, 0.62, 0); bola(b, blanco, 0, -0.03, 0, 0.09, 0.11, 0.09); malla(new T.CylinderGeometry(0.075, 0.098, 0.17, 18), blanco, 0, -0.1, 0, b); caps(b, pelo, 0.05, 0.28, 0, -0.19, 0); const c = grupo(b, 0, -0.36, 0); caps(c, pelo, 0.045, 0.26, 0, -0.15, 0); malla(new T.CylinderGeometry(0.058, 0.058, 0.07, 14), blanco, 0, -0.24, 0, c); bola(c, casco, 0, -0.34, 0, 0.055, 0.07, 0.055); return { b, codo: c, largo: 0.7 }; };
  const pierna = s => { const p = grupo(raiz, s * 0.12, H, 0); malla(new T.CylinderGeometry(0.108, 0.128, 0.34, 20), blanco, 0, -0.15, 0, p); cuerno(p, pelo, [[0, -0.05, 0], [0, -0.3, 0.02], [0, -0.55, 0]], 0.092, 0.056); const r = grupo(p, 0, -0.52, 0); bola(r, pelo, 0, 0, 0, 0.06); cuerno(r, pelo, [[0, 0.02, 0], [0, -0.16, -0.03], [0, -0.42, 0.01]], 0.06, 0.04); malla(new T.CylinderGeometry(0.056, 0.056, 0.07, 14), blanco, 0, -0.34, 0, r); malla(new T.CylinderGeometry(0.056, 0.085, 0.14, 14), casco, 0, -0.47, 0.02, r); return { p, rodilla: r }; };
  const A = { raiz, cuerpo, pecho, cab, cr, cola, H, der: brazo(-1), izq: brazo(1), pd: pierna(-1), pi: pierna(1), paso: 1.15, est: { salto: 0.55, codo: 0.9, fase: 0 } };
  raqueta(A.der.codo, -0.42, '#e9e4d8'); return A;
}

function gorila() {
  const pelo = mat('#34303a', { roughness: 0.95 }), piel = mat('#6f5c55'), camisa = mat('#fbf6ea', { roughness: 0.7 }), pelirrojo = mat('#b8562a', { roughness: 0.7 }), negro = mat('#141216', { roughness: 0.25 }), oro = mat('#e7bd55', { roughness: 0.3, metalness: 0.7 }), blanco = mat('#ffffff', { roughness: 0.4 });
  const saco = new T.MeshStandardMaterial({ map: tartan(5, 3), roughness: 0.85 }), falda = new T.MeshStandardMaterial({ map: tartan(7, 1.3), roughness: 0.85, side: T.DoubleSide }), gorro = new T.MeshStandardMaterial({ map: tartan(4, 2), roughness: 0.85 });
  const raiz = new T.Group(), H = 0.78, cuerpo = grupo(raiz, 0, H, 0);
  const pecho = bola(cuerpo, saco, 0, 0.6, -0.02, 0.56, 0.56, 0.42); bola(cuerpo, saco, 0, 0.18, 0.04, 0.44, 0.36, 0.39);
  bola(cuerpo, camisa, 0, 0.78, 0.2, 0.2, 0.3, 0.24); for (const s of [-1, 1]) { const m = malla(new T.ConeGeometry(0.075, 0.15, 14), negro, s * 0.085, 0.86, 0.43, cuerpo); m.rotation.z = s * Math.PI / 2; } bola(cuerpo, negro, 0, 0.86, 0.44, 0.04);
  for (let i = 0; i < 3; i++) bola(cuerpo, oro, 0, 0.5 - i * 0.15, 0.415 + (i ? 0.012 : 0), 0.026);
  malla(new T.CylinderGeometry(0.4, 0.58, 0.5, 34, 1, true), falda, 0, -0.06, 0.02, cuerpo); malla(new T.TorusGeometry(0.405, 0.035, 10, 30), negro, 0, 0.17, 0.03, cuerpo).rotation.x = Math.PI / 2;
  const spo = bola(cuerpo, mat('#e9dcc4'), 0, -0.03, 0.51, 0.1, 0.13, 0.05); bola(cuerpo, oro, 0, 0.07, 0.53, 0.085, 0.025, 0.03); spo.rotation.x = -0.2;
  const cab = grupo(cuerpo, 0, 1.05, 0.12), cr = grupo(cab, 0, 0.14, 0.06); bola(cr, pelo, 0, 0.06, -0.03, 0.27, 0.29, 0.27); bola(cr, piel, 0, 0.02, 0.12, 0.2, 0.19, 0.17); bola(cr, piel, 0, -0.1, 0.18, 0.19, 0.13, 0.16); const ceja = bola(cr, pelo, 0, 0.13, 0.2, 0.2, 0.05, 0.08); ceja.rotation.x = 0.2;
  for (const s of [-1, 1]) {
    bola(cr, piel, s * 0.28, 0.03, -0.02, 0.05, 0.085, 0.06); bola(cr, negro, s * 0.045, -0.035, 0.315, 0.028, 0.02, 0.02);
    const oj = grupo(cr, s * 0.085, 0.055, 0.262); bola(oj, blanco, 0, 0, 0, 0.042, 0.044, 0.03); bola(oj, negro, 0, 0, 0.022, 0.02, 0.022, 0.014);
    cuerno(cr, pelirrojo, [[0, -0.075, 0.345], [s * 0.1, -0.1, 0.345], [s * 0.21, -0.075, 0.27], [s * 0.29, 0.02, 0.2]], 0.052, 0.01);
    cuerno(cr, pelirrojo, [[s * 0.27, 0.05, 0.02], [s * 0.265, -0.07, 0.07], [s * 0.21, -0.17, 0.12]], 0.055, 0.03);
  }
  const mono = malla(new T.TorusGeometry(0.064, 0.01, 8, 24), oro, 0.087, 0.055, 0.302, cr); mono.castShadow = false; cuerno(cr, oro, [[0.15, 0.03, 0.29], [0.2, -0.12, 0.27], [0.18, -0.26, 0.24]], 0.006, 0.006);
  const gor = grupo(cr, 0.03, 0.29, -0.02); gor.rotation.set(-0.08, 0, -0.16); bola(gor, gorro, 0, 0.03, 0, 0.32, 0.105, 0.32); malla(new T.CylinderGeometry(0.235, 0.24, 0.08, 26), negro, 0, -0.045, 0, gor); bola(gor, mat('#d8362f'), 0, 0.14, 0, 0.06);
  const brazo = s => { const b = grupo(cuerpo, s * 0.52, 0.78, 0); bola(b, saco, 0, -0.02, 0, 0.21, 0.23, 0.21); caps(b, saco, 0.155, 0.3, 0, -0.24, 0); const c = grupo(b, 0, -0.5, 0); caps(c, saco, 0.135, 0.22, 0, -0.14, 0); malla(new T.CylinderGeometry(0.145, 0.15, 0.08, 18), camisa, 0, -0.32, 0, c); bola(c, piel, 0, -0.44, 0, 0.12, 0.13, 0.12); return { b, codo: c, largo: 0.95 }; };
  const pierna = s => { const p = grupo(raiz, s * 0.24, H, 0); caps(p, pelo, 0.15, 0.2, 0, -0.18, 0); const r = grupo(p, 0, -0.36, 0); caps(r, camisa, 0.12, 0.16, 0, -0.13, 0); malla(new T.TorusGeometry(0.125, 0.03, 8, 20), mat('#8f1d22'), 0, -0.02, 0, r).rotation.x = Math.PI / 2; bola(r, negro, 0, -0.36, 0.07, 0.14, 0.085, 0.22); return { p, rodilla: r }; };
  const A = { raiz, cuerpo, pecho, cab, cr, H, der: brazo(-1), izq: brazo(1), pd: pierna(-1), pi: pierna(1), paso: 0.85, est: { salto: 0.18, codo: 1.15, fase: 1, pecho: true, mano: 0.46, brinda: true } };
  raqueta(A.der.codo, -0.5, '#23262e');
  const vaso = grupo(A.izq.codo); const vidrio = new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.32, roughness: 0.05 });
  malla(new T.CylinderGeometry(0.085, 0.07, 0.17, 20, 1, true), vidrio, 0, 0.02, 0, vaso).castShadow = false; malla(new T.CylinderGeometry(0.078, 0.07, 0.09, 20), mat('#d9861f', { roughness: 0.15, emissive: '#7a3b00', emissiveIntensity: 0.35 }), 0, -0.02, 0, vaso); malla(new T.BoxGeometry(0.05, 0.05, 0.05), vidrio, 0.02, 0.045, 0, vaso).rotation.y = 0.5; A.vaso = vaso; return A;
}

// ---------- animación
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), M = new T.Matrix4(), ex = V(), ey = V(), ez = V(), tmp = V();
/** Orienta un brazo (cuelga hacia -y) hacia dir, con la cara de la raqueta mirando a frente. */
function haciaQ(dir, frente, q) { ey.copy(dir).normalize().negate(); ez.copy(frente); ez.addScaledVector(ey, -ez.dot(ey)); if (ez.lengthSq() < 1e-4) ez.set(0, 1, 0).addScaledVector(ey, -ey.y); ez.normalize(); ex.crossVectors(ey, ez); return q.setFromRotationMatrix(M.makeBasis(ex, ey, ez)); }
const suave = k => k * k * (3 - 2 * k), lim = (v, a, b) => Math.max(a, Math.min(b, v)), FR = V(0, 0, 1), REF = V(0, 0.8, 0.6);

const ARMA = { cabra, gorila, refri, moreno };
/** Deja la mano en un punto del cuerpo: devuelve hacia dónde va el brazo, cuánto dobla el codo y hacia dónde. */
function alcanza(brazo, [x, y, z], l1, l2, polo) {
  const h = brazo.b.position, a = V(x - h.x, y - h.y, z - h.z), d = Math.min(a.length(), (l1 + l2) * 0.99); a.normalize(); const p = polo.clone().addScaledVector(a, -polo.dot(a)).normalize(), k = Math.acos(lim((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return { dir: a.multiplyScalar(Math.cos(k)).addScaledVector(p, -Math.sin(k)), codo: Math.PI - Math.acos(lim((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)), polo };
}
export class Muneco {
  constructor(quien) { Object.assign(this, ARMA[quien]()); this.abre = 0; this.golpazo = 0; this.quien = quien; this.fase = 0; this.vel = 0; this.gesto = null; this.gt = 0; this.giro = 0; this.qd = new T.Quaternion(); this.qi = new T.Quaternion(); this.cd = 0.9; this.ci = 0.9; }
  hace(gesto) { this.gesto = gesto; this.gt = 0; }
  /** Tiro especial: el Refrigerador abre la puerta y la cierra de golpe. */
  portazo() { this.golpazo = 0.9; }
  /** El whisky no se derrama: el vaso queda derecho aunque el brazo se mueva. */
  nivela(inclina) { const c = this.izq.codo; c.updateWorldMatrix(true, false); c.getWorldQuaternion(q1).invert(); this.raiz.getWorldQuaternion(q2); this.vaso.position.set(...(this.est.vaso || [0, 0.03, 0.15])).applyQuaternion(q2).applyQuaternion(q1); this.vaso.position.y -= this.est.mano; this.vaso.quaternion.copy(q1).multiply(q2).multiply(q3.setFromAxisAngle(ex.set(1, 0, 0), inclina)); }
  /** vx, vz en coordenadas propias; swing = {tipo, u (seg respecto del contacto), pelota (mundo)} */
  anima(dt, t, { vx = 0, vz = 0, swing = null } = {}) {
    const est = this.est, v = Math.hypot(vx, vz); this.vel += (v - this.vel) * Math.min(1, dt * 10); this.fase += dt * (2.2 + this.vel * 1.75) * this.paso; this.gt += dt; const f = this.fase * 2.4, k = lim(this.vel / 3, 0, 1);
    const resp = Math.sin(t * 2.4 + est.fase) * 0.012; let sube = Math.abs(Math.sin(f)) * 0.07 * k + resp - 0.05, giro = 0, inc = 0.12 + 0.08 * k, ladeo = lim(-vx * 0.035, -0.22, 0.22), dD = V(-0.32, -0.62, 0.7), cD = 0.75, dI = V(0.3, -0.75, 0.5), cI = est.codo, rapido = 12, frente = REF, polo = REF, cx = 0, cz = 0;
    const g = this.gesto;
    if (g === 'gana') { const s = Math.abs(Math.sin(this.gt * 7)); sube = s * est.salto; dD.set(-0.35, 1, 0.15); dI.set(0.4, 1, 0.2); cD = 0.2; cI = 0.35; inc = -0.1; giro = Math.sin(this.gt * 3.5) * 0.4; if (est.pecho && this.gt > 1.1) { const p = Math.sin(this.gt * 16); dD.set(-0.35, -0.5, 0.75); cD = 1.7 + p * 0.25; dI.set(0.15, 0.35, 0.8); cI = 1.6; sube = 0.02; cx = -0.35; } }
    else if (g === 'pierde') { inc = 0.5; cx = 0.45; dD.set(-0.12, -1, 0.1); cD = 0.1; dI.set(0.12, -1, 0.1); cI = 0.1; cz = Math.sin(this.gt * 3) * 0.12; sube = -0.12; }
    else if (g === 'hielo') { const c = lim(this.gt * 1.6, 0, 1); if (this.gt < 1) { dI.set(-0.25, -0.75, 0.75); cI = 0.75; } else { dI.set(0.12, 0.45, 0.9); cI = 1.5; cx = -0.3; } inc = 0.02 * c; if (this.gt > 2.7) this.gesto = null; }
    else if (g === 'whisky') { if (est.bebe) { const b = alcanza(this.izq, est.bebe, 0.28, 0.275, V(-0.3, 0.9, -0.3)); dI.copy(b.dir); cI = b.codo; polo = b.polo; } else { dI.set(0.1, 0.2, 0.9); cI = 1.95; } cx = -0.45; inc = -0.08; if (this.gt > 1.9) this.gesto = null; }
    else if (g === 'mastica') { cx = 0.15 + Math.sin(this.gt * 18) * 0.05; cz = Math.sin(this.gt * 9) * 0.1; dD.set(-0.05, 0.1, 0.8); cD = 1.75; if (this.gt > 1.9) this.gesto = null; }
    else if (g === 'saluda') { dI.set(0.45, 0.9, 0.3); cI = 0.5 + Math.sin(t * 9) * 0.35; if (est.brinda) { dI.set(0.35, 0.05, 0.9); cI = 1.0 + Math.sin(t * 2.2) * 0.1; } }
    if (swing) {
      const { tipo, u, pelota } = swing, s = tipo === 'reves' ? -1 : 1; rapido = 40; frente = FR; this.gesto = null;
      const alta = tipo === 'saque', at = alta ? V(-0.55, 0.35, -0.7) : V(-0.8 * s, 0.12, -0.62), fin = alta ? V(0.45, -0.55, 0.7) : V(0.62 * s, 0.5, 0.55), gi = alta ? 0.5 : 0.95 * s;
      if (u < -0.1) { const c = suave(lim((u + 0.42) / 0.26, 0, 1)); dD.lerp(at, c); cD = 0.75 + (alta ? 1.0 : 0.15) * c; giro = -gi * c; if (alta) { dI.set(0.15, 1, 0.35); cI = 0.05; cx = -0.45; } }
      else if (u < 0.05) { const c = suave(lim((u + 0.1) / 0.1, 0, 1)); tmp.copy(pelota); this.cuerpo.worldToLocal(tmp); tmp.sub(this.der.b.position); dD.copy(at).lerp(tmp.normalize(), c); cD = 0.9 * (1 - c) + 0.08; giro = -gi * (1 - c); rapido = 90; }
      else { const c = suave(lim((u - 0.05) / 0.2, 0, 1)), d = suave(lim((u - 0.32) / 0.22, 0, 1)); tmp.set(-0.6 * s, alta ? 1 : 0, 0.6); const w = tmp.clone().lerp(fin, c); dD.copy(w.lerp(V(-0.32, -0.62, 0.7), d)); cD = 0.1 + 0.6 * c; giro = gi * 0.75 * c * (1 - d); inc = 0.16; }
    }
    const kk = 1 - Math.exp(-dt * rapido); this.qd.slerp(haciaQ(dD, frente, q1), kk); this.der.b.quaternion.copy(this.qd); this.cd += (cD - this.cd) * kk; this.der.codo.rotation.x = -this.cd;
    const ks = 1 - Math.exp(-dt * 12); this.qi.slerp(haciaQ(dI, polo, q2), ks); this.izq.b.quaternion.copy(this.qi); this.ci += (cI - this.ci) * ks; this.izq.codo.rotation.x = -this.ci;
    this.giro += (giro - this.giro) * (1 - Math.exp(-dt * (swing ? 45 : 9))); this.cuerpo.rotation.set(inc, this.giro, ladeo); this.cuerpo.position.y = this.H + sube;
    const cu = est.cuello ?? 1; this.cab.rotation.set((-inc + cx) * cu, -this.giro * 0.8 * cu, (-ladeo + cz) * cu); if (this.cola) this.cola.rotation.z = Math.sin(t * 11) * 0.35;
    for (const [p, s] of [[this.pd, 0], [this.pi, Math.PI]]) { const w = Math.sin(f + s) * 0.62 * k, n = v || 1; tmp.set((vx / n) * w * 0.9 + (s ? 0.1 : -0.1) * (1 - k * 0.5), -1, (vz / n) * w); p.p.quaternion.setFromUnitVectors(ey.set(0, -1, 0), tmp.normalize()); p.rodilla.rotation.x = 0.16 + Math.max(0, Math.cos(f + s)) * 0.95 * k; p.p.position.y = this.H + sube * (g === 'gana' && est.salto > 0.5 ? 1 : 0.4); }
    if (this.puerta) this.mueveRefri(dt, t, g);
    if (this.vaso) { this.vaso.visible = !est.saca || (g === est.saca && this.gt > est.desde); this.nivela(g === 'whisky' ? -0.75 * lim(this.gt * 2 - 0.5, 0, 1) : 0); }
  }
  mueveRefri(dt, t, g) {
    this.golpazo = Math.max(0, this.golpazo - dt); const z = this.golpazo, q = g === 'hielo' ? (this.gt < 1.9 ? 1.75 : 0) : g === 'gana' ? 0.9 + Math.sin(this.gt * 7) * 0.75 : g === 'pierde' ? 0.38 : z > 0.45 ? 1.9 : 0;
    this.abre += (q - this.abre) * (1 - Math.exp(-dt * (q ? 11 : 20))); this.puerta.rotation.y = this.abre; const ab = lim(this.abre, 0, 1); this.luz.emissiveIntensity = ab * (g === 'pierde' ? 0.25 + 0.5 * (Math.sin(t * 23) > 0.2) : 1.1);
    this.dentro.visible = this.abre > 0.02; this.frio.forEach((m, i) => { const k = (t * 0.7 + i / this.frio.length) % 1; m.visible = ab > 0.15; m.position.set(Math.sin(i * 2.4) * 0.3, 0.5 - k * 0.75, 0.42 + k * 0.35); m.scale.setScalar((0.07 + k * 0.17) * ab); m.material.opacity = 0.42 * (1 - k) * ab; });
  }
}
