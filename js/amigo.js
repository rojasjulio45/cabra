// Jugar con un amigo: crear la invitación, recibirla y llevar el partido de a dos.
import { Sala, azarTexto, esCodigo } from './red.js';
import { Duelo } from './duelo.js';
import { CUERDAS, encordado, KG_MIN, KG_MAX } from './fisica.js';
import { FICHAS } from './partido.js';

const $ = i => document.getElementById(i), hash = () => location.hash.slice(1).toLowerCase(), QUIENES = Object.keys(FICHAS);
let J, sala = null, estado = 'nada', otro = null, quiereOtra = [false, false], solo = null, luz = null;
export const activo = () => estado !== 'nada', jugando = () => estado === 'juego';
const enlace = () => `${location.origin}${location.pathname}#${sala.codigo}`, dice = t => { $('s-estado').textContent = t; };
const ficha = m => { const c = CUERDAS.find(x => x.id === m.cuerda) || CUERDAS[0], kg = Math.max(KG_MIN, Math.min(KG_MAX, Number(m.kg) || 21)); return QUIENES.includes(m.quien) ? { quien: m.quien, enc: encordado(c, kg) } : null; };
const mia = () => ({ quien: J.op.yo, cuerda: J.op.cuerda, kg: J.op.kg });
async function despierto(v) { try { if (v) luz ??= await navigator.wakeLock.request('screen'); else { await luz?.release(); luz = null; } } catch { luz = null; } }

