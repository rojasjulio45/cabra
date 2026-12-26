// La música: la cumbia del juego (original, hecha con musica/cumbia.py), un audio que la persona tenga en su teléfono, o nada.
// En el menú suena de frente; en el partido, más bajo para que se oigan los golpes.
import { contexto } from './sonido.js';
const DURA = 104.554444, BORDE = 0.25, TONO = { menu: [0.8, 16000], juego: [0.34, 4500], fiesta: [0.92, 16000] };
let datos = null, pide = null, nodo = null, cual = 'nada', modo = 'menu', mia = null, dice = () => {};
export const alAvisar = f => { dice = f; };
const trae = () => (pide ??= fetch(new URL('../musica/cumbia.mp3', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 32000).decodeAudioData(b)).then(d => { datos = d; }).catch(() => { pide = null; dice('No se pudo cargar la música. Toca la nota musical para intentar de nuevo.'); }));

/** Guarda la canción en el mismo teléfono, para no tener que elegirla cada vez. No sale de ahí. */
const caja = f => new Promise((si, no) => { const r = indexedDB.open('cabra', 1); r.onupgradeneeded = () => r.result.createObjectStore('audio'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('audio', 'readwrite'), q = f(t.objectStore('audio')); t.oncomplete = () => { si(q.result); r.result.close(); }; t.onerror = () => no(t.error); }; });
export async function elige(archivo) { mia = { nombre: archivo.name || 'Tu canción', archivo }; corta(); try { await caja(s => s.put(mia, 'mia')); } catch { /* suena igual, pero habrá que elegirla de nuevo */ } }
export async function recuerda() { try { mia ??= await caja(s => s.get('mia')) || null; } catch { /* este navegador no guarda */ } return mia?.nombre || null; }

function conecta(fuente, parar) { const { ac, sal } = contexto(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.3; g.gain.value = 0; fuente.connect(f); f.connect(g); g.connect(sal); nodo = { ac, g, f, parar, cual }; ajusta(0.5); }
export async function suena() {
  if (!contexto() || cual === 'nada') return; if (nodo) return void nodo.el?.paused && nodo.el.play().catch(() => {});
  if (cual === 'mia') {
    if (!mia) return; const el = new Audio(URL.createObjectURL(mia.archivo)); el.loop = true; el.setAttribute('playsinline', ''); el.onerror = () => { if (nodo?.el === el) { corta(); mia = null; dice('Ese archivo no se pudo tocar. Prueba con un MP3.'); } };
    conecta(contexto().ac.createMediaElementSource(el), () => { el.pause(); URL.revokeObjectURL(el.src); }); nodo.el = el; el.play().catch(() => { /* parte en el próximo toque */ }); return;
  }
  if (!datos) { await trae(); if (!datos || nodo || cual !== 'cumbia') return; }
  const s = contexto().ac.createBufferSource(); s.buffer = datos; s.loop = true; s.loopStart = BORDE / 2; s.loopEnd = BORDE / 2 + DURA; conecta(s, t => s.stop(t)); s.start(0, BORDE);
}
function ajusta(t) { if (!nodo) return; const [v, h] = TONO[modo], T = nodo.ac.currentTime; nodo.g.gain.setTargetAtTime(v, T, t); nodo.f.frequency.setTargetAtTime(h, T, t); }
export function ambiente(m) { if (m === modo) return; modo = m; ajusta(m === 'juego' ? 0.5 : 0.18); }
function corta() { if (!nodo) return; const n = nodo; nodo = null; n.g.gain.setTargetAtTime(0, n.ac.currentTime, 0.06); n.parar(n.ac.currentTime + 0.4); }
/** 'cumbia', 'mia' o 'nada' */
export function prende(v) { if (v !== cual) corta(); cual = v; suena(); }
/** Un audio normal no se detiene solo al pausar el juego: hay que decírselo. */
export function duerme(v) { if (nodo?.el) v ? nodo.el.pause() : nodo.el.play().catch(() => {}); }
export const estado = () => ({ suena: !!nodo && !nodo.el?.paused, cual, modo, nombre: mia?.nombre, dura: datos?.duration });
