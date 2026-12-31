/* Miolim City — desenho 3D do Bairro Miolim (casas, prédios e a agência do banco) e dos caixas eletrônicos espalhados pela cidade.
   Preços, limites e posições em moradia.ts. */

import { caixa } from './avatar';
import { fmtMoedas } from './convivencia';
import type { ZonaPlanta } from './lugares';
import { TAU, fundir, kit, type ZonaViva } from './lugares3d';
import { AGENCIA, IMOVEIS, VAGAS, type Caixa, type ImovelId } from './moradia';
import type { Obra } from './vila';

/* eslint-disable @typescript-eslint/no-explicit-any */

const LUZ = '*#ffe2a6', VIDRO = '#8fd3e6', BRANCO = '#fff3dc', ESCURO = '#2b2566';

export function fazBairro(o: Obra, z: ZonaPlanta): ZonaViva {
  const k = kit(o, z), { T, bx, cil, bola, chao } = k;
  // gramado, rua até a rotatória e entrada de cada imóvel
  k.piso(o.tela(1024, 1024, (c, w) => {
    const m = w / 2 / z.r; c.fillStyle = '#2f9a78'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 3200; i++) { c.fillStyle = ['#36a883', '#2a8d6e', '#3bb38b'][i % 3]; c.fillRect((i * 97.3) % w, (i * 53.7) % w, 5, 5); }
    c.translate(w / 2, w / 2); c.scale(m, m);
    const caminho = (cor: string, larg: number, fora: number) => {
      c.strokeStyle = c.fillStyle = cor; c.lineWidth = larg; c.lineCap = 'butt';
      for (const [x, d, a, f] of [...Object.values(VAGAS), [...AGENCIA, 6.2]]) { const px = x + Math.sin(a) * (f - 2), pz = d + Math.cos(a) * (f - 2); c.beginPath(); c.moveTo(px, pz); c.lineTo(a ? 0 : px, a ? pz : 0); c.stroke(); }
      c.fillRect(-4.6 - fora, -14, 9.2 + fora * 2, 60); c.beginPath(); c.arc(0, -4, 8 + fora, 0, 7); c.fill();
    };
    caminho('#d8c9a8', 3.6, 0.7); caminho('#5a4fb4', 2.8, 0);
    c.strokeStyle = '#ffe2b0'; c.lineWidth = 0.18; c.setLineDash([1.4, 1.2]); c.beginPath(); c.moveTo(0, 5); c.lineTo(0, 40); c.stroke(); c.setLineDash([]);
  })); k.portal(z.r - 7);

  /** Ferramentas de uma construção: peças em coordenadas dela (+z = frente). */
  const obra = (x: number, d: number, a: number) => {
    const g = new T.Group(); g.position.set(x, 0, d); g.rotation.y = a; k.fixo.add(g);
    const em = (u: number, v: number): [number, number] => [x + u * Math.cos(a) + v * Math.sin(a), d - u * Math.sin(a) + v * Math.cos(a)];
    const p = (geo: any, m: any, u: number, y: number, v: number) => k.peca(geo, m, u, y, v, g);
    /** Janela com moldura; `lado` = giro (0 = frente). */
    const janela = (u: number, y: number, v: number, w: number, h: number, acesa: boolean, lado = 0) => { p(bx(w + 0.24, h + 0.24, 0.1), BRANCO, u, y, v).rotation.y = lado; const j = p(bx(w, h, 0.16), acesa ? LUZ : VIDRO, u, y, v); j.rotation.y = lado; j.castShadow = false; };
    const porta = (v: number, cor: string) => { p(bx(1.7, 2.6, 0.12), BRANCO, 0, 1.55, v); p(bx(1.36, 2.36, 0.2), cor, 0, 1.43, v); p(bola(0.08, 10), '#e9b75f', 0.45, 1.4, v + 0.14); p(bx(2.2, 0.16, 1), '#c9b48c', 0, 0.14, v + 0.55); };
    /** Telhado de duas águas, com a cumeeira da frente para o fundo. */
    const telhado = (w: number, h: number, c: number, y: number, cor: string) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const t = new T.ExtrudeGeometry(s, { depth: c, bevelEnabled: false }); t.translate(0, 0, -c / 2); p(t, cor, 0, y, 0); };
    const bloco = (w: number, c: number, u = 0, v = 0) => { const [q, r] = em(u, v); k.bloco(q, r, w / 2, c / 2, a); };
    const halo = (u: number, y: number, v: number, t = 4) => { const [q, r] = em(u, v); k.halo(q, y, r, '#ffc46b', t); };
    const vaso = (u: number, v: number, cor: string) => { p(cil(0.36, 0.28, 0.5, 16), '#a8683f', u, 0.3, v); p(new T.IcosahedronGeometry(0.46, 1), '#23a184', u, 0.86, v); for (let i = 0; i < 4; i++) p(bola(0.1, 8), cor, u + Math.sin(i * 1.7) * 0.32, 1.05 + (i % 2) * 0.12, v + Math.cos(i * 1.7) * 0.32); const [q, r] = em(u, v); k.rolo(q, r, 0.36); };
    return { g, p, em, janela, porta, telhado, bloco, halo, vaso };
  };

  /* Placa de cada imóvel: preço para quem não tem, "Seu imóvel" para o dono (só ele vê assim). */
  const placas = new Map<ImovelId, (meu: boolean) => void>();
  const placa = (id: ImovelId, b: ReturnType<typeof obra>, u: number, v: number) => {
    const i = IMOVEIS.find(x => x.id === id)!, cv = document.createElement('canvas'); cv.width = 512; cv.height = 210; const tx = new T.CanvasTexture(cv); tx.anisotropy = 8;
    b.p(cil(0.06, 0.06, 1.5, 8), ESCURO, u, 0.75, v); b.p(caixa(T, 2.5, 1.08, 0.12, 0.05), '#171338', u, 1.75, v); b.p(bx(2.5, 0.08, 0.16), '*' + i.cor, u, 1.18, v);
    o.add(new T.PlaneGeometry(2.36, 0.97), o.luz('#ffffff', { map: tx }), u, 1.76, v + 0.075, b.g); const [q, r] = b.em(u, v); k.rolo(q, r, 0.25);
    placas.set(id, meu => {
      const c = cv.getContext('2d')!; c.fillStyle = '#171338'; c.fillRect(0, 0, 512, 210); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#fff'; o.escreve(c, i.nome, 256, 68, 470, 62); c.fillStyle = meu ? '#6fdc8c' : '#ffd27a'; o.escreve(c, meu ? 'Seu imóvel' : fmtMoedas(i.preco), 256, 148, 470, 56); tx.needsUpdate = true;
    });
    const [x, d, a, f] = VAGAS[id]; chao(new T.RingGeometry(1.05, 1.28, 36), '*' + i.cor, x + Math.sin(a) * f, 0.092, d + Math.cos(a) * f);
  };
  const em = (id: ImovelId) => { const [x, d, a] = VAGAS[id]; return obra(x, d, a); };

  { const b = em('casinha'), F = 3; // casinha
    b.p(caixa(T, 8.4, 0.3, 6.4, 0.08), '#c9b48c', 0, 0.12, 0); b.p(caixa(T, 7.8, 3.3, 5.8, 0.1), '#ffe9d2', 0, 1.85, 0); b.telhado(9.2, 2.5, 7, 3.45, '#ff7f8e'); b.p(caixa(T, 0.9, 2.2, 0.9, 0.08), '#b5654e', 2.3, 5, -1.2);
    b.porta(F - 0.06, '#5ad2e6'); for (const s of [-1, 1]) { b.janela(s * 2.4, 2, F - 0.06, 1.3, 1.2, s > 0); b.p(caixa(T, 1.6, 0.3, 0.4, 0.06), '#a8683f', s * 2.4, 1.16, F + 0.14); for (let i = 0; i < 4; i++) b.p(bola(0.14, 8), ['#ff8fa0', '#ffd772'][i % 2], s * 2.4 - 0.55 + i * 0.37, 1.4, F + 0.16); }
    b.p(cil(0.42, 0.42, 0.1, 22), LUZ, 0, 4.4, F + 0.52).rotation.x = Math.PI / 2; for (const s of [-1, 1]) for (const v of [-1.3, 1.3]) b.janela(s * 3.92, 2, v, 1.1, 1.1, v > 0, Math.PI / 2);
    b.bloco(7.8, 5.8); b.halo(0, 3, F + 0.7); placa('casinha', b, 3, F + 1.5); b.vaso(-1.7, F + 0.5, '#ff8fa0'); }

  { const b = em('sobrado'), F = 3.4; // sobrado
    b.p(caixa(T, 9.4, 0.3, 7.2, 0.08), '#c9b48c', 0, 0.12, 0); b.p(caixa(T, 8.8, 3.4, 6.6, 0.1), '#f4ead8', 0, 1.9, 0); b.p(caixa(T, 8.8, 3.2, 5.4, 0.1), '#5ad2e6', 0, 5.2, -0.6); b.telhado(10, 2.4, 6.6, 6.75, '#4d43a6');
    b.p(caixa(T, 9.2, 0.2, 7, 0.06), BRANCO, 0, 3.66, 0); b.p(bx(8.8, 0.1, 0.1), ESCURO, 0, 4.7, F - 0.2); for (let i = 0; i < 13; i++) b.p(bx(0.07, 1, 0.07), ESCURO, -4.32 + i * 0.72, 4.22, F - 0.2);
    b.porta(F - 0.06, '#e2425c'); for (const s of [-1, 1]) { b.janela(s * 2.8, 2, F - 0.06, 1.7, 1.4, s < 0); b.janela(s * 2.5, 5.2, 2.14, 1.4, 1.5, s > 0); for (const y of [2, 5.3]) b.janela(s * 4.42, y, -0.8, 1.5, 1.2, y > 3, Math.PI / 2); } b.janela(0, 5, 2.14, 1.3, 2.2, true);
    b.bloco(8.8, 6.6); b.halo(0, 3.2, F + 0.6); b.halo(0, 5.4, 2.8, 4); placa('sobrado', b, 3.3, F + 1.5); b.vaso(-1.8, F + 0.5, '#ffd772'); }

  { const b = em('mansao'), F = 3.4; // casa com piscina
    b.p(caixa(T, 12.8, 0.3, 7.2, 0.08), '#c9b48c', 0, 0.12, 0); b.p(caixa(T, 12, 3.6, 6.6, 0.1), '#fff3e2', 0, 2, 0); b.p(caixa(T, 13, 0.36, 7.8, 0.1), '#4d43a6', 0, 3.95, 0.1); b.p(caixa(T, 6.4, 2.9, 5, 0.1), '#e9b75f', -2.6, 5.5, -0.5); b.p(caixa(T, 7.2, 0.34, 5.8, 0.1), '#4d43a6', -2.6, 7.1, -0.4);
    b.porta(F - 0.06, '#8a5230'); b.janela(-3.6, 2.1, F - 0.06, 3, 1.9, true); b.janela(3.6, 2.1, F - 0.06, 3, 1.9, false); b.janela(-4.1, 5.6, 2.04, 1.9, 1.6, false); b.janela(-1.2, 5.6, 2.04, 1.9, 1.6, true); for (const s of [-1, 1]) b.janela(s * 6.02, 2.1, -0.4, 2.4, 1.5, s > 0, Math.PI / 2);
    b.p(bx(5.6, 0.1, 0.1), ESCURO, 3.5, 5.1, F - 0.1); for (let i = 0; i < 9; i++) b.p(bx(0.07, 0.95, 0.07), ESCURO, 0.75 + i * 0.68, 4.6, F - 0.1);
    // piscina, com espreguiçadeira
    b.p(caixa(T, 4.4, 0.3, 3.2, 0.1), BRANCO, 4.6, 0.16, F + 2.5); b.p(bx(3.7, 0.06, 2.5), '*#4fc3dd', 4.6, 0.31, F + 2.5); b.p(new T.TorusGeometry(0.42, 0.14, 8, 20), '#ff7f8e', 5.3, 0.4, F + 2.8).rotation.x = Math.PI / 2; b.bloco(4.4, 3.2, 4.6, F + 2.5);
    b.bloco(12, 6.6); b.halo(0, 3.3, F + 0.7); b.halo(4.6, 0.8, F + 2.5, 3.5); placa('mansao', b, -3.4, F + 1.5); b.vaso(-1.8, F + 0.5, '#ff8fa0'); }

  /** Prédio de `n` andares iguais, com varandas na frente. */
  const predio = (id: ImovelId, w: number, c: number, n: number, parede: string, faixa: string, varanda: boolean) => {
    const b = em(id), F = c / 2, A = 2.7, topo = 3.6 + (n - 1) * A;
    b.p(caixa(T, w + 1, 0.3, c + 1, 0.08), '#c9b48c', 0, 0.12, 0); b.p(caixa(T, w, 3.4, c, 0.1), faixa, 0, 1.9, 0); b.p(caixa(T, w, topo - 3.4, c, 0.1), parede, 0, (topo + 3.6) / 2 - 0.1, 0); b.porta(F - 0.04, '#171338'); b.p(caixa(T, 3.6, 0.2, 1.5, 0.06), faixa, 0, 3.15, F + 0.65);
    for (const s of [-1, 1]) b.janela(s * w * 0.32, 1.9, F - 0.04, 1.9, 1.6, true);
    for (let i = 1; i < n; i++) {
      const y = 3.7 + (i - 1) * A + A / 2; b.p(bx(w + 0.16, 0.16, c + 0.16), faixa, 0, y - A / 2, 0);
      for (const s of [-1, 0, 1]) { const u = s * w * 0.31, acesa = (i * 5 + s * 3 + n) % 4 < 2; b.janela(u, y, F - 0.04, 1.6, 1.4, acesa); b.janela(u, y, -F + 0.04, 1.6, 1.4, !acesa); if (varanda && (s || n < 6)) { b.p(bx(2.3, 0.12, 0.9), BRANCO, u, y - 1.05, F + 0.42); b.p(bx(2.3, 0.62, 0.08), faixa, u, y - 0.7, F + 0.84); } }
      for (const s of [-1, 1]) for (const v of [-1, 1]) b.janela(s * (w / 2 - 0.04), y, v * c * 0.24, 1.5, 1.3, (i + v + s + n) % 3 === 0, Math.PI / 2);
    }
    b.p(caixa(T, w + 0.5, 0.4, c + 0.5, 0.1), faixa, 0, topo + 0.1, 0); b.bloco(w, c); b.halo(0, 3, F + 1, 5); b.halo(0, topo * 0.6, F + 0.6, 7); placa(id, b, 3.1, F + 1.5); b.vaso(-2, F + 0.7, '#ffd772');
    return { b, topo, F };
  };
  { const { b, topo } = predio('predinho', 9, 8, 4, '#f4ead8', '#3fa878', true); // terraço com jardim
    for (const [u, v] of [[-2.8, -2], [2.8, -2], [-2.8, 2], [2.8, 2]]) { b.p(caixa(T, 1.6, 0.5, 1.2, 0.08), '#a8683f', u, topo + 0.5, v); b.p(new T.IcosahedronGeometry(0.8, 1), u * v > 0 ? '#ff8fa0' : '#3fbf83', u, topo + 1.25, v); } }
  { const { b, topo } = predio('residencial', 10, 8, 7, '#d9cdf7', '#6b55c7', true); // terraço coberto
    for (const u of [-3, 3]) for (const v of [-2, 2]) b.p(cil(0.1, 0.1, 2.2, 8), BRANCO, u, topo + 1.3, v); b.p(caixa(T, 7, 0.2, 5, 0.08), '#ff7f8e', 0, topo + 2.45, 0); b.p(cil(1.1, 1.1, 1.5, 20), '#e9b75f', 3.6, topo + 1, -2.6); }
  { const { b, topo } = predio('torre', 10, 9, 11, '#7f9ee0', '#2f3f8f', false); // coroa e antena
    b.p(caixa(T, 7, 2.2, 6, 0.1), '#2f3f8f', 0, topo + 1.2, 0); b.p(bx(7.2, 0.2, 6.2), '*#e9b75f', 0, topo + 2.35, 0); b.p(cil(0.08, 0.16, 5, 10), BRANCO, 0, topo + 4.8, 0); b.p(bola(0.3), '*#ff7f8e', 0, topo + 7.3, 0); b.halo(0, topo + 7.3, 0, 7); for (const s of [-1, 1]) b.p(bx(0.3, topo - 3.4, 0.3), '*#7fd8ff', s * 5, (topo + 3.6) / 2, 4.5); }

  { const [x, d, a] = AGENCIA, b = obra(x, d, a), F = 3; // agência do banco, com um caixa de cada lado da porta
    b.p(caixa(T, 11, 0.3, 6.8, 0.08), '#c9b48c', 0, 0.12, 0); b.p(caixa(T, 10.4, 4.4, 6, 0.1), '#f4f1ea', 0, 2.3, 0); b.p(caixa(T, 11, 0.5, 7.2, 0.1), '#e9b75f', 0, 4.7, 0.2); b.telhado(11, 1.9, 7, 4.95, '#e9dfc8'); b.porta(F - 0.04, '#2f7564');
    for (const u of [-4.9, -1.5, 1.5, 4.9]) { b.p(cil(0.26, 0.3, 4.2, 18), '#ffffff', u, 2.35, F + 0.35); b.p(caixa(T, 0.8, 0.24, 0.8, 0.06), '#e9b75f', u, 0.36, F + 0.35); } for (const s of [-1, 1]) { b.janela(s * 3.1, 3.1, F - 0.04, 1.9, 1, true); b.janela(s * 5.22, 2.4, 0, 2, 1.6, s > 0, Math.PI / 2); }
    const m = b.p(cil(0.62, 0.62, 0.16, 30), '*#e9b75f', 0, 5.85, F + 0.56); m.rotation.x = Math.PI / 2; const t = b.p(new T.CylinderGeometry(0.34, 0.34, 0.2, 3), '#8a5f18', 0, 5.8, F + 0.58); t.rotation.x = Math.PI / 2; t.rotation.y = Math.PI;
    const [q, r] = b.em(0, F + 0.86); k.letreiro('Banco Miolim', 5.6, 0.62, q, 4.7, r, a, '#8a5f18'); b.bloco(10.4, 6); b.halo(0, 4, F + 1, 6); }

  // rotatória com jardim, bancos e luzes, e as árvores do bairro
  k.peca(cil(2.4, 2.6, 0.5, 34), '#6a5fd0', 0, 0.3, -4); chao(new T.CircleGeometry(2.3, 30), '#23a184', 0, 0.56, -4); k.rolo(0, -4, 2.6);
  // só plantas baixas: uma árvore aqui taparia a câmera de quem anda na rotatória
  k.peca(cil(0.9, 1.1, 0.5, 26), '#8a6bff', 0, 0.8, -4); k.peca(new T.IcosahedronGeometry(0.85, 2), '#ff8fa0', 0, 1.35, -4).scale.y = 0.7; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.peca(bola(0.2, 8), ['#ffd772', '#8be6f5', '#ff8fa0'][i % 3], Math.sin(a) * 1.8, 0.72, -4 + Math.cos(a) * 1.8); }
  for (const s of [-1, 1]) { k.banco(s * 5.4, 10.5, -s * Math.PI / 2, s < 0 ? '#5ad2e6' : '#e9b75f'); k.poste(s * 5.6, 23); k.poste(s * 6.4, -14); k.poste(s * 8.6, 10.2); }
  for (const [x, d, s, c] of [[-28, 10, 1.1, '#3fbf83'], [-27, 23, 1, '#e9b75f'], [27, 24.5, 1, '#3cc7b4'], [28.5, 10.5, 1.1, '#ff9aa6'], [-12, -27, 1.2, '#b06be0'], [12, -27, 1.2, '#3fbf83'], [-20, -26, 1, '#ff9aa6'], [20, -25, 1, '#e9b75f'], [-33, -3, 1, '#3cc7b4'], [31, -3, 1, '#63d69b']] as [number, number, number, string][]) {
    k.peca(cil(0.16 * s, 0.26 * s, 2 * s, 8), '#6b3f5a', x, s, d); for (const [ox, oy, oz, r] of [[0, 2.7, 0, 1.45], [0.85, 2.25, 0.35, 1.02], [-0.72, 2.35, -0.45, 1.08]]) k.peca(new T.IcosahedronGeometry(r * s, 2), c, x + ox * s, oy * s, d + oz * s); k.rolo(x, d, 0.4);
  }
  const viva = k.pronto(), antes = new Map<ImovelId, boolean>();
  const moradias = (tem: ImovelId[]) => placas.forEach((f, id) => { const m = tem.includes(id); if (antes.get(id) !== m) { antes.set(id, m); f(m); } });
  moradias([]);
  return { ...viva, moradias };
}

