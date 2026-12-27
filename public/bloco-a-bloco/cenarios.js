/* Bloco a Bloco — mesas e cenários (dados, horizonte e enfeites em volta da mesa).
   Os ids ficam no save: não renomeie. Partes da malha: 'f' = cor fixa, 'l' = cor que acende (janelas, lava, lanternas). */
(function(){
  'use strict';
  const T = window.THREE, B = window.BB, { esfera, cil, facetas, caixa, torno } = B;

  /* ===== Mesas ===== w × d em casas, sempre múltiplos de 8, até 64 (a grade do jogo) */
  const mesa = (w, d, nome, preco) => ({ id: w === d ? 'm' + w : 'm' + w + 'x' + d, nome, w, d, preco });
  const MESAS = [
    mesa(16, 16, 'Mesa pequena', 0), mesa(24, 24, 'Mesa média', 200), mesa(48, 16, 'Passarela', 380), mesa(32, 32, 'Mesa grande', 500),
    mesa(48, 24, 'Avenida', 700), mesa(40, 40, 'Mesa enorme', 850), mesa(64, 24, 'Pista comprida', 1000), mesa(48, 48, 'Praça', 1250),
    mesa(64, 32, 'Campo', 1350), mesa(56, 56, 'Bairro', 1700), mesa(64, 64, 'Mundo aberto', 2200)
  ];

  /* ===== Cenários =====
     ceu: topo, meio, horizonte · fundo: horizonte (padrão: morros) · noite: estrelas e luz baixa · cai: o que flutua no ar · astro: lua ou planetas */
  const CENARIOS = [
    { id: 'jardim', nome: 'Jardim', preco: 0, ceu: ['#3aa0ff', '#a9e2ff', '#fff3d8'], chao: '#8fdd6a', mesa: '#5cc46a', morros: ['#7ed063', '#69c26b', '#9be27a'], sol: '#fff2d8', amb: .75, enfeite: 'arvores' },
    { id: 'praia', nome: 'Praia ao pôr do sol', preco: 150, ceu: ['#6a5be0', '#ff8fa8', '#ffd49a'], chao: '#ffdf9e', mesa: '#ffb35c', morros: ['#ffcf86', '#f7b777', '#ffe2ab'], sol: '#ffdcb0', amb: .72, enfeite: 'coqueiros' },
    { id: 'outono', nome: 'Bosque de outono', preco: 180, ceu: ['#5f9fe0', '#ffd9a8', '#fff0cf'], chao: '#d9a856', mesa: '#c9743a', morros: ['#e08a3c', '#c9602f', '#e8b04a'], sol: '#ffe3b8', amb: .74, enfeite: 'outono', cai: 'folhas' },
    { id: 'neve', nome: 'Vale nevado', preco: 200, ceu: ['#4f8fe8', '#c3e6ff', '#ffffff'], chao: '#eef7ff', mesa: '#8cc6f2', morros: ['#ffffff', '#dcecfb', '#cfe3f8'], sol: '#fff8ee', amb: .7, enfeite: 'pinheiros', cai: 'neve' },
    { id: 'fazenda', nome: 'Fazendinha', preco: 220, ceu: ['#4aa8f5', '#c4ebff', '#fff6d6'], chao: '#b9d95a', mesa: '#d98b4a', morros: ['#a5cf4e', '#d9c95a', '#8cc257'], sol: '#fff4d2', amb: .76, enfeite: 'fazenda' },
    { id: 'deserto', nome: 'Deserto das pirâmides', preco: 240, ceu: ['#3f8fd8', '#ffd9a0', '#ffeec2'], chao: '#f0c878', mesa: '#d98f4e', morros: ['#e8b765', '#f3cf87', '#dba556'], sol: '#ffedc4', amb: .74, enfeite: 'deserto', fundo: 'piramides' },
    { id: 'doce', nome: 'Terra dos doces', preco: 250, ceu: ['#c07bff', '#ffb3e2', '#fff0c9'], chao: '#ffc4e3', mesa: '#ff86bf', morros: ['#ffd9f0', '#b8f0e0', '#fff0b8'], sol: '#fff0f4', amb: .78, enfeite: 'doces' },
    { id: 'cerejeiras', nome: 'Jardim das cerejeiras', preco: 280, ceu: ['#7fb8f0', '#ffd6e6', '#fff4ec'], chao: '#b5dc8f', mesa: '#e0607e', morros: ['#f2b3cc', '#a9d48a', '#f7c9da'], sol: '#fff1ea', amb: .77, enfeite: 'cerejeiras', cai: 'petalas' },
    { id: 'espaco', nome: 'Noite no espaço', preco: 300, ceu: ['#0c0a2e', '#2f1f78', '#8a3fb8'], chao: '#5b54a8', mesa: '#3f3a8c', morros: ['#6a60bd', '#4f489c', '#7b6fd0'], sol: '#cfd4ff', amb: .5, enfeite: 'espaco', noite: true, astro: 'planetas' },
    { id: 'cidade', nome: 'Cidade grande', preco: 320, ceu: ['#3d8fe6', '#b5dcf7', '#f2f4ea'], chao: '#a3adb8', mesa: '#6f7f96', morros: ['#8fa3bd', '#b9a596', '#7f95a8'], sol: '#fff4e0', amb: .73, enfeite: 'cidade', fundo: 'predios' },
    { id: 'mar', nome: 'Fundo do mar', preco: 350, ceu: ['#0b4fa8', '#1f93cf', '#6fdcdc'], chao: '#e3d3a0', mesa: '#2aa7b8', morros: ['#2b8fb0', '#2478a5', '#3aa7b5'], sol: '#cdf6ff', amb: .8, enfeite: 'mar', cai: 'bolhas', semNuvem: true },
    { id: 'assombrada', nome: 'Noite assombrada', preco: 360, ceu: ['#120b26', '#3f2563', '#d9743a'], chao: '#4d4a63', mesa: '#7a4a9c', morros: ['#3a3154', '#4b3c66', '#2f2946'], sol: '#d6c8ff', amb: .55, enfeite: 'assombrada', noite: true, astro: 'lua', cai: 'vagalumes' },
    { id: 'marte', nome: 'Planeta vermelho', preco: 380, ceu: ['#5a2438', '#d9744f', '#ffc190'], chao: '#d0683f', mesa: '#a8452f', morros: ['#c45a37', '#e08254', '#a84a30'], sol: '#ffdcc0', amb: .68, enfeite: 'marte', semNuvem: true },
    { id: 'dinos', nome: 'Terra dos dinossauros', preco: 400, ceu: ['#4f9fc9', '#c9eac0', '#fff3c4'], chao: '#79b554', mesa: '#5a9a4a', morros: ['#5fa350', '#86ba58', '#4b8f55'], sol: '#fff3cc', amb: .72, enfeite: 'dinos', fundo: 'vulcoes' },
    { id: 'brinquedos', nome: 'Quarto de brinquedos', preco: 420, ceu: ['#8fc7f2', '#cfe8fa', '#fff1dc'], chao: '#e0ae78', mesa: '#4f9df0', morros: ['#ff9d9d', '#ffd97a', '#9fd9ff'], sol: '#fff3e2', amb: .8, enfeite: 'brinquedos', fundo: 'cubos' },
    { id: 'natal', nome: 'Vila de Natal', preco: 450, ceu: ['#0f1c4a', '#2c4a94', '#93a8e0'], chao: '#dbe8fb', mesa: '#c43a48', morros: ['#c9dbf5', '#aac3ea', '#e4eefc'], sol: '#d9e3ff', amb: .58, enfeite: 'natal', noite: true, astro: 'lua', cai: 'neve' },
    { id: 'vulcao', nome: 'Vale dos vulcões', preco: 480, ceu: ['#2a1220', '#8f2f2a', '#ff9a4a'], chao: '#54434a', mesa: '#8c3b34', morros: ['#5a4248', '#48363e', '#6b4a4a'], sol: '#ffcfa8', amb: .62, enfeite: 'vulcao', fundo: 'vulcoes', cai: 'brasas', semNuvem: true },
    { id: 'nuvens', nome: 'Reino das nuvens', preco: 520, ceu: ['#5a8cf0', '#c9d4ff', '#ffe6f4'], chao: '#ffffff', mesa: '#b59af0', morros: ['#ffffff', '#f4ecff', '#e8f2ff'], sol: '#fff4fb', amb: .72, enfeite: 'nuvens', fundo: 'arcoiris' },
    { id: 'neon', nome: 'Cidade neon', preco: 600, ceu: ['#070818', '#1d1450', '#a32a8f'], chao: '#2b2b4f', mesa: '#4b3aa8', morros: ['#26264a', '#312c5e', '#1f2242'], sol: '#c9c4ff', amb: .55, enfeite: 'neon', fundo: 'prediosNoite', noite: true }
  ];

  /* ===== Enfeites ===== */
  const CORES = ['#ff74bd', '#ffcf1f', '#74e9cb', '#c5b0ff', '#ff8420', '#2ba4ff'];
  const TAU = Math.PI * 2, bola = (r, sx, sy, sz, a) => { const g = esfera(r, a || 12); g.scale(sx, sy, sz); return g; };
  const pedra = (r, sy) => { const g = facetas(new T.IcosahedronGeometry(r, 0)); g.scale(1, sy || 1, 1); return g; };
  const copa = r => facetas(new T.IcosahedronGeometry(r, 1));
  /* Conjunto com origem própria: peças em medidas locais, depois tamanho k, giro a e posição. Sem `a`, a frente (+z) olha para a mesa. */
  function grupo(E, x, y, z, k, a){
    const M = new T.Matrix4().makeRotationY(a == null ? Math.atan2(-x, -z) : a).scale(new T.Vector3(k, k, k));
    return function add(parte, g, lx, ly, lz, cor, rx, ry, rz){
      g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)).setPosition(lx, ly, lz)); g.applyMatrix4(M);
      E.add(parte, g, x, y, z, cor); return add;
    };
  }
  const arvore = (g, cor) => { g('f', cil(.3, .45, 2.4, 8), 0, 1.2, 0, '#a56a3e'); [[0, 3.6, 0, 1.7], [-.9, 2.9, .4, 1.1], [.9, 3, -.3, 1.15]].forEach(q => g('f', copa(q[3]), q[0], q[1], q[2], cor)); };
  const pinheiro = (g, cor, neve) => {
    g('f', cil(.3, .4, 1.2, 8), 0, .6, 0, '#8a5a3c');
    [0, 1, 2].forEach(j => { g('f', cil(.12, 1.7 - j * .4, 1.7, 9), 0, 1.8 + j * 1.05, 0, cor); if (neve) g('f', cil(.02, .75 - j * .16, .75, 9), 0, 2.32 + j * 1.05, 0, '#ffffff'); });
  };
  const casa = (g, parede, telhado, luz) => {
    g('f', caixa(3, 2.2, 2.6, .05), 0, 1.1, 0, parede)('f', facetas(cil(.02, 2.5, 1.7, 4)), 0, 3, 0, telhado, 0, Math.PI / 4);
    g('f', caixa(.7, 1.3, .1, .02), 0, .65, 1.32, '#7a4a2c');
    [-.95, .95].forEach(x => g(luz ? 'l' : 'f', caixa(.6, .6, .1, .02), x, 1.25, 1.32, luz || '#bfe6ff'));
  };
  const predio = (g, h, cor, janela, acesa, rnd) => {
    g('f', caixa(2.6, h, 2.6, .04), 0, h / 2, 0, cor)('f', caixa(2.8, .25, 2.8, .04), 0, h, 0, '#5b6577');
    for (let y = 1; y < h - .6; y += 1.1) for (let c = -1; c <= 1; c++) if (!acesa || rnd() > .3) g(acesa ? 'l' : 'f', caixa(.5, .6, .08, .01), c * .8, y, 1.31, janela);
  };
  const vulcao = (g, cor) => { g('f', facetas(cil(.55, 2.2, 2.6, 9)), 0, 1.3, 0, cor)('l', cil(.5, .5, .1, 9), 0, 2.6, 0, '#ff8a2a'); [0, 2.1, 4.2].forEach(a => g('l', caixa(.22, 1.5, .1, .03), Math.sin(a) * .98, 2, Math.cos(a) * .98, '#ff5a1f', -.55 * Math.cos(a), 0, .55 * Math.sin(a))); };

  const ENFEITES = {
    arvores(E, x, y, z, k, i, rnd){
      if (i % 3 === 2){ for (let j = 0; j < 4; j++){ const fx = x + rnd() * 3, fz = z + rnd() * 3; E.add('f', cil(.05, .06, .8, 6), fx, y + .4, fz, '#3f9e4c').add('f', bola(.32, 1, .6, 1, 10), fx, y + .9, fz, CORES[(i + j) % 6]); } return; }
      arvore(grupo(E, x, y, z, k, 0), ['#48b356', '#5fc85f', '#f79ac0', '#8ed65a'][i % 4]);
    },
    coqueiros(E, x, y, z, k, i){
      if (i % 3 === 2){ E.add('f', pedra(1.1 * k), x, y + .4, z, '#c99a75'); return; }
      const g = grupo(E, x, y, z, k, 0);
      for (let j = 0; j < 5; j++) g('f', cil(.22, .3, 1.1, 8), j * j * .07, .5 + j, 0, j % 2 ? '#b9804e' : '#a56d3f', 0, 0, -.06 * j);
      for (let j = 0; j < 7; j++){ const m = bola(1, 1.7, .12, .42, 10); m.translate(1.4, 0, 0); m.rotateZ(-.35); g('f', m, 1.4, 5.3, 0, j % 2 ? '#3fb368' : '#5bcb70', 0, j / 7 * TAU); }
    },
    outono(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k, rnd() * 6);
      if (i % 4 === 3){ g('f', cil(.55, .55, 2.6, 10), 0, .5, 0, '#8a5a38', Math.PI / 2)('f', cil(.4, .4, 2.64, 10), 0, .5, 0, '#e0b27c', Math.PI / 2); [[-1.1, .5], [1.2, .35], [.9, -.8]].forEach(([a, b]) => g('f', cil(.1, .14, .5, 8), a, .25, b, '#f7ead2')('f', bola(.34, 1, .6, 1), a, .55, b, '#d9442f')); return; }
      arvore(g, ['#f08a2c', '#d9502f', '#f2bd3c'][i % 3]);
    },
    pinheiros(E, x, y, z, k){ pinheiro(grupo(E, x, y, z, k, 0), '#3c9b7c', true); },
    fazenda(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k), q = i % 6;
      if (q === 0){ // celeiro
        g('f', caixa(4, 2.6, 3.4, .05), 0, 1.3, 0, '#d0402f')('f', facetas(cil(.02, 3.1, 1.8, 4)), 0, 3.5, 0, '#7a4a3a', 0, Math.PI / 4)('f', caixa(1.7, 1.9, .1, .02), 0, .95, 1.74, '#ffffff')('f', caixa(1.45, 1.7, .12, .02), 0, .88, 1.76, '#a82e22');
        g('f', caixa(.14, 2.2, .1, .02), 0, .9, 1.84, '#ffffff', 0, 0, .7)('f', caixa(.14, 2.2, .1, .02), 0, .9, 1.84, '#ffffff', 0, 0, -.7);
      } else if (q === 1){ // moinho
        g('f', cil(.75, 1.15, 4.4, 8), 0, 2.2, 0, '#f4ead6')('f', cil(.02, 1, 1.1, 8), 0, 4.95, 0, '#4f86c4')('f', cil(.16, .16, .5, 8), 0, 4.2, 1, '#6b4a36', Math.PI / 2);
        for (let j = 0; j < 4; j++){ const p = caixa(.55, 2.2, .06, .02); p.translate(0, 1.3, 0); g('f', p, 0, 4.2, 1.22, j % 2 ? '#ffffff' : '#ffe2b0', 0, 0, j * Math.PI / 2 + .4); }
      } else if (q === 2) [[0, 0], [1.9, .5], [.8, 1.8]].forEach(([a, b], j) => g('f', cil(.85, .85, 1.3, 16), a, .85, b, j % 2 ? '#e8c255' : '#f2d06a', Math.PI / 2, 0, j)('f', cil(.5, .5, 1.34, 16), a, .85, b, '#c99b3a', Math.PI / 2, 0, j));
      else if (q === 3) for (let j = 0; j < 9; j++){ const a = (j % 3 - 1) * 1.1, b = ((j / 3 | 0) - 1) * 1.1; g('f', cil(.06, .08, 2, 6), a, 1, b, '#5ba843')('f', cil(.55, .55, .1, 14), a, 2.1, b + .1, '#ffc928', 1.2)('f', cil(.25, .25, .14, 10), a, 2.1, b + .14, '#7a4a24', 1.2); }
      else if (q === 4){ for (let j = -2; j <= 2; j++) g('f', caixa(.22, 1.3, .22, .03), j * 1.2, .65, 0, '#f7f0e2'); [.5, 1].forEach(h => g('f', caixa(5.2, .18, .1, .02), 0, h, .12, '#f7f0e2')); }
      else arvore(g, i % 4 ? '#6cba48' : '#86c94f');
      void rnd;
    },
    deserto(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k);
      if (i % 4 === 3){ g('f', pedra(1.2, .7), 0, .5, 0, '#c98d55')('f', pedra(.7, .8), 1.3, .3, .4, '#dba268'); return; }
      if (i % 8 === 6){ [-1.3, 1.3].forEach(a => g('f', cil(.4, .45, 3.4, 12), a, 1.7, 0, '#e8d3a2')('f', caixa(1.2, .3, 1.2, .04), a, .15, 0, '#d9be86')('f', caixa(1.2, .3, 1.2, .04), a, 3.5, 0, '#d9be86')); g('f', caixa(4, .5, 1.1, .04), 0, 3.9, 0, '#e8d3a2'); return; }
      g('f', cil(.42, .46, 3, 10), 0, 1.5, 0, '#4fa05c')('f', bola(.42, 1, 1, 1), 0, 3, 0, '#4fa05c');
      [[1, 1.4 + rnd() * .5], [-1, 1 + rnd() * .6]].forEach(([s, h]) => g('f', cil(.24, .24, .9, 8), s * .6, h, 0, '#5bb068', 0, 0, Math.PI / 2)('f', cil(.24, .24, 1, 8), s * 1, h + .45, 0, '#5bb068')('f', bola(.25, 1, 1, 1, 10), s * 1, h + .95, 0, i % 2 ? '#ff7fa8' : '#5bb068')('f', bola(.25, 1, 1, 1, 10), s * 1, h, 0, '#5bb068'));
    },
    doces(E, x, y, z, k, i){
      if (!(i % 2)){ E.add('f', bola(1.2 * k, 1, 1.1, 1, 16), x, y + .3, z, CORES[(i / 2) % 6]); return; }
      const g = grupo(E, x, y, z, k); g('f', cil(.12, .12, 3.4, 8), 0, 1.7, 0, '#ffffff');
      [[1.35, .5], [1, .56], [.62, .62], [.28, .68]].forEach(([q, e], j) => g('f', cil(q, q, e, 26), 0, 4.2, 0, j % 2 ? '#ffffff' : CORES[i % 6], Math.PI / 2));
    },
    cerejeiras(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k), q = i % 7;
      if (q === 3){ // portal
        [-1.5, 1.5].forEach(a => g('f', cil(.2, .24, 3.8, 10), a, 1.9, 0, '#d93a34')('f', cil(.32, .34, .4, 10), a, .2, 0, '#3a3440')); g('f', caixa(4.6, .32, .5, .06), 0, 3.9, 0, '#d93a34')('f', caixa(4.9, .16, .6, .05), 0, 4.12, 0, '#3a3440')('f', caixa(3.6, .22, .3, .04), 0, 3.1, 0, '#d93a34');
      } else if (q === 5){ // lanterna de pedra
        g('f', cil(.5, .6, .3, 6), 0, .15, 0, '#a9aeb8')('f', cil(.2, .24, 1.2, 8), 0, .8, 0, '#b9bec8')('f', cil(.55, .4, .22, 6), 0, 1.5, 0, '#a9aeb8')('l', cil(.32, .32, .5, 6), 0, 1.85, 0, '#ffd98a')('f', cil(.08, .8, .5, 6), 0, 2.35, 0, '#8d939f');
      } else {
        g('f', cil(.2, .4, 1.8, 8), 0, .9, 0, '#6b4638')('f', cil(.12, .2, 1.6, 7), -.5, 2.2, 0, '#6b4638', 0, 0, .7)('f', cil(.12, .2, 1.6, 7), .5, 2.2, .1, '#6b4638', 0, 0, -.7);
        [[0, 3.3, 0, 1.25], [-1.3, 2.9, .3, 1.05], [1.3, 2.9, -.2, 1.1], [.3, 2.7, 1, .8], [-.3, 3, -1, .85]].forEach((p, j) => g('f', copa(p[3]), p[0], p[1], p[2], (i + j) % 3 ? '#ffb3cf' : '#ffd4e3'));
      }
      void rnd;
    },
    espaco(E, x, y, z, k, i, rnd){
      if (i % 2) E.add('f', facetas(cil(0, .7 * k, 3.4 * k, 6)), x, y + 1.7 * k, z, CORES[i % 6], 0, 0, (rnd() - .5) * .4);
      else E.add('f', new T.TorusGeometry(1.3 * k, .4 * k, 8, 20), x, y + .05, z, '#6a62b8', Math.PI / 2);
    },
    cidade(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k * .9), q = i % 5;
      if (q === 1) arvore(g, '#5fb858');
      else if (q === 3){ g('f', cil(.07, .1, 3.4, 8), 0, 1.7, 0, '#4a5468')('f', caixa(1, .1, .14, .03), .4, 3.4, 0, '#4a5468')('l', bola(.2, 1.4, .6, 1, 10), .85, 3.3, 0, '#fff2c0')('f', caixa(.5, .9, .5, .05), -1, .45, .3, '#e0413c'); }
      else predio(g, 3 + rnd() * 4.5, ['#e07a5c', '#e8c787', '#8fb3d0', '#c9a0a8', '#9fb39a'][(i * 3) % 5], '#d9f0ff', false, rnd);
    },
    mar(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k, rnd() * 6), c = ['#ff6f7d', '#ff9f4a', '#c97bf0', '#ffd04a', '#ff7fc0'][i % 5], q = i % 5;
      if (q === 0){ g('f', cil(.2, .34, 1.4, 8), 0, .7, 0, c); [[.5, 1.5, -.7], [-.5, 1.6, .7], [.1, 1.9, 0]].forEach(([a, h, r]) => g('f', cil(.13, .2, 1.4, 8), a, h, 0, c, r * .3, 0, r)('f', bola(.17, 1, 1, 1, 8), a - Math.sin(r) * .7, h + Math.cos(r) * .7, r * .1, '#ffffff')); }
      else if (q === 1 || q === 3) for (let j = 0; j < 5; j++){ const a = j * 1.3, h = 2 + (j * 7 % 5) * .45; for (let s = 0; s < 4; s++) g('f', bola(.5, .32, h * .3, .12, 8), Math.cos(a) * .7 + (s % 2 ? .12 : -.12), h * (.14 + s * .24), Math.sin(a) * .7, j % 2 ? '#3fae6a' : '#2f9a78', 0, a, s % 2 ? .18 : -.18); }
      else if (q === 2){ for (let j = 0; j < 5; j++){ const p = bola(.5, 1.5, .4, .62, 10); p.translate(.6, 0, 0); g('f', p, 0, .25, 0, c, 0, j / 5 * TAU); } g('f', pedra(.9, .7), 1.9, .3, .8, '#7f93a5'); }
      else { // peixinho sobre a pedra
        g('f', pedra(1.1, .6), 0, .3, 0, '#7f93a5')('f', bola(.8, 1.2, .75, .4), 0, 2.6, 0, c)('f', facetas(cil(.02, .6, .8, 4)), -1.2, 2.6, 0, '#ffffff', 0, 0, -Math.PI / 2)('f', bola(.1, 1, 1, 1, 8), .6, 2.75, .28, '#22304a')('f', bola(.1, 1, 1, 1, 8), .6, 2.75, -.28, '#22304a');
      }
    },
    assombrada(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k), q = i % 4;
      if (q === 0){ g('f', cil(.22, .5, 2.8, 7), 0, 1.4, 0, '#2f2638', 0, 0, .08); [[.6, 2.8, -.9, 1.7], [-.75, 2.6, .9, 1.6], [.2, 3.4, -.2, 1.6], [1.4, 3.3, -.2, .9], [-1.5, 3.1, .3, .9]].forEach(([a, h, r, t]) => g('f', cil(.05, .15, t, 6), a, h, 0, '#2f2638', 0, 0, r)); }
      else if (q === 1) [[0, 0, 1], [1.5, .6, .65], [-1.2, .9, .5]].forEach(([a, b, s]) => {
        for (let j = 0; j < 6; j++) g('f', bola(.55 * s, .75, 1, .75, 10), a + Math.cos(j / 6 * TAU) * .42 * s, .55 * s, b + Math.sin(j / 6 * TAU) * .42 * s, j % 2 ? '#f0812a' : '#e06d1c');
        g('f', cil(.08 * s, .12 * s, .4 * s, 6), a, 1.2 * s, b, '#5b8a3a'); [-.25, .25].forEach(o => g('l', facetas(cil(.01, .17 * s, .24 * s, 3)), a + o * s, .75 * s, b + .82 * s, '#ffe27a')); g('l', caixa(.55 * s, .14 * s, .1, .02), a, .38 * s, b + .82 * s, '#ffe27a');
      });
      else if (q === 2) [[-.9, .1], [.9, -.1]].forEach(([a, r]) => g('f', caixa(1, 1.1, .3, .05), a, .55, 0, '#8b8fa3', 0, 0, r)('f', cil(.5, .5, .3, 18), a - r, 1.1, 0, '#8b8fa3', Math.PI / 2)('f', caixa(.1, .55, .06, .01), a, .95, .17, '#5a5e73')('f', caixa(.4, .1, .06, .01), a, 1.05, .17, '#5a5e73'));
      else { g('f', bola(.75, 1, 1, .8, 14), 0, 2.4, 0, '#f3efff')('f', cil(.74, .6, 1.2, 14), 0, 1.8, 0, '#f3efff'); [-.26, .26].forEach(o => g('f', bola(.13, .8, 1.3, .6, 8), o, 2.5, .58, '#241c38')); g('f', bola(.12, 1, 1.2, .6, 8), 0, 2.1, .66, '#241c38'); }
      void rnd;
    },
    marte(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k), q = i % 6;
      if (q === 0){ g('f', torno([[0, .5], [.55, .5], [.75, 1.5], [.7, 2.7], [.4, 3.7], [0, 4.2]], 16), 0, 0, 0, '#f4f2ee')('f', torno([[.44, 3.6], [.4, 3.72], [0, 4.25]], 16), 0, 0, 0, '#e0413c')('l', bola(.28, 1, 1, .5), 0, 2.7, .6, '#8fe6ff'); [0, 1, 2].forEach(j => { const p = caixa(.12, 1.4, .8, .03); p.translate(0, 0, .85); g('f', p, 0, .75, 0, '#e0413c', 0, j / 3 * TAU); }); }
      else if (q === 2){ g('f', bola(1.5, 1, .85, 1, 18), 0, .1, 0, '#eef2f7')('f', cil(1.6, 1.6, .3, 18), 0, .15, 0, '#9aa6b8')('f', caixa(.8, 1, .5, .05), 0, .5, 1.4, '#9aa6b8')('l', caixa(.5, .5, .1, .02), 0, .6, 1.66, '#8fe6ff'); }
      else if (q === 4){ const t = new T.TorusGeometry(1.7, .4, 8, 20); g('f', t, 0, .05, 0, '#b8532f', Math.PI / 2)('f', cil(1.5, 1.5, .06, 20), 0, .06, 0, '#8c3a24'); }
      else { g('f', pedra(1.1, 1.2 + rnd()), 0, .6, 0, '#b04e30')('f', pedra(.6), 1.2, .3, .5, '#c9643c'); }
    },
    dinos(E, x, y, z, k, i, rnd){
      const q = i % 6;
      if (q === 0){ // pescoçudo
        const g = grupo(E, x, y, z, k, Math.atan2(-x, -z) + 1.2), c = i % 4 ? '#6fae9a' : '#9a8fd0';
        g('f', bola(1, .95, .85, 1.6, 14), 0, 1.7, 0, c); [[-.5, .9], [.5, .9], [-.5, -.9], [.5, -.9]].forEach(([a, b]) => g('f', cil(.26, .3, 1.4, 8), a, .7, b, c));
        for (let j = 0; j < 6; j++) g('f', bola(.42 - j * .03, 1, 1.2, 1, 10), 0, 2.2 + j * .5, 1.4 + j * .17, c); g('f', bola(.4, .8, .7, 1.3), 0, 5.05, 2.55, c);
        for (let j = 0; j < 5; j++) g('f', bola(.5 - j * .09, 1, 1, 1.2, 10), 0, 1.6 - j * .14, -1.6 - j * .5, c); [-.28, .28].forEach(o => g('f', bola(.08, 1, 1, 1, 8), o, 5.2, 2.75, '#22283a'));
      } else if (q === 3){ const g = grupo(E, x, y, z, k); [[0, 0, .9], [1.2, .5, .6], [.4, 1.2, .5]].forEach(([a, b, s], j) => g('f', bola(.7 * s, 1, 1.35, 1, 14), a, .7 * s, b, ['#fff2d0', '#cfe8ff', '#ffd9c0'][j])); g('f', cil(1.6, 1.8, .3, 12), .5, .1, .5, '#a5774a'); }
      else if (q === 5) E.add('f', pedra(1.3 * k, .8), x, y + .5, z, '#8f9a8c');
      else { const g = grupo(E, x, y, z, k, rnd() * 6), alto = q % 2 ? 2.8 : .3; if (q % 2) g('f', cil(.24, .4, 2.8, 8), 0, 1.4, 0, '#8a6644'); for (let j = 0; j < 8; j++){ const m = bola(1, 1.4, .1, .34, 8); m.translate(1.2, 0, 0); m.rotateZ(q % 2 ? -.3 : .45); g('f', m, 0, alto, 0, j % 2 ? '#3f9e4c' : '#5cba55', 0, j / 8 * TAU); } }
    },
    brinquedos(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k), c = CORES[i % 6], c2 = CORES[(i + 2) % 6], q = i % 6;
      if (q === 0){ g('f', cil(.55, .55, 4, 12), 0, 2, 0, c)('f', cil(.14, .5, .9, 12), 0, 4.45, 0, c)('f', cil(.57, .57, .5, 12), 0, .9, 0, '#ffffff')('f', cil(.57, .57, .2, 12), 0, 3.3, 0, '#ffffff'); }
      else if (q === 1) for (let j = 0; j < 8; j++) g('f', new T.SphereGeometry(1.4, 4, 14, j / 8 * TAU, TAU / 8), 0, 1.4, 0, j % 2 ? '#ffffff' : c, .4, 0, .3);
      else if (q === 2) [[0, .8, 0, .3, c], [1.7, .8, .3, -.2, c2], [.8, 2.4, .1, .1, CORES[(i + 4) % 6]]].forEach(([a, h, b, r, t]) => g('f', caixa(1.5, 1.5, 1.5, .12), a, h - .05, b, t, 0, r)('f', caixa(1, 1, 1.54, .05), a, h - .05, b, '#ffffff', 0, r)('f', caixa(.6, .6, 1.58, .05), a, h - .05, b, t, 0, r));
      else if (q === 3) for (let j = 0; j < 5; j++) g('f', new T.TorusGeometry(1.25 - j * .2, .34, 10, 24), 0, .34 + j * .58, 0, CORES[j], Math.PI / 2)(j ? 'f' : 'f', cil(.2, .2, .6, 10), 0, .3 + j * .58, 0, '#f3d9b0');
      else if (q === 4){ // ursinho
        const p = '#c98d55'; g('f', bola(1, 1, 1.05, .85, 14), 0, 1, 0, p)('f', bola(.8, 1, .95, .9, 14), 0, 2.5, 0, p)('f', bola(.35, 1.1, .8, .8), 0, 2.3, .62, '#f3d9b0')('f', bola(.12, 1.2, .8, 1, 8), 0, 2.42, .9, '#3a2a22')('f', bola(.6, 1, 1.1, .5), 0, 1, .52, '#f3d9b0');
        [-1, 1].forEach(s => g('f', bola(.3, 1, 1, .5), s * .6, 3.15, 0, p)('f', bola(.38, .8, 1.3, .8), s * 1, 1.4, .3, p, 0, 0, s * .7)('f', bola(.42, .9, .8, 1.3), s * .6, .35, .8, p)('f', bola(.09, 1, 1, 1, 8), s * .28, 2.65, .68, '#2a2430'));
      } else { g('f', caixa(1.5, 1, 3, .15), 0, 1, 0, c)('f', caixa(1.3, .9, 1.4, .15), 0, 1.8, -.1, '#cfeeff'); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => g('f', cil(.5, .5, .4, 16), a * .8, .5, b, '#3a4166', 0, 0, Math.PI / 2)('f', cil(.24, .24, .44, 12), a * .8, .5, b, '#ffffff', 0, 0, Math.PI / 2)); }
      void rnd;
    },
    natal(E, x, y, z, k, i){
      const g = grupo(E, x, y, z, k), q = i % 5;
      if (q === 0){ casa(g, ['#d9705c', '#e8b98a', '#a8c0d9'][i % 3], '#f4f8ff', '#ffd77a'); g('f', caixa(.5, 1.1, .5, .03), 1, 3.3, -.4, '#8f4a3c'); }
      else if (q === 1 || q === 3){ pinheiro(g, '#2f8a5c', true); for (let j = 0; j < 14; j++){ const h = j / 14, r = 1.55 - h * 1.05, a = j * 2.4; g('l', bola(.13, 1, 1, 1, 8), Math.cos(a) * r, 1.15 + h * 2.5, Math.sin(a) * r, ['#ff5a5a', '#ffd84a', '#5ad1ff', '#7dff8a'][j % 4]); } g('l', pedra(.32), 0, 4.95, 0, '#ffe06a'); }
      else if (q === 2) [[0, 0, 1.3, 0], [1.4, .5, .9, 2], [.2, 1.3, .8, 3]].forEach(([a, b, s, c]) => g('f', caixa(s, s, s, .04), a, s / 2, b, ['#e0413c', '', '#3f9f6a', '#4a8fe0'][c])('f', caixa(s * 1.02, s * 1.02, s * .2, .02), a, s / 2, b, '#ffe08a')('f', caixa(s * .2, s * 1.02, s * 1.02, .02), a, s / 2, b, '#ffe08a')('f', bola(s * .16, 1.5, .8, 1, 8), a - s * .18, s * 1.1, b, '#ffe08a')('f', bola(s * .16, 1.5, .8, 1, 8), a + s * .18, s * 1.1, b, '#ffe08a'));
      else { g('f', bola(.95, 1, .9, 1, 16), 0, .75, 0, '#ffffff')('f', bola(.7, 1, .95, 1, 16), 0, 2, 0, '#ffffff')('f', bola(.5, 1, 1, 1, 16), 0, 3, 0, '#ffffff')('f', cil(.55, .55, .08, 16), 0, 3.4, 0, '#2f3450')('f', cil(.36, .38, .6, 16), 0, 3.7, 0, '#2f3450')('f', cil(.01, .1, .6, 8), 0, 3, .75, '#ff8420', Math.PI / 2)('f', new T.TorusGeometry(.48, .14, 8, 18), 0, 2.6, 0, '#e0413c', Math.PI / 2); [-.17, .17].forEach(o => g('f', bola(.06, 1, 1, 1, 8), o, 3.12, .46, '#22283a')); [2.2, 1.9].forEach(h => g('f', bola(.07, 1, 1, 1, 8), 0, h, .69, '#22283a')); }
    },
    vulcao(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k, rnd() * 6), q = i % 4;
      if (q === 0) vulcao(g, '#6b4a4a');
      else if (q === 1){ const p = cil(1.5 + rnd(), 1.5, .08, 9); g('l', p, 0, .05, 0, '#ff6a1f')('l', cil(.8, .8, .1, 9), .2, .07, .1, '#ffc04a'); for (let j = 0; j < 7; j++) g('f', pedra(.45), Math.cos(j / 7 * TAU) * 1.9, .1, Math.sin(j / 7 * TAU) * 1.9, '#3a2c33'); }
      else if (q === 2) [[0, 0, 3.4], [.9, .3, 2.2], [-.7, .6, 1.7]].forEach(([a, b, h]) => g('f', facetas(cil(.42, .5, h, 6)), a, h / 2, b, '#4a3a44'));
      else g('f', pedra(1.2, .8), 0, .5, 0, '#5a454c')('f', cil(.12, .26, 2.4, 6), 1.4, 1.2, 0, '#2c2228', 0, 0, .15)('f', cil(.05, .12, 1.2, 6), 1.6, 2.3, 0, '#2c2228', 0, 0, -.8);
    },
    nuvens(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k), q = i % 5;
      if (q === 0){ [[-1.4, 3], [0, 3.6], [1.4, 3]].forEach(([a, h], j) => g('f', cil(.6, .65, h, 12), a, h / 2, 0, j === 1 ? '#f2e6ff' : '#ffffff')('f', cil(.02, .8, 1.3, 12), a, h + .65, 0, ['#ff9fc9', '#a78bf0', '#8fc7ff'][j])('f', bola(.12, 1, 1, 1, 8), a, h + 1.35, 0, '#ffd24a')); g('f', caixa(.7, 1.2, .2, .04), 0, .6, .6, '#a78bf0'); }
      else if (q === 2){ g('f', cil(.32, .36, 3, 14), 0, 1.5, 0, '#ffffff')('f', caixa(1.1, .3, 1.1, .05), 0, .15, 0, '#ffe9b8')('f', caixa(1.1, .3, 1.1, .05), 0, 3.1, 0, '#ffe9b8')('l', pedra(.5), 0, 3.8, 0, '#ffe27a'); }
      else [[0, .5, 0, 1.3], [1.3, .3, .3, .95], [-1.3, .3, .1, 1], [.4, 1.2, 0, .9]].forEach((p, j) => g('f', bola(p[3], 1.15, .85, 1, 12), p[0], p[1], p[2], j % 2 ? '#f3ecff' : '#ffffff'));
      void rnd;
    },
    neon(E, x, y, z, k, i, rnd){
      const g = grupo(E, x, y, z, k), N = ['#ff3fa6', '#3fd6ff', '#8dff5a', '#ffd23f', '#b06bff'], c = N[i % 5], q = i % 4;
      if (q === 1){ g('f', cil(.12, .18, 2.6, 8), 0, 1.3, 0, '#3a3a66'); [[0, 2.8, 0], [-.7, 2.5, .5], [.7, 2.5, -.5]].forEach(([a, h, r]) => g('l', new T.TorusGeometry(.55, .09, 6, 18), a, h, 0, c, 0, r)); }
      else if (q === 3){ g('f', caixa(.2, 2.6, .2, .03), -.9, 1.3, 0, '#3a3a66')('f', caixa(.2, 2.6, .2, .03), .9, 1.3, 0, '#3a3a66')('f', caixa(3, 1.6, .24, .05), 0, 3.2, 0, '#1b1b38')('l', caixa(3.1, .12, .3, .03), 0, 4, 0, c)('l', caixa(3.1, .12, .3, .03), 0, 2.4, 0, c)('l', cil(.4, .4, .1, 5), -.7, 3.2, .14, N[(i + 1) % 5], Math.PI / 2)('l', caixa(1.1, .2, .1, .02), .55, 3.45, .14, '#ffffff')('l', caixa(.8, .2, .1, .02), .4, 3, .14, N[(i + 2) % 5]); }
      else { const h = 3.5 + rnd() * 4.5; predio(g, h, '#2a2950', c, true, rnd); [[-1.32, 1.32], [1.32, 1.32]].forEach(([a, b]) => g('l', caixa(.1, h, .1, .02), a, h / 2, b, N[(i + 2) % 5])); }
    }
  };

  /* ===== Horizonte ===== (x, y, z) e tamanho s; o padrão é um morro */
  const morro = (E, x, y, z, s, cor, i, rnd) => E.add('f', bola(1, s * 1.35, s * (.26 + rnd() * .3), s, 24), x, y, z, cor);
  const torres = (E, x, y, z, s, cor, i, rnd, luz) => {
    for (let j = 0; j < 3; j++){
      const g = grupo(E, x + (j - 1) * s * .75, y, z + (j % 2) * s * .5, 1), h = s * (.8 + rnd() * 1.3), w = s * .55;
      g('f', caixa(w, h, w, .1), 0, h / 2, 0, cor);
      for (let a = 2; a < h - 1.5; a += 3) if (!luz || rnd() > .35) g(luz ? 'l' : 'f', caixa(w * .8, .9, .3, .05), 0, a, w / 2, luz ? ['#ff3fa6', '#3fd6ff', '#ffd23f', '#b06bff'][(i + j) % 4] : '#dcecf7');
    }
  };
  const FUNDOS = {
    morros: morro,
    piramides(E, x, y, z, s, cor, i, rnd){ if (i % 4) morro(E, x, y, z, s, cor, i, rnd); else grupo(E, x, y, z, 1)('f', facetas(cil(.02, s * 1.1, s * 1.15, 4)), 0, s * .57, 0, '#e3b564', 0, Math.PI / 4); },
    vulcoes(E, x, y, z, s, cor, i, rnd){ if (i % 4) morro(E, x, y, z, s, cor, i, rnd); else vulcao(grupo(E, x, y, z, s * .6), i % 8 ? '#6b4a4a' : '#7a5a50'); },
    predios: torres,
    prediosNoite(E, x, y, z, s, cor, i, rnd){ torres(E, x, y, z, s, cor, i, rnd, true); },
    cubos(E, x, y, z, s, cor, i, rnd){ const g = grupo(E, x, y, z, 1, i), t = s * (.8 + rnd() * .4); g('f', caixa(t, t, t, t * .08), 0, t / 2, 0, cor)('f', caixa(t * .66, t * .66, t * 1.01, .1), 0, t / 2, 0, '#ffffff'); if (i % 3 === 0) g('f', caixa(t * .8, t * .8, t * .8, t * .07), 0, t * 1.4, 0, ['#8fd98f', '#ffb870', '#c5b0ff'][(i / 3 | 0) % 3], 0, .5); },
    arcoiris(E, x, y, z, s, cor, i, rnd){
      morro(E, x, y, z, s, cor, i, rnd);
      if (i === 5 || i === 16) ['#ff6b7a', '#ffab5a', '#ffe06a', '#8fe08a', '#7ac0ff', '#b59af0'].forEach((c, j) => grupo(E, x, y, z, 1)('f', new T.TorusGeometry(44 - j * 2.2, 1.12, 6, 40, Math.PI), 0, 0, 0, c));
    }
  };

  /* O que flutua no ar: cor, tamanho, velocidade (y) e quanto balança */
  const ARES = {
    neve: { cor: '#ffffff', tam: .42, v: -2.2, b: 1 }, folhas: { cor: '#f0862c', tam: .55, v: -1.8, b: 2.4 }, petalas: { cor: '#ffb3cf', tam: .5, v: -1.3, b: 2.6 },
    bolhas: { cor: '#dffaff', tam: .5, v: 2.4, b: .8 }, vagalumes: { cor: '#e8ff8a', tam: .42, v: .25, b: 2.2 }, brasas: { cor: '#ffa04a', tam: .36, v: 2.8, b: 1.5 }
  };

  Object.assign(B, { MESAS, CENARIOS, ENFEITES, FUNDOS, ARES });
})();
