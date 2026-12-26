// Junta todo: dibujo, cámara, dedo, avisos y pantallas.
import * as T from 'three';
import { CUERDAS, encordado, KG_BASE } from './fisica.js';
import { Partido, FICHAS, NIVELS } from './partido.js';
import { Muneco } from './personajes.js';
import { creaCancha } from './cancha.js';
import * as son from './sonido.js';
import * as mus from './musica.js';
import { EN_LINEA } from './sitio.js';
/** Jugar de a dos solo se puede en el sitio propio: la página de Claude no deja conectar dos teléfonos. */
const amigo = EN_LINEA ? await import('./amigo.js') : null;

const $ = i => document.getElementById(i), lim = (v, a, b) => Math.max(a, Math.min(b, v)), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const guarda = { lee(k, d) { try { return JSON.parse(localStorage.getItem('cabra.' + k)) ?? d; } catch { return d; } }, pon(k, v) { try { localStorage.setItem('cabra.' + k, JSON.stringify(v)); } catch { /* sin memoria se juega igual */ } } };
const op = Object.assign({ yo: 'cabra', rival: 'gorila', nivel: 'suave', cuerda: 'alu', kg: KG_BASE, mudo: false, musica: 'cumbia' }, guarda.lee('op', {})), hist = Object.assign({ jugados: 0, ganados: 0, peloteo: 0 }, guarda.lee('hist', {}));
const cuerda = () => CUERDAS.find(c => c.id === op.cuerda) || CUERDAS[0];
if (op.v !== 2) Object.assign(op, { v: 2, musica: 'cumbia', mudo: false }); // al estrenar la cumbia, parte sonando
if (typeof op.musica === 'boolean') op.musica = op.musica ? 'cumbia' : 'nada'; if (!['cumbia', 'mia', 'nada'].includes(op.musica)) op.musica = 'cumbia';
const QUIENES = Object.keys(FICHAS); if (!FICHAS[op.yo]) op.yo = 'cabra'; if (!FICHAS[op.rival] || op.rival === op.yo) op.rival = op.yo === 'cabra' ? 'gorila' : 'cabra';

