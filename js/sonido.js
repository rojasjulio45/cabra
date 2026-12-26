// Todo el sonido se fabrica acá: el golpe suena más seco o más blando según la cuerda y la tensión.
let ac = null, sal = null, bus = null, ruido = null, amb = null, mudo = false, dormido = false, fondo = true, callado = null;
const SECO = { alu: 1.25, hyper: 1.05, '4g': 1.12, poly: 0.72 };
/**
 * En iPhone, con el teléfono en silencio, los sonidos fabricados quedan mudos, pero los de un reproductor normal no.
 * Por eso se deja andando un reproductor con puro silencio: mientras suena, el teléfono trata al juego como música.
 */
const IPHONE = 'audioSession' in navigator || /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function destapa() {
  if (!IPHONE || mudo || dormido || !fondo) return; try { navigator.audioSession.type = 'playback'; } catch { /* dentro de otra página no se puede */ }
  if (!callado) { const n = 8000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), t = (i, s) => [...s].forEach((c, k) => { b[i + k] = c.charCodeAt(0); }); t(0, 'RIFF'); v.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, 'data'); v.setUint32(40, n, true); let s = ''; for (const c of b) s += String.fromCharCode(c); callado = new Audio('data:audio/wav;base64,' + btoa(s)); callado.loop = true; callado.setAttribute('playsinline', ''); callado.setAttribute('x-webkit-airplay', 'deny'); }
  if (callado.paused) callado.play().catch(() => { /* se intenta de nuevo en el próximo toque */ });
}
/** Sin música propia, el juego se hace a un lado para que siga sonando lo que la persona tenga puesto, como Spotify. */
export function conFondo(v) { fondo = v; if (!IPHONE) return; if (v) { if (ac) destapa(); } else { callado?.pause(); try { navigator.audioSession.type = 'ambient'; } catch { /* dentro de otra página no se puede */ } } }
export function abre() {
  dormido = false; destapa(); if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); sal = ac.createGain(); sal.gain.value = mudo ? 0 : 0.9; const c = ac.createDynamicsCompressor(); sal.connect(c); c.connect(ac.destination); bus = ac.createGain(); bus.gain.value = mudo ? 0 : 1; bus.connect(ac.destination);
  ruido = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  amb = ac.createGain(); amb.gain.value = 0.02; const s = soplo(), f = filtro('bandpass', 620, 0.6); s.loop = true; s.connect(f); f.connect(amb); amb.connect(sal); s.start(); ac.resume();
}
export const contexto = () => (ac ? { ac, sal: bus } : null);
export const calla = v => { mudo = v; if (ac) { sal.gain.setTargetAtTime(v ? 0 : 0.9, ac.currentTime, 0.02); bus.gain.setTargetAtTime(v ? 0 : 1, ac.currentTime, 0.02); v ? callado?.pause() : destapa(); } };
export const duerme = v => { dormido = v; if (!ac) return; if (v) { ac.suspend(); callado?.pause(); } else { ac.resume(); destapa(); } };
const soplo = () => { const s = ac.createBufferSource(); s.buffer = ruido; return s; }, filtro = (t, f, q) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
function nota(tipo, f0, f1, dur, vol, t = 0) { const o = ac.createOscillator(), g = ac.createGain(), T = ac.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + dur); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol, T + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, T + dur); o.connect(g); g.connect(sal); o.start(T); o.stop(T + dur + 0.02); }
function chasquido(f, q, dur, vol, t = 0, tipo = 'bandpass') { const s = soplo(), b = filtro(tipo, f, q), g = ac.createGain(), T = ac.currentTime + t; g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(0.0001, T + dur); s.connect(b); b.connect(g); g.connect(sal); s.start(T, Math.random() * 1.5, dur + 0.05); }
export function golpe(cuerda, kg, q, especial, lejos) {
  if (!ac) return; const s = SECO[cuerda] || 1, v = (0.35 + 0.4 * q) * (lejos ? 0.5 : 1), f = (330 + (kg - 17) * 22) * s;
  nota('sine', f * 1.5, f, 0.11 / s, v * 0.8); nota('triangle', f * 2.7, f * 2.2, 0.05 / s, v * 0.4 * s); chasquido(1500 * s, 1.1, 0.035, v * 0.9 * s); if (especial) { nota('sine', 150, 42, 0.4, 0.8); chasquido(500, 0.7, 0.35, 0.5); }
}
export function bote(v) { if (!ac) return; nota('sine', 190, 80, 0.08, Math.min(0.4, v * 0.02)); chasquido(900, 0.8, 0.05, 0.09); }
export const red = () => { if (ac) { chasquido(420, 0.8, 0.18, 0.4); nota('sine', 120, 70, 0.15, 0.2); } };
export const aire = () => { if (ac) chasquido(2400, 1.4, 0.12, 0.07); };
export function publico(fuerza) {
  if (!ac) return; const T = ac.currentTime; amb.gain.cancelScheduledValues(T); amb.gain.setTargetAtTime(0.02 + 0.13 * fuerza, T, 0.09); amb.gain.setTargetAtTime(0.02, T + 0.5 + fuerza, 0.7);
  const n = Math.round(90 * fuerza); for (let i = 0; i < n; i++) { const t = 0.08 + Math.random() ** 1.3 * (1 + 1.4 * fuerza); chasquido(900 + Math.random() * 1700, 1.8, 0.02 + Math.random() * 0.02, 0.1 * (1 - t / 3.2), t); }
}
/** Balido: voz con temblor rápido, pasada por dos formantes. */
export function cabra(triste) {
  if (!ac) return; const T = ac.currentTime, dur = triste ? 0.95 : 0.7, o = ac.createOscillator(), tr = ac.createOscillator(), tg = ac.createGain(), am = ac.createGain(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(triste ? 330 : 390, T); o.frequency.linearRampToValueAtTime(triste ? 215 : 440, T + dur * 0.35); o.frequency.linearRampToValueAtTime(triste ? 180 : 340, T + dur);
  tr.frequency.value = triste ? 9 : 13; tg.gain.value = 0.42; am.gain.value = 0.58; tr.connect(tg); tg.connect(am.gain); o.connect(am); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(0.5, T + 0.05); g.gain.setValueAtTime(0.5, T + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  for (const [f, q, v] of [[720, 5, 1], [1750, 7, 0.7], [2700, 8, 0.3]]) { const b = filtro('bandpass', f, q), w = ac.createGain(); w.gain.value = v; am.connect(b); b.connect(w); w.connect(g); } g.connect(sal); o.start(T); tr.start(T); o.stop(T + dur); tr.stop(T + dur);
}
export function gorila(triste) {
  if (!ac) return; const f = triste ? [105, 62] : [92, 128]; for (const k of triste ? [0] : [0, 0.26]) { nota('sawtooth', f[0], f[1], 0.24, 0.16, k); nota('square', f[0] * 1.5, f[1] * 1.4, 0.2, 0.06, k); chasquido(380, 1.2, 0.2, 0.18, k); }
  if (!triste) for (let i = 0; i < 8; i++) { nota('sine', 128, 74, 0.1, 0.5, 1.15 + i * 0.105); chasquido(260, 1, 0.05, 0.2, 1.15 + i * 0.105); }
}
/** Cada uno festeja a su manera: balido, rugido, campanilla de cocina o un silbido. */
export function voz(quien, largo) { if (!ac) return; if (quien === 'cabra') cabra(); else if (quien === 'gorila') gorila(!largo); else if (quien === 'refri') { nota('sawtooth', 58, 62, 0.7, 0.1); nota('sine', 116, 120, 0.7, 0.2); for (const t of largo ? [0.1, 0.36] : [0.1]) { nota('sine', 1568, 1560, 0.5, 0.2, t); nota('sine', 3136, 3120, 0.3, 0.07, t); } } else { nota('sine', 1250, 2150, 0.17, 0.2); nota('sine', 2150, 1500, 0.26, 0.2, 0.2); if (largo) nota('sine', 1300, 2350, 0.3, 0.2, 0.52); } }
export const puerta = (t = 0) => { if (ac) { nota('sine', 130, 48, 0.22, 0.7, t); chasquido(300, 0.8, 0.16, 0.6, t); for (let i = 0; i < 3; i++) nota('sine', 2600 + i * 400, 2500, 0.1, 0.05, t + 0.03 + i * 0.04); } };
export function trago(quien) { if (!ac) return; if (quien === 'gorila') hielo(); else if (quien === 'cabra') mastica(); else if (quien === 'refri') { chasquido(600, 0.8, 0.1, 0.3); hielo(); puerta(1.95); } else for (let i = 0; i < 5; i++) nota('sine', 260 + i * 12, 420 + i * 16, 0.11, 0.2, 0.35 + i * 0.26); }
export const hielo = () => { if (ac) for (let i = 0; i < 5; i++) nota('sine', 2300 + Math.random() * 1500, 2100 + Math.random() * 1200, 0.16, 0.06, i * 0.09 + Math.random() * 0.05); };
export const mastica = () => { if (ac) for (let i = 0; i < 7; i++) chasquido(700 + Math.random() * 500, 1.5, 0.06, 0.24, i * 0.21); };
export const boton = () => { if (ac) nota('triangle', 520, 700, 0.07, 0.16); };
export function triunfo(gane) { if (ac) (gane ? [523, 659, 784, 1047, 784, 1047] : [392, 370, 349, 294]).forEach((f, i) => { nota('triangle', f, f, gane ? 0.24 : 0.34, 0.24, i * (gane ? 0.13 : 0.24)); nota('sine', f / 2, f / 2, 0.3, 0.16, i * (gane ? 0.13 : 0.24)); }); }
