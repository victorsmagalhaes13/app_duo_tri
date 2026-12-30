/* Miolim City — desenho 3D dos jardins de atividades (posição e conteúdo em jardins.ts). Devolve os lugares: no yoga e no
   descanso o corpo toma uma postura própria; nos outros, a pessoa senta como em qualquer banco. */

import { caixa, type Postura } from './avatar';
import { JARDIM_R, atividade, type Jardim } from './jardins';
import { ASSENTO, type Lugar, type Obra } from './vila';

/* eslint-disable @typescript-eslint/no-explicit-any */

const TAU = Math.PI * 2;

/** `perto` mostra só os jardins ao alcance da vista (cada um tem dezenas de peças) e tira a placa da frente da câmera. */
export function fazJardins(o: Obra, jardins: Jardim[]): { lugares: Lugar[]; perto: (x: number, z: number, cam: { x: number; z: number }) => void } {
  const feitos = jardins.map(j => ({ j, ...fazJardim(o, j) }));
  return { lugares: feitos.flatMap(f => f.lugares), perto: (x, z, cam) => feitos.forEach(f => { f.g.visible = Math.hypot(f.j.x - x, f.j.z - z) < 80; f.placa.visible = Math.hypot(f.onde[0] - cam.x, f.onde[1] - cam.z) > 3.6; }) };
}

