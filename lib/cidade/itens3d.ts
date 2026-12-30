/* Miolim City — o que vai junto do boneco: itens de mão das lojas e lanchonetes e o patinete elétrico (three.js r128).
   Cada chamada cria um objeto novo; quem usa libera com `solta3D`. */

import type { ItemId } from './convivencia';

/* eslint-disable @typescript-eslint/no-explicit-any */
type T3 = any;

export function solta3D(o: any) {
  if (o.parent) o.parent.remove(o);
  o.traverse((x: any) => { x.geometry?.dispose(); x.material?.dispose?.(); });
}

/** Item com a mão na origem, de pé (y para cima) e de frente para +z. */
export function criarItem(T: T3, id: ItemId): any {
  const g = new T.Group();
  const p = (geo: any, cor: string, x = 0, y = 0, z = 0, o: object = {}) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: cor, roughness: 0.6, ...o })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const cil = (a: number, b: number, h: number, s = 20) => new T.CylinderGeometry(a, b, h, s), bola = (r: number) => new T.SphereGeometry(r, 18, 14), bx = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d);
  const copo = (cor: string, tampa: string, canudo?: string) => { p(cil(0.075, 0.055, 0.2), cor, 0, 0.06); p(cil(0.08, 0.08, 0.025), tampa, 0, 0.17); if (canudo) p(cil(0.01, 0.01, 0.16, 8), canudo, 0.02, 0.24).rotation.z = -0.2; };
  switch (id) {
    case 'hamburguer':
      p(cil(0.115, 0.105, 0.05), '#d9943f', 0, 0); p(cil(0.125, 0.125, 0.022), '#6fbf4a', 0, 0.036); p(cil(0.118, 0.118, 0.04), '#6b3a20', 0, 0.066); p(bx(0.2, 0.012, 0.2), '#ffc93c', 0, 0.092).rotation.y = 0.5;
      p(new T.SphereGeometry(0.12, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#e0a04a', 0, 0.098).scale.y = 0.75; break;
    case 'batata': p(bx(0.13, 0.13, 0.07), '#e2425c', 0, 0.03); for (let i = 0; i < 9; i++) p(bx(0.018, 0.15, 0.018), '#ffd45c', -0.048 + (i % 5) * 0.024, 0.11 + (i % 3) * 0.018, i > 4 ? 0.018 : -0.014).rotation.z = (i % 3 - 1) * 0.1; break;
    case 'refrigerante': copo('#e2425c', '#ffffff', '#5ad2e6'); break;
    case 'cafe': copo('#f4f1ea', '#5a3420'); p(cil(0.071, 0.065, 0.08), '#8a5a34', 0, 0.06); break;
    case 'suco': copo('#ff9d2e', '#fff3d6', '#6fdc8c'); p(cil(0.055, 0.055, 0.012), '#ffb84d', 0.075, 0.2).rotation.x = Math.PI / 2; break;
    case 'milkshake': copo('#ffb3c7', '#ffe3ec', '#e2425c'); p(bola(0.07), '#fff6ee', 0, 0.19).scale.y = 0.8; p(bola(0.026), '#d4213d', -0.02, 0.26); break;
    case 'bolo': p(bx(0.16, 0.05, 0.13), '#8a4a2c', 0, 0.02); p(bx(0.16, 0.022, 0.13), '#ffe6ee', 0, 0.056); p(bx(0.16, 0.05, 0.13), '#8a4a2c', 0, 0.09); p(bx(0.17, 0.028, 0.14), '#ff8fb0', 0, 0.13); p(bola(0.03), '#d4213d', 0, 0.165); break;
    case 'sorvete': p(new T.ConeGeometry(0.065, 0.2, 18), '#dba055', 0, 0.02).rotation.x = Math.PI; p(bola(0.078), '#ff9fb8', 0, 0.15); p(bola(0.066), '#fff0c9', 0, 0.25); p(bola(0.024), '#d4213d', 0, 0.325); break;
    case 'pipoca': p(cil(0.1, 0.07, 0.19, 8), '#ff5a5f', 0, 0.04); p(cil(0.102, 0.086, 0.06, 8), '#ffffff', 0, 0.09); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.075 * Math.sqrt(i / 12); p(bola(0.032), '#fff3c4', Math.cos(a) * r, 0.155 + (i % 3) * 0.012, Math.sin(a) * r); } break;
    case 'balao': p(cil(0.004, 0.004, 0.95, 5), '#ffffff', 0, 0.45); p(bola(0.21), '#ff5f7e', 0, 1.12, 0, { roughness: 0.25 }).scale.y = 1.18; p(new T.ConeGeometry(0.03, 0.05, 10), '#ff5f7e', 0, 0.87); break;
    case 'flor': p(cil(0.009, 0.009, 0.3, 8), '#3f9f5c', 0, 0.1); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; p(bola(0.042), '#ff7fb0', Math.cos(a) * 0.058, 0.27 + Math.sin(a) * 0.058, 0.01).scale.z = 0.5; } p(bola(0.036), '#ffd45c', 0, 0.27, 0.02); break;
    case 'pelucia': {
      const m = '#b9793f', c = '#f0cf9d'; p(bola(0.11), m, 0, 0.05).scale.y = 1.1; p(bola(0.072), c, 0, 0.05, 0.055); p(bola(0.09), m, 0, 0.21); p(bola(0.036), c, 0, 0.19, 0.075); p(bola(0.013), '#1b1720', 0, 0.2, 0.11);
      for (const s of [-1, 1]) { p(bola(0.034), m, s * 0.068, 0.285); p(bola(0.012), '#1b1720', s * 0.034, 0.235, 0.08); p(bola(0.042), m, s * 0.11, 0.09, 0.03); p(bola(0.048), m, s * 0.062, -0.05, 0.05); }
      break;
    }
    case 'celular': p(bx(0.105, 0.21, 0.018), '#20263f', 0, 0.09); p(bx(0.09, 0.185, 0.004), '#7fa8ff', 0, 0.09, 0.011, { emissive: '#5a86f0', emissiveIntensity: 0.9 }); for (let i = 0; i < 6; i++) p(bx(0.02, 0.02, 0.003), ['#ffd45c', '#ff7f8e', '#6fdc8c'][i % 3], -0.026 + (i % 3) * 0.026, 0.1 - Math.floor(i / 3) * 0.032, 0.014); p(bola(0.011), '#0d1020', 0.032, 0.17, -0.009); break;
    case 'varinha': p(cil(0.018, 0.018, 0.16, 10), '#2b3040', 0, 0.02); p(cil(0.022, 0.022, 0.42, 12), '#7ff0ff', 0, 0.31, 0, { emissive: '#5ad2e6', emissiveIntensity: 1 }); break;
    case 'bandeira':
      p(cil(0.012, 0.012, 0.75, 8), '#f4f1ea', 0, 0.28); ['#e9b75f', '#ff7f8e', '#5ad2e6'].forEach((c, i) => p(bx(0.38, 0.082, 0.012), c, 0.2, 0.6 - i * 0.082)); break;
    case 'bola': p(bola(0.15), '#f4f1ea', 0, 0.1); for (const r of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) p(new T.TorusGeometry(0.149, 0.013, 8, 28), '#ff7f8e', 0, 0.1).rotation.set(r[0], r[1], 0); break;
  }
  return g;
}