await Promise.race([Promise.all([document.fonts.load('40px "Alfa Slab One"'), document.fonts.load('600 17px "Barlow Semi Condensed"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});

// ---------- escena
let R; try { R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('espera').textContent = 'Este navegador no puede mostrar juegos en 3D. Prueba con otro.'; throw e; }
R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
const S = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 0.1, 260); S.add(new T.HemisphereLight('#dff0ff', '#c9754c', 1.5));
const sol = new T.DirectionalLight('#ffe2b5', 3.1); sol.position.set(-9, 14, 10); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 15, bottom: -15, far: 45 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03; S.add(sol);
const cancha = creaCancha(S), M = {};
/** Cada personaje se arma recién cuando alguien lo elige. */
const trae = q => { if (!M[q]) { M[q] = new Muneco(q); S.add(M[q].raiz); M[q].raiz.visible = false; } return M[q]; };
function convoca() { const van = [op.yo, op.rival]; van.forEach((q, i) => { const g = trae(q).raiz; if (!g.visible) g.position.set(i ? 2.6 : -2.6, 0, i ? 2.2 : 3.2); }); for (const q in M) M[q].raiz.visible = van.includes(q); }
const amarillo = new T.MeshStandardMaterial({ color: '#d9ee3f', roughness: 0.7, emissive: '#7d8b12', emissiveIntensity: 0.55 }), bola = new T.Mesh(new T.SphereGeometry(0.13, 20, 14), amarillo); bola.castShadow = true; S.add(bola);
const sombra = new T.Mesh(new T.CircleGeometry(0.2, 20), new T.MeshBasicMaterial({ color: '#3a1206', transparent: true, opacity: 0.5, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; S.add(sombra);
const estela = Array.from({ length: 12 }, (_, i) => { const m = new T.Mesh(bola.geometry, new T.MeshBasicMaterial({ color: '#eaff62', transparent: true, opacity: 0.34 * (1 - i / 12), depthWrite: false })); m.visible = false; S.add(m); return m; }), rastro = [];
const aroG = (a, b) => new T.RingGeometry(a, b, 48), aroF = new T.Mesh(aroG(0.3, 0.36), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false })), aroC = new T.Mesh(aroG(0.94, 1), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false })); aroF.renderOrder = aroC.renderOrder = 9; S.add(aroF, aroC);
const NP = 90, polvo = { p: new Float32Array(NP * 3), v: new Float32Array(NP * 3), a: new Float32Array(NP), i: 0 }, polG = new T.BufferGeometry(); polG.setAttribute('position', new T.BufferAttribute(polvo.p, 3)); polG.setAttribute('a', new T.BufferAttribute(polvo.a, 1));
const pol = new T.Points(polG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 800 } }, vertexShader: 'attribute float a;uniform float h;varying float v;void main(){v=a;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=h*(.12+.3*(1.-a))/-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float v;void main(){float d=length(gl_PointCoord-.5);if(v<=0.||d>.5)discard;gl_FragColor=vec4(.93,.62,.42,v*.55*smoothstep(.5,.1,d));}' })); pol.frustumCulled = false; S.add(pol);
const tierra = (x, z, n, f = 1) => { for (let k = 0; k < n; k++) { const i = polvo.i = (polvo.i + 1) % NP, a = Math.random() * 6.28, r = Math.random() * 1.4 * f; polvo.p.set([x, 0.06, z], i * 3); polvo.v.set([Math.cos(a) * r, 0.5 + Math.random() * 1.3 * f, Math.sin(a) * r], i * 3); polvo.a[i] = 1; } };
const marcas = Array.from({ length: 10 }, () => { const m = new T.Mesh(new T.CircleGeometry(0.13, 18), new T.MeshBasicMaterial({ color: '#f3b58b', transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.016; m.visible = false; S.add(m); return m; }); let nm = 0;

// ---------- estado
let P = null, pantalla = 'inicio', W = 1, H = 1, euforia = 0, meneo = 0, congela = 0, foco = null, planYo = null, ensena = guarda.lee('visto', false) ? 0 : 3, avisoT = 0, globoT = 0, lista = false, reloj = 0, pausado = false, esteDia = null;
let sucio = true; const alLado = () => W >= 900 || (W > H && H < 500);
const mide = () => { W = innerWidth; H = innerHeight; sucio = true; R.setSize(W, H, false); cam.aspect = W / H; pol.material.uniforms.h.value = H * R.getPixelRatio(); }; addEventListener('resize', mide); mide();
const muestra = id => { for (const s of ['titulo', 'panel', 'raqueta', 'musica', 'sala', 'hud', 'pausa', 'final']) $(s).hidden = !id.split(' ').includes(s); };
const avisa = (t, s = '', dur = 1.7) => { const a = $('aviso'); a.children[0].textContent = t; a.children[1].textContent = s; a.children[1].hidden = !s; a.hidden = false; a.classList.remove('pum'); void a.offsetWidth; a.classList.add('pum'); avisoT = dur; };
const pista = t => { $('pista').hidden = !t; if (t) $('pista').textContent = t; };
const globo = (t, c) => { const g = $('globo'); g.textContent = t; g.style.color = c; globoT = 0.75; };

// ---------- menús
for (const [caja, n] of [['quien', 'yo'], ['contra', 'rival']]) $(caja).innerHTML = QUIENES.map(q => `<label><input type="radio" name="${n}" id="${n}-${q}" value="${q}">${FICHAS[q].c}</label>`).join('');
$('niveles').innerHTML = Object.entries(NIVELS).map(([k, n]) => `<label><input type="radio" name="niv" id="niv-${k}" value="${k}">${n.n}</label>`).join('');
$('cuerdas').innerHTML = CUERDAS.map(c => `<label class="op"><input type="radio" name="cue" id="cue-${c.id}" value="${c.id}"><b>${c.n}</b><small>${c.tacto}</small></label>`).join('');
$('barras').innerHTML = ['Potencia', 'Efecto', 'Control'].map(n => `<div><span>${n}</span><i><u></u></i><em></em></div>`).join('');
const kgT = () => String(op.kg).replace('.', ',') + ' kg';
function pinta() {
  $('t-duelo').textContent = `${FICHAS[op.yo].n} contra ${FICHAS[op.rival].art}`; $('es').textContent = FICHAS[op.yo].es;
  $('yo-' + op.yo).checked = $('rival-' + op.rival).checked = $('niv-' + op.nivel).checked = $('cue-' + op.cuerda).checked = true; $('kg').value = op.kg; $('kg-v').textContent = kgT(); $('r-res').textContent = `${cuerda().n}, ${kgT()}`;
  const e = encordado(cuerda(), op.kg); [e.pot, e.ef, e.con].forEach((v, i) => { const d = $('barras').children[i]; d.querySelector('u').style.width = v + '%'; d.querySelector('em').textContent = Math.round(v); });
  $('record').hidden = !hist.jugados; $('record').textContent = `Llevas ${hist.ganados} de ${hist.jugados} partidos ganados. Peloteo más largo: ${hist.peloteo} golpes.`; $('b-son').setAttribute('aria-pressed', op.mudo); $('b-son').setAttribute('aria-label', op.mudo ? 'Activar sonido' : 'Silenciar'); $('ondas').style.display = op.mudo ? 'none' : ''; for (const b of ['b-mus', 'b-mus2']) $(b).setAttribute('aria-pressed', op.musica !== 'nada'); $('mus-' + op.musica).checked = true; if (!amigo?.activo()) guarda.pon('op', op);
}
for (const [n, k] of [['yo', 'yo'], ['rival', 'rival'], ['niv', 'nivel'], ['cue', 'cuerda']]) for (const i of document.getElementsByName(n)) i.addEventListener('change', () => { const antes = op[k]; op[k] = i.value; son.abre(); son.boton(); if (k === 'yo' || k === 'rival') { const o = k === 'yo' ? 'rival' : 'yo'; if (op[o] === op[k]) op[o] = antes; convoca(); M[op[o]].hace(null); M[op[k]].hace('saluda'); son.voz(op[k]); } if (k === 'cuerda') son.golpe(op.cuerda, op.kg, 1); pinta(); });
$('kg').addEventListener('input', e => { op.kg = +e.target.value; pinta(); }); $('kg').addEventListener('change', () => { son.abre(); son.golpe(op.cuerda, op.kg, 1); });
$('b-raqueta').onclick = () => { son.abre(); muestra('raqueta'); }; $('b-lista').onclick = () => { son.boton(); muestra('titulo panel'); };
$('b-jugar').onclick = () => (amigo?.activo() ? amigo.entra() : empieza()); $('b-rev').onclick = () => { if (!amigo?.otra()) empieza(); }; $('b-cam').onclick = $('b-salir').onclick = () => { pausado = false; son.duerme(false); mus.duerme(false); if (amigo?.activo()) amigo.sale(); else inicio(); };
const pausa = v => { if (pantalla !== 'juego' || (P && P.fase === 'fin')) return; if (!P.atiende) { pausado = v; son.duerme(v); mus.duerme(v); } $('p-dos').hidden = !P.atiende; $('t-pausa').textContent = P.atiende ? 'El partido sigue' : 'Pausa'; muestra(v ? 'pausa' : 'hud'); }; $('b-pausa').onclick = () => pausa(true); $('b-seguir').onclick = () => pausa(false);
$('b-son').onclick = () => { op.mudo = !op.mudo; son.calla(op.mudo); pinta(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) { if (P && !P.atiende) pausa(true); son.duerme(true); mus.duerme(true); } else if (!pausado) { son.duerme(false); mus.duerme(false); } });
/** Qué música suena: la cumbia, una canción propia o nada. */
async function musica(v) {
  op.musica = v; if (v !== 'nada') { op.previa = v; if (op.mudo) { op.mudo = false; son.calla(false); } } son.conFondo(v !== 'nada'); son.abre(); const n = v === 'mia' ? await mus.recuerda() : null; mus.prende(v); pinta();
  $('m-dice').textContent = v === 'cumbia' ? 'La cumbia original del juego.' : v === 'nada' ? 'Puedes dejar puesto Spotify en tu teléfono y jugar con eso de fondo.' : n ? `Suena: ${n}` : 'Elige un audio guardado en tu teléfono. Suena solo para ti y no se sube a ninguna parte.'; $('b-elige').hidden = v !== 'mia'; $('b-elige').textContent = n ? 'Cambiar canción' : 'Elegir canción';
}
for (const m of ['cumbia', 'mia', 'nada']) $('mus-' + m).addEventListener('change', () => { son.boton(); musica(m); });
$('b-mus').onclick = () => { musica(op.musica); muestra('musica'); }; $('b-mus2').onclick = () => musica(op.musica === 'nada' ? op.previa || 'cumbia' : 'nada'); $('b-elige').onclick = () => $('archivo').click(); $('b-listo2').onclick = () => { son.boton(); muestra('titulo panel'); };
$('archivo').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; await mus.elige(f); musica('mia'); }; mus.alAvisar(t => { for (const n of ['nota', 'm-dice']) { $(n).textContent = t; $(n).hidden = false; } });
// los teléfonos solo dejan sonar después del primer toque
for (const t of ['click', 'touchend', 'keydown']) addEventListener(t, () => { if (pausado) return; son.abre(); son.calla(op.mudo); mus.suena(); }, { capture: true, passive: true });
$('b-cop').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(esteDia); b.textContent = 'Copiado'; } catch { b.textContent = 'No se pudo copiar'; } setTimeout(() => { b.textContent = 'Copiar resultado'; }, 1600); };

