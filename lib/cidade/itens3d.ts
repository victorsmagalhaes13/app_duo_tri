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
    case 'livro': // aberto, virado para quem lê, entre as duas mãos
      for (const s of [-1, 1]) { const a = p(bx(0.19, 0.26, 0.012), '#e2425c', 0.19 + s * 0.092, 0.1, 0.012), b = p(bx(0.175, 0.24, 0.022), '#fff8ea', 0.19 + s * 0.087, 0.1, -0.006); a.rotation.y = b.rotation.y = s * 0.28; }
      break;
    case 'varinha': p(cil(0.018, 0.018, 0.16, 10), '#2b3040', 0, 0.02); p(cil(0.022, 0.022, 0.42, 12), '#7ff0ff', 0, 0.31, 0, { emissive: '#5ad2e6', emissiveIntensity: 1 }); break;
    case 'bandeira':
      p(cil(0.012, 0.012, 0.75, 8), '#f4f1ea', 0, 0.28); ['#e9b75f', '#ff7f8e', '#5ad2e6'].forEach((c, i) => p(bx(0.38, 0.082, 0.012), c, 0.2, 0.6 - i * 0.082)); break;
    case 'revista': p(bx(0.2, 0.27, 0.014), '#ffd45c', 0, 0.1); p(bx(0.16, 0.05, 0.004), '#e2425c', 0, 0.195, 0.009); p(new T.CircleGeometry(0.06, 20), '#5ad2e6', 0, 0.08, 0.009); p(new T.CircleGeometry(0.034, 3), '#ffffff', 0, 0.08, 0.011); break;
    case 'raquete': p(cil(0.018, 0.022, 0.24, 10), '#20263f', 0, 0.06); { const a = p(new T.TorusGeometry(0.125, 0.014, 8, 28), '#ff6b4a', 0, 0.33); a.scale.y = 1.2; } for (let i = -2; i < 3; i++) { p(bx(0.003, 0.27, 0.003), '#ffffff', i * 0.042, 0.33); p(bx(0.23, 0.003, 0.003), '#ffffff', 0, 0.33 + i * 0.05); } break;
    case 'skate': p(bx(0.19, 0.6, 0.022), '#8a6bff', 0, 0.12); p(bx(0.19, 0.12, 0.022), '#8a6bff', 0, 0.46, 0.022).rotation.x = 0.4; p(bx(0.12, 0.3, 0.004), '#ffd45c', 0, 0.12, 0.013); for (const s of [-1, 1]) for (const x of [-1, 1]) p(cil(0.034, 0.034, 0.04, 14), '#fff3dc', x * 0.085, 0.12 + s * 0.2, -0.045).rotation.z = Math.PI / 2; break;
    case 'violao': p(cil(0.13, 0.13, 0.07, 24), '#c9853f', 0, 0.02).rotation.x = Math.PI / 2; p(cil(0.1, 0.1, 0.07, 24), '#c9853f', 0, 0.17).rotation.x = Math.PI / 2; p(cil(0.04, 0.04, 0.004, 18), '#2a1a12', 0, 0.12, 0.037).rotation.x = Math.PI / 2; p(bx(0.04, 0.46, 0.03), '#5a3420', 0, 0.44, 0.02); p(bx(0.07, 0.1, 0.03), '#2a1a12', 0, 0.7, 0.02); p(bx(0.02, 0.55, 0.003), '#f4f1ea', 0, 0.36, 0.039); break;
    case 'pandeiro': p(new T.TorusGeometry(0.14, 0.022, 8, 28), '#c9853f', 0, 0.13); p(new T.CircleGeometry(0.135, 28), '#fff8ea', 0, 0.13, 0.008); for (let i = 0; i < 6; i++) p(cil(0.026, 0.026, 0.012, 12), '#ffd45c', Math.cos(i * 1.047) * 0.142, 0.13 + Math.sin(i * 1.047) * 0.142, 0.018).rotation.x = Math.PI / 2; break;
    case 'microfone': p(cil(0.024, 0.017, 0.2, 14), '#20263f', 0, 0.04); p(bola(0.046), '#b8bfce', 0, 0.17, 0, { roughness: 0.35 }); p(cil(0.03, 0.03, 0.014, 14), '#ff7f8e', 0, 0.132); break;
    case 'camera': p(bx(0.22, 0.14, 0.08), '#20263f', 0, 0.06); p(bx(0.22, 0.035, 0.084), '#c9c3ee', 0, 0.115); p(cil(0.052, 0.056, 0.08, 20), '#14172a', 0, 0.05, 0.07).rotation.x = Math.PI / 2; p(cil(0.036, 0.036, 0.006, 18), '#5ad2e6', 0, 0.05, 0.112).rotation.x = Math.PI / 2; p(bx(0.05, 0.03, 0.03), '#fff6cf', 0.065, 0.15, 0.03); break;
    case 'controle': p(bx(0.2, 0.09, 0.05), '#f4f1ea', 0, 0.06); for (const s of [-1, 1]) { p(bola(0.052), '#f4f1ea', s * 0.1, 0.035).scale.set(0.8, 1.25, 0.7); p(cil(0.02, 0.02, 0.02, 12), '#20263f', s * 0.05, 0.05, 0.03).rotation.x = Math.PI / 2; } ['#ff7f8e', '#6fdc8c', '#5ad2e6'].forEach((c, i) => p(bola(0.011), c, 0.07 + (i % 2) * 0.026, 0.085 - i * 0.012, 0.027)); break;
    case 'filhote': {
      const m = '#e8c08a', e = '#8a5a34'; p(bola(0.1), m, 0, 0.05).scale.set(0.95, 1.15, 0.9); p(bola(0.092), m, 0, 0.21, 0.02); p(bola(0.045), '#fff6ea', 0, 0.185, 0.095); p(bola(0.016), '#1b1720', 0, 0.205, 0.137); p(bola(0.018), '#ff7f8e', 0, 0.155, 0.12).scale.z = 0.5; p(new T.TorusGeometry(0.07, 0.013, 8, 20), '#e2425c', 0, 0.13, 0.01).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) { p(bola(0.045), e, s * 0.09, 0.22).scale.set(0.5, 1.4, 0.8); p(bola(0.013), '#1b1720', s * 0.036, 0.235, 0.098); p(bola(0.034), m, s * 0.06, 0.02, 0.085); }
      break;
    }
    case 'aquario': p(bola(0.13), '#9fe6f5', 0, 0.1, 0, { transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false }); p(new T.TorusGeometry(0.075, 0.01, 8, 24), '#e6fbff', 0, 0.205).rotation.x = Math.PI / 2; p(bola(0.04), '#ff8a3c', 0, 0.09).scale.set(1.3, 0.85, 0.6); p(new T.ConeGeometry(0.03, 0.05, 10), '#ff8a3c', -0.06, 0.09).rotation.z = -Math.PI / 2; p(bola(0.006), '#1b1720', 0.036, 0.1, 0.02); p(cil(0.08, 0.05, 0.02, 18), '#ffd45c', 0, 0); break;
    case 'pirulito': p(cil(0.008, 0.008, 0.26, 8), '#fff6ee', 0, 0.06); p(cil(0.085, 0.085, 0.026, 24), '#ff5fa0', 0, 0.26).rotation.x = Math.PI / 2; for (const r of [0.056, 0.026]) p(new T.TorusGeometry(r, 0.009, 6, 22), '#ffffff', 0, 0.26, 0.013); break;
    case 'algodao': p(new T.ConeGeometry(0.035, 0.26, 14), '#fff6ee', 0, 0.02).rotation.x = Math.PI; for (const [x, y, r] of [[0, 0.24, 0.12], [0.075, 0.2, 0.08], [-0.075, 0.21, 0.085], [0.02, 0.34, 0.085]]) p(bola(r), '#ffb3d6', x, y, 0, { roughness: 1 }); break;
    case 'chocolate': p(bx(0.11, 0.2, 0.026), '#e2425c', 0, 0.04); for (let i = 0; i < 4; i++) p(bx(0.05, 0.045, 0.03), '#5a3018', (i % 2 ? 1 : -1) * 0.027, 0.165 + (i >> 1) * 0.05); p(bx(0.112, 0.03, 0.03), '#ffd45c', 0, 0.04); break;
    case 'pizza': { const f = p(cil(0.2, 0.2, 0.024, 3), '#f5c542', 0, 0.12); f.rotation.x = Math.PI / 2; f.scale.x = 0.72; p(bx(0.26, 0.04, 0.045), '#c98a45', 0, 0.225); for (const [x, y] of [[-0.05, 0.17], [0.05, 0.16], [0, 0.08]]) p(cil(0.027, 0.027, 0.01, 14), '#c8352f', x, y, 0.016).rotation.x = Math.PI / 2; f.rotation.y = Math.PI; break; }
    case 'esfirra': p(cil(0.105, 0.115, 0.035, 24), '#d99b4e', 0, 0.02); p(cil(0.08, 0.08, 0.02, 20), '#7a4226', 0, 0.036); for (let i = 0; i < 5; i++) p(bola(0.012), i % 2 ? '#6fbf4a' : '#e2425c', Math.cos(i * 1.3) * 0.045, 0.048, Math.sin(i * 1.3) * 0.045); break;
    case 'acai': p(cil(0.105, 0.065, 0.1), '#f4f1ea', 0, 0.03); p(bola(0.1), '#4a1f5c', 0, 0.075).scale.y = 0.55; for (let i = 0; i < 5; i++) p(cil(0.024, 0.024, 0.012, 12), i % 2 ? '#ffe9a0' : '#e2425c', Math.cos(i * 1.256) * 0.055, 0.125, Math.sin(i * 1.256) * 0.055); p(bx(0.014, 0.16, 0.006), '#ff8fb0', 0.05, 0.17).rotation.z = -0.4; break;
    case 'maca': p(cil(0.009, 0.009, 0.22, 8), '#e8cfa4', 0, 0.04); p(bola(0.088), '#d4142f', 0, 0.21, 0, { roughness: 0.12 }); p(cil(0.03, 0.06, 0.012, 14), '#ff5a5f', 0, 0.125); break;
    case 'agua': p(cil(0.05, 0.05, 0.2, 18), '#8fdcf5', 0, 0.06, 0, { transparent: true, opacity: 0.75, roughness: 0.15 }); p(cil(0.022, 0.048, 0.05, 16), '#8fdcf5', 0, 0.185); p(cil(0.024, 0.024, 0.03, 14), '#2f6bff', 0, 0.222); p(cil(0.052, 0.052, 0.07, 18), '#ffffff', 0, 0.07); break;
    case 'halter': { const b = p(cil(0.018, 0.018, 0.26, 10), '#b8bfce'); b.rotation.z = Math.PI / 2; for (const s of [-1, 1]) for (const [x, r] of [[0.1, 0.075], [0.135, 0.058]]) p(cil(r, r, 0.034, 18), '#20263f', s * x).rotation.z = Math.PI / 2; g.userData.par = true; break; }
    case 'lanterna':
      p(new T.TorusGeometry(0.06, 0.01, 8, 22), '#e9b75f', 0, 0.02); p(cil(0.03, 0.09, 0.05, 8), '#e9b75f', 0, -0.06); p(cil(0.085, 0.085, 0.2, 8), '#b99cff', 0, -0.18, 0, { transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false }); p(cil(0.1, 0.1, 0.03, 8), '#e9b75f', 0, -0.29);
      p(new T.OctahedronGeometry(0.052), '#ffe9a0', 0, -0.18, 0, { emissive: '#ffc94d', emissiveIntensity: 1.3 }).scale.y = 1.4; for (let i = 0; i < 4; i++) p(cil(0.007, 0.007, 0.21, 6), '#e9b75f', Math.cos(i * 1.571) * 0.086, -0.18, Math.sin(i * 1.571) * 0.086);
      for (const m of g.children) m.position.y += 0.25; // apoiada na mão, e não pendurada: assim também fica de pé no balcão
      break;
    case 'trofeu':
      p(bx(0.17, 0.07, 0.17), '#171338', 0, -0.02); p(cil(0.018, 0.05, 0.1), '#e9b75f', 0, 0.06, 0, { metalness: 0.5, roughness: 0.3 }); p(cil(0.12, 0.045, 0.19, 24), '#8fe9ff', 0, 0.2, 0, { emissive: '#2f9fc4', emissiveIntensity: 0.45, roughness: 0.08 }); p(new T.TorusGeometry(0.12, 0.012, 8, 28), '#e9b75f', 0, 0.295).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) p(new T.TorusGeometry(0.055, 0.012, 8, 20), '#e9b75f', s * 0.125, 0.215); p(new T.OctahedronGeometry(0.055), '#fff6cf', 0, 0.37, 0, { emissive: '#ffd45c', emissiveIntensity: 0.7 }); break;
    case 'drone': // paira acima da mão
      p(bola(0.085), '#f4f1ea', 0, 0.5).scale.set(1.2, 0.6, 1.2); p(bola(0.034), '#20263f', 0, 0.475, 0.09); p(bola(0.015), '#5ad2e6', 0, 0.475, 0.12, { emissive: '#5ad2e6', emissiveIntensity: 1 });
      for (const x of [-1, 1]) for (const z of [-1, 1]) { p(bx(0.17, 0.016, 0.026), '#20263f', x * 0.1, 0.515, z * 0.1).rotation.y = -x * z * Math.PI / 4; p(new T.TorusGeometry(0.075, 0.009, 6, 24), z > 0 ? '#6fdc8c' : '#ff7f8e', x * 0.165, 0.54, z * 0.165).rotation.x = Math.PI / 2; p(cil(0.068, 0.068, 0.004, 20), '#cfe9ff', x * 0.165, 0.54, z * 0.165, { transparent: true, opacity: 0.35, depthWrite: false }); }
      break;
    case 'guitarra': {
      const ouro = { metalness: 0.55, roughness: 0.25, emissive: '#6b4300', emissiveIntensity: 0.5 };
      p(cil(0.125, 0.125, 0.05, 24), '#ffcf4d', 0, 0, 0, ouro).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { p(cil(0.075, 0.075, 0.05, 20), '#ffcf4d', s * 0.066, 0.13, 0, ouro).rotation.x = Math.PI / 2; p(new T.ConeGeometry(0.04, 0.13, 12), '#ffcf4d', s * 0.095, 0.22, 0, ouro).rotation.z = -s * 0.35; }
      p(bx(0.1, 0.2, 0.006), '#171338', 0, 0.05, 0.028); for (const y of [0, 0.08]) p(bx(0.08, 0.022, 0.012), '#f4f1ea', 0, y, 0.033); p(bx(0.036, 0.5, 0.026), '#5a3420', 0, 0.4, 0.02); p(bx(0.066, 0.12, 0.026), '#ffcf4d', 0.01, 0.7, 0.02, ouro).rotation.z = -0.15; p(bx(0.018, 0.62, 0.003), '#ffffff', 0, 0.35, 0.036); break;
    }
    case 'dragao': {
      const m = '#5fd38a', b = '#ffe9a0', a = '#ff7f8e';
      p(bola(0.105), m, 0, 0.05).scale.y = 1.15; p(bola(0.075), b, 0, 0.04, 0.05); p(bola(0.09), m, 0, 0.225, 0.02); p(bola(0.052), m, 0, 0.2, 0.095).scale.set(1.1, 0.75, 1);
      for (let i = 0; i < 3; i++) { p(new T.ConeGeometry(0.022, 0.05, 8), a, 0, 0.31 - i * 0.1, -0.05 - i * 0.03).rotation.x = -0.6; p(bola(0.045 - i * 0.012), m, 0.02 + i * 0.045, -0.03 - i * 0.008, -0.1 - i * 0.035); }
      for (const s of [-1, 1]) {
        p(new T.ConeGeometry(0.018, 0.07, 10), b, s * 0.045, 0.325, 0).rotation.z = -s * 0.3; p(bola(0.021), '#1b1720', s * 0.045, 0.25, 0.092); p(bola(0.007), '#ffffff', s * 0.049, 0.257, 0.111); p(bola(0.006), '#1b1720', s * 0.02, 0.215, 0.142); p(bola(0.036), m, s * 0.06, -0.05, 0.06);
        const asa = p(new T.ConeGeometry(0.1, 0.22, 3), a, s * 0.16, 0.15, -0.05); asa.scale.z = 0.18; asa.rotation.z = -s * 0.95;
      }
      break;
    }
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
