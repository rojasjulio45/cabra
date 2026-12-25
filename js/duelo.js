// Partido de a dos. Cada teléfono juega su lado con su propio reloj y le cuenta al otro solo lo que importa:
// quien pega manda cómo salió la pelota; quien la recibe decide si fue buena. Así la demora nunca cambia el resultado.
import { Partido } from './partido.js';

const HUMANO = { n: 'Con un amigo', vel: 1, reac: 0.1, p: [0.3, 0.7], filo: 0.8, sig: 1, ritmo: 0.94, tiempo: 0 };
const num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0), MOTIVOS = ['fuera', 'red', 'doble', 'saque', 'ganador'];
const ESPERA = 0.4; // segundos que se espera, como mucho, a que el dibujo alcance al aviso que llegó

export class Duelo extends Partido {
  /** manda(mensaje) lo envía al otro; vuelta() dice cuántos segundos demora un aviso en ir y volver. */
  constructor({ manda, vuelta = () => 0, ...resto }) {
    super({ ...resto, nivel: HUMANO }); this.manda = manda; this.vuelta = vuelta; this.cola = []; this.esperado = 0; this.paso2 = false;
  }
  get clave() { return this.total * 2 + (this.intento - 1); }
  juzga() { return this.ultimo === 1; }

  // ---------- lo que hago yo
  gesto(g) { const antes = this.sacando, r = super.gesto(g); if (this.sacando && !antes) this.manda({ k: 'l', n: this.clave }); return r; }
  mueve(x, z) { super.mueve(x, z); const t = this.j[0].toque; if (t) this.manda({ k: 'm', n: this.clave, x: t.x, z: t.z }); }
  sale(i, b, d) {
    this.paso2 = false; const n = this.clave; super.sale(i, b, d); if (i !== 0) return; const J = this.j[0], r = v => Math.round(v * 1e4) / 1e4;
    this.manda({ k: 'g', n, h: this.peloteo, b: [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.g, b.ef].map(r), j: [r(J.x), r(J.z)], q: r(d.q), e: +!!d.especial, s: +!!d.saque, c: +!!d.corta, tx: r(d.tx) });
  }
  punto(gana, motivo, ajeno) { const n = this.clave, vivo = this.fase !== 'pausa' && this.fase !== 'fin'; super.punto(gana, motivo); if (vivo && !ajeno) this.manda({ k: 'p', n, g: gana, m: motivo, a: [...this.pts] }); }
  falla(rival, motivo, ajeno) { const n = this.clave, falta = this.saqueVivo && this.intento === 1; super.falla(rival, motivo); if (falta && !ajeno) this.manda({ k: 'f', n, m: motivo }); }
  avisa(tipo, d) { super.avisa(tipo, d); if (tipo === 'pasa') this.manda({ k: 'n', n: this.clave }); }