function inicio() { mus.ambiente('menu'); P = null; pantalla = 'inicio'; foco = null; planYo = null; bola.visible = false; convoca(); M[op.yo].hace('saluda'); M[op.rival].hace(null); $('aviso').hidden = true; pista(''); $('globo').textContent = ''; pinta(); muestra('titulo panel'); }
function empieza(duelo) {
  mus.ambiente('juego'); $('nota').hidden = true;
  son.abre(); son.calla(op.mudo); P = duelo || new Partido({ yo: op.yo, rival: op.rival, cuerda: cuerda(), kg: op.kg, nivel: op.nivel }); pantalla = 'juego'; pausado = lista = false; foco = null; planYo = null; congela = 0; for (const m of marcas) m.visible = false; for (const q in M) M[q].hace(null);
  $('m0').children[1].textContent = FICHAS[op.yo].n; $('m1').children[1].textContent = FICHAS[op.rival].n; convoca(); $('aviso').hidden = true; marcador(); muestra('hud'); $('gl').focus({ preventScroll: true }); for (const e of P.j) coloca(e, true);
}
function marcador() { for (const i of [0, 1]) { $('m' + i).children[2].textContent = P.pts[i]; $('m' + i).className = P.sacador === i ? 's' : ''; } const c = P.j[0].carga; $('carga').firstChild.style.width = c * 100 + '%'; $('carga').className = c >= 1 ? 'llena' : ''; }
function coloca(J, ya) { const g = M[J.quien].raiz, mira = foco && foco.quien === J.quien ? 0 : J.i ? 0 : Math.PI; g.position.set(J.x, 0, J.z); let d = mira - g.rotation.y; g.rotation.y += ya ? d : d * 0.14; }

