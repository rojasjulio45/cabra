// Reglas, movimiento de los dos jugadores y rival. Tampoco dibuja: avisa lo que pasa con eventos.
import { ANCHO, LARGO, SAQUE, RADIO, avanza, lanza, trayecto, dentro, encordado, mezcla, CUERDAS, KG_BASE } from './fisica.js';

export const FICHAS = {
  cabra: { n: 'La Cabra', c: 'Cabra', art: 'la Cabra', de: 'de la Cabra', es: 'Flaca y rápida, con un derechazo tremendo.', vel: 4.5, alc: 1.1, estira: 0.95, pot: 1.0, con: 1.0, saque: 2.75, especial: '¡Derechazo tremendo!', listo: '¡Derechazo listo!',
    pausa: { vel: 0.02, ef: 0.03, con: 0.05, dice: 'La Cabra mastica sus cuerdas: más efecto y menos puntería.' }, burla: 'La Cabra se fue a comer el pasto de la orilla.', icono: '🐐' },
  gorila: { n: 'El Gorila', c: 'Gorila', art: 'el Gorila', de: 'del Gorila', es: 'Lento, fuerte y muy elegante.', vel: 3.9, alc: 1.4, estira: 0.75, pot: 1.12, con: 1.0, saque: 2.75, especial: '¡Manotazo!', listo: '¡Manotazo listo!',
    pausa: { pot: 0.04, con: 0.13, dice: 'El Gorila se toma un whisky: pega más fuerte y apunta peor.' }, burla: 'El Gorila ya pidió otro whisky para celebrar.', icono: '🦍' },
  refri: { n: 'El Refrigerador', c: 'Refri', art: 'el Refrigerador', de: 'del Refrigerador', es: 'Pesado y enorme: cuesta pasarlo por el lado.', vel: 3.4, alc: 1.5, estira: 0.9, pot: 1.13, con: 1.0, saque: 2.85, especial: '¡Portazo helado!', listo: '¡Portazo listo!',
    pausa: { vel: -0.025, con: -0.06, dice: 'El Refrigerador saca un hielo: más puntería y piernas más tiesas.' }, burla: 'El Refrigerador ni transpiró.', icono: '🧊' },
  moreno: { n: 'El Moreno', c: 'Moreno', art: 'el Moreno', de: 'del Moreno', es: 'Chico y rapidísimo, puro efecto. Llega a todas.', vel: 5.3, alc: 0.95, estira: 1.0, pot: 0.93, con: 1.0, ef: 0.12, saque: 2.45, especial: '¡Latigazo!', listo: '¡Latigazo listo!',
    pausa: { vel: 0.035, pot: -0.02, dice: 'El Moreno toma agua del lago Tahoe: corre más y pega más suave.' }, burla: 'El Moreno ya va camino al lago a darse un piquero.', icono: '💨' },
};
export const NIVELS = {
  suave: { n: 'Suave', vel: 0.88, reac: 0.36, p: [0.18, 0.54], filo: 0.64, sig: 1.08, ritmo: 0.86, tiempo: 0.24 },
  parejo: { n: 'Parejo', vel: 1.0, reac: 0.28, p: [0.34, 0.74], filo: 0.8, sig: 0.8, ritmo: 0.94, tiempo: 0.14 },
  bravo: { n: 'Bravo', vel: 1.08, reac: 0.22, p: [0.48, 0.86], filo: 0.9, sig: 0.66, ritmo: 1.0, tiempo: 0.08 },
};
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const FONDO = LARGO + 0.7;
// El peloteo se va calentando: cada golpe sale un poco más fuerte y menos preciso.
const calor = n => Math.min(1.5, 1 + 0.036 * n), nervio = n => 1 + 0.12 * n;

