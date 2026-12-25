// Piezas para armar personajes: materiales, bolas, cápsulas, tubos y la raqueta.
import * as T from 'three';

export const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.82, ...o });
export const V = (x, y, z) => new T.Vector3(x, y, z);
const UNA = new T.SphereGeometry(1, 28, 20);
export function malla(geo, m, x = 0, y = 0, z = 0, padre) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; padre?.add(o); return o; }
export const bola = (padre, m, x, y, z, sx, sy = sx, sz = sx) => { const o = malla(UNA, m, x, y, z, padre); o.scale.set(sx, sy, sz); return o; };
export const caps = (padre, m, r, l, x = 0, y = 0, z = 0) => malla(new T.CapsuleGeometry(r, l, 6, 16), m, x, y, z, padre);
/** Tubo que se afina: cuernos, mostacho, barba, colas. */
export function cuerno(padre, m, pts, r0, r1, anillos = 0) {
  const c = new T.CatmullRomCurve3(pts.map(p => V(...p))), n = 26, k = 12, g = new T.TubeGeometry(c, n, 1, k, false), a = g.attributes.position, p = V(0, 0, 0);
  for (let i = 0; i <= n; i++) { const u = i / n; c.getPointAt(u, p); const r = (r0 + (r1 - r0) * u) * (anillos ? 1 + 0.12 * Math.sin(u * anillos * 6.283) * (1 - u) : 1);
    for (let j = 0; j <= k; j++) { const q = i * (k + 1) + j; a.setXYZ(q, p.x + (a.getX(q) - p.x) * r, p.y + (a.getY(q) - p.y) * r, p.z + (a.getZ(q) - p.z) * r); } }
  g.computeVertexNormals(); return malla(g, m, 0, 0, 0, padre);
}
export const grupo = (padre, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); padre.add(g); return g; };
export function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }
export const tartan = (rx, ry) => { const t = lienzo(128, 128, g => {
  g.fillStyle = '#8f1d22'; g.fillRect(0, 0, 128, 128);
  for (const [p, a, c] of [[14, 34, '#16392f'], [78, 34, '#1c2f4d'], [28, 6, '#0d1f1a'], [92, 6, '#0d1a2b'], [58, 3, '#f0c24b'], [122, 3, '#f3ead2']]) { g.globalAlpha = 0.62; g.fillStyle = c; g.fillRect(p, 0, a, 128); g.fillRect(0, p, 128, a); } }); t.repeat.set(rx, ry); return t; };

export function raqueta(padre, y, color) {
  const g = grupo(padre, 0, y, 0), marco = mat(color, { roughness: 0.35, metalness: 0.2 });
  malla(new T.CylinderGeometry(0.03, 0.034, 0.34, 12), mat('#1b1b1f'), 0, -0.1, 0, g);
  for (const s of [-1, 1]) cuerno(g, marco, [[0, -0.26, 0], [s * 0.05, -0.36, 0], [s * 0.13, -0.47, 0]], 0.02, 0.02);
  const aro = malla(new T.TorusGeometry(0.21, 0.024, 10, 36), marco, 0, -0.68, 0, g); aro.scale.set(1, 1.24, 1);
  const red = lienzo(64, 64, c => { c.clearRect(0, 0, 64, 64); c.strokeStyle = '#fffbe8'; c.lineWidth = 3; for (let i = 4; i < 64; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.moveTo(0, i); c.lineTo(64, i); c.stroke(); } });
  const cu = malla(new T.CircleGeometry(0.21, 28), new T.MeshBasicMaterial({ map: red, transparent: true, side: T.DoubleSide, depthWrite: false }), 0, -0.68, 0, g); cu.scale.set(1, 1.24, 1); cu.castShadow = false; return g;
}