// ---------- lo que pasa en el partido
const MOTIVO = { fuera: 'Se fue afuera', red: 'Quedó en la red', doble: 'Doble falta', saque: 'Directo de saque' };
const COLA = { cabra: ['#ff8a2b', '#ffd23f'], gorila: ['#ff8a2b', '#ffd23f'], refri: ['#7fd8ff', '#ffffff'], moreno: ['#19c3c9', '#fff0a8'] }, PAUSA = { cabra: 'mastica', gorila: 'whisky', refri: 'hielo', moreno: 'whisky' };
const EV = {
  listo({ saca, intento }) { mus.ambiente('juego'); foco = null; planYo = null; rastro.length = 0; bola.visible = true; marcador(); for (const q in M) M[q].hace(null); if (saca === 0) pista(intento > 1 ? 'Segundo saque: desliza con calma' : 'Desliza hacia arriba para sacar'); else pista(''); },
  lanza() { pista(''); },
  golpe({ i, q, especial, vel, x, y, z }) {
    son.golpe(i ? 'hyper' : op.cuerda, i ? 21 : op.kg, q, especial, i === 1); const J = P.j[i]; if (i === 0) { planYo = null; pista(''); } rastro.length = 0; bola.userData.fuego = especial ? COLA[J.quien] : null; tierra(J.x, J.z, especial ? 14 : 4);
    if (especial) { avisa(J.f.especial, '', 1.1); meneo = 1; congela = 0.13; son.publico(0.45); euforia = Math.max(euforia, 0.5); son.voz(J.quien); if (J.quien === 'refri') { M.refri.portazo(); son.puerta(0.42); } }
  },
  tiempo({ tiempo, q, estirado }) { globo(tiempo === 'limpia' ? (estirado ? '¡Qué estirada!' : '¡Limpia!') : tiempo === 'antes' ? 'Muy antes' : 'Muy tarde', tiempo === 'limpia' ? '#dcf04a' : '#fff2d8'); if (q >= 0.8 && ensena) { ensena--; if (!ensena) guarda.pon('visto', true); } const c = P.j[0].carga >= 1; if (c && !lista) { globo(FICHAS[op.yo].listo, '#dcf04a'); globoT = 1.3; } lista = c; marcador(); },
  plan({ i, tc, llega }) { if (i === 0) planYo = llega ? { tc, desde: P.t } : null; },
  bote({ x, z, vel, n }) { son.bote(vel); tierra(x, z, 6, 0.7); if (n === 1) { const m = marcas[nm++ % 10]; m.position.set(x, 0.016 + nm * 1e-4, z); m.scale.set(0.8, 1.5, 1); m.visible = true; } },
  red() { son.red(); }, pasa() { son.aire(); globo('Se te pasó', '#fff2d8'); }, falta({ motivo }) { avisa('Falta', MOTIVO[motivo], 1.1); },
  punto({ gana, motivo, peloteo }) {
    marcador(); planYo = null; pista(''); const J = P.j[gana], K = P.j[1 - gana]; M[J.quien].hace('gana'); M[K.quien].hace('pierde'); setTimeout(() => { if (P && P.fase === 'pausa') foco = J; }, 420); euforia = 1; son.publico(peloteo > 8 ? 1 : 0.7); son.voz(J.quien, true);
    avisa(`Punto ${J.f.de}`, MOTIVO[motivo] || (peloteo > 8 ? `Peloteo de ${peloteo} golpes` : ''), 2.1);
  },
  // la cámara va una vez a cada uno
  cambio({ n }) { mus.ambiente('fiesta'); foco = P.j[n % 2]; for (const J of P.j) { M[J.quien].hace(PAUSA[J.quien]); son.trago(J.quien); } avisa('Cambio de lado', `${foco.f.pausa.dice} ${P.j[1 - (n % 2)].f.pausa.dice}`, 2.9); },
  fin({ gana }) { setTimeout(() => termina(gana === 0), 2300); },
};
function termina(gane) {
  if (!P || !P.terminado) return; P.fase = 'fin'; pantalla = 'final'; mus.ambiente('fiesta'); const r = P.record, [a, b] = P.pts, dos = !!P.atiende; if (dos) amigo.termino(); const yo = FICHAS[op.yo], el = FICHAS[op.rival]; foco = P.j[gane ? 0 : 1]; M[foco.quien].hace('gana'); son.triunfo(gane); son.publico(1); euforia = 1;
  if (!dos) { hist.jugados++; hist.ganados += gane; } hist.peloteo = Math.max(hist.peloteo, r.peloteo); guarda.pon('hist', hist);
  $('f-t').textContent = `Ganó ${gane ? yo.art : el.art}, ${Math.max(a, b)}\u00a0a\u00a0${Math.min(a, b)}`; $('f-s').textContent = gane && dos ? 'Le ganaste a tu amigo. Que pague las cervezas.' : gane ? (op.nivel === 'bravo' ? 'En nivel Bravo. No queda nadie más a quien ganarle.' : `Le ganaste en ${NIVELS[op.nivel].n}. ¿Te atreves con ${op.nivel === 'suave' ? 'Parejo' : 'Bravo'}?`) : el.burla;
  $('f-d').innerHTML = [['Peloteo más largo', r.peloteo], ['Golpes limpios', r.limpias], ['Tiros ganadores', r.ganadores]].map(([t, v]) => `<div><dt>${t}</dt><dd class="slab">${v}</dd></div>`).join('');
  esteDia = `${yo.n} contra ${el.art} ${yo.icono}🎾${el.icono}\n${gane ? 'Gané' : 'Perdí'} ${a}-${b} con ${yo.art}, ${dos ? 'de a dos' : 'nivel ' + NIVELS[op.nivel].n}.\n${cuerda().n} a ${kgT()}. Peloteo más largo: ${r.peloteo} golpes.`; $('aviso').hidden = true; muestra('final');
}