function fazJardim(o: Obra, j: Jardim): { g: any; placa: any; onde: [number, number]; lugares: Lugar[] } {
  const { T } = o, a = atividade(j.tipo), g = new T.Group(), lugares: Lugar[] = [];
  g.position.set(j.x, 0, j.z); g.rotation.y = j.ry; o.cena.add(g);
  /** Ponto do jardim (z para a entrada) → mundo. */
  const L = (x: number, z: number): [number, number] => [j.x + x * Math.cos(j.ry) + z * Math.sin(j.ry), j.z - x * Math.sin(j.ry) + z * Math.cos(j.ry)];
  const mats: Record<string, any> = {}, cor = (c: string) => (mats[c] ||= o.lam(c));
  const peca = (geo: any, m: any, x: number, y: number, z: number, pai = g) => { const p = o.add(geo, typeof m === 'string' ? cor(m) : m, x, y, z, pai); p.castShadow = p.receiveShadow = true; return p; };
  const chao = (geo: any, m: any, x: number, y: number, z: number, giro = 0) => { const p = peca(geo, m, x, y, z); p.rotation.set(-Math.PI / 2, giro, 0, 'YXZ'); p.castShadow = false; return p; };
  const rolo = (x: number, z: number, r: number) => { const [wx, wz] = L(x, z); o.rolo(wx, wz, r); };
  /** Lugar em (x, z) olhando para `ang`; ao levantar, a pessoa fica `sai` metros à frente (negativo = atrás). */
  const lugar = (x: number, z: number, ang: number, sai: number, postura: Postura | null = null) => { const [wx, wz] = L(x, z), [sx, sz] = L(x + Math.sin(ang) * sai, z + Math.cos(ang) * sai); lugares.push({ x: wx, z: wz, ry: j.ry + ang, sx, sz, atividade: j.tipo, postura }); };
  const banquinho = (x: number, z: number, c: string) => { peca(new T.CylinderGeometry(0.33, 0.3, 0.1, 22), c, x, ASSENTO + 0.02, z); peca(new T.CylinderGeometry(0.07, 0.16, 0.42, 12), '#6b4a3a', x, 0.24, z); rolo(x, z, 0.28); };

  // clareira, com arbustos na borda menos na entrada
  chao(new T.CircleGeometry(JARDIM_R, 48), '#3fb98a', 0, 0.045, 0); chao(new T.RingGeometry(JARDIM_R - 0.14, JARDIM_R, 48), o.luz(a.cor), 0, 0.055, 0);
  const folha = new T.IcosahedronGeometry(0.42, 1), petala = new T.SphereGeometry(0.1, 8, 6);
  for (let i = 0; i < 15; i++) { const an = 0.62 + (i / 14) * (TAU - 1.24), x = Math.sin(an) * JARDIM_R, z = Math.cos(an) * JARDIM_R, s = 0.8 + ((i * 7) % 5) * 0.09; peca(folha, i % 2 ? '#23a184' : '#1b8a76', x, 0.24, z).scale.set(s, s * 0.8, s); peca(petala, i % 3 ? a.cor : '#fff3dc', x + 0.12, 0.24 + s * 0.34, z + 0.08); }
  // placa na entrada
  const placa = new T.Group(); g.add(placa); peca(new T.CylinderGeometry(0.06, 0.08, 1.9, 10), '#6b4a3a', -2.9, 0.95, 4.1, placa); rolo(-2.9, 4.1, 0.12);
  peca(caixa(T, 2.7, 0.66, 0.14, 0.05), '#171338', -2.9, 1.95, 4.1, placa);
  const nome = o.tela(512, 116, (c, w, h) => { c.fillStyle = '#171338'; c.fillRect(0, 0, w, h); c.fillStyle = a.cor; c.fillRect(0, h - 9, w, 9); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; o.escreve(c, a.nome, w / 2, h / 2 - 2, w - 40, 58); }), mNome = o.luz('#ffffff', { map: nome });
  for (const s of [0, Math.PI]) o.add(new T.PlaneGeometry(2.6, 0.58), mNome, -2.9, 1.95, s ? 4.02 : 4.18, placa).rotation.y = s;
  // lanternas
  for (const s of [-1, 1]) { const x = s * 3.3, z = -3; peca(new T.CylinderGeometry(0.05, 0.07, 1.3, 8), '#2b2566', x, 0.65, z); peca(new T.SphereGeometry(0.19, 16, 12), o.luz('#ffe2a6'), x, 1.42, z).castShadow = false; rolo(x, z, 0.12); const [wx, wz] = L(x, z); o.halo(wx, 1.42, wz, '#ffc46b', 2.6); }

  if (j.tipo === 'yoga') {
    chao(new T.CircleGeometry(4.1, 40), '#c08a5c', 0, 0.062, 0);
    for (let i = -4; i <= 4; i++) { const m = i * 0.86; chao(new T.PlaneGeometry(0.03, 2 * Math.sqrt(4.1 * 4.1 - m * m)), '#94633d', m, 0.066, 0); }
    // pedras empilhadas no centro
    [[0.42, 0.16, 0.14], [0.31, 0.13, 0.4], [0.21, 0.1, 0.61], [0.12, 0.08, 0.77]].forEach(([r, h, y], i) => { peca(new T.SphereGeometry(1, 20, 14), i % 2 ? '#8f88b8' : '#b9b3d6', i % 2 ? 0.03 : 0, y + 0.02, 0).scale.set(r, h, r * 0.88); }); rolo(0, 0, 0.4);
    for (let i = 0; i < 5; i++) {
      const an = Math.PI + (i - 2) * 0.98, x = Math.sin(an) * 2.75, z = Math.cos(an) * 2.75;
      const t = peca(caixa(T, 0.9, 0.03, 2, 0.012), ['#8a6bff', '#ff7f8e', '#5ad2e6', '#e9b75f', '#6fdc8c'][i], x, 0.075, z); t.rotation.y = an; t.castShadow = false;
      lugar(x, z, an + Math.PI, 1.4, 'lotus');
    }
  } else if (j.tipo === 'relaxar') {
    // laguinho com vitórias-régias
    peca(new T.TorusGeometry(1.2, 0.15, 10, 36), '#8f88b8', 0, 0.08, 0).rotation.x = Math.PI / 2; chao(new T.CircleGeometry(1.2, 36), o.luz('#4fc3d9'), 0, 0.1, 0); rolo(0, 0, 1.25);
    [[0.45, 0.3, 0.3], [-0.5, 0.15, 0.36], [0.05, -0.6, 0.27]].forEach(([x, z, r], i) => { chao(new T.CircleGeometry(r, 20, 0.3, TAU - 0.6), '#2d9d70', x, 0.115, z, i * 2); if (i) peca(petala, '#ff9fb8', x, 0.17, z).scale.set(1.2, 0.9, 1.2); });
    for (let i = 0; i < 5; i++) {
      const an = Math.PI + (i - 2) * 1.05, x = Math.sin(an) * 3.05, z = Math.cos(an) * 3.05, em = (d: number) => [Math.sin(an) * (3.05 + d), Math.cos(an) * (3.05 + d)];
      peca(caixa(T, 1, 0.2, 2.15, 0.08), '#fff3dc', x, 0.15, z).rotation.y = an;
      const [cx, cz] = em(-0.62); peca(caixa(T, 1.03, 0.05, 0.8, 0.02), ['#5ad2e6', '#e9b75f', '#ff7f8e', '#b99cff', '#6fdc8c'][i], cx, 0.24, cz).rotation.y = an;
      const [tx, tz] = em(0.82); peca(caixa(T, 0.7, 0.13, 0.36, 0.06), '#ffffff', tx, 0.28, tz).rotation.y = an;
      lugar(x, z, an + Math.PI, 1.3, 'deitar');
    }
  } else if (j.tipo === 'leitura') {
    chao(new T.CircleGeometry(2.6, 40), '#8a4f9c', 0, 0.062, 0.2); chao(new T.RingGeometry(2.25, 2.4, 40), '#ffd27a', 0, 0.066, 0.2);
    // estante
    const z = -3.5, lombadas = ['#ff7f8e', '#5ad2e6', '#e9b75f', '#6fdc8c', '#b99cff', '#fff3dc'];
    for (const s of [-1, 1]) peca(new T.BoxGeometry(0.1, 2, 0.5), '#8a5a3a', s * 1.55, 1.05, z); peca(new T.BoxGeometry(3.2, 2, 0.06), '#6b4a3a', 0, 1.05, z - 0.23);
    for (let p = 0; p < 4; p++) peca(new T.BoxGeometry(3.2, 0.08, 0.52), '#8a5a3a', 0, 0.1 + p * 0.64, z);
    const livro = new T.BoxGeometry(1, 1, 1);
    for (let p = 0; p < 3; p++) for (let i = 0, x = -1.4; x < 1.35; i++) { const w = 0.09 + ((i * 5 + p * 3) % 4) * 0.025, h = 0.36 + ((i * 7 + p) % 4) * 0.04; if ((i + p * 4) % 9 !== 8) peca(livro, lombadas[(i * 5 + p) % 6], x + w / 2, 0.14 + p * 0.64 + h / 2, z + 0.03).scale.set(w * 0.92, h, 0.34); x += w; }
    const [bx, bz] = L(0, z); o.bloco(bx, bz, 1.6, 0.27, j.ry);
    for (let i = 0; i < 5; i++) { const an = Math.PI + (i - 2) * 0.86, x = Math.sin(an) * 2.05, pz = Math.cos(an) * 2.05 + 0.2; peca(new T.CylinderGeometry(0.44, 0.48, 0.42, 24), ['#e9b75f', '#5ad2e6', '#ff7f8e', '#6fdc8c', '#e9b75f'][i], x, 0.27, pz); rolo(x, pz, 0.42); lugar(x, pz, an + Math.PI, 1.1); }
  } else if (j.tipo === 'estudo') {
    // lousa ao fundo e mesa comprida
    const lousa = o.tela(512, 256, (c, w, h) => { c.fillStyle = '#1d5a48'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#eafff4'; c.lineWidth = 5; c.font = '700 46px "Bricolage Grotesque", sans-serif'; c.textBaseline = 'middle'; c.fillText('a² + b² = c²', 40, 70); c.beginPath(); c.moveTo(60, 215); c.lineTo(60, 120); c.lineTo(200, 215); c.closePath(); c.stroke(); c.beginPath(); c.arc(390, 165, 56, 0, 7); c.moveTo(390, 165); c.lineTo(446, 165); c.stroke(); c.font = '700 34px "Bricolage Grotesque", sans-serif'; c.fillText('r', 412, 145); });
    peca(caixa(T, 3.4, 1.8, 0.12, 0.04), '#8a5a3a', 0, 1.6, -3.5); o.add(new T.PlaneGeometry(3.2, 1.6), o.lam('#ffffff', { map: lousa }), 0, 1.6, -3.43, g); for (const s of [-1, 1]) peca(new T.BoxGeometry(0.1, 0.9, 0.1), '#8a5a3a', s * 1.4, 0.45, -3.5);
    const [lx, lz] = L(0, -3.5); o.bloco(lx, lz, 1.7, 0.12, j.ry);
    peca(caixa(T, 3.9, 0.09, 1.15, 0.03), '#fff3dc', 0, 0.8, 0); for (const s of [-1, 1]) peca(new T.BoxGeometry(0.12, 0.74, 0.9), '#6b4a3a', s * 1.6, 0.4, 0); const [mx, mz] = L(0, 0); o.bloco(mx, mz, 1.95, 0.55, j.ry);
    for (let i = 0; i < 6; i++) {
      const s = i < 3 ? -1 : 1, x = (i % 3 - 1) * 1.25; banquinho(x, s * 1.05, i % 2 ? '#6fdc8c' : '#e9b75f'); lugar(x, s * 1.05, s < 0 ? 0 : Math.PI, -0.95);
      peca(new T.BoxGeometry(0.42, 0.025, 0.3), '#ffffff', x, 0.86, s * 0.33); peca(new T.BoxGeometry(0.02, 0.028, 0.3), '#8a7fd8', x, 0.862, s * 0.33); peca(new T.CylinderGeometry(0.012, 0.012, 0.22, 6), '#ff7f8e', x + 0.3, 0.86, s * 0.33).rotation.set(Math.PI / 2, 0, 0.4);
    }
  } else {
    // dois tabuleiros e cubos gigantes
    const xadrez = o.tela(128, 128, (c, w) => { for (let i = 0; i < 64; i++) { c.fillStyle = (i + (i >> 3)) % 2 ? '#5a2f4e' : '#ffe6dc'; c.fillRect((i % 8) * w / 8, (i >> 3) * w / 8, w / 8, w / 8); } }), mX = o.lam('#ffffff', { map: xadrez });
    for (const s of [-1, 1]) {
      const x = s * 1.85, z = 0.5; peca(new T.CylinderGeometry(0.8, 0.8, 0.08, 30), '#fff3dc', x, 0.8, z); peca(new T.CylinderGeometry(0.1, 0.34, 0.76, 14), '#6b4a3a', x, 0.4, z); chao(new T.PlaneGeometry(0.8, 0.8), mX, x, 0.846, z); rolo(x, z, 0.78);
      for (let k = 0; k < 5; k++) peca(new T.CylinderGeometry(0.035, 0.045, 0.06 + (k % 2) * 0.06, 12), k % 2 ? '#ff7f8e' : '#5ad2e6', x - 0.25 + ((k * 3) % 7) * 0.1 - 0.05, 0.89, z - 0.25 + ((k * 2) % 6) * 0.1);
      for (let k = 0; k < 3; k++) { const an = (k / 3) * TAU + Math.PI, bx = x + Math.sin(an) * 1.22, bz = z + Math.cos(an) * 1.22; banquinho(bx, bz, ['#ff7f8e', '#5ad2e6', '#e9b75f'][k]); lugar(bx, bz, an + Math.PI, -0.95); }
    }
    const cubo = (x: number, y: number, z: number, t: number, giro: number, c: string, sinal: string) => {
      const m = o.lam('#ffffff', { map: o.tela(128, 128, (k, w, h) => { k.fillStyle = c; k.fillRect(0, 0, w, h); k.fillStyle = '#171338'; k.font = '800 96px "Bricolage Grotesque", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(sinal, w / 2, h / 2 + 8); }) });
      peca(new T.BoxGeometry(t, t, t), m, x, y, z).rotation.y = giro;
    };
    cubo(-0.75, 0.62, -3.1, 1.15, 0.25, '#ff7f8e', '?'); cubo(0.6, 0.57, -3.2, 1.05, -0.3, '#5ad2e6', '+'); cubo(-0.1, 1.62, -3.15, 0.95, 0.1, '#e9b75f', '!'); rolo(-0.75, -3.1, 0.72); rolo(0.6, -3.2, 0.68);
  }
  return { g, placa, onde: L(-2.9, 4.1), lugares };
}
