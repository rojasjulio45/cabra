// Une dos teléfonos. Prueba a la vez por dos caminos: directo de teléfono a teléfono (PeerJS) y por un cartero público
// de mensajes (MQTT), por si la red del celular no deja el directo. Cada aviso va por los dos y se usa el que llegue primero.
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789', PRE = 'cabraygorila1';
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), Q = new URLSearchParams(local ? location.search : '');
// El de shiftr.io usa la puerta 443, la misma de cualquier página: sirve en redes que cierran las demás. Su clave es pública, la da el servicio.
const CARTEROS = Q.get('mq') ? [{ url: Q.get('mq') }] : [{ n: 'EMQX', url: 'wss://broker.emqx.io:8084/mqtt' }, { n: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' }, { n: 'shiftr', url: 'wss://public.cloud.shiftr.io:443/', quien: 'public', clave: 'public' }];
const DIRECTO = Q.get('ps') === 'no' ? null : Q.get('ps') ? { host: '127.0.0.1', port: +Q.get('ps'), path: '/', secure: false, config: { iceServers: [] } } : {}, DEMORA = +Q.get('demora') || 0;
export const azarTexto = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => LETRAS[v % LETRAS.length]).join('');
export const esCodigo = c => /^[a-z2-9]{6}$/.test(c);

/** Lo mínimo de MQTT 3.1.1 para suscribirse a un tema y publicar en otro. */
class Cartero {
  constructor({ n, url, quien, clave }, oye, llega) { Object.assign(this, { n, url, quien, clave, oye, llega, vivo: false, cerrado: false, intento: 0 }); this.abre(); }
  abre() {
    if (this.cerrado) return; clearTimeout(this.rel); let w; try { w = this.w = new WebSocket(this.url, 'mqtt'); } catch { return; } w.binaryType = 'arraybuffer'; this.resto = new Uint8Array(0);
    w.onopen = () => this.envia(0x10, [...this.txt('MQTT'), 4, this.quien ? 0xc2 : 2, 0, 40, ...this.txt(PRE + azarTexto(10)), ...(this.quien ? [...this.txt(this.quien), ...this.txt(this.clave)] : [])]);
    w.onmessage = e => { if (w === this.w && e.data instanceof ArrayBuffer) this.lee(new Uint8Array(e.data)); };
    w.onclose = e => { if (w !== this.w) return; this.cayo = e.code; this.vivo = false; clearInterval(this.pul); if (!this.cerrado) this.rel = setTimeout(() => this.abre(), Math.min(8000, 700 * 2 ** this.intento++)); };
  }
  txt(s) { const b = new TextEncoder().encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  envia(tipo, cuerpo) { if (this.w?.readyState !== 1) return; const l = []; let n = cuerpo.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; l.push(d); } while (n); this.w.send(new Uint8Array([tipo, ...l, ...cuerpo])); }
  lee(d) {
    const b = new Uint8Array(this.resto.length + d.length); b.set(this.resto); b.set(d, this.resto.length); let i = 0;
    while (i < b.length) {
      let j = i + 1, n = 0, m = 1, k = 0; do { if (j >= b.length || k++ > 3) { this.resto = b.slice(i); return; } n += (b[j] & 127) * m; m *= 128; } while (b[j++] & 128);
      if (n > 65536) return this.w.close(); if (j + n > b.length) break; const t = b[i] >> 4, c = b.subarray(j, j + n); i = j + n; this.dijo = `${t}/${t === 2 ? c[1] : t === 9 ? c[2] : ''}`;
      if (t === 2 && c[1] === 0) { this.envia(0x82, [0, 1, ...this.txt(this.oye), 0]); clearInterval(this.pul); this.pul = setInterval(() => this.envia(0xc0, []), 25000); }
      else if (t === 9) { this.vivo = true; this.intento = 0; } else if (t === 3) { const l = (c[0] << 8) | c[1]; this.llega(new TextDecoder().decode(c.subarray(2 + l))); }
    }
    this.resto = b.slice(i);
  }
  manda(tema, texto) { if (this.vivo) this.envia(0x30, [...this.txt(tema), ...new TextEncoder().encode(texto)]); }
  despierta() { if (!this.cerrado && (!this.w || this.w.readyState > 1)) { this.intento = 0; this.abre(); } }
  cierra() { this.cerrado = true; clearTimeout(this.rel); clearInterval(this.pul); try { this.w?.close(); } catch { /* ya estaba cerrado */ } }
}

let libreria; const traePeer = () => (libreria ??= new Promise((si, no) => { const s = document.createElement('script'); s.src = new URL('./otros/peerjs.min.js', import.meta.url); s.onload = () => si(window.Peer); s.onerror = () => { libreria = null; no(new Error('sin PeerJS')); }; document.head.append(s); }));
class Directo {
  constructor(codigo, anfitrion, llega) { Object.assign(this, { codigo, anfitrion, llega, con: new Set(), cerrado: false }); if (DIRECTO) this.abre(); }
  async abre() {
    let P; try { P = await traePeer(); } catch { return this.luego(); } if (this.cerrado) return; const id = `${PRE}-${this.codigo}`, p = this.p = this.anfitrion ? new P(id, { debug: 0, ...DIRECTO }) : new P({ debug: 0, ...DIRECTO });
    const suma = c => { c.on('open', () => this.con.add(c)); c.on('data', d => typeof d === 'string' && d.length < 4000 && this.llega(d)); const fin = () => { this.con.delete(c); if (!this.anfitrion && !this.con.size) this.luego(); }; c.on('close', fin); c.on('error', fin); };
    if (this.anfitrion) p.on('connection', suma); else p.on('open', () => suma(p.connect(id, { reliable: false, serialization: 'raw' })));
    p.on('error', () => this.luego()); p.on('disconnected', () => this.luego());
  }
  luego() { if (this.cerrado || this.rel || !DIRECTO) return; this.rel = setTimeout(() => { this.rel = 0; if (this.cerrado || this.con.size) return; try { this.p?.destroy(); } catch { /* da igual */ } this.abre(); }, 2500); }
  manda(texto) { for (const c of this.con) try { c.send(texto); } catch { this.con.delete(c); } }
  get vivo() { return this.con.size > 0; }
  despierta() { if (!this.vivo) this.luego(); }
  cierra() { this.cerrado = true; clearTimeout(this.rel); try { this.p?.destroy(); } catch { /* da igual */ } }
}

/**
 * Una sala para dos. Lo que se manda con di() llega una sola vez y en orden, aunque se corte y vuelva.
 * al: { mensaje(m), entra(), silencio(segundos), llena() }
 */
export class Sala {
  constructor({ codigo, anfitrion, al }) {
    Object.assign(this, { codigo, anfitrion, al, yo: azarTexto(8), otro: null, sale: [], sec: 0, rec: 0, espera: new Map(), vuelta: 0.15, oido: 0, cerrada: false, tuyo: null });
    const base = `${PRE}/${codigo}/`, llega = t => (DEMORA ? setTimeout(() => this.llega(t), DEMORA * (0.8 + Math.random() * 0.6)) : this.llega(t)); this.hacia = base + (anfitrion ? 'b' : 'a');
    this.nace = performance.now(); this.pulso = 0; this.vias = CARTEROS.map(u => new Cartero(u, base + (anfitrion ? 'a' : 'b'), llega)); this.dir = new Directo(codigo, anfitrion, llega);
    this.lat = setInterval(() => this.late(), 350); this.ve = () => { if (!document.hidden) this.despierta(); }; document.addEventListener('visibilitychange', this.ve); addEventListener('online', this.ve);
  }
  get lista() { return this.dir.vivo || this.vias.some(v => v.vivo); }
  get segundosCallado() { return this.otro ? (performance.now() - this.oido) / 1000 : 0; }
  despierta() { for (const v of this.vias) v.despierta(); this.dir.despierta(); }
  bota(o, soloDirecto) { const t = JSON.stringify(o); this.dir.manda(t); if (soloDirecto) return; for (const v of this.vias) v.manda(this.hacia, t); }
  sobre(m) { const h = performance.now(); return { v: 1, y: this.yo, o: this.otro, r: this.rec, t: Math.round(h), e: this.tuyo ? [this.tuyo.t, Math.round(h - this.tuyo.h)] : 0, ...m }; }
  /** Manda algo que tiene que llegar sí o sí. */
  di(c) { const x = { s: ++this.sec, c, h: performance.now() }; this.sale.push(x); if (this.otro) this.bota(this.sobre({ s: x.s, c })); }
  late() {
    if (this.cerrada) return; const h = performance.now(); this.al.red?.(this.lista, (h - this.nace) / 1000);
    // con el camino directo andando, a los carteros se les molesta poco
    if (this.otro || !this.anfitrion) this.bota(this.sobre({}), this.otro && this.dir.vivo && this.pulso++ % 4 !== 0);
    if (this.otro) { for (const x of this.sale.slice(0, 6)) if (h - x.h > Math.max(450, this.vuelta * 1500)) { x.h = h; this.bota(this.sobre({ s: x.s, c: x.c })); } this.al.silencio?.(this.segundosCallado); }
  }
  llega(texto) {
    if (this.cerrada) return; let m; try { m = JSON.parse(texto); } catch { return; } if (!m || m.v !== 1 || typeof m.y !== 'string' || m.y.length !== 8 || m.y === this.yo) return;
    if (m.x === 'llena') { if (m.o === this.yo && !this.otro) this.al.llena?.(); return; } if (m.o && m.o !== this.yo) return;
    if (this.otro !== m.y) {
      // el anfitrión atiende al primero que llega; si se fue hace rato, al siguiente
      if (this.otro && (!this.anfitrion || this.segundosCallado < 12)) { if (this.anfitrion) this.bota({ v: 1, y: this.yo, o: m.y, x: 'llena' }); return; }
      if (!this.anfitrion && m.o !== this.yo) return; if (this.anfitrion && m.s > 1) return;
      this.otro = m.y; this.tuyo = null; this.rec = 0; this.espera.clear(); if (this.anfitrion) { this.sale = []; this.sec = 0; } this.oido = performance.now(); this.al.entra?.();
    }
    const h = performance.now(); this.oido = h; const fresco = Number.isFinite(m.t) && m.t > (this.tuyo?.t ?? -1); if (fresco) this.tuyo = { t: m.t, h }; if (fresco && Array.isArray(m.e)) { const v = (h - m.e[0] - m.e[1]) / 1000; if (v >= 0 && v < 5) this.vuelta += (v - this.vuelta) * (v < this.vuelta ? 0.5 : 0.12); }
    if (Number.isInteger(m.r)) this.sale = this.sale.filter(x => x.s > m.r);
    if (Number.isInteger(m.s) && m.s > this.rec && m.s < this.rec + 200) { this.espera.set(m.s, m.c); while (this.espera.has(this.rec + 1)) { const c = this.espera.get(++this.rec); this.espera.delete(this.rec); if (c && typeof c === 'object') this.al.mensaje(c); if (this.cerrada) return; } }
  }
  cierra() { if (this.cerrada) return; this.cerrada = true; clearInterval(this.lat); document.removeEventListener('visibilitychange', this.ve); removeEventListener('online', this.ve); setTimeout(() => { for (const v of this.vias) v.cierra(); this.dir.cierra(); }, 400); }
}