// ---------- dedo y teclado
const rayo = new T.Raycaster(), piso = new T.Plane(new T.Vector3(0, 1, 0), 0), pt = new T.Vector3(); let dedo = null;
const pega = (dx, dy, ms) => { const d = Math.hypot(dx, dy), v = d / H / Math.max(0.03, ms / 1000), abajo = dy > 0 && Math.abs(dy) > Math.abs(dx) * 0.7; return P.gesto({ ang: abajo ? Math.atan2(dx, dy) * 0.8 : Math.atan2(dx, Math.max(8, -dy)), p: lim((v - 0.5) / 4.2, 0.12, 1), corta: abajo, hace: Math.min(0.12, ms / 1000 * 0.6) * P.nivel.ritmo }); };
$('gl').addEventListener('pointerdown', e => { if (pantalla !== 'juego' || pausado) return; dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, m: [[e.clientX, e.clientY, e.timeStamp]], usado: false }; try { $('gl').setPointerCapture(e.pointerId); } catch { /* da igual */ } });
$('gl').addEventListener('pointermove', e => { if (!dedo || dedo.id !== e.pointerId || dedo.usado || !P) return; dedo.m.push([e.clientX, e.clientY, e.timeStamp]); while (dedo.m.length > 2 && e.timeStamp - dedo.m[0][2] > 170) dedo.m.shift(); const [x, y, t] = dedo.m[0], dx = e.clientX - x, dy = e.clientY - y, d = Math.hypot(dx, dy), ms = e.timeStamp - t; if (d > 100 || (d > 42 && ms > 70)) { dedo.usado = true; pega(dx, dy, ms); } });
const suelta = e => { if (!dedo || dedo.id !== e.pointerId) return; const d = dedo; dedo = null; if (d.usado || !P || e.type === 'pointercancel') return; const [x, y, t] = d.m[0], dx = e.clientX - x, dy = e.clientY - y; if (Math.hypot(dx, dy) > 22) return void pega(dx, dy, e.timeStamp - t); rayo.setFromCamera({ x: (e.clientX / W) * 2 - 1, y: 1 - (e.clientY / H) * 2 }, cam); if (rayo.ray.intersectPlane(piso, pt)) P.mueve(pt.x, pt.z); };
// Sin esto el navegador cree que el deslizamiento es un desplazamiento de página y se come el toque siguiente.
for (const t of ['touchstart', 'touchmove', 'touchend']) $('gl').addEventListener(t, e => e.cancelable && e.preventDefault(), { passive: false });
$('gl').addEventListener('pointerup', suelta); $('gl').addEventListener('pointercancel', suelta);
const teclas = new Set(); addEventListener('keyup', e => teclas.delete(e.key));
addEventListener('keydown', e => { if (e.key === 'Escape' && pantalla === 'juego') return pausa(!pausado); if (pantalla !== 'juego' || pausado || !P || e.target.closest('button,input')) return; teclas.add(e.key); if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault(); if (e.repeat || ![' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; const l = teclas.has('ArrowLeft') ? -1 : teclas.has('ArrowRight') ? 1 : 0; P.gesto({ ang: l * 0.5, p: 0.62, corta: e.key === 'ArrowDown' }); });

// ---------- cámara
const pos = new T.Vector3(0, 3, 12), mira = new T.Vector3(0, 1, 0), pq = new T.Vector3(), mq = new T.Vector3(); let fovQ = 50, corr = 0, corrQ = 0;
function camara(dt) {
  const alto = W / H < 0.8, panel = pantalla === 'inicio' ? (['panel', 'raqueta', 'musica', 'sala'].map($).find(p => !p.hidden)) : pantalla === 'final' ? $('final') : null; corrQ = 0; let lado = 0, vel = 5;
  if (panel && !panel.hidden) { const r = panel.getBoundingClientRect(); if (!alLado()) corrQ = (H - r.top) / 2 - 26; else lado = (W - r.left) / 2; }
  if (pantalla === 'inicio') { const util = alLado() ? H * (H < 500 ? 0.84 : 1) : Math.max(180, H - (panel?.offsetHeight || 300) - 90), d = Math.max(4.4 / (2 * Math.tan((40 * Math.PI) / 360) * Math.min(cam.aspect, alLado() ? (W - (panel?.offsetWidth || 420) - 20) / H : 9)), (3.1 * H) / (util * 2 * Math.tan((40 * Math.PI) / 360))); pq.set(Math.sin(reloj * 0.35) * 0.35, 1.55, 3 + d); mq.set(0, 1.32, 3); fovQ = 40; }
  else if (foco) { const d = (alto ? 5.6 : 6.4) * (pantalla === 'final' ? 1.5 : 1); pq.set(foco.x + 0.7, 1.9, foco.z + d); mq.set(foco.x, { cabra: 1.45, gorila: 1.3, refri: 1.3, moreno: 1.0 }[foco.quien], foco.z); fovQ = 44; vel = 4.2; if (pantalla === 'juego') corrQ = -H * (alto ? 0.09 : 0.19); }
  else if (P) { const J = P.j[0], b = P.b, k = b ? lim(b.x * 0.12, -0.6, 0.6) : 0; pq.set(J.x * 0.7 + k, alto ? 6.3 : 5.3, J.z * 0.6 + (alto ? 13.2 : 12)); mq.set(J.x * 0.42 + k, 0.5, alto ? -1.2 : -1.6); fovQ = alto ? 52 : 42; vel = 6; }
  const c = quieto ? 1 : 1 - Math.exp(-dt * vel); pos.lerp(pq, c); mira.lerp(mq, c); cam.fov += (fovQ - cam.fov) * c; corr += (corrQ - corr) * c; cam.position.copy(pos); if (meneo > 0 && !quieto) { meneo = Math.max(0, meneo - dt * 2.6); cam.position.x += Math.sin(reloj * 71) * 0.13 * meneo; cam.position.y += Math.cos(reloj * 63) * 0.11 * meneo; }
  cam.setViewOffset(W, H, lado, corr, W, H); cam.lookAt(mira);
}

// ---------- cada cuadro
const w3 = new T.Vector3(), PASO = 1 / 120; let resto = 0;
function swingDe(J) { const s = J.swing; if (!s || !P) return null; const u = P.t - s.tc; if (s.tipo === 'saque') w3.set(J.x - J.dir * 0.35, J.f.saque, J.z + J.dir * 0.3); else { if (J.i === 0 && u > -0.1 && !P.pedido && P.ultimo === 1 && P.fase === 'punto') return { tipo: s.tipo, u: -0.1, pelota: w3.set(s.plan.x, s.plan.y, s.plan.z).clone() }; w3.set(s.plan.x, s.plan.y, s.plan.z); } return { tipo: s.tipo, u, pelota: w3.clone() }; }
function juega(dt) {
  let r = P.nivel.ritmo; if (P.atiende) { P.atiende(dt); r *= P.escala(); for (const e of P.eventos()) EV[e.tipo]?.(e); } if (congela > 0) { congela -= dt; r *= 0.08; }
  if (P.atiende) { if (ensena) pista(planYo && P.ultimo === 1 && !P.pedido ? 'Desliza cuando el aro se cierre' : ''); }
  else if (ensena && planYo && P.ultimo === 1 && !P.pedido) { const f = planYo.tc - P.t; if (f < 0.55) { r *= f > 0.02 ? 0.42 : 0.12; pista('Desliza ahora, hacia donde quieras pegar'); } else pista('Espera a que el aro se cierre'); }
  resto = Math.min(0.1, resto + dt * r); while (resto > PASO) { resto -= PASO; P.paso(PASO); for (const e of P.eventos()) EV[e.tipo]?.(e); if (!P) return; }
  for (const J of P.j) { coloca(J); const m = M[J.quien], c = Math.cos(m.raiz.rotation.y) >= 0 ? 1 : -1; m.raiz.updateMatrixWorld(true); m.anima(dt * (congela > 0 ? 0.1 : 1), reloj, { vx: J.vx * c, vz: J.vz * c, swing: swingDe(J) }); if (Math.hypot(J.vx, J.vz) > 3 && Math.random() < dt * 9) tierra(J.x, J.z, 1, 0.5); }
  const s = P.j[P.sacador];
  if (P.b && P.fase !== 'saque') bola.position.set(P.b.x, P.b.y, P.b.z); else if (P.sacando) { const k = 1 - P.sacando.t / 0.52; bola.position.set(s.x - s.dir * 0.3 * k + s.dir * 0.3 * (1 - k), 1.5 + (s.f.saque - 0.65) * k - 0.85 * k * k, s.z + s.dir * 0.35); } else { const m = M[s.quien]; m.izq.codo.getWorldPosition(bola.position); bola.position.y -= 0.1; bola.position.z += s.dir * 0.3; }
  if (P.fase === 'punto') { rastro.unshift(bola.position.clone()); rastro.length = Math.min(rastro.length, 36); }
}
function adorna(dt) {
  const f = bola.userData.fuego, on = P && P.fase === 'punto'; bola.visible = pantalla === 'juego' && !!P && P.fase !== 'cambio'; sombra.visible = bola.visible && P.fase !== 'saque'; sombra.position.set(bola.position.x, 0.02, bola.position.z); sombra.scale.setScalar(1 + bola.position.y * 0.16); sombra.material.opacity = lim(0.62 - bola.position.y * 0.1, 0.2, 0.62); estela.forEach((m, i) => { const q = rastro[(i + 1) * (f ? 2 : 1)]; m.visible = !!(on && q); if (m.visible) { m.position.copy(q); m.scale.setScalar((1 - i / 14) * (f ? 1.9 : 0.95)); m.material.color.set(f ? f[i % 2] : '#eaff62'); } });
  const pl = P && P.fase === 'punto' && planYo && P.j[0].plan && !P.j[0].plan.lejos ? P.j[0].plan : null; aroF.visible = aroC.visible = !!pl; if (pl) { const d = pl.t - P.t, cerca = Math.abs(d) < 0.17; for (const a of [aroF, aroC]) { a.position.set(pl.x, pl.y, pl.z); a.quaternion.copy(cam.quaternion); a.material.color.set(P.pedido ? '#ffffff' : cerca ? '#dcf04a' : '#ffffff'); a.material.opacity = P.pedido ? 0.35 : lim(1.4 - d, 0.25, 1); } aroC.scale.setScalar(0.36 + lim(d, 0, 1.2) * 1.9); }
  for (let i = 0; i < NP; i++) if (polvo.a[i] > 0) { polvo.a[i] = Math.max(0, polvo.a[i] - dt * 1.7); for (let k = 0; k < 3; k++) polvo.p[i * 3 + k] += polvo.v[i * 3 + k] * dt; polvo.v[i * 3 + 1] -= 3 * dt; } polG.attributes.position.needsUpdate = polG.attributes.a.needsUpdate = true;
  euforia = Math.max(0, euforia - dt * 0.42); cancha.publico(reloj, euforia, bola.position.x); cancha.jueza.rotation.y += ((bola.visible ? lim(-bola.position.z * 0.07, -0.75, 0.75) : 0) - cancha.jueza.rotation.y) * dt * 2.2;
  if (avisoT > 0 && (avisoT -= dt) <= 0) $('aviso').hidden = true; const g = $('globo'); if (globoT > 0 && P) { globoT -= dt; w3.set(P.j[0].x, op.yo === 'moreno' ? 2.4 : 3.1, P.j[0].z).project(cam); g.style.transform = `translate(calc(${lim((w3.x + 1) / 2 * W, 80, W - 80)}px - 50%),${(1 - w3.y) / 2 * H - (1.3 - globoT) * 32}px)`; g.style.opacity = lim(globoT * 4, 0, 1); } else g.style.opacity = 0;
}
function cuadro(ms) {
  requestAnimationFrame(cuadro); const dt = lim((ms - (cuadro.a ?? ms)) / 1000, 0, 0.05); cuadro.a = ms; if (cuadro.quieto || (pausado && !sucio)) return; if (pausado) camara(0); else tic(dt); sucio = false; R.render(S, cam); afloja(pausado ? 0 : dt);
}
// Si el teléfono no da abasto, se dibuja con menos detalle para que la pelota no salte.
let lentos = 0, vistos = 0, escalon = 0;
function afloja(dt) {
  if (escalon > 2 || !dt) return; vistos++; if (dt > 0.024) lentos++; if (vistos < 90) return;
  if (lentos > 45) { escalon++; if (escalon < 3) { R.setPixelRatio(Math.min(R.getPixelRatio(), [1.5, 1.1][escalon - 1])); mide(); } else sol.castShadow = false; } vistos = lentos = 0;
}
function tic(dt) {
  reloj += dt;
  if (pantalla === 'juego' && P) juega(dt); else { for (const q of [op.yo, op.rival]) { const m = M[q], g = m.raiz, yo = q === op.yo; if (pantalla === 'inicio') { const s = yo ? -1 : 1, k = 1 - Math.exp(-dt * 6); g.position.x += (s * 0.98 - g.position.x) * k; g.position.z += ((yo ? 3.45 : 2.6) - g.position.z) * k; g.rotation.y += ((yo ? 0 : -s * 0.28) - g.rotation.y) * k; } else if (foco && foco.quien === q) g.rotation.y *= 1 - dt * 4; m.anima(dt, reloj); } if (pantalla === 'final' && M[foco.quien].gt > 3.2) M[foco.quien].hace('gana'); }
  if (P) for (const J of P.j) if (pantalla === 'final') M[J.quien].raiz.position.set(J.x, 0, J.z);
  camara(dt); adorna(dt);
}
son.calla(op.mudo); son.conFondo(op.musica !== 'nada'); if (op.musica === 'mia') await mus.recuerda(); mus.prende(op.musica);
if (amigo) { amigo.monta({ op, cuerda, inicio, empieza, muestra, corta() { inicio(); }, get P() { return P; } }); amigo.recibe(); } else { $('b-amigo').hidden = true; $('a-amigo').hidden = !$('a-amigo').href; }
inicio(); M[op.yo].raiz.position.set(-0.98, 0, 3.45); M[op.rival].raiz.position.set(0.98, 0, 2.6); camara(9); $('espera').hidden = true; requestAnimationFrame(cuadro);
if (new URLSearchParams(location.search).has('prueba')) window.juego = { R, get P() { return P; }, M, cam, op, get pantalla() { return pantalla; }, termina, tic, mus, son, amigo, foto() { R.render(S, cam); }, quieto(v) { cuadro.quieto = v; }, get plan() { return planYo; } };