  // ---------- lo que hace el otro
  recibe(m) { if (m && typeof m === 'object' && Number.isInteger(m.n)) this.cola.push(m); }
  /** ¿Ya se vio en pantalla lo que tiene que pasar antes de este aviso? */
  listo(m) {
    if (m.n > this.clave || this.fase === 'pausa' || this.fase === 'cambio' || this.fase === 'pausaFalta') return true;
    if (this.fase === 'saque') return !this.sacando || m.k === 'm' || this.sacando.t <= 0.02;
    const P = this.j[1].plan, b = this.b; if (m.k === 'g') return !P || P.lejos || this.t >= P.t - 0.02;
    if (m.k === 'p') return m.m === 'red' || m.m === 'doble' ? b.enRed || b.botes > 0 : m.m === 'fuera' ? b.botes > 0 : b.botes > 1;
    if (m.k === 'f') return b.enRed || b.botes > 0; return true;
  }
  atiende(real) {
    while (this.cola.length) {
      const m = this.cola[0]; if (m.n < this.clave) { this.cola.shift(); continue; }
      if (!this.listo(m) && (this.esperado += real) < ESPERA) return; this.esperado = 0; this.cola.shift(); this.aplica(m);
    }
  }
  /** Si el otro ya partió el punto siguiente, se corta acá la celebración. */
  alcanza(n) { for (let i = 0; i < 4 && this.fase !== 'fin' && (this.fase === 'pausa' || this.fase === 'cambio' || this.fase === 'pausaFalta'); i++) { if (this.fase === 'pausaFalta') { this.intento = 2; this.preparaSaque(); } else this.sigue(); } return this.clave === n; }
  aplica(m) {
    if (!this.alcanza(m.n)) return; const J = this.j[1];
    if (m.k === 'l') { if (this.fase === 'saque' && this.sacador === 1 && !this.sacando) { this.sacando = { t: 0.52, ajeno: true }; J.swing = { tipo: 'saque', t0: this.t, tc: this.t + 0.52 }; this.avisa('lanza', { i: 1 }); } }
    else if (m.k === 'm') { if (this.fase === 'punto' && this.ultimo === 1) J.toque = { x: -num(m.x, -6, 6), z: -num(m.z, 0.9, 13) }; }
    else if (m.k === 'n') { if (this.fase === 'punto' && this.ultimo === 0) { this.paso2 = true; if (J.plan) J.plan = { ...J.plan, lejos: true }; J.swing = null; } }
    else if (m.k === 'g') this.pegaOtro(m, J);
    else if (m.k === 'f') { if (this.fase === 'punto' && this.ultimo === 0 && this.saqueVivo) super.falla(1, MOTIVOS.includes(m.m) ? m.m : 'fuera'); }
    else if (m.k === 'p') { if (this.fase === 'saque') return; this.punto(m.g ? 0 : 1, MOTIVOS.includes(m.m) ? m.m : 'ganador', true); }
  }
  pegaOtro(m, J) {
    const v = m.b; if (!Array.isArray(v) || v.length !== 8 || !v.every(Number.isFinite)) return; const saque = !!m.s;
    if (saque ? this.fase !== 'saque' || this.sacador !== 1 : this.fase !== 'punto' || this.ultimo !== 0) return;
    const b = { x: -num(v[0], -9, 9), y: num(v[1], 0.1, 4), z: -num(v[2], -15, 15), vx: -num(v[3], -45, 45), vy: num(v[4], -25, 25), vz: -num(v[5], -60, 60), g: num(v[6], 4, 30), ef: num(v[7], -1, 2), botes: 0 };
    if (saque) { this.sacando = null; this.fase = 'punto'; } J.x = -num(m.j?.[0], -8, 8); J.z = -num(m.j?.[1], 0.9, 15); if (J.swing) J.swing.tc = Math.min(J.swing.tc, this.t);
    this.paso2 = false; super.sale(1, b, { q: num(m.q, 0, 1), especial: !!m.e, saque, corta: !!m.c, tx: -num(m.tx, -6, 6) });
  }

  // ---------- reloj
  /** Qué tan rápido corre mi reloj: más lento cuando la pelota va hacia el otro, para que su respuesta llegue justo. */
  escala() {
    if (this.cola.length && !this.listo(this.cola[0])) return 2.6;
    if (this.fase === 'saque' && this.sacando?.ajeno && this.sacando.t <= 0) return 0.05;
    if (this.fase !== 'punto' || this.ultimo !== 0 || this.paso2) return 1;
    const P = this.j[1].plan, v = Math.min(0.9, this.vuelta()); if (!P || P.lejos) return 1 / (1 + v / 1.2);
    const falta = P.t - this.t; if (falta <= 0) return 0.03; this.vuelo ??= {}; if (this.vuelo.p !== P) this.vuelo = { p: P, total: Math.max(0.35, falta) }; return Math.max(0.35, 1 / (1 + v / this.vuelo.total));
  }
  pasoSaque(dt) {
    if (this.sacador === 0) return super.pasoSaque(dt); if (this.sacando) this.sacando.t = Math.max(0, this.sacando.t - dt);
  }
  golpea() {
    if (this.ultimo === 1) return super.golpea(); const J = this.j[1], P = J.plan; if (!P || P.lejos) return;
    if (!J.swing && this.t > P.t - 0.3) J.swing = { tipo: P.lado > 0 ? 'derecha' : 'reves', t0: this.t, tc: P.t, plan: P, listo: true };
  }
}