export class Partido {
  constructor({ yo = 'cabra', rival = yo === 'cabra' ? 'gorila' : 'cabra', cuerda = CUERDAS[0], kg = KG_BASE, nivel = 'parejo', meta = 7, azar = Math.random, primero = null, encRival = null } = {}) {
    this.azar = azar; this.nivel = NIVELS[nivel] || nivel; this.meta = meta; this.pts = [0, 0]; this.t = 0; this.ev = [];
    this.primero = primero ?? (azar() < 0.5 ? 0 : 1); this.record = { peloteo: 0, limpias: 0, ganadores: 0, especiales: 0 };
    this.j = [this.jugador(yo, 0, encordado(cuerda, kg)), this.jugador(rival, 1, encRival || encordado(CUERDAS[1], KG_BASE))];
    this.b = null; this.fase = 'espera'; this.nuevoPunto();
  }
  jugador(quien, i, enc) {
    return { quien, i, f: FICHAS[quien], enc, dir: i ? 1 : -1, x: 0, z: i ? -FONDO : FONDO, vx: 0, vz: 0, plan: null, carga: 0, cambios: 0, swing: null, toque: null };
  }
  /** Metros por segundo, contando el nivel y lo que tomó en los cambios de lado. */
  rapidez(J) { return J.f.vel * (J.i ? this.nivel.vel : 1) * (1 + (J.f.pausa.vel || 0) * J.cambios); }
  avisa(tipo, d = {}) { this.ev.push({ tipo, t: this.t, ...d }); }
  eventos() { const e = this.ev; this.ev = []; return e; }
  gauss() { const u = 1 - this.azar(), v = this.azar(); return lim(Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v), -2.2, 2.2); }
  get total() { return this.pts[0] + this.pts[1]; }
  get sacador() { return (Math.floor((this.total + 1) / 2) + this.primero) % 2; }
  get terminado() { const [a, b] = this.pts; return Math.max(a, b) >= this.meta && Math.abs(a - b) >= 2; }

  // ---------- puntos
  nuevoPunto() { this.intento = 1; this.preparaSaque(); }
  preparaSaque() {
    const s = this.sacador, d = this.total % 2 ? -1 : 1, S = this.j[s], R = this.j[1 - s];
    this.fase = 'saque'; this.quieto = 0; this.peloteo = 0; this.b = null; this.pedido = null; this.sacando = null; this.lado = d;
    S.destino = { x: -S.dir * d * 1.1, z: -S.dir * FONDO }; R.destino = { x: -S.dir * -d * 2.5 * 1, z: -R.dir * (FONDO + 0.5) };
    for (const j of this.j) { j.plan = null; j.swing = null; j.toque = null; }
    this.avisa('listo', { saca: s, intento: this.intento });
  }
  punto(gana, motivo) {
    if (this.fase === 'pausa' || this.fase === 'fin') return;
    this.pts[gana]++; this.fase = 'pausa'; this.quieto = 0; this.record.peloteo = Math.max(this.record.peloteo, this.peloteo);
    if (gana === 0 && motivo === 'ganador') this.record.ganadores++;
    this.avisa('punto', { gana, motivo, peloteo: this.peloteo });
    if (this.terminado) this.avisa('fin', { gana });
  }

  // ---------- golpes
  /** Un gesto del dedo: ang en radianes (0 = derecho, + = derecha), p de 0 a 1, corta = dejada. */
  gesto({ ang, p, corta, hace = 0 }) {
    if (this.fase === 'saque' && this.sacador === 0 && !this.sacando && this.quieto > 0.35) { this.sacando = { t: 0.52, ang, p }; this.j[0].swing = { tipo: 'saque', t0: this.t, tc: this.t + 0.52 }; this.avisa('lanza', { i: 0 }); return true; }
    if (this.fase !== 'punto' || this.ultimo === 0) return false;
    this.pedido = { ang, p, corta, t: this.t - hace }; return true;
  }
  mueve(x, z) { if (this.fase === 'punto' && this.ultimo === 0) this.j[0].toque = { x: lim(x, -6, 6), z: lim(z, 1.6, FONDO + 2) }; }

  pega(i, { tx, tz, vh, ef, sig, q, especial = false, saque = false, corta = false, margen }) {
    const J = this.j[i], b0 = this.b; if (!saque) sig *= nervio(this.peloteo); const x = tx + this.gauss() * sig * 0.8, z = tz + this.gauss() * sig * (corta ? 0.5 : 0.95) * J.dir;
    const b = lanza(b0, x, z, vh * (saque ? 1 : calor(this.peloteo)), ef, margen); this.sale(i, b, { q, especial, saque, corta, tx });
  }
  /** La pelota sale de la raqueta de i, y el otro empieza a buscarla. */
  sale(i, b, { q, especial, saque, corta, tx }) {
    const J = this.j[i], { x: x0, y: y0, z: z0 } = b; this.b = b; this.ultimo = i; this.pedido = null; this.peloteo++; this.saqueVivo = saque; J.plan = null; J.toque = null;
    b.especial = especial; this.tray = trayecto(b); J.destino = { x: lim(tx * 0.18, -0.8, 0.8), z: -J.dir * (corta ? 4.5 : FONDO) };
    this.avisa('golpe', { i, q, especial, saque, corta, vel: Math.hypot(b.vx, b.vz, b.vy), x: x0, y: y0, z: z0 });
    this.planea(1 - i, especial ? 0.14 : 0);
  }
  /** Busca dónde y cuándo puede llegar el jugador a la pelota. */
  planea(i, demora) {
    const J = this.j[i], h = i === 0, vel = this.rapidez(J), reac = (h ? 0.1 : this.nivel.reac) + demora, der = -J.dir;
    let mejor = null, menos = null;
    for (const ext of [0, J.f.estira]) {
      for (const s of this.tray) {
        const prof = -J.dir * s.z; if (s.e === 'red' || s.botes > 1) break;
        if (prof < 0.5 || prof > LARGO + 4 || s.y < 0.22 || s.y > 2.35) continue;
        const volea = s.botes === 0; if (volea && (this.saqueVivo || Math.abs(J.z) > 6 || prof > 5.5)) continue;
        for (const lado of [1, -1]) {
          const al = J.f.alc * (lado > 0 ? 1 : 0.86), xs = s.x - der * lado * al, zs = s.z - J.dir * 0.3, dist = Math.max(0, Math.hypot(xs - J.x, zs - J.z) - ext), falta = dist / vel + reac - s.t;
          const nota = -Math.abs(s.y - 1.05) * 0.7 - Math.abs(prof - LARGO) * 0.1 - dist * 0.07 + Math.min(0.3, -falta) * 1.6 + (lado > 0 ? 0.18 : 0) - ext * 0.6;
          const c = { t: this.t + s.t, x: s.x, y: s.y, z: s.z, xs, zs, lado, nota, estirado: ext > 0, volea };
          if (falta <= 0) { if (!mejor || nota > mejor.nota) mejor = c; } else if (!menos || falta < menos.falta) menos = { ...c, falta, lejos: true };
        }
      }
      if (mejor) break;
    }
    J.plan = mejor || menos; J.destino = null; J.espera = this.t + reac * 0.7;
    if (J.plan) this.avisa('plan', { i, tc: J.plan.t, llega: !J.plan.lejos });
  }
  fuerzas(J, q) {
    const e = J.enc, u = J.f.pausa, c = J.cambios;
    return { pot: (0.8 + 0.36 * e.pot01) * J.f.pot * (0.84 + 0.16 * q) * (1 + (u.pot || 0) * c), con: (1.32 - 0.56 * e.con01) / J.f.con * Math.max(0.6, 1 + (u.con || 0) * c), ef: 0.3 + 0.55 * e.ef01 + (J.f.ef || 0) + (u.ef || 0) * c };
  }
  carga(J, q) { const llena = J.carga >= 1 && q > 0.7; J.carga = llena ? 0 : Math.min(1, J.carga + (q > 0.95 ? 0.3 : q > 0.7 ? 0.14 : 0.05)); return llena; }

  golpeHumano(plan) {
    const J = this.j[0], g = this.pedido, err = g.t - plan.t, a = Math.abs(err);
    let q = a <= 0.075 ? 1 : a <= 0.17 ? 0.82 : a <= 0.32 ? 0.6 : 0.42; const tiempo = a <= 0.075 ? 'limpia' : err < 0 ? 'antes' : 'tarde';
    if (plan.estirado) q *= 0.65; if (q === 1) this.record.limpias++;
    const F = this.fuerzas(J, q), esp = !g.corta && this.carga(J, q); if (esp) this.record.especiales++;
    const p = esp ? 1 : g.p, tx = lim(this.b.x * 0.9 + Math.tan(lim(g.ang, -1.15, 1.15)) * 8.5, -(ANCHO - 0.42), ANCHO - 0.42);
    if (g.corta) this.pega(0, { tx: lim(tx, -3, 3), tz: -mezcla(2.3, 3, this.azar()), vh: 9.5, ef: -0.25, sig: 0.34 * F.con * (2 - q), q, corta: true, margen: 0.3 });
    else this.pega(0, { tx, tz: -(mezcla(6.3, 8.9, p) + (J.enc.pot01 - 0.6) * p * 0.9), vh: mezcla(13, 21.5, p) * F.pot * (esp ? 1.28 : 1), ef: F.ef + (esp ? 0.45 : 0), sig: (0.2 + 0.46 * p * p) * F.con * (1 + 1.9 * (1 - q)) * (esp ? 0.4 : 1), q, especial: esp });
    this.avisa('tiempo', { tiempo, q, estirado: plan.estirado });
  }
  golpeRival(i, plan) {
    const J = this.j[i], N = this.nivel, o = this.j[1 - i]; let q = lim(1 - Math.abs(this.gauss()) * N.tiempo * 1.5, 0.35, 1); if (plan.estirado) q *= 0.6;
    const F = this.fuerzas(J, q), esp = this.carga(J, q), p = esp ? 1 : mezcla(N.p[0], N.p[1], this.azar()) * (plan.estirado ? 0.6 : 1);
    const lejos = o.x > 0.4 ? -1 : o.x < -0.4 ? 1 : this.azar() < 0.5 ? 1 : -1, hacia = this.azar() < 0.72 ? lejos : -lejos, corta = !esp && !plan.estirado && Math.abs(o.z) > 9.5 && this.azar() < 0.07;
    const tx = hacia * (ANCHO - 0.4) * N.filo * mezcla(0.45, 1, this.azar());
    if (corta) this.pega(i, { tx: tx * 0.8, tz: J.dir * 2.8, vh: 9.5, ef: -0.25, sig: 0.4 * N.sig, q, corta: true, margen: 0.3 });
    else this.pega(i, { tx, tz: J.dir * mezcla(6.2, 8.8, p), vh: mezcla(12.5, 20.5, p) * F.pot * (esp ? 1.22 : 1), ef: F.ef + (esp ? 0.4 : 0), sig: (0.24 + 0.62 * p * p) * F.con * N.sig * (1 + 1.9 * (1 - q)) * (esp ? 0.5 : 1), q, especial: esp });
  }
  saca(i, ang, p) {
    const J = this.j[i], cx = J.dir * this.lado, seg = this.intento > 1, F = this.fuerzas(J, 1), P = seg ? p * 0.55 : p; // cx: hacia qué lado va el cruzado
    this.b = { x: J.x - J.dir * 0.35, y: J.f.saque, z: J.z + J.dir * 0.25 };
    const tx = lim(cx * 2.05 + Math.tan(lim(ang, -1.1, 1.1)) * 5 * (i ? -1 : 1), cx > 0 ? 0.35 : -(ANCHO - 0.3), cx > 0 ? ANCHO - 0.3 : -0.35);
    this.pega(i, { tx, tz: J.dir * mezcla(3.7, 4.55, P), vh: mezcla(13.5, 22, P) * F.pot, ef: 0.25 + F.ef * 0.5, sig: (0.12 + 0.42 * P * P) * F.con * (i ? this.nivel.sig : 1), q: 1, saque: true, margen: 0.1 });
  }

  // ---------- reloj
  /** ¿Decide este teléfono si la pelota fue buena? Contra la máquina, siempre. */
  juzga() { return true; }
  paso(dt) {
    this.t += dt; this.quieto += dt; this.corre(dt);
    if (this.fase === 'saque') return this.pasoSaque(dt);
    if (this.fase === 'pausa') { if (this.b) avanza(this.b, dt); return this.quieto > 2.6 ? this.sigue() : undefined; }
    if (this.fase === 'cambio') return this.quieto > 3 ? this.sigue() : undefined;
    if (this.fase !== 'punto') return;
    this.golpea(); const antes = this.ultimo, e = avanza(this.b, dt); if (!e || antes !== this.ultimo) return;
    const rival = 1 - this.ultimo;
    if (e === 'red') { this.avisa('red', {}); return this.juzga() ? this.falla(rival, 'red') : undefined; }
    this.avisa('bote', { x: this.b.x, z: this.b.z, vel: Math.hypot(this.b.vx, this.b.vz), n: this.b.botes }); if (!this.juzga()) return;
    if (this.b.botes === 1) {
      const lado = this.b.z * this.j[this.ultimo].dir > 0, S = this.j[this.ultimo], bien = this.saqueVivo ? lado && Math.abs(this.b.z) <= SAQUE + RADIO && Math.abs(this.b.x) <= ANCHO + RADIO && this.b.x * S.dir * this.lado > -RADIO : lado && dentro(this.b.x, this.b.z);
      if (!bien) return this.falla(rival, 'fuera');
    } else this.punto(this.ultimo, this.saqueVivo ? 'saque' : 'ganador');
  }
  falla(rival, motivo) {
    if (!this.saqueVivo) return this.punto(rival, motivo);
    if (this.intento === 1) { this.fase = 'falta'; this.avisa('falta', { motivo }); this.quieto = 0; this.fase = 'pausaFalta'; return; }
    this.punto(rival, 'doble');
  }
  pasoSaque(dt) {
    const s = this.sacador, S = this.j[s];
    if (this.sacando) { this.sacando.t -= dt; if (this.sacando.t <= 0) { this.fase = 'punto'; this.saca(s, this.sacando.ang, this.sacando.p); } return; }
    if (s === 1 && this.quieto > 1.5) { this.sacando = { t: 0.52, ang: (this.azar() - 0.5) * 0.9 * this.nivel.filo, p: mezcla(this.nivel.p[0], this.nivel.p[1], this.azar()) }; S.swing = { tipo: 'saque', t0: this.t, tc: this.t + 0.52 }; this.avisa('lanza', { i: 1 }); }
  }
  golpea() {
    const i = 1 - this.ultimo, J = this.j[i], P = J.plan; if (!P || P.lejos) return;
    if (!J.swing && this.t > P.t - (i ? 0.3 : 0.34) && (i || this.pedido || this.t < P.t)) J.swing = { tipo: P.lado > 0 ? 'derecha' : 'reves', t0: this.t, tc: P.t, plan: P, listo: i === 1 };
    if (this.t < P.t) return;
    if (i === 1) return this.golpeRival(1, P);
    if (this.pedido) return this.golpeHumano(P);
    if (this.t > P.t + 0.25) { J.plan = { ...P, lejos: true }; J.swing = null; this.avisa('pasa', {}); }
  }
  corre(dt) {
    if (this.fase === 'pausaFalta' && this.quieto > 1.1) { this.intento = 2; this.preparaSaque(); }
    if (this.fase === 'pausaFalta' && this.b) avanza(this.b, dt);
    for (const J of this.j) {
      let d = J.toque || J.destino || (J.plan ? { x: J.plan.xs, z: J.plan.zs } : { x: J.x, z: J.z }); if (J.plan && this.t < J.espera) d = { x: J.x + J.vx * 0.1, z: J.z + J.vz * 0.1 };
      if (this.fase === 'pausa' || this.fase === 'fin' || this.fase === 'cambio') d = { x: J.x, z: J.z };
      const dx = d.x - J.x, dz = d.z - J.z, D = Math.hypot(dx, dz), vm = this.rapidez(J) * (J.plan ? 1.08 : 0.8), v = Math.min(vm, D / 0.07), tvx = D > 0.01 ? (dx / D) * v : 0, tvz = D > 0.01 ? (dz / D) * v : 0, k = 1 - Math.exp(-dt * 16);
      J.vx += (tvx - J.vx) * k; J.vz += (tvz - J.vz) * k; J.x += J.vx * dt; J.z += J.vz * dt; if (Math.abs(J.z) < 0.9) J.z = -J.dir * 0.9;
      if (J.swing && this.t > J.swing.tc + 0.55) J.swing = null;
    }
  }
  sigue() {
    if (this.terminado) { this.fase = 'fin'; return; }
    if (this.total % 6 === 0 && this.fase !== 'cambio') { for (const J of this.j) J.cambios++; this.fase = 'cambio'; this.quieto = 0; this.avisa('cambio', { n: this.j[0].cambios }); return; }
    this.nuevoPunto();
  }
}
