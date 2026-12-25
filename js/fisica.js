// Física de la pelota y datos de las cuerdas. Sin dibujo, para poder probarla aparte.
// Metros y segundos. x: ancho, y: alto, z: largo (z > 0 es el lado de quien juega).
export const GRAV = 9.8, RADIO = 0.1, LARGO = 10, ANCHO = 4.1, SAQUE = 5.4, RED = 0.95;

// Puntajes (sobre 100) del laboratorio de Tennis Warehouse. Son pruebas de años distintos.
export const CUERDAS = [
  { id: 'alu', n: 'ALU Power Rough', pot: 60, ef: 92, con: 90, tacto: 'Seca y viva' },
  { id: 'hyper', n: 'Hyper-G', pot: 51, ef: 92, con: 96, tacto: 'Firme' },
  { id: '4g', n: '4G Rough', pot: 48, ef: 85, con: 78, tacto: 'Firme y áspera' },
  { id: 'poly', n: 'Poly Tour Pro', pot: 45, ef: 79, con: 86, tacto: 'Blanda' },
];
export const KG_MIN = 17, KG_MAX = 27, KG_BASE = 21;

const lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const mezcla = (a, b, k) => a + (b - a) * k;

/** Menos kilos, más salida y menos control. Devuelve puntajes y valores de 0 a 1 para el juego. */
export function encordado(cuerda, kg) {
  const d = (KG_BASE - kg) / 6;
  const pot = lim(cuerda.pot + d * 15, 20, 90), con = lim(cuerda.con - d * 14, 40, 100), ef = cuerda.ef;
  return { pot, con, ef, pot01: lim((pot - 28) / 50, 0, 1.2), con01: lim((con - 60) / 40, 0, 1), ef01: lim((ef - 72) / 22, 0, 1) };
}

/** Velocidad inicial para caer en (tx, tz). Si la pelota no pasa la red, baja la velocidad hasta que pase. */
export function lanza(p, tx, tz, vh, ef, margen = 0.14) {
  const g = GRAV * (1 + ef), dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 0.01;
  let v = vh, vy = 0, T = 1, forzada = false;
  for (let i = 0; i < 60; i++) {
    T = d / v; vy = (0.5 * g * T * T - (p.y - RADIO)) / T;
    const tn = p.z * tz < 0 ? Math.abs(p.z) / (Math.abs(dz) / T) : -1;
    if (tn < 0 || p.y + vy * tn - 0.5 * g * tn * tn > RED + RADIO + margen) break;
    v *= 0.965; forzada = true;
  }
  return { x: p.x, y: p.y, z: p.z, vx: dx / T, vy, vz: dz / T, g, ef, botes: 0, forzada };
}

/** Avanza la pelota. Devuelve 'red', 'bote' o null. */
export function avanza(b, dt) {
  const z0 = b.z, y0 = b.y;
  b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (z0 * b.z <= 0 && z0 !== 0 && !b.enRed) {
    const k = z0 / (z0 - b.z || 1e-9);
    if (y0 + (b.y - y0) * k < RED + RADIO * 0.4 && Math.abs(b.x) < ANCHO + 1) {
      b.z = Math.sign(z0) * 0.12; b.vz *= -0.08; b.vx *= 0.2; b.vy = Math.min(0, b.vy); b.enRed = true; return 'red';
    }
  }
  if (b.y < RADIO && b.vy < 0) {
    b.y = RADIO; b.vy = -b.vy * (0.6 + 0.06 * b.ef); const f = b.enRed ? 0.5 : 0.72 + 0.1 * b.ef; b.vx *= f; b.vz *= f;
    b.g = GRAV * (1 + 0.2 * b.ef); b.botes++; return 'bote';
  }
  return null;
}

/** Futuro de la pelota hasta el segundo bote. */
export function trayecto(b0, dt = 1 / 60, max = 4) {
  const b = { ...b0 }, r = [];
  for (let t = dt; t < max; t += dt) {
    const e = avanza(b, dt); r.push({ t, x: b.x, y: b.y, z: b.z, botes: b.botes, e });
    if (e === 'red' || b.botes > 1) break;
  }
  return r;
}
export const dentro = (x, z) => Math.abs(x) <= ANCHO + RADIO && Math.abs(z) <= LARGO + RADIO;
