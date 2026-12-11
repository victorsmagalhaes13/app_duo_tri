/* Horizonte Estelar — galáxia procedural: sistemas, planetas, tecnologias, texturas e modelos 3D.
   Tudo sai de sementes fixas: a mesma galáxia em qualquer aparelho. */
function criaGalaxia(T, toque){
  'use strict';
  const PI = Math.PI, TAU = PI * 2, lim = (v, a, b) => v < a ? a : v > b ? b : v;
  function semente(s){ return function(){ s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- ruído ---------- */
  function hash(i, j, k, s){ let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  const sv = t => t * t * (3 - 2 * t);
  function ruido3(x, y, z, s){
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sv(x - i), v = sv(y - j), w = sv(z - k);
    const a = hash(i, j, k, s), b = hash(i + 1, j, k, s), c = hash(i, j + 1, k, s), d = hash(i + 1, j + 1, k, s);
    const e = hash(i, j, k + 1, s), f = hash(i + 1, j, k + 1, s), g = hash(i, j + 1, k + 1, s), h = hash(i + 1, j + 1, k + 1, s);
    const x1 = a + (b - a) * u, x2 = c + (d - c) * u, x3 = e + (f - e) * u, x4 = g + (h - g) * u;
    const y1 = x1 + (x2 - x1) * v, y2 = x3 + (x4 - x3) * v; return y1 + (y2 - y1) * w;
  }
  function fbm(x, y, z, s, oit = 5){ let t = 0, a = .5, f = 1, n = 0; for (let o = 0; o < oit; o++){ t += ruido3(x * f, y * f, z * f, s + o * 31) * a; n += a; a *= .5; f *= 2.03; } return t / n; }

  /* ---------- malha com cor por vértice ---------- */
  const matCor = new T.MeshStandardMaterial({vertexColors: true, roughness: .5, metalness: .3, flatShading: true});
  const matFosco = new T.MeshStandardMaterial({vertexColors: true, roughness: .9, metalness: 0, flatShading: true});
  const matCriatura = new T.MeshStandardMaterial({vertexColors: true, roughness: .72, metalness: 0}); // sombreado liso: corpo orgânico
  const matLuz = new T.MeshBasicMaterial({vertexColors: true}); // luzes, olhos que brilham, janelas
  const MATS_FIXOS = [matCor, matFosco, matCriatura, matLuz];
  class Malha {
    constructor(){ this.p = []; this.c = []; this.n = []; }
    /* cor pode ser uma função (x, y, z) => THREE.Color, chamada por vértice já posicionado */
    poe(g, x, y, z, cor, o = {}){
      const m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'));
      m.compose(new T.Vector3(x, y, z), q, new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
      const n = g.index ? g.toNonIndexed() : g; n.applyMatrix4(m);
      const a = n.attributes.position.array, na = n.attributes.normal ? n.attributes.normal.array : null, fn = typeof cor === 'function', col = fn ? null : new T.Color(cor);
      for (let i = 0; i < a.length; i++) this.p.push(a[i]);
      for (let i = 0; i < a.length; i++) this.n.push(na ? na[i] : i % 3 === 1 ? 1 : 0);
      for (let i = 0; i < a.length / 3; i++){ const k = fn ? cor(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]) : col; this.c.push(k.r, k.g, k.b); }
      g.dispose(); if (n !== g) n.dispose(); return this;
    }
    caixa(x, y, z, w, h, d, cor, o){ return this.poe(new T.BoxGeometry(w, h, d), x, y, z, cor, o); }
    cil(x, y, z, r1, r2, h, cor, seg, o){ return this.poe(new T.CylinderGeometry(r1, r2, h, seg || 8), x, y, z, cor, o); }
    cone(x, y, z, r, h, cor, seg, o){ return this.poe(new T.ConeGeometry(r, h, seg || 8), x, y, z, cor, o); }
    bola(x, y, z, r, cor, o = {}){ return this.poe(new T.IcosahedronGeometry(r, o.det == null ? 1 : o.det), x, y, z, cor, o); }
    esf(x, y, z, r, cor, o = {}){ return this.poe(new T.SphereGeometry(r, o.seg || 14, o.aneis || 10), x, y, z, cor, o); } // esfera lisa
    anel(x, y, z, r, t, cor, o){ return this.poe(new T.TorusGeometry(r, t, 6, 24), x, y, z, cor, o); }
    tri(a, b, c, cor){
      const k = new T.Color(cor), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
      this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++){ this.c.push(k.r, k.g, k.b); this.n.push(nx, ny, nz); } return this;
    }
    asa(pts, esp, cor){ // placa espessa a partir de um polígono no plano XZ (y = 0)
      const n = pts.length, cima = pts.map(p => [p[0], esp / 2 + (p[2] || 0), p[1]]), baixo = pts.map(p => [p[0], -esp / 2 + (p[2] || 0), p[1]]);
      for (let i = 1; i < n - 1; i++){ this.tri(cima[0], cima[i + 1], cima[i], cor); this.tri(baixo[0], baixo[i], baixo[i + 1], cor); this.tri(cima[0], cima[i], cima[i + 1], cor); this.tri(baixo[0], baixo[i + 1], baixo[i], cor); }
      for (let i = 0; i < n; i++){ const j = (i + 1) % n; this.tri(cima[i], baixo[i], baixo[j], cor).tri(cima[i], baixo[j], cima[j], cor).tri(cima[i], baixo[j], baixo[i], cor).tri(cima[i], cima[j], baixo[j], cor); }
      return this;
    }
    geo(){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g; }
    mesh(mat){ return new T.Mesh(this.geo(), mat || matCor); }
  }

  /* ---------- tipos de planeta ---------- */
  const TIPOS = {
    rochoso:   {nome: 'Rochoso', cores: ['#3e342e', '#5e5046', '#7e6e5e', '#a89880', '#d0c4b0'], ceu: ['#b8a890', '#4a3a30'], atm: '#d8c8b0', fauna: .35, recurso: 'minerio', flora: '#6a7a4a'},
    oceanico:  {nome: 'Oceânico', cores: ['#0e3a78', '#1a5aa8', '#e8d8a0', '#3a8a4a', '#2a6a38', '#e8f0f0'], agua: .52, ceu: ['#9ad0ff', '#2a5a9a'], atm: '#8ac8ff', fauna: .95, recurso: 'cristal', flora: '#2a8a3a'},
    gelado:    {nome: 'Gelado', cores: ['#6a88a8', '#90b0cc', '#c0d8ec', '#e8f4ff', '#ffffff'], ceu: ['#d0e6fa', '#6a8aaa'], atm: '#d8ecff', risco: 'frio', fauna: .3, recurso: 'cristal', flora: '#8ab8c8'},
    vulcanico: {nome: 'Vulcânico', cores: ['#140e10', '#2a1c1a', '#4a2a1e', '#6a3a22', '#2a2224'], lava: .34, ceu: ['#6a2a18', '#1a0a08'], atm: '#ff8a4a', risco: 'calor', fauna: .15, recurso: 'plasma', flora: '#3a2a2a'},
    desertico: {nome: 'Desértico', cores: ['#7a4a22', '#a86a38', '#c88a4a', '#e0ac6a', '#f4d29a'], ceu: ['#f4d0a0', '#c07a4a'], atm: '#f8c890', risco: 'calor', fauna: .45, recurso: 'minerio', flora: '#8a8a3a'},
    selvagem:  {nome: 'Selvagem', cores: ['#0e2a14', '#1a4a1e', '#2a6a28', '#4a9a3a', '#8ac84a'], agua: .3, ceu: ['#c0f0b0', '#3a7a5a'], atm: '#a8ffb0', risco: 'toxico', fauna: 1, recurso: 'plasma', flora: '#2a7a2a'},
    cristalino:{nome: 'Cristalino', cores: ['#1e1238', '#3a2468', '#5a3a98', '#8a6ac8', '#d0b0ff'], ceu: ['#b098e8', '#2a1a4a'], atm: '#d0a8ff', fauna: .25, recurso: 'cristal', flora: '#a07ae8'},
    gasoso:    {nome: 'Gigante gasoso', gas: true, atm: '#ffd8a8', recurso: 'plasma'},
  };
  const LISTA_TIPOS = ['rochoso', 'rochoso', 'oceanico', 'gelado', 'vulcanico', 'desertico', 'selvagem', 'cristalino', 'gasoso', 'gasoso'];
  const ESTRELAS = [
    {nome: 'anã amarela', cor: '#ffe8a8', r: 150}, {nome: 'anã vermelha', cor: '#ff8a5a', r: 115}, {nome: 'gigante azul', cor: '#a8cfff', r: 200},
    {nome: 'anã branca', cor: '#f4f8ff', r: 110}, {nome: 'estrela laranja', cor: '#ffb868', r: 135},
  ];

  /* ---------- tecnologias ---------- */
  const TECH = [
    {id: 'jetpack', nome: 'Mochila a jato', desc: 'Segure o pulo para voar a pé', nivel: 0},
    {id: 'scanner', nome: 'Scanner profundo', desc: 'Escaneia de muito mais longe e revela ruínas', nivel: 0},
    {id: 'coletor', nome: 'Coletor de partículas', desc: 'Extração em dobro', nivel: 1},
    {id: 'termico', nome: 'Traje térmico', desc: 'Protege do calor em mundos vulcânicos e desérticos', nivel: 1},
    {id: 'crio', nome: 'Traje criogênico', desc: 'Protege do frio em mundos gelados', nivel: 1},
    {id: 'filtro', nome: 'Filtro de toxinas', desc: 'Respira o ar de mundos selvagens', nivel: 1},
    {id: 'misseis', nome: 'Mísseis teleguiados', desc: 'A nave trava a mira e dispara mísseis', nivel: 1},
    {id: 'falcao', nome: 'Projeto Falcão', desc: 'Novo chassi no hangar: mais rápido e com lasers duplos', nivel: 1},
    {id: 'rifle', nome: 'Rifle de plasma', desc: 'Tiros a pé mais fortes e rápidos', nivel: 2},
    {id: 'ion', nome: 'Canhão de íons', desc: 'Lasers da nave 60% mais fortes', nivel: 2},
    {id: 'defletor', nome: 'Escudo defletor', desc: 'Escudo 60% maior e recarga rápida', nivel: 2},
    {id: 'martelo', nome: 'Projeto Martelo', desc: 'Novo chassi no hangar: blindado e com mais carga', nivel: 2},
    {id: 'dobra', nome: 'Dobra quântica', desc: 'Dobra estelar mais veloz gastando metade do combustível', nivel: 2},
    {id: 'liga', nome: 'Liga dos Antigos', desc: 'Casco 50% mais resistente', nivel: 3},
  ];

  /* ---------- nomes ---------- */
  const SIL = ['ka', 've', 'lor', 'ix', 'ze', 'tau', 'mi', 'ra', 'or', 'syl', 'que', 'dra', 'no', 'pe', 'ul', 'tha', 'ar', 'ce', 'vo', 'ry', 'an', 'el', 'zu', 'bel', 'cor', 'den', 'fa', 'gal', 'hel', 'ju'];
  const FIM = ['n', 'x', 'ra', 'ion', 'us', 'is', 'ar', 'eth', 'a', 'on', 'ia', 'ys'];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function nomeAstro(r){ let s = SIL[Math.floor(r() * SIL.length)]; if (r() < .7) s += SIL[Math.floor(r() * SIL.length)]; return cap(s + FIM[Math.floor(r() * FIM.length)]); }
  const PREF = ['Nova', 'Terra', 'Porto', 'Vale', 'Mar', 'Monte', 'Jardim', 'Pedra', 'Farol', 'Aurora', 'Vila', 'Cais', 'Refúgio', 'Ilha', 'Horto'];
  const SUF = ['Esperança', 'Azul', 'Distante', 'do Sul', 'Brava', 'Serena', 'Dourada', 'Perdida', 'das Brumas', 'do Norte', 'Velha', 'Prometida', 'de Cristal', 'do Vento', 'Escarlate', 'Bonita', 'Silenciosa', 'das Luas'];
  function sugereNome(){ const r = Math.random; if (r() < .45) return PREF[Math.floor(r() * PREF.length)] + ' ' + SUF[Math.floor(r() * SUF.length)]; const n = nomeAstro(r); return r() < .3 ? n + ' ' + ['Prime', 'Maior', 'Menor', 'Alfa', 'Beta', 'Sete'][Math.floor(r() * 6)] : n; }
  const ESP_A = ['Saltador', 'Rastejante', 'Pastador', 'Caçador', 'Planador', 'Bufador', 'Roedor', 'Espinhudo', 'Andarilho', 'Rugidor', 'Cavador', 'Pernalonga'];
  const ESP_B = ['de crista', 'das pedras', 'listrado', 'de seis olhos', 'peludo', 'azulado', 'de chifre', 'das dunas', 'luminoso', 'manchado', 'de cauda longa', 'cascudo'];

  /* ---------- a galáxia ---------- */
  /* NS fixo: a galáxia precisa ser idêntica em todo aparelho para o save sincronizar */
  const RG = 24000, NS = 44, rg = semente(20261211);
  const SIS = [];
  function poeSis(x, y, z, o = {}){
    const s = {i: SIS.length, x, y, z, nome: o.nome || nomeAstro(rg), est: o.est || ESTRELAS[Math.floor(rg() * ESTRELAS.length)], planetas: [], raio: 0};
    SIS.push(s); return s;
  }
  poeSis(0, 0, RG * .82, {nome: 'Sol de Partida', est: ESTRELAS[0]});
  let tent = 0;
  while (SIS.length < NS - 1 && tent++ < 6000){
    const a = rg() * TAU, r = 4200 + Math.sqrt(rg()) * (RG - 4200), x = Math.cos(a) * r, z = Math.sin(a) * r, y = (rg() - .5) * 900;
    if (SIS.some(s => Math.hypot(s.x - x, s.z - z) < 3000)) continue;
    poeSis(x, y, z);
  }
  const NUCLEO = poeSis(0, 0, 0, {nome: 'Núcleo', est: {nome: 'buraco branco', cor: '#e8f0ff', r: 260}});
  NUCLEO.nucleo = true;
  const casa = SIS[0];
  for (const s of SIS){
    const dc = Math.hypot(s.x, s.z), dh = Math.hypot(s.x - casa.x, s.z - casa.z);
    s.perigo = s === casa ? 0 : s.nucleo ? 3 : lim(Math.floor((1 - dc / RG) * 3.2 + dh / 26000), 0, 3);
    if (s !== casa && dh < 7000) s.perigo = Math.min(s.perigo, 1);
  }
  for (const s of SIS){
    if (s.nucleo) continue;
    const r = semente(s.i * 7919 + 13), n = s === casa ? 4 : 2 + Math.floor(r() * 4);
    for (let j = 0; j < n; j++){
      let tipo = LISTA_TIPOS[Math.floor(r() * LISTA_TIPOS.length)];
      if (s === casa) tipo = ['rochoso', 'oceanico', 'gasoso', 'desertico'][j];
      const d = 760 + j * 470 + r() * 160, a = r() * TAU, gas = tipo === 'gasoso';
      const p = {id: 's' + s.i + 'p' + j, s: s.i, j, tipo, T: TIPOS[tipo], semente: s.i * 100 + j * 7 + 1,
        x: s.x + Math.cos(a) * d, y: s.y + (r() - .5) * 140, z: s.z + Math.sin(a) * d,
        r: gas ? 130 + r() * 70 : 42 + r() * 46, aneis: gas ? r() < .55 : r() < .1, inc: (r() - .5) * .8, giro: .01 + r() * .03,
        nomePadrao: s.nome + ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][j], pousa: !gas, fauna: gas ? 0 : TIPOS[tipo].fauna * (.6 + r() * .6),
        hostil: lim(s.perigo * .3 + r() * .3, 0, 1), tech: null, sentinelas: s.perigo >= 2 || r() < .2};
      if (gas){ const h = r(); p.faixas = [`hsl(${(h * 360) | 0},45%,62%)`, `hsl(${(h * 360 + 20) | 0},40%,42%)`, `hsl(${(h * 360 - 25) | 0},50%,74%)`, `hsl(${(h * 360 + 40) | 0},35%,30%)`]; }
      s.planetas.push(p); s.raio = Math.max(s.raio, d + p.r);
    }
    s.estacao = s === casa || (s.perigo <= 2 && r() < .3);
    if (s.estacao){ const a = r() * TAU; s.est_pos = {x: s.x + Math.cos(a) * 520, y: s.y + 40, z: s.z + Math.sin(a) * 520}; }
    s.piratas = s !== casa && (s.perigo >= 1 || r() < .35);
  }
  NUCLEO.raio = 1800;
  const PLANETAS = SIS.flatMap(s => s.planetas);
  const planeta = id => PLANETAS.find(p => p.id === id);
  /* tecnologias em ruínas: nível 0 perto de casa, nível 3 perto do núcleo */
  {
    const r = semente(777);
    const pousaveis = PLANETAS.filter(p => p.pousa);
    casa.planetas[1].tech = 'jetpack';
    for (const t of TECH){
      if (t.id === 'jetpack') continue;
      const ok = pousaveis.filter(p => !p.tech && SIS[p.s].perigo === t.nivel && SIS[p.s] !== casa);
      const lista = ok.length ? ok : pousaveis.filter(p => !p.tech && SIS[p.s] !== casa);
      if (t.nivel === 0){ const viz = lista.slice().sort((a, b) => Math.hypot(SIS[a.s].x - casa.x, SIS[a.s].z - casa.z) - Math.hypot(SIS[b.s].x - casa.x, SIS[b.s].z - casa.z)); viz[Math.floor(r() * Math.min(3, viz.length))].tech = t.id; continue; }
      lista[Math.floor(r() * lista.length)].tech = t.id;
    }
    // ruínas sem tecnologia nova guardam dados antigos (créditos)
    for (const p of pousaveis) if (!p.tech && r() < .18) p.tech = 'dados';
  }

  /* ---------- texturas ---------- */
  const texCache = new Map();
  function corHex(h){ const c = new T.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; }
  function mistura(a, b, k){ return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function rampa(cores, v){ const n = cores.length - 1, x = lim(v, 0, .9999) * n, i = Math.floor(x); return mistura(cores[i], cores[i + 1], x - i); }
  function planetaTex(p){
    if (texCache.has(p.id)) return texCache.get(p.id);
    const W = toque ? 256 : 512, H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data, s = p.semente;
    if (p.tipo === 'gasoso'){
      const fx = p.faixas.map(corHex);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
        const lo = x / W * TAU, la = (y / H - .5) * PI, cx = Math.cos(la) * Math.cos(lo), cy = Math.sin(la), cz = Math.cos(la) * Math.sin(lo);
        const t = fbm(cx * 2.2, cy * 2.2, cz * 2.2, s, 4), v = cy * 3.2 + t * 1.6, k = (Math.sin(v * 5) * .5 + .5);
        const col = rampa(fx, (k * .7 + fbm(cx * 6, cy * 14, cz * 6, s + 9, 3) * .3)), i = (y * W + x) * 4;
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    } else {
      const tp = p.T, cs = tp.cores.map(corHex), agua = tp.agua, lava = tp.lava;
      const fundo = agua ? corHex(tp.cores[0]) : null, raso = agua ? corHex(tp.cores[1]) : null, brasa = corHex('#ff6a1a'), brasa2 = corHex('#ffd24a');
      const terra = agua ? cs.slice(2) : cs;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
        const lo = x / W * TAU, la = (y / H - .5) * PI, cx = Math.cos(la) * Math.cos(lo), cy = Math.sin(la), cz = Math.cos(la) * Math.sin(lo);
        let h = fbm(cx * 1.8 + 5, cy * 1.8, cz * 1.8, s, 5); let col;
        if (agua && h < agua){ col = mistura(fundo, raso, lim((h - agua + .12) / .12, 0, 1)); }
        else {
          const hh = agua ? (h - agua) / (1 - agua) : h; col = rampa(terra, lim(hh * 1.25, 0, 1));
          if (lava){ const l = fbm(cx * 4, cy * 4, cz * 4, s + 5, 3); if (l > .58) col = mistura(brasa, brasa2, lim((l - .58) * 6, 0, 1)); }
          if (p.tipo === 'cristalino' && fbm(cx * 9, cy * 9, cz * 9, s + 3, 2) > .66) col = mistura(col, [240, 220, 255], .6);
        }
        if (Math.abs(cy) > .86 && p.tipo !== 'vulcanico') col = mistura(col, [245, 250, 255], lim((Math.abs(cy) - .86) * 9, 0, 1));
        // relevo: realça vales e cristas com um segundo ruído fino
        if (!(agua && h < agua)){ const rv = fbm(cx * 7, cy * 7, cz * 7, s + 41, 3) - .5; col = [col[0] * (1 + rv * .5), col[1] * (1 + rv * .5), col[2] * (1 + rv * .5)]; }
        const i = (y * W + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    const t = new T.CanvasTexture(c); t.anisotropy = 4; texCache.set(p.id, t); return t;
  }
  /* camada de nuvens separada (gira mais rápido que a superfície) */
  const NUVENS = {oceanico: .5, selvagem: .52, gelado: .56, rochoso: .64, desertico: .7, cristalino: .66};
  function nuvensTex(p){
    const lim0 = NUVENS[p.tipo]; if (lim0 == null) return null;
    const k = p.id + ':n'; if (texCache.has(k)) return texCache.get(k);
    const W = toque ? 192 : 320, H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data, s = p.semente + 77, tinta = p.tipo === 'desertico' ? [240, 214, 170] : p.tipo === 'cristalino' ? [236, 220, 255] : [255, 255, 255];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
      const lo = x / W * TAU, la = (y / H - .5) * PI, cx = Math.cos(la) * Math.cos(lo), cy = Math.sin(la), cz = Math.cos(la) * Math.sin(lo);
      const w = fbm(cx * 1.5, cy * 1.5, cz * 1.5, s + 5, 2) * 1.4; // redemoinhos
      const v = fbm(cx * 3 + w, cy * 5, cz * 3 - w, s, 5), a = lim((v - lim0) * 4.2, 0, .92), i = (y * W + x) * 4;
      d[i] = tinta[0]; d[i + 1] = tinta[1]; d[i + 2] = tinta[2]; d[i + 3] = a * 255;
    }
    g.putImageData(img, 0, 0); const t = new T.CanvasTexture(c); texCache.set(k, t); return t;
  }
  /* miniatura 2D para o catálogo e a tela de nome */
  function miniatura(p, tam = 64){
    const c = document.createElement('canvas'); c.width = c.height = tam; const g = c.getContext('2d'), src = planetaTex(p).image, nv = nuvensTex(p);
    g.save(); g.beginPath(); g.arc(tam / 2, tam / 2, tam / 2 - 2, 0, TAU); g.clip(); g.drawImage(src, 0, 0, src.width / 2, src.height, 0, 0, tam, tam);
    if (nv) g.drawImage(nv.image, 0, 0, nv.image.width / 2, nv.image.height, 0, 0, tam, tam);
    const gr = g.createRadialGradient(tam * .35, tam * .35, tam * .05, tam / 2, tam / 2, tam / 2); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.65)');
    g.fillStyle = gr; g.fillRect(0, 0, tam, tam); g.restore(); return c;
  }
  function brilhoTex(cor){
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(.12, cor); gr.addColorStop(.4, cor + '55'); gr.addColorStop(1, cor + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
  }
  /* brilhos reaproveitados (motores, luzes): ficam no cache e nunca são liberados */
  const brilhoCache = new Map();
  function brilhoFixo(cor){ if (!brilhoCache.has(cor)){ const t = brilhoTex(cor); t.fixa = true; brilhoCache.set(cor, t); } return brilhoCache.get(cor); }
  /* raios de luz da estrela */
  function raiosTex(cor){
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = semente(cor.length * 977 + cor.charCodeAt(1));
    g.translate(128, 128); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++){
      const a = i < 4 ? i * PI / 2 + PI / 4 : r() * TAU, L = i < 4 ? 128 : 50 + r() * 70, w = i < 4 ? 2.2 : .8 + r() * 1.6;
      const gr = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.25, cor + '88'); gr.addColorStop(1, cor + '00');
      g.strokeStyle = gr; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke();
    }
    return new T.CanvasTexture(c);
  }
  /* superfície da estrela: granulação e manchas */
  function estrelaTex(cor, s){
    const W = 256, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data, base = corHex(cor), quente = mistura(base, [255, 255, 255], .6), fria = mistura(base, [120, 30, 0], .45);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
      const lo = x / W * TAU, la = (y / H - .5) * PI, cx = Math.cos(la) * Math.cos(lo), cy = Math.sin(la), cz = Math.cos(la) * Math.sin(lo);
      const v = fbm(cx * 5, cy * 5, cz * 5, s, 4), m = fbm(cx * 1.6, cy * 1.6, cz * 1.6, s + 3, 3);
      let col = v > .5 ? mistura(base, quente, (v - .5) * 2.4) : mistura(fria, base, v * 2);
      if (m > .64) col = mistura(col, fria, lim((m - .64) * 5, 0, .7));
      const i = (y * W + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return new T.CanvasTexture(c);
  }
  /* fundo do céu: faixa da Via Láctea, poeira escura e nebulosas, numa esfera em volta da câmera */
  function ceuTex(){
    const W = toque ? 384 : 640, H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data, s = 9091;
    const N1 = [70, 30, 120], N2 = [20, 80, 120], N3 = [130, 30, 80], N4 = [140, 80, 40];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
      const lo = x / W * TAU, la = (y / H - .5) * PI, cx = Math.cos(la) * Math.cos(lo), cy = Math.sin(la), cz = Math.cos(la) * Math.sin(lo);
      const w = fbm(cx * 2, cy * 2, cz * 2, s + 1, 2) - .5;
      const fx = Math.exp(-Math.pow((cy + w * .12) / .2, 2)), nucleo = Math.pow(Math.max(0, -cz * .5 + .5), 3); // faixa mais forte num lado (rumo ao Núcleo)
      const po = fbm(cx * 4.5, cy * 9, cz * 4.5, s + 2, 3), lanes = lim((fbm(cx * 6 + w, cy * 14, cz * 6, s + 3, 3) - .5) * 4, 0, 1);
      let r0 = 3, g0 = 4, b0 = 12;
      const luz = fx * (.35 + po * 1.1) * (1 - lanes * .75) * (.55 + nucleo * 1.1);
      r0 += luz * 92; g0 += luz * 84; b0 += luz * 104;
      const n1 = Math.max(0, fbm(cx * 1.4, cy * 1.4, cz * 1.4, s + 4, 3) - .54) * 4.2, n2 = Math.max(0, fbm(cx * 1.7, cy * 1.7, cz * 1.7, s + 5, 3) - .55) * 4.2;
      const n3 = Math.max(0, fbm(cx * 2.2, cy * 2.2, cz * 2.2, s + 6, 3) - .58) * 4.4, fio = fbm(cx * 8, cy * 8, cz * 8, s + 7, 2);
      const nb = (.55 + fio * .9) * .72;
      r0 += (N1[0] * n1 + N2[0] * n2 + (cy > 0 ? N3[0] : N4[0]) * n3) * nb; g0 += (N1[1] * n1 + N2[1] * n2 + (cy > 0 ? N3[1] : N4[1]) * n3) * nb; b0 += (N1[2] * n1 + N2[2] * n2 + (cy > 0 ? N3[2] : N4[2]) * n3) * nb;
      const i = (y * W + x) * 4; d[i] = r0; d[i + 1] = g0; d[i + 2] = b0; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return new T.CanvasTexture(c);
  }
  /* atmosfera com brilho de borda (fresnel), mais forte no lado iluminado */
  const atmVert = `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vN; varying vec3 vW;
void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
#include <logdepthbuf_vertex>
}`;
  const atmFrag = (fora) => `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 cor; uniform vec3 sol; uniform float forca;
varying vec3 vN; varying vec3 vW;
void main(){
#include <logdepthbuf_fragment>
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN), ls = normalize(sol - vW);
  float d = dot(n, v), luz = smoothstep(-.35, .55, dot(n, ls));
  ${fora ? 'float a = pow(clamp(-d / .42, 0., 1.), 2.2) * (1. - smoothstep(-.04, 0., d));' : 'float a = pow(1. - max(d, 0.), 3.2);'}
  gl_FragColor = vec4(cor * a * luz * forca, 1.0);
}`;
  function atmMaterial(cor, sol, forca, fora){
    return new T.ShaderMaterial({uniforms: {cor: {value: new T.Color(cor)}, sol: {value: sol.clone()}, forca: {value: forca}}, vertexShader: atmVert, fragmentShader: atmFrag(fora),
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: fora ? T.BackSide : T.FrontSide});
  }
  const pontoTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
  function aneisTex(p){
    const c = document.createElement('canvas'); c.width = 256; c.height = 8; const g = c.getContext('2d'), r = semente(p.semente + 5);
    for (let x = 0; x < 256; x++){ const a = r() < .2 ? 0 : .25 + r() * .55; g.fillStyle = `rgba(${200 + r() * 55 | 0},${180 + r() * 60 | 0},${150 + r() * 70 | 0},${a * Math.sin(x / 256 * PI)})`; g.fillRect(x, 0, 1, 8); }
    return new T.CanvasTexture(c);
  }

  /* ---------- planeta em 3D ---------- */
  const esferaG = new T.SphereGeometry(1, toque ? 36 : 56, toque ? 24 : 36), atmG = new T.SphereGeometry(1, 32, 20);
  function planetaModelo(p, sol){
    sol = sol || new T.Vector3(SIS[p.s].x, SIS[p.s].y, SIS[p.s].z);
    const tx = planetaTex(p), agua = p.T.agua;
    const g = new T.Group(), m = new T.Mesh(esferaG, new T.MeshStandardMaterial({map: tx, bumpMap: tx, bumpScale: p.T.gas ? .15 : agua ? .9 : 1.3, roughness: agua ? .62 : .9, metalness: 0}));
    m.scale.setScalar(p.r); m.rotation.z = p.inc; g.add(m); g.userData.corpo = m;
    const fr = p.tipo === 'rochoso' ? .45 : p.T.gas ? .8 : 1;
    const atm = new T.Mesh(atmG, atmMaterial(p.T.atm, sol, 1.25 * fr, true)); atm.scale.setScalar(p.r * 1.12); g.add(atm);
    const bor = new T.Mesh(esferaG, atmMaterial(p.T.atm, sol, .9 * fr, false)); bor.scale.setScalar(p.r * 1.006); g.add(bor);
    const nt = nuvensTex(p);
    if (nt){ const nv = new T.Mesh(esferaG, new T.MeshStandardMaterial({map: nt, transparent: true, depthWrite: false, roughness: 1, metalness: 0})); nv.scale.setScalar(p.r * 1.012); nv.rotation.z = p.inc; g.add(nv); g.userData.nuvens = nv; }
    if (p.aneis){
      const rg = new T.RingGeometry(p.r * 1.35, p.r * 2.2, 64, 1), uv = rg.attributes.uv, pos = rg.attributes.position, v = new T.Vector3();
      for (let i = 0; i < uv.count; i++){ v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - p.r * 1.35) / (p.r * .85), .5); }
      const an = new T.Mesh(rg, new T.MeshBasicMaterial({map: aneisTex(p), transparent: true, side: T.DoubleSide, depthWrite: false}));
      an.rotation.x = PI / 2 + p.inc * .6; an.rotation.y = p.inc * .4; g.add(an);
    }
    if (p.tech && p.tech !== 'dados'){
      const sinal = new T.Mesh(new T.OctahedronGeometry(Math.max(6, p.r * .12), 0), new T.MeshBasicMaterial({color: '#7affd8'}));
      sinal.position.set(0, p.r * 1.15, 0); sinal.visible = false; g.add(sinal); g.userData.sinal = sinal;
    }
    g.position.set(p.x, p.y, p.z); return g;
  }
  /* texturas de superfície ficam no cache; anéis e geometrias próprias são liberados */
  function liberaPlaneta(g){ g.traverse(o => { if (o.geometry && o.geometry !== esferaG && o.geometry !== atmG) o.geometry.dispose(); if (o.material){ if (o.material.map && o.geometry && o.geometry.type === 'RingGeometry') o.material.map.dispose(); o.material.dispose(); } }); }

  /* ---------- naves ---------- */
  const CHASSIS = {
    agulha: {nome: 'Agulha', desc: 'Leve e ágil', vel: 1, casco: 1, man: 1.15, carga: 0, canos: 2},
    falcao: {nome: 'Falcão', desc: 'Rápido, lasers duplos', vel: 1.18, casco: .95, man: 1.05, carga: 10, canos: 4, tech: 'falcao'},
    martelo:{nome: 'Martelo', desc: 'Blindado, porão enorme', vel: .9, casco: 1.55, man: .85, carga: 50, canos: 2, tech: 'martelo'},
  };
  const ASAS = {delta: 'Delta', retas: 'Retas', curvas: 'Em flecha', aneis: 'Anel'};
  /* escala das naves no espaço (o modelo é desenhado em unidades pequenas e ampliado) */
  const ESC_NAVE = 2.6, ESC_INIMIGO = 2.6, ESC_SENTINELA = 1.6, ESC_ESTACAO = 2.2;
  function brilho(g, x, y, z, cor, tam, op = 1){
    const sp = new T.Sprite(new T.SpriteMaterial({map: brilhoFixo(cor), transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending}));
    sp.position.set(x, y, z); sp.scale.setScalar(tam); sp.userData.b = tam; g.add(sp); return sp;
  }
  function naveModelo(cfg, escala = 1){
    const c1 = cfg.cor1, c2 = cfg.cor2, esc = '#22262e', met = '#7a808c', vid = '#8fe8ff', m = new Malha(), lz = new Malha(), canos = [], motores = [];
    const ch = cfg.chassi;
    if (ch === 'agulha'){
      m.cil(0, 0, 0, .55, .75, 5.2, c1, 12, {rx: PI / 2}).cone(0, 0, 3.6, .55, 2, c1, 12, {rx: PI / 2}).cil(0, 0, -3, .78, .6, .8, esc, 12, {rx: PI / 2});
      m.cil(0, 0, 1.9, .6, .64, .35, c2, 12, {rx: PI / 2}).cil(0, 0, -1.9, .74, .76, .3, c2, 12, {rx: PI / 2});
      m.bola(0, .5, 1.4, .5, vid, {sz: 2.2, sy: .8, det: 1}).caixa(0, .62, 1.4, .08, .12, 2, met); // capota com nervura
      m.asa([[0, -.2, .55], [0, -3.2, .55], [0, -3.4, 1.9]], .16, c2); // quilha (polígono em XZ com altura)
      for (const s of [-1, 1]){ m.caixa(s * .72, -.15, .2, .3, .42, 1.8, esc).caixa(s * .72, -.15, 1.12, .32, .44, .05, met); m.asa([[s * .4, 3.1], [s * 1.2, 2.3], [s * .5, 2.1]], .08, c2); }
      motores.push([0, 0, -3.5, .55]);
      lz.esf(0, 0, 4.62, .08, '#ffffff', {seg: 6, aneis: 4});
    } else if (ch === 'falcao'){
      m.caixa(0, 0, 0, 2.2, .7, 4.6, c1).cone(0, 0, 3.4, .9, 2.2, c1, 4, {rx: PI / 2, ry: PI / 4, sx: 1.2, sz: .5}).caixa(0, .45, .6, 1.2, .35, 2.4, c2);
      m.bola(0, .55, 1.6, .45, vid, {sz: 2, sy: .7, det: 1}).caixa(0, .66, -.9, .5, .2, 1.4, met);
      for (const s of [-1, 1]){
        m.cil(s * 1.25, -.1, -1.2, .45, .5, 3, esc, 10, {rx: PI / 2}).cil(s * 1.25, -.1, .35, .5, .46, .25, c2, 10, {rx: PI / 2}); motores.push([s * 1.25, -.1, -2.8, .42]);
        m.caixa(s * .95, .38, -.2, .12, .1, 3.6, c2).asa([[s * .4, -1.2, .35], [s * .4, -2.4, .35], [s * .7, -2.6, 1.5]], .1, c1);
      }
      lz.caixa(0, .2, 3.9, .5, .06, .3, '#ffd8a0');
    } else {
      m.caixa(0, 0, 0, 2.8, 1.5, 5.2, c1).caixa(0, .2, 3, 2.2, 1.1, 1.2, c1).caixa(0, .85, 1.2, 1.6, .4, 2.6, c2).caixa(0, -.8, 0, 2.4, .3, 4.4, esc);
      m.bola(0, .75, 2.9, .5, vid, {sx: 1.8, sy: .6, det: 1});
      for (let k = 0; k < 4; k++) m.caixa(0, .77, -1.7 + k * .55, 2.82, .04, .1, esc); // juntas da blindagem
      for (const s of [-1, 1]){
        m.caixa(s * 1.8, 0, -.4, .9, 1, 3.4, c2); m.cil(s * 1.8, 0, -2.5, .55, .6, 1, esc, 10, {rx: PI / 2}); motores.push([s * 1.8, 0, -3.05, .5]);
        m.caixa(s * 1.42, -.25, 1.6, .1, .9, 1.6, met).caixa(s * 1.8, .55, -.4, .7, .1, 2.6, esc);
      }
      m.cil(0, 0, -2.9, .7, .75, .8, esc, 10, {rx: PI / 2}); motores.push([0, 0, -3.35, .62]);
      for (const s of [-1, 1]) lz.caixa(s * .7, .2, 3.62, .4, .14, .05, '#ffe8b0');
    }
    const W0 = ch === 'martelo' ? 1.4 : ch === 'falcao' ? 1.1 : .5, Y0 = ch === 'martelo' ? -.2 : 0;
    const asa = cfg.asas; let ponta;
    for (const s of [-1, 1]){
      if (asa === 'delta'){ m.asa([[s * W0, 1.6], [s * (W0 + 3.4), -1.8], [s * W0, -2.4]], .16, c2); m.asa([[s * (W0 + .4), .7], [s * (W0 + 2.6), -1.3], [s * (W0 + 2.3), -1.55], [s * (W0 + .4), .2]], .2, c1); ponta = [W0 + 3.4, 0, -1.8]; }
      else if (asa === 'retas'){ m.asa([[s * W0, .9], [s * (W0 + 3.2), .5], [s * (W0 + 3.2), -.9], [s * W0, -1.4]], .16, c1); m.caixa(s * (W0 + 3.2), 0, -.2, .3, .8, 2, c2); m.caixa(s * (W0 + 1.6), .1, -.2, 2.6, .06, .3, c2); ponta = [W0 + 3.2, .45, -.2]; }
      else if (asa === 'curvas'){ m.asa([[s * W0, 1], [s * (W0 + 3.6), -2.6], [s * (W0 + 3.2), -3.1], [s * W0, -1.2]], .16, c2); m.asa([[s * (W0 + 3.3), -2.5, 0], [s * (W0 + 3.35), -3.1, 0], [s * (W0 + 3.4), -3.0, .9]], .1, c1); ponta = [W0 + 3.4, 0, -2.8]; }
      else { if (s > 0) m.anel(0, 0, -.6, W0 + 2.3, .22, c2, {}); m.caixa(s * (W0 + 1.1), 0, -.6, 2.4, .18, .5, c1); ponta = [W0 + 2.3, 0, -.6]; }
    }
    const lateral = asa === 'aneis' ? W0 + 2.3 : asa === 'retas' ? W0 + 3.2 : W0 + 2.2;
    canos.push([-lateral * .8, Y0, 1], [lateral * .8, Y0, 1]);
    if (CHASSIS[ch].canos > 2) canos.push([-1.25, -.4, 2.2], [1.25, -.4, 2.2]);
    for (const k of canos){ m.cil(k[0], k[1], k[2] - .3, .12, .12, 1.6, esc, 6, {rx: PI / 2}).cil(k[0], k[1], k[2] - .9, .18, .18, .4, met, 6, {rx: PI / 2}); }
    if (cfg.antena) m.cil(0, ch === 'martelo' ? 1.6 : 1, -1.6, .05, .05, 1.6, '#c8ccd4', 4).bola(0, ch === 'martelo' ? 2.4 : 1.8, -1.6, .14, '#ff5a4a', {det: 0});
    // luzes de navegação: vermelha à esquerda do piloto (+x, a nave aponta para +z), verde à direita
    lz.esf(ponta[0], ponta[1], ponta[2], .12, '#ff3a3a', {seg: 6, aneis: 4}).esf(-ponta[0], ponta[1], ponta[2], .12, '#3aff7a', {seg: 6, aneis: 4});
    const g = new T.Group(), corpo = m.mesh(); g.add(corpo); g.add(lz.mesh(matLuz));
    const pisca = [brilho(g, ponta[0], ponta[1], ponta[2], '#ff3a3a', 1.2), brilho(g, -ponta[0], ponta[1], ponta[2], '#3aff7a', 1.2)];
    const matM = new T.MeshBasicMaterial({color: cfg.motor, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false});
    const matN = new T.MeshBasicMaterial({color: new T.Color(cfg.motor).lerp(new T.Color('#ffffff'), .3)});
    const chama = new T.ConeGeometry(1, 1, 12); chama.rotateX(-PI / 2); chama.translate(0, 0, -.5);
    const brilhos = [];
    const ms = motores.map(([x, y, z, r]) => {
      const f = new T.Mesh(chama, matM); f.position.set(x, y, z); f.scale.set(r, r, 1); g.add(f);
      const n = new T.Mesh(new T.CircleGeometry(r, 14), matN); n.position.set(x, y, z - .01); n.rotation.y = PI; g.add(n);
      brilhos.push(brilho(g, x, y, z - .3, cfg.motor, r * 3.8, .8)); return f;
    });
    g.scale.setScalar(escala);
    g.userData = {motores: ms, brilhos, pisca, canos, matM, raio: (ch === 'martelo' ? 5 : 4.2) * escala};
    return g;
  }
  function inimigoModelo(tipo){
    const m = new Malha(), lz = new Malha(), g = new T.Group(); let olho = '#ff4a3a', raio = 4, esc = ESC_INIMIGO; const motores = [];
    if (tipo === 'pirata'){
      const casco = '#3a2a2e', verm = '#8a1a1e', met = '#6a6a72';
      m.caixa(0, 0, 0, 1.4, .8, 4.2, casco).cone(0, 0, 2.8, .7, 1.6, '#7a1a1e', 4, {rx: PI / 2, ry: PI / 4}).caixa(0, .44, -.4, .5, .2, 2.6, verm);
      m.caixa(0, -.5, .2, .9, .3, 2.8, '#241a1e');
      for (const s of [-1, 1]){
        m.asa([[s * .6, 1], [s * 3.4, -2.2], [s * 2.6, -2.2], [s * .6, -1.6]], .14, verm).asa([[s * 1.5, -.3], [s * 2.7, -1.6], [s * 2.3, -1.7], [s * 1.4, -.7]], .18, '#d8d0c0');
        m.cone(s * 3.2, 0, -.6, .2, 2.4, '#c8ccd4', 4, {rx: PI / 2}).cil(s * .9, 0, -1.6, .32, .38, 1.6, met, 8, {rx: PI / 2});
        m.asa([[s * .3, -1, 0], [s * .3, -2.2, 0], [s * .9, -2.3, 1.2]], .1, verm);
        motores.push([s * .9, 0, -2.45, .3]);
      }
      m.bola(0, .45, .8, .38, '#ffb84a', {sz: 1.8, det: 1});
    } else if (tipo === 'drone'){
      olho = '#7affb0'; m.poe(new T.OctahedronGeometry(2, 0), 0, 0, 0, '#1a4a3a', {sz: 1.6});
      for (let i = 0; i < 4; i++){ const a = i / 4 * TAU; m.cone(Math.cos(a) * 2.4, Math.sin(a) * 2.4, -.4, .35, 2.4, '#3ae8a0', 4, {rz: a - PI / 2}); lz.caixa(Math.cos(a + PI / 4) * 1.05, Math.sin(a + PI / 4) * 1.05, .4, .12, .12, 1.8, '#7affb0', {rz: a + PI / 4}); }
      m.anel(0, 0, -.6, 2.9, .14, '#2a6a5a', {}); motores.push([0, 0, -3.3, .5]);
      raio = 3.6;
    } else { // sentinela
      olho = '#ff3aa0'; raio = 34; esc = ESC_SENTINELA;
      m.poe(new T.IcosahedronGeometry(18, 1), 0, 0, 0, '#2a2438', {}).anel(0, 0, 0, 26, 2.2, '#6a4a9a', {rx: PI / 2}).anel(0, 0, 0, 30, 1.2, '#9a7ae8', {ry: PI / 2});
      for (let i = 0; i < 6; i++){ const a = i / 6 * TAU; m.cone(Math.cos(a) * 20, Math.sin(a) * 20, 0, 3, 12, '#4a3a6a', 5, {rz: a - PI / 2}); lz.esf(Math.cos(a) * 26, Math.sin(a) * 26, 0, 1.1, '#ff5ad2', {seg: 8, aneis: 6}); }
      for (let i = 0; i < 10; i++){ const a = i / 10 * TAU; lz.caixa(Math.cos(a) * 17.4, 0, Math.sin(a) * 17.4, 2.6, .5, .5, '#c87aff', {ry: -a}); }
    }
    const corpo = m.mesh(); g.add(corpo); if (lz.p.length) g.add(lz.mesh(matLuz));
    const o = new T.Mesh(new T.SphereGeometry(tipo === 'sentinela' ? 7 : .5, 12, 8), new T.MeshBasicMaterial({color: olho}));
    o.position.set(0, tipo === 'drone' ? 0 : tipo === 'sentinela' ? 0 : .2, tipo === 'sentinela' ? 16 : tipo === 'drone' ? 3 : 2.1); g.add(o);
    brilho(g, o.position.x, o.position.y, o.position.z + (tipo === 'sentinela' ? 2 : .2), olho, tipo === 'sentinela' ? 40 : 2.2, .9);
    const matN = new T.MeshBasicMaterial({color: tipo === 'drone' ? '#9affd0' : '#ffb07a'});
    for (const [x, y, z, r] of motores){ const n = new T.Mesh(new T.CircleGeometry(r, 10), matN); n.position.set(x, y, z); n.rotation.y = PI; g.add(n); brilho(g, x, y, z - .3, tipo === 'drone' ? '#7affb0' : '#ff7a3a', r * 6, .9); }
    g.scale.setScalar(esc);
    g.userData = {raio: raio * esc, olho: o};
    return g;
  }
  function estacaoModelo(){
    const m = new Malha(), lz = new Malha();
    m.cil(0, 0, 0, 10, 10, 40, '#8a909a', 16).cil(0, 23, 0, 6, 10, 6, '#6a707a', 16).cil(0, -23, 0, 10, 6, 6, '#6a707a', 16);
    for (let k = 0; k < 3; k++) m.cil(0, -12 + k * 12, 0, 10.4, 10.4, 1.2, '#5a606a', 16);
    m.anel(0, 0, 0, 55, 5, '#c8ccd4', {rx: PI / 2}).anel(0, 0, 0, 55, 5.4, '#6a707a', {rx: PI / 2, sz: .3});
    for (let i = 0; i < 4; i++){ const a = i / 4 * TAU; m.caixa(Math.cos(a) * 30, 0, Math.sin(a) * 30, 2.4, 2.4, 50, '#6a707a', {ry: -a + PI / 2}); }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) m.caixa(s * (22 + k * 13), 16, 0, 12, .5, 22, k % 2 ? '#2a4a8a' : '#24407a');
    m.caixa(0, 16, 0, 60, 1, 1.4, '#6a707a').cil(0, 30, 0, .4, .4, 8, '#9aa0aa', 6).esf(0, 34, 0, 1.4, '#c8ccd4');
    // janelas acesas no anel e no eixo
    for (let i = 0; i < 48; i++){ const a = i / 48 * TAU; lz.caixa(Math.cos(a) * 55, 0, Math.sin(a) * 55, 1.4, 1.2, .3, i % 5 ? '#ffe8a8' : '#8fe8ff', {ry: -a + PI / 2, sz: 1}); }
    for (let i = 0; i < 24; i++){ const a = i / 8 * TAU, y = -8 + Math.floor(i / 8) * 8; lz.caixa(Math.cos(a) * 10.05, y, Math.sin(a) * 10.05, 1.6, 1, .2, '#ffe8a8', {ry: -a + PI / 2}); }
    const g = new T.Group(); g.add(m.mesh()); g.add(lz.mesh(matLuz));
    const luz = new T.MeshBasicMaterial({color: '#ffd23f'});
    for (let i = 0; i < 12; i++){ const a = i / 12 * TAU, b = new T.Mesh(new T.SphereGeometry(1.2, 6, 4), luz); b.position.set(Math.cos(a) * 60, 0, Math.sin(a) * 60); g.add(b); }
    const farol = brilho(g, 0, 34, 0, '#ff5a4a', 14);
    const doca = new T.Mesh(new T.TorusGeometry(9, .8, 6, 20), new T.MeshBasicMaterial({color: '#5ad2ff'})); doca.position.y = -27; doca.rotation.x = PI / 2; g.add(doca);
    brilho(g, 0, -27, 0, '#5ad2ff', 30, .5);
    g.scale.setScalar(ESC_ESTACAO);
    g.userData.luzes = luz; g.userData.farol = farol; return g;
  }

  /* ---------- solo: terreno, flora, criaturas, ruínas ---------- */
  function soloAltura(p){
    const s = p.semente, amp = {rochoso: 26, oceanico: 16, gelado: 22, vulcanico: 30, desertico: 14, selvagem: 18, cristalino: 24}[p.tipo] || 18;
    return (x, z) => {
      const d = Math.hypot(x, z), plano = lim((d - 30) / 70, 0, 1); // clareira onde a nave pousa
      let h = (fbm(x * .006, 0, z * .006, s, 4) - .5) * amp * 2.2 + (fbm(x * .03, 1, z * .03, s + 3, 3) - .5) * amp * .35;
      if (p.tipo === 'desertico') h += Math.sin(x * .03 + fbm(x * .01, 2, z * .01, s, 2) * 6) * 3;
      if (p.tipo === 'vulcanico' || p.tipo === 'cristalino') h += Math.pow(fbm(x * .012, 3, z * .012, s + 9, 3), 3) * amp * 2.2;
      return h * plano + (1 - plano) * 0;
    };
  }
  function soloCores(p){ return p.T.cores.map(h => new T.Color(h)); }
  const hsl = (h, s, l) => new T.Color().setHSL(((h % 1) + 1) % 1, lim(s, 0, 1), lim(l, 0, 1));
  /* Criaturas: plano de corpo, cores, padrão da pele e enfeites saem da semente da espécie.
     Filhos com nome, para animar: 'perna' (pivô no quadril; userData.f = fase do passo), 'cabeca', 'cauda', 'asa' (userData.s = lado).
     userData só com números, porque clone() copia userData via JSON.
     plano: 0 quadrúpede, 1 hexápode, 2 bípede, 3 flutuante (tentáculos), 4 saltador */
  function criaturaModelo(r, p, hostil){
    const fl = new T.Color(p.T.flora).getHSL({h: 0, s: 0, l: 0});
    const h = hostil ? (r() < .6 ? .97 + r() * .07 : .74 + r() * .12) : r() < .55 ? fl.h + .5 + (r() - .5) * .35 : r();
    const sat = hostil ? .45 + r() * .25 : .32 + r() * .45, lum = hostil ? .2 + r() * .12 : .36 + r() * .2;
    const cBase = hsl(h, sat, lum), cVentre = hsl(h + .05, sat * .5, Math.min(.86, lum + .3)), cMancha = hsl(h + (r() < .5 ? .5 : -.08), Math.min(1, sat * 1.15), lum * .55);
    const cEnf = hostil ? hsl(.1, .15, .82) : hsl(h + (r() < .5 ? .45 : .12), .55 + r() * .3, .5 + r() * .15), cPe = hsl(h, sat * .4, lum * .45);
    const cBrilho = hostil ? hsl(r() < .7 ? .02 : .14, 1, .55) : hsl(h + .5, .9, .65);
    const padrao = Math.floor(r() * 4), fpad = 2 + r() * 3, sp = Math.floor(r() * 1000), tc = new T.Color();
    const pele = (cy, ry) => (x, y, z) => {
      const t = (y - cy) / ry; tc.copy(cBase);
      if (padrao === 1 && fbm(x * fpad + 9, y * fpad, z * fpad, sp, 2) > .56) tc.copy(cMancha);
      else if (padrao === 2 && t > -.25 && Math.sin(z * fpad * 2.4) > .3) tc.copy(cMancha);
      else if (padrao === 3) tc.lerp(cMancha, lim(t, 0, 1) * .85);
      if (t < -.25) tc.lerp(cVentre, lim((-.25 - t) * 2.2, 0, 1));
      return tc;
    };
    const planos = hostil ? [0, 0, 1, 2, 2] : [0, 0, 0, 1, 2, 2, 3, 4], plano = planos[Math.floor(r() * planos.length)];
    let bx, by, bz, pernaL;
    if (plano === 2){ bx = .6 + r() * .25; by = .75 + r() * .3; bz = .8 + r() * .35; pernaL = 1.2 + r() * .8; }
    else if (plano === 3){ bx = .9 + r() * .5; by = .55 + r() * .35; bz = .9 + r() * .4; pernaL = 1 + r() * 1.2; }
    else if (plano === 4){ bx = .65 + r() * .2; by = .7 + r() * .2; bz = .75 + r() * .25; pernaL = .75 + r() * .3; }
    else { bx = .7 + r() * .4; by = .6 + r() * .3; bz = 1.1 + r() * .6; pernaL = plano === 1 ? .6 + r() * .4 : .8 + r() * 1.1; }
    const pernaR = (.13 + r() * .09) * (plano === 2 ? 1.5 : plano === 4 ? 1.3 : 1);
    const g = new T.Group(), m = new Malha(), lz = new Malha(), inc = plano === 2 ? -.3 : 0;
    // corpo
    m.esf(0, 0, 0, 1, pele(0, by), {sx: bx, sy: by, sz: bz, rx: inc, seg: 18, aneis: 12});
    const topo = z => by * Math.sqrt(Math.max(0, 1 - (z / bz) * (z / bz)));
    let costas = Math.floor(r() * 5); if (hostil && costas !== 2) costas = 1;
    if (costas === 1) for (let i = 0; i < 5; i++){ const z = bz * (.55 - i * .3); m.cone(0, topo(z) + .12, z, .13 + .05 * (i % 2), (.45 + r() * .3) * (hostil ? 1.4 : 1), cEnf, 6, {rx: -.45}); }
    else if (costas === 2) for (let i = 0; i < 5; i++){ const z = bz * (.5 - i * .27); m.caixa(0, topo(z) + .15, z, .07, .42 - Math.abs(i - 2) * .06, .34, cEnf, {rz: (i % 2 ? .25 : -.25)}); }
    else if (costas === 3){ const casco = (x, y, z) => tc.copy(fbm(x * 3.2, y * 3.2, z * 3.2, sp + 5, 1) > .5 ? cEnf : cMancha); m.esf(0, by * .25, 0, 1, casco, {sx: bx * 1.12, sy: by * .92, sz: bz * 1.05, seg: 10, aneis: 7}); }
    else if (costas === 4) for (let i = 0; i < 8; i++){ const s = i % 2 ? 1 : -1, z = bz * (.5 - Math.floor(i / 2) * .32); lz.esf(s * bx * .82 * Math.sqrt(Math.max(.1, 1 - (z / bz) * (z / bz))), .1, z, .07, cBrilho, {seg: 6, aneis: 4}); }
    // pescoço e cabeça
    const pescoco = plano === 3 ? 0 : plano === 2 ? .3 + r() * .4 : r() < .3 ? 1 + r() * 1.2 : .25 + r() * .3;
    const angP = plano === 2 ? .35 : .45 + r() * .55, ombro = plano === 2 ? [0, by * .55, bz * .55] : [0, by * .3, bz * .78];
    const hp = plano === 3 ? [0, 0, bz * .82] : [0, ombro[1] + Math.sin(angP) * pescoco, ombro[2] + Math.cos(angP) * pescoco];
    if (pescoco > .2){ const rp = Math.min(bx, by) * (pescoco > 1 ? .32 : .45); m.cil(0, (ombro[1] + hp[1]) / 2, (ombro[2] + hp[2]) / 2, rp * .7, rp, pescoco + .3, pele(ombro[1], pescoco), 10, {rx: PI / 2 - angP}); }
    const hr = (plano === 3 ? .42 : .38 + r() * .22) * (pescoco > 1 ? .85 : 1), mc = new Malha(), lc = new Malha(), cab = new T.Group(); cab.name = 'cabeca';
    mc.esf(0, 0, 0, hr, pele(0, hr), {sz: 1.15});
    const focinho = Math.floor(r() * 4);
    if (focinho === 0){ mc.esf(0, -hr * .22, hr * .85, hr * .55, pele(-hr * .1, hr * .5), {sz: 1.25, sy: .78}); for (const s of [-1, 1]) mc.esf(s * hr * .16, -hr * .1, hr * 1.5, hr * .07, '#141414', {seg: 6, aneis: 4}); }
    else if (focinho === 1) mc.cone(0, -hr * .12, hr * 1.25, hr * .34, hr * 1.1, cEnf, 10, {rx: PI / 2});
    else if (focinho === 2) mc.cil(0, -hr * .6, hr * 1.05, hr * .1, hr * .24, hr * 1.3, pele(-hr * .6, hr), 8, {rx: PI / 2 + .9});
    else mc.esf(0, -hr * .28, hr * .5, hr * .82, cVentre, {sx: 1.1, sy: .42, sz: .9});
    if (hostil || r() < .25) for (let i = 0; i < 4; i++){ const x = (i - 1.5) * hr * .2; mc.cone(x, -hr * .55, hr * (focinho === 1 ? 1 : .9), hr * .06, hr * .32, '#f4f0e0', 5, {rx: PI}); }
    const nOlhos = r() < .14 ? 1 : r() < .18 ? 4 : 2, tamO = hr * (hostil ? .15 : .2 + r() * .14);
    const olho = (x, y, z, e) => {
      if (hostil){ lc.esf(x, y, z, e, cBrilho, {seg: 8, aneis: 6}); mc.caixa(x * 1.05, y, z + e * .82, e * .3, e * 1.3, e * .2, '#100808'); }
      else { mc.esf(x, y, z, e, '#f6f4ea', {seg: 10, aneis: 8}).esf(x * 1.06, y + e * .1, z + e * .55, e * .58, '#101016', {seg: 8, aneis: 6}).esf(x * 1.1 + e * .15, y + e * .35, z + e * .95, e * .16, '#ffffff', {seg: 5, aneis: 4}); }
    };
    if (nOlhos === 1) olho(0, hr * .32, hr * .82, tamO * 1.5);
    else { for (const s of [-1, 1]){ olho(s * hr * .52, hr * .25, hr * .74, tamO); if (nOlhos === 4) olho(s * hr * .4, hr * .55, hr * .62, tamO * .7); } }
    let orn = Math.floor(r() * 5); if (hostil && orn < 2) orn = 3;
    if (orn === 1) for (const s of [-1, 1]) mc.esf(s * hr * .62, hr * .72, -hr * .1, hr * .34, pele(hr * .7, hr), {sx: .35, sy: 1.25, sz: .7, rz: s * -.45, rx: -.3});
    else if (orn === 2) for (const s of [-1, 1]){ mc.cil(s * hr * .3, hr * 1.15, hr * .1, hr * .04, hr * .05, hr * 1.1, cPe, 5, {rz: s * -.35, rx: -.25}); lc.esf(s * hr * .52, hr * 1.66, -hr * .02, hr * .12, cBrilho, {seg: 6, aneis: 4}); }
    else if (orn === 3) for (const s of [-1, 1]){ mc.cone(s * hr * .5, hr * .85, hr * .05, hr * .14, hr * .9, cEnf, 6, {rz: s * -.55, rx: -.4}); mc.cone(s * hr * .78, hr * 1.25, -hr * .3, hr * .08, hr * .5, cEnf, 5, {rz: s * -.9, rx: -.9}); }
    else if (orn === 4) for (let i = 0; i < 3; i++) mc.caixa(0, hr * (.95 - i * .08), -hr * (.1 + i * .35), hr * .07, hr * (.6 - i * .12), hr * .4, cEnf, {rx: -.4});
    cab.add(mc.mesh(matCriatura)); if (lc.p.length) cab.add(lc.mesh(matLuz)); cab.position.set(hp[0], hp[1], hp[2]); g.add(cab);
    // cauda
    const tipoC = plano === 2 ? 1 + Math.floor(r() * 2) : plano === 3 ? 3 : Math.floor(r() * 4);
    if (tipoC >= 0){
      const mt = new Malha(), cau = new T.Group(); cau.name = 'cauda';
      const cl = (plano === 2 ? 1.5 : 1) * (.8 + r() * .7), curva = (r() - .3) * .25;
      if (tipoC === 0) mt.esf(0, .05, -.15, Math.min(bx, by) * .42, cVentre, {seg: 8, aneis: 6});
      else if (tipoC === 3){ for (const s of [-1, 0, 1]) mt.esf(s * .22, 0, -.55, .5, cEnf, {sx: .18, sy: .06, sz: 1, ry: s * .35, seg: 8, aneis: 6}); }
      else {
        const nS = 8, passo = .22 * cl; for (let i = 0; i < nS; i++){ const k = i / nS; mt.esf(0, i * i * curva * cl * .06, -i * passo, Math.min(bx, by) * .42 * (1 - k * .78), pele(0, by), {sz: 1.8, seg: 10, aneis: 7}); }
        if (tipoC === 2){ const z = -nS * passo, y = nS * nS * curva * cl * .06; mt.esf(0, y, z, .26, cEnf, {seg: 8, aneis: 6}); if (hostil) for (let i = 0; i < 5; i++){ const a = i / 5 * TAU; mt.cone(Math.cos(a) * .24, y + Math.sin(a) * .24, z, .06, .26, '#e8e0d0', 4, {rz: a - PI / 2}); } }
      }
      cau.add(mt.mesh(matCriatura)); cau.position.set(0, plano === 2 ? -by * .15 : by * .1, -bz * .85); g.add(cau);
    }
    // braços curtos do bípede
    if (plano === 2) for (const s of [-1, 1]){ m.cil(s * bx * .72, -by * .05, bz * .62, pernaR * .45, pernaR * .32, .6, cBase, 6, {rx: .7}); m.esf(s * bx * .74, -by * .28, bz * .86, pernaR * .45, cPe, {seg: 6, aneis: 4}); }
    // pernas (ou tentáculos)
    let quadris, fases, alt;
    if (plano === 3){
      const nT = 4 + Math.floor(r() * 3); quadris = []; fases = [];
      for (let i = 0; i < nT; i++){ const a = i / nT * TAU; quadris.push([Math.cos(a) * bx * .5, -by * .55, Math.sin(a) * bz * .5]); fases.push(i / nT); }
      alt = 1 + pernaL + by * .6;
    } else {
      const hy = -by * .45;
      if (plano === 1) quadris = [[-1, .62], [1, .62], [-1, 0], [1, 0], [-1, -.62], [1, -.62]].map(([x, z]) => [x * bx * .62, hy, z * bz]), fases = [0, .5, .5, 0, 0, .5];
      else if (plano === 2) quadris = [[-bx * .5, hy, -.08], [bx * .5, hy, -.08]], fases = [0, .5];
      else quadris = [[-1, .55], [1, .55], [-1, -.55], [1, -.55]].map(([x, z]) => [x * bx * .6, hy, z * bz]), fases = plano === 4 ? [0, 0, 0, 0] : [0, .5, .5, 0];
      alt = by * .45 + pernaL + pernaR * .5;
    }
    const mp = new Malha();
    if (plano === 3){ mp.esf(0, 0, 0, .14, cBase, {seg: 7, aneis: 5}).cil(0, -pernaL * .5, 0, .11, .03, pernaL, cEnf, 7).esf(0, -pernaL, 0, .06, cBrilho, {seg: 6, aneis: 4}); }
    else {
      mp.esf(0, -pernaL * .12, 0, pernaR * 1.7, cBase, {sy: 1.5, seg: 10, aneis: 7}).cil(0, -pernaL * .55, 0, pernaR * 1.05, pernaR * .7, pernaL * .85, pele(-pernaL * .2, pernaL), 8);
      mp.esf(0, -pernaL + pernaR * .3, pernaR * .5, pernaR * 1.15, cPe, {sy: .55, sz: 1.5, seg: 8, aneis: 6});
    }
    const pg = mp.geo();
    quadris.forEach((q, i) => {
      const pv = new T.Group(); pv.name = 'perna'; pv.position.set(q[0], q[1], q[2]); pv.userData = {f: fases[i], s: q[0] < 0 ? -1 : 1};
      const lm = new T.Mesh(pg, matCriatura); if (plano === 4 && q[2] < 0) lm.scale.set(1.35, 1, 1.35); pv.add(lm); g.add(pv);
    });
    // asas dos flutuantes
    if (plano === 3){
      const ws = .7 + r() * .5, ma = new Malha().esf(ws * .8, 0, 0, 1, cEnf, {sx: ws * .85, sy: .05, sz: .6, seg: 12, aneis: 6});
      const ag = ma.geo();
      for (const s of [-1, 1]){ const pv = new T.Group(); pv.name = 'asa'; pv.userData = {s}; pv.position.set(s * bx * .7, by * .15, 0); const w = new T.Mesh(ag, matCriatura); if (s < 0) w.scale.x = -1; pv.add(w); g.add(pv); }
    }
    const corpo = m.mesh(matCriatura); corpo.name = 'corpo'; g.add(corpo); if (lz.p.length) g.add(lz.mesh(matLuz));
    const tam = 1.3 * (hostil ? 1 + r() * .7 : plano === 3 ? .7 + r() * .6 : r() < .16 ? 2 + r() * 1.3 : .6 + r() * 1);
    g.scale.setScalar(tam);
    g.userData = {alt: alt * tam, raio: (Math.max(bx, bz) + pescoco * .45) * tam * 1.05, plano, passo: 1.5 / (pernaL * .6 + .4), lado: bx * tam * .9, tam};
    return g;
  }
  /* aves que planam no céu dos mundos com muita vida */
  function aveModelo(r, p){
    const fl = new T.Color(p.T.flora).getHSL({h: 0, s: 0, l: 0}), c = hsl(fl.h + .4 + r() * .3, .5, .45), c2 = hsl(fl.h + .1, .4, .75);
    const g = new T.Group(), m = new Malha().esf(0, 0, 0, .4, c, {sz: 2.4}).esf(0, .12, .9, .24, c, {}).cone(0, .08, 1.2, .07, .3, '#e8c04a', 5, {rx: PI / 2}).esf(0, 0, -1, .2, c2, {sx: 2, sy: .2, sz: 1.2});
    g.add(m.mesh(matCriatura));
    const ag = new Malha().esf(1.2, 0, 0, 1, c2, {sx: 1.3, sy: .05, sz: .45, seg: 10, aneis: 5}).geo();
    for (const s of [-1, 1]){ const pv = new T.Group(); pv.name = 'asa'; pv.userData = {s}; pv.position.x = s * .2; const w = new T.Mesh(ag, matCriatura); if (s < 0) w.scale.x = -1; pv.add(w); g.add(pv); }
    return g;
  }
  function roboModelo(){
    const m = new Malha();
    m.bola(0, 0, 0, 1.3, '#3a3a48', {det: 1}).anel(0, 0, 0, 1.6, .18, '#7a7a8a', {rx: PI / 2}).cil(0, -1.3, 0, .3, .1, 1, '#5a5a6a', 6);
    for (const s of [-1, 1]) m.caixa(s * 1.7, 0, 0, .5, .3, 1.4, '#5a5a6a');
    const g = new T.Group(); g.add(m.mesh());
    const o = new T.Mesh(new T.SphereGeometry(.45, 10, 8), new T.MeshBasicMaterial({color: '#ff3a5a'})); o.position.set(0, .1, 1.15); g.add(o);
    brilho(g, 0, .1, 1.4, '#ff3a5a', 2.6, .8); brilho(g, 0, -1.9, 0, '#ff7a9a', 2.2, .6);
    g.userData.olho = o; return g;
  }
  function ruinaModelo(r){
    const m = new Malha(), pedra = '#8a8478', escura = '#5a564e';
    m.cil(0, .4, 0, 9, 10, .8, escura, 10);
    for (let i = 0; i < 8; i++){ const a = i / 8 * TAU, h = 6 + r() * 6, quebrado = r() < .35; m.caixa(Math.cos(a) * 8, (quebrado ? h * .4 : h) / 2 + .8, Math.sin(a) * 8, 1.3, quebrado ? h * .4 : h, 1.3, pedra, {ry: a}); if (!quebrado && r() < .5) m.caixa(Math.cos(a) * 8, h + 1.1, Math.sin(a) * 8, 2, .6, 2, escura, {ry: a}); }
    m.cil(0, 1.6, 0, 1.6, 2, 1.6, pedra, 6).caixa(0, 7, -7.5, 9, 1.4, 1.6, pedra).caixa(-4, 4, -7.5, 1.4, 6, 1.4, pedra).caixa(4, 4, -7.5, 1.4, 6, 1.4, pedra);
    return m.mesh(matFosco);
  }
  function artefato(){
    const g = new T.Group(), mat = new T.MeshBasicMaterial({color: '#7affd8'}), o = new T.Mesh(new T.OctahedronGeometry(.9, 0), mat);
    g.add(o); const an = new T.Mesh(new T.TorusGeometry(1.5, .08, 6, 24), mat); an.rotation.x = PI / 2; g.add(an); g.userData = {o, an}; return g;
  }
  function depositoModelo(rec){
    const cor = {minerio: ['#8a6a4a', '#c8a070'], cristal: ['#5ad2ff', '#c8f4ff'], plasma: ['#ff5ad2', '#ffb0f0']}[rec], m = new Malha();
    m.bola(0, .5, 0, 1.6, '#4a4440', {sy: .6, det: 0});
    for (let i = 0; i < 6; i++){ const a = i / 6 * TAU + i, inc = .3 + (i % 3) * .2; m.cone(Math.cos(a) * .6, 1.4, Math.sin(a) * .6, .35 + (i % 2) * .15, 2 + (i % 3) * .8, i % 2 ? cor[0] : cor[1], 5, {rx: Math.sin(a) * inc, rz: -Math.cos(a) * inc}); }
    return m.mesh(new T.MeshStandardMaterial({vertexColors: true, roughness: .3, metalness: .3, flatShading: true, emissive: rec === 'minerio' ? '#000000' : cor[0], emissiveIntensity: .35}));
  }
  function plantaGeo(p, k){
    const m = new Malha(), f = p.T.flora, tr = p.tipo === 'cristalino' ? '#c8b0ff' : p.tipo === 'gelado' ? '#d8e8f0' : '#4a3a2a';
    const tipo = (p.semente + k) % 4;
    if (p.tipo === 'cristalino'){ for (let i = 0; i < 4; i++) m.cone(Math.cos(i * 1.7) * .8, 2, Math.sin(i * 1.7) * .8, .5, 4 + i, i % 2 ? '#a07ae8' : '#e0c8ff', 5, {rx: Math.sin(i) * .3, rz: Math.cos(i) * .3}); return m.geo(); }
    if (p.tipo === 'vulcanico' || p.tipo === 'desertico'){ m.cil(0, 1.5, 0, .5, .7, 3, f, 6); m.cil(.7, 2.2, 0, .25, .25, 1.4, f, 5, {rz: -.8}); m.cil(-.6, 2.6, 0, .25, .25, 1.2, f, 5, {rz: .8}); return m.geo(); }
    if (tipo === 0){ m.cil(0, 2.5, 0, .25, .4, 5, tr, 5); m.bola(0, 5.6, 0, 2, f, {sy: .7, det: 0}); }
    else if (tipo === 1){ m.cil(0, 3, 0, .2, .35, 6, tr, 5); for (let i = 0; i < 5; i++) m.cone(Math.cos(i * 1.26) * 1.2, 5.8, Math.sin(i * 1.26) * 1.2, .5, 2.6, f, 4, {rx: Math.sin(i * 1.26) * 1.2, rz: -Math.cos(i * 1.26) * 1.2}); }
    else if (tipo === 2){ m.bola(0, 1, 0, 1.2, f, {det: 0}); m.bola(.9, 1.6, .3, .7, f, {det: 0}); m.bola(.3, .2, 0, .25, '#ff6ab0', {det: 0}); }
    else { m.cil(0, 1.8, 0, .15, .3, 3.6, tr, 5); m.bola(0, 3.8, 0, .9, '#ffd24a', {det: 0}); m.cone(0, 3, 0, 1.6, 1.2, f, 6); }
    return m.geo();
  }
  const TRAJE_ELMOS = {classico: 'Clássico', bolha: 'Bolha', tatico: 'Tático', antena: 'Antena'};
  const TRAJE_MOCHILAS = {padrao: 'Padrão', tanques: 'Tanques', aletas: 'Aletas', compacta: 'Compacta'};
  function astronauta(t){
    if (typeof t === 'string') t = {cor: t};
    t = Object.assign({cor: '#3a6ad8', calca: '#d8dce4', capacete: '#e8ecf0', visor: '#1a2a3a', jato: '#5ad2ff', elmo: 'classico', mochila: 'padrao'}, t);
    const m = new Malha(), cinza = '#6a707a';
    m.caixa(0, 1.15, 0, .7, .8, .45, t.cor).caixa(0, .8, 0, .72, .1, .47, '#3a3e48').caixa(0, 1.3, .23, .16, .12, .03, t.jato);
    // capacete
    if (t.elmo === 'bolha'){ m.bola(0, 1.9, 0, .44, t.capacete, {det: 2}).bola(0, 1.92, .15, .36, t.visor, {sx: 1, sy: .85, sz: .75, det: 2}); }
    else if (t.elmo === 'tatico'){ m.caixa(0, 1.86, 0, .6, .58, .58, t.capacete).caixa(0, 1.9, .27, .5, .2, .08, t.visor).caixa(0, 2.17, -.02, .1, .08, .5, t.cor); }
    else {
      m.bola(0, 1.85, 0, .36, t.capacete, {det: 1}).bola(0, 1.87, .16, .25, t.visor, {sx: 1.1, sy: .8, sz: .7, det: 1});
      if (t.elmo === 'antena') m.cil(.22, 2.2, -.06, .025, .025, .5, '#9aa0aa', 5).bola(.22, 2.47, -.06, .06, t.jato, {det: 0});
    }
    // mochila
    if (t.mochila === 'tanques') m.cil(-.15, 1.15, -.38, .14, .14, .8, cinza, 8).cil(.15, 1.15, -.38, .14, .14, .8, cinza, 8).caixa(0, 1.15, -.27, .5, .4, .08, '#4a4e58');
    else if (t.mochila === 'aletas') m.caixa(0, 1.15, -.35, .5, .66, .28, cinza).caixa(-.36, 1.28, -.42, .06, .5, .32, t.cor, {rz: .5}).caixa(.36, 1.28, -.42, .06, .5, .32, t.cor, {rz: -.5});
    else if (t.mochila === 'compacta') m.caixa(0, 1.22, -.3, .44, .48, .2, cinza);
    else m.caixa(0, 1.15, -.35, .55, .7, .3, cinza);
    const g = new T.Group(); g.add(m.mesh());
    const pern = new Malha().caixa(0, -.38, 0, .26, .76, .3, t.calca).caixa(0, -.72, .04, .28, .1, .36, '#3a3e48').mesh(), br = new Malha().caixa(0, -.32, 0, .2, .64, .22, t.cor).caixa(0, -.66, 0, .2, .1, .22, t.capacete).mesh();
    const L = [pern.clone(), pern.clone()]; L[0].position.set(-.18, .76, 0); L[1].position.set(.18, .76, 0);
    const B = [br.clone(), br.clone()]; B[0].position.set(-.46, 1.5, 0); B[1].position.set(.46, 1.5, 0);
    const arma = new Malha().caixa(0, -.6, .3, .14, .16, .7, '#2a2a30').mesh(); B[1].add(arma);
    const jato = new T.Mesh(new T.ConeGeometry(.16, .7, 8), new T.MeshBasicMaterial({color: t.jato,transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false}));
    jato.rotation.x = PI; jato.position.set(0, .55, -.42); jato.visible = false; g.add(jato);
    g.add(...L, ...B); g.userData = {L, B, jato}; return g;
  }

  return {T, Malha, semente, fbm, lim, TIPOS, ESTRELAS, TECH, SIS, NUCLEO, casa, PLANETAS, planeta, CHASSIS, ASAS, RG,
    planetaTex, nuvensTex, miniatura, brilhoTex, brilhoFixo, raiosTex, estrelaTex, ceuTex, pontoTex, planetaModelo, liberaPlaneta, naveModelo, inimigoModelo, estacaoModelo,
    soloAltura, soloCores, criaturaModelo, aveModelo, roboModelo, ruinaModelo, artefato, depositoModelo, plantaGeo, astronauta, TRAJE_ELMOS, TRAJE_MOCHILAS,
    sugereNome, nomeAstro, ESP_A, ESP_B, matCor, matFosco, matCriatura, matLuz, MATS_FIXOS, ESC_NAVE, ESC_ESTACAO};
}