/** Caixas eletrônicos: um grupo para cada, com as peças lisas fundidas. */
export function fazCaixas(o: Obra, caixas: Caixa[]) {
  const { T } = o, bx = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d);
  const nome = o.tela(512, 128, (c, w, h) => { c.fillStyle = '#171338'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; o.escreve(c, 'Caixa eletrônico', w / 2, h / 2 + 4, w - 40, 62); }), placa = new T.PlaneGeometry(1.5, 0.375), mPlaca = o.luz('#ffffff', { map: nome });
  for (const e of caixas) {
    const g = new T.Group(); g.position.set(e.x, 0, e.z); g.rotation.y = e.ry; o.cena.add(g);
    const p = (geo: any, cor: string, x: number, y: number, z: number, luz = false) => { const m = o.add(geo, luz ? o.luz(cor) : o.lam(cor), x, y, z, g); m.castShadow = !luz; return m; };
    p(caixa(T, 1.5, 0.14, 1, 0.05), ESCURO, 0, 0.1, 0); p(caixa(T, 1.24, 2.1, 0.7, 0.1), '#3fa878', 0, 1.15, -0.06); p(caixa(T, 1.7, 0.52, 0.8, 0.1), '#171338', 0, 2.42, -0.02); p(bx(1.62, 0.06, 0.84), '#e9b75f', 0, 2.13, -0.02, true);
    p(bx(0.92, 0.6, 0.06), '#171338', 0, 1.68, 0.29); p(bx(0.8, 0.48, 0.06), '#8be6f5', 0, 1.68, 0.31, true); p(caixa(T, 1, 0.1, 0.42, 0.04), '#c9c3ee', 0, 1.18, 0.42).rotation.x = 0.2;
    for (let i = 0; i < 9; i++) p(bx(0.09, 0.05, 0.07), '#171338', -0.32 + (i % 3) * 0.13, 1.26 - Math.floor(i / 3) * 0.018, 0.34 + Math.floor(i / 3) * 0.09); p(bx(0.4, 0.03, 0.05), '#6fdc8c', 0.25, 1.25, 0.42, true); p(bx(0.6, 0.09, 0.05), '#171338', 0, 0.86, 0.3);
    fundir(T, g); o.add(placa, mPlaca, 0, 2.42, 0.385, g);
    o.bloco(e.x, e.z, 0.75, 0.42, e.ry); o.halo(e.x + Math.sin(e.ry) * 0.6, 1.7, e.z + Math.cos(e.ry) * 0.6, '#8be6f5', 2.6);
    const m = o.add(new T.RingGeometry(0.75, 0.94, 36), o.luz('#6fdc8c'), e.px, 0.094, e.pz); m.rotation.x = -Math.PI / 2;
  }
}