/** Patinete elétrico: rodas em y = 0, guidão para +z. O boneco fica em pé PRANCHA acima do chão. */
export const PRANCHA = 0.17;
export function criarPatinete(T: T3, cor = '#6fdc8c'): any {
  const g = new T.Group(), std = (c: string, o: object = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
  const escuro = std('#22263a'), tinta = std(cor, { roughness: 0.35 }), luz = new T.MeshBasicMaterial({ color: '#fff6cf' });
  const p = (geo: any, m: any, x: number, y: number, z: number) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  p(new T.BoxGeometry(0.25, 0.05, 0.86), escuro, 0, PRANCHA - 0.026, -0.02); p(new T.BoxGeometry(0.27, 0.03, 0.88), tinta, 0, PRANCHA - 0.06, -0.02);
  const roda = new T.CylinderGeometry(0.115, 0.115, 0.06, 20); roda.rotateZ(Math.PI / 2);
  const rodas = [p(roda, escuro, 0, 0.115, 0.54), p(roda, escuro, 0, 0.115, -0.54)];
  p(new T.BoxGeometry(0.1, 0.03, 0.22), tinta, 0, 0.245, -0.52);
  const haste = p(new T.CylinderGeometry(0.026, 0.032, 1.08, 12), tinta, 0, 0.68, 0.47); haste.rotation.x = -0.1;
  p(new T.CylinderGeometry(0.02, 0.02, 0.56, 10), escuro, 0, 1.2, 0.42).rotation.z = Math.PI / 2;
  p(new T.BoxGeometry(0.1, 0.06, 0.05), luz, 0, 1.1, 0.475);
  g.userData.rodas = rodas;
  return g;
}