function abre(codigo, anfitrion) {
  sala = new Sala({ codigo, anfitrion, al: { mensaje, silencio, llena, red, entra() { if (anfitrion) { if (estado !== 'invita') { cierraPartido('Tu rival volvió a entrar.'); estado = 'invita'; J.muestra('sala'); } sala.di({ h: 'sala', quien: J.op.yo }); dice('Abrieron el enlace. Tu rival está eligiendo jugador.'); } } } });
}
/** El que invita */
export function invita() {
  let c = null; try { c = sessionStorage.getItem('cabra.sala'); } catch { /* sin memoria, código nuevo */ } if (!esCodigo(c || '')) c = azarTexto(6); try { sessionStorage.setItem('cabra.sala', c); } catch { /* igual sirve */ }
  estado = 'invita'; abre(c, true); $('s-url').textContent = enlace().replace(/^https?:\/\//, ''); $('b-manda').hidden = !navigator.share; $('b-copia').className = navigator.share ? 'otro' : 'jugar slab'; dice('Esperando a que entre.'); J.muestra('sala'); despierto(true);
}
/** El que recibe el enlace */
export function recibe() {
  const c = hash(); if (!esCodigo(c)) return false; solo = { rival: J.op.rival, yo: J.op.yo }; estado = 'llega'; otro = null; document.body.classList.add('reto'); $('reto').textContent = 'Buscando a quien te invitó. Tiene que tener el juego abierto.'; $('b-jugar').textContent = 'Entrar'; $('b-jugar').disabled = true; $('b-amigo').textContent = 'Jugar solo'; abre(c, false); return true;
}
export function entra() { if (estado !== 'llega' || !otro) return; estado = 'entro'; sala.di({ h: 'entro', ...mia() }); $('reto').textContent = 'Listo, partiendo.'; $('b-jugar').disabled = true; despierto(true); }
export function sale(aviso) {
  if (estado === 'nada') return; if (sala) { sala.di({ h: 'chao' }); sala.cierra(); } sala = null; estado = 'nada'; otro = null; despierto(false); $('corte').hidden = true; document.body.classList.remove('reto'); for (const q of QUIENES) $('yo-' + q).disabled = false;
  $('b-jugar').textContent = 'Jugar'; $('b-jugar').disabled = false; $('b-amigo').textContent = 'Con un amigo'; if (solo) { Object.assign(J.op, solo); solo = null; } if (location.hash) history.replaceState(null, '', location.pathname + location.search); J.inicio(); $('nota').hidden = !aviso; $('nota').textContent = aviso || '';
}
function cierraPartido(t) { $('corte').hidden = true; J.corta(); if (t) dice(t); }
export function otra() { if (estado !== 'final') return false; quiereOtra[0] = true; sala.di({ h: 'otra' }); $('b-rev').textContent = 'Esperando a tu rival'; $('b-rev').disabled = true; parteSi(); return true; }
function parteSi() { if (sala?.anfitrion && quiereOtra[0] && quiereOtra[1]) lanza(); }
/** Solo el que invita da la partida, para que los dos empiecen igual. */
function lanza() { const primero = Math.random() < 0.5 ? 0 : 1; sala.di({ h: 'parte', primero, ...mia() }); empieza(primero); }
function empieza(primero) {
  quiereOtra = [false, false]; estado = 'juego'; J.op.rival = otro.quien; const s = sala; $('b-rev').textContent = 'Revancha'; $('b-rev').disabled = false; $('nota').hidden = true;
  J.empieza(new Duelo({ yo: J.op.yo, rival: otro.quien, cuerda: J.cuerda(), kg: J.op.kg, encRival: otro.enc, primero, manda: m => s.di(m), vuelta: () => s.vuelta }));
}
export function termino() { estado = 'final'; }
function mensaje(m) {
  if (m.k) { if (estado === 'juego' || estado === 'final') J.P?.recibe?.(m); return; }
  if (m.h === 'chao') return sale(estado === 'llega' || estado === 'invita' ? 'El otro jugador se salió.' : 'Tu rival se fue del partido.');
  if (sala.anfitrion) {
    if (m.h === 'entro' && estado === 'invita') { const f = ficha(m); if (!f || f.quien === J.op.yo) return; otro = f; lanza(); }
  } else if (m.h === 'sala' && estado === 'llega') {
    if (!QUIENES.includes(m.quien)) return; otro = { quien: m.quien }; J.op.rival = m.quien; if (J.op.yo === m.quien) J.op.yo = QUIENES.find(q => q !== m.quien); for (const q of QUIENES) $('yo-' + q).disabled = q === m.quien;
    $('reto').textContent = `Te desafía ${FICHAS[m.quien].art}. Elige quién eres.`; $('b-jugar').disabled = false; J.inicio();
  } else if (m.h === 'parte' && (estado === 'entro' || estado === 'final')) { const f = ficha(m); if (!f) return; otro = f; empieza(m.primero ? 0 : 1); }
  if (m.h === 'otra' && (estado === 'final' || estado === 'juego')) { quiereOtra[1] = true; if (!quiereOtra[0]) { $('f-s').textContent = 'Tu rival quiere la revancha.'; } parteSi(); }
}
function silencio(s) {
  const mal = s > 2.6; if (estado === 'invita') { if (sala.otro && s > 6) dice('Esperando a que vuelva a entrar.'); return; }
  if (estado === 'llega' || estado === 'entro') { if (mal) $('reto').textContent = 'Se cortó. Esperando a tu rival.'; else if (otro && estado === 'llega') $('reto').textContent = `Te desafía ${FICHAS[otro.quien].art}. Elige quién eres.`; return; }
  $('corte').hidden = !mal || estado !== 'juego'; if (s > 60) sale('Tu rival no volvió.');
}
let sinRed = false;
function red(lista, s) {
  const mal = !lista && s > 9; if (mal === sinRed) return; sinRed = mal; const t = mal ? 'No logro conectarme. Revisa tu internet o prueba con los datos del celular.' : null;
  if (estado === 'invita' && !sala.otro) dice(t || 'Esperando a que entre.'); else if (estado === 'llega' && !otro) $('reto').textContent = t || 'Buscando a quien te invitó. Tiene que tener el juego abierto.';
}
function llena() { sale('En ese partido ya hay dos jugando. Puedes crear el tuyo.'); }

export function monta(api) {
  J = api; $('b-amigo').onclick = () => (activo() ? sale() : invita()); $('b-vuelve').onclick = () => sale();
  $('b-manda').onclick = async () => { try { await navigator.share({ title: 'La Cabra contra el Gorila', text: `Te desafío a un partido de tenis. Yo soy ${FICHAS[J.op.yo].art}.`, url: enlace() }); dice('Esperando a que entre. Deja el juego abierto.'); } catch { /* cerró el menú de compartir */ } };
  $('b-copia').onclick = async () => { let t = 'Enlace copiado. Pégalo en el chat y vuelve acá.'; try { await navigator.clipboard.writeText(enlace()); } catch { t = 'No se pudo copiar. Mantén apretado el enlace de arriba.'; } dice(t); };
  addEventListener('hashchange', () => { if (esCodigo(hash()) && hash() !== sala?.codigo) location.reload(); });
  addEventListener('pagehide', e => { if (!e.persisted && sala) sala.di({ h: 'chao' }); });
}
