// La cumbia del juego (original, hecha con musica/cumbia.py). En el menú suena de frente; en el partido, como desde afuera de la cancha.
import { contexto } from './sonido.js';
const DURA = 104.554444, BORDE = 0.25, TONO = { menu: [0.8, 16000], juego: [0.34, 4500], fiesta: [0.92, 16000] };
let datos = null, pide = null, nodo = null, quiero = true, modo = 'menu';
const trae = () => (pide ??= fetch(new URL('../musica/cumbia.mp3', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 32000).decodeAudioData(b)).then(d => { datos = d; }).then(() => cuenta('Música'), () => { pide = null; cuenta('Música: no se pudo cargar'); const n = document.getElementById('nota'); n.textContent = 'No se pudo cargar la música. Toca la nota musical para intentar de nuevo.'; n.hidden = false; }));
/** Deja dicho en el botón si la música cargó, para quien no ve la pantalla y para saber qué pasó. */
const cuenta = t => document.getElementById('b-mus').setAttribute('aria-label', t);
export async function suena() {
  const c = contexto(); if (!c || !quiero || nodo) return; if (!datos) { await trae(); if (!datos || nodo || !quiero) return; }
  const { ac, sal } = c, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = datos; s.loop = true; s.loopStart = BORDE / 2; s.loopEnd = BORDE / 2 + DURA; f.type = 'lowpass'; f.Q.value = 0.3; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sal); s.start(0, BORDE); nodo = { ac, s, g, f }; ajusta(0.5);
}
function ajusta(t) { if (!nodo) return; const [v, h] = TONO[modo], T = nodo.ac.currentTime; nodo.g.gain.setTargetAtTime(v, T, t); nodo.f.frequency.setTargetAtTime(h, T, t); }
export function ambiente(m) { if (m === modo) return; modo = m; ajusta(m === 'juego' ? 0.5 : 0.18); }
export function prende(v) { quiero = v; if (v) return void suena(); if (nodo) { const n = nodo; nodo = null; n.g.gain.setTargetAtTime(0, n.ac.currentTime, 0.08); n.s.stop(n.ac.currentTime + 0.5); } }
export const estado = () => ({ suena: !!nodo, modo, dura: datos?.duration });
