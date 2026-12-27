/* Bloco a Bloco — mesa de montagem, câmera, avaliação, loja, álbum e encomendas.
   A mesa é uma grade de LADO×LADO casas (só o miolo do tampo em uso, `mesaAtual()`, é usável) por ALT níveis de meio bloco.
   Peça: { t: tipo, x, y, z: canto menor, r: 0–3 quartos de volta, c: cor }; nunca muda depois de criada (mover/pintar troca o objeto). */
(function(){
  'use strict';
  const T = window.THREE, S = window.Salao, { LH, TIPOS, IDX, CORES, CENARIOS, MESAS, ENFEITES, FUNDOS, ARES, ENCOMENDAS, MODELOS, Malha, celulas, geometria } = window.BB;
  const K = 'bloco-a-bloco:', LADO = 64, MEIO = LADO / 2, ALT = 60, ALBUM_MAX = 10, PACOTE = 5;
  const $ = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString('pt-BR');
  const lin = hex => new T.Color(hex).convertSRGBToLinear();
  const calmo = () => S.fx.menosMovimento();

  /* ===== Estado salvo ===== */
  const LET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
  /* Formato 2 ("2:" + 7 letras por peça, tipo com duas). O antigo tinha 6 letras e uma grade de 32×32, no meio da atual. */
  const guarda = L => '2:' + L.map(p => LET[p.t >> 6] + LET[p.t & 63] + LET[p.x] + LET[p.y] + LET[p.z] + LET[p.r] + LET[p.c]).join('');
  const abreTxt = s => {
    const L = [], v2 = String(s || '').startsWith('2:'), n = v2 ? 7 : 6, d = v2 ? 0 : 16; s = v2 ? s.slice(2) : s || '';
    for (let i = 0; i + n <= s.length; i += n){
      const v = Array.from(s.substr(i, n), l => LET.indexOf(l)); if (v.includes(-1)) continue;
      if (v2) v.splice(0, 2, v[0] * 64 + v[1]);
      const [t, x, y, z, r, c] = v;
      if (TIPOS[t] && CORES[c] && r < 4) L.push({ t, x: x + d, y, z: z + d, r, c });
    }
    return L;
  };
  const novo = () => ({ v: 1, moedas: 60, dono: Object.fromEntries(TIPOS.filter(t => t.ini).map(t => [t.id, t.ini])), cores: CORES.filter(c => !c.preco).map(c => c.id),
    cenas: ['jardim'], cena: 'jardim', tampos: ['m16'], tampo: 'm16', mesa: '', nome: '', idA: 0, pago: 0, feitas: [], pagos: [], criacoes: 0 });
  const est = Object.assign(novo(), S.store.get(K + 'jogo', null) || {});
  if (est.base){ // save antigo: um tamanho só, que crescia de 16 a 32
    est.tampos = ['m16', 'm24', 'm32'].filter(m => +m.slice(1) <= est.base); est.tampo = 'm' + est.base; delete est.base;
  }
  const mesaAtual = () => MESAS.find(m => m.id === est.tampo) || MESAS[0];
  const maxP = () => { const a = mesaAtual(), q = a.w * a.d; return q <= 1024 ? 900 : q <= 2304 ? 1500 : 2200; };
  /* O álbum ocupa várias chaves: a nuvem aceita até 65.536 letras em cada uma */
  const PAGS = ['album', 'album2', 'album3', 'album4'].map(k => K + k), PAG_MAX = 60000;
  const lePag = k => { const v = S.store.get(k, []); return Array.isArray(v) ? v : []; };
  let album = []; PAGS.forEach(k => lePag(k).forEach(a => { if (a && a.id && !album.some(b => b.id === a.id)) album.push(a); }));
  let iniciado = false, tSalva = 0;
  function salva(){
    clearTimeout(tSalva); tSalva = 0;
    if (S.demo || !iniciado) return;
    est.mesa = guarda(mesa); S.store.set(K + 'jogo', est);
  }
  const salvaJa = () => { if (tSalva) salva(); };
  const salvaLogo = () => { if (!tSalva) tSalva = setTimeout(salva, 500); };
  function salvaAlbum(){
    if (S.demo) return;
    const pg = PAGS.map(() => []); let i = 0, n = 0;
    album.forEach(a => { const t = JSON.stringify(a).length + 1; if (n && n + t > PAG_MAX && i < PAGS.length - 1){ i++; n = 0; } pg[i].push(a); n += t; });
    PAGS.forEach((k, j) => { if (JSON.stringify(lePag(k)) !== JSON.stringify(pg[j])) S.store.set(k, pg[j]); });
  }
  S.progresso([K + 'jogo', ...PAGS], { jogando: () => iniciado, pausar: salvaJa, salvar: () => { salva(); salvaAlbum(); } });
  window.addEventListener('pagehide', salvaJa);
  document.addEventListener('visibilitychange', () => { if (document.hidden) salvaJa(); });

  /* ===== Mesa: ocupação e encaixe ===== */
  let mesa = [];
  const N3 = LADO * LADO * ALT, ocup = new Array(N3).fill(null), topo = new Uint8Array(N3);
  const ix = (x, y, z) => (y * LADO + z) * LADO + x;
  const larg = (t, r) => r % 2 ? TIPOS[t].d : TIPOS[t].w, prof = (t, r) => r % 2 ? TIPOS[t].w : TIPOS[t].d;
  const limDe = m => ({ x0: MEIO - m.w / 2, x1: MEIO + m.w / 2, z0: MEIO - m.d / 2, z1: MEIO + m.d / 2 }), lim = () => limDe(mesaAtual());
  const dentro = (p, a) => p.x >= a.x0 && p.z >= a.z0 && p.x + larg(p.t, p.r) <= a.x1 && p.z + prof(p.t, p.r) <= a.z1;
  const cabeNa = (L, m) => L.every(p => dentro(p, limDe(m)));
  function marca(p, v){ for (const [dx, dz, dy, pin] of celulas(p.t, p.r)){ const i = ix(p.x + dx, p.y + dy, p.z + dz); ocup[i] = v ? p : null; topo[i] = v && pin ? 1 : 0; } }
  function livre(p){
    if (!dentro(p, lim()) || p.y < 0 || p.y + TIPOS[p.t].h > ALT) return false;
    return celulas(p.t, p.r).every(([dx, dz, dy]) => !ocup[ix(p.x + dx, p.y + dy, p.z + dz)]);
  }
  /* Encaixa: chão, pino de quem está embaixo ou pino próprio em quem está em cima */
  function encaixa(p){
    if (p.y === 0) return true;
    return celulas(p.t, p.r).some(([dx, dz, dy, pin]) => {
      const x = p.x + dx, y = p.y + dy, z = p.z + dz;
      return (y > 0 && topo[ix(x, y - 1, z)] && ocup[ix(x, y - 1, z)] !== p) || (pin && y + 1 < ALT && ocup[ix(x, y + 1, z)]);
    });
  }
  const cabe = p => livre(p) && encaixa(p);
  function vizinhas(p){
    const V = new Set();
    for (const [dx, dz, dy, pin] of celulas(p.t, p.r)){
      const x = p.x + dx, y = p.y + dy, z = p.z + dz;
      if (y > 0){ const i = ix(x, y - 1, z); if (topo[i] && ocup[i] !== p) V.add(ocup[i]); }
      if (pin && y + 1 < ALT){ const q = ocup[ix(x, y + 1, z)]; if (q && q !== p) V.add(q); }
    }
    return V;
  }
  /* Grupos de peças encaixadas: soltas (sem ligação com o chão) e tortas (o peso cai fora da base) */
  function estrutura(){
    const visto = new Set(), soltas = [], tortas = [];
    for (const p0 of mesa){
      if (visto.has(p0)) continue;
      const g = [p0]; visto.add(p0);
      for (let i = 0; i < g.length; i++) for (const q of vizinhas(g[i])) if (!visto.has(q)){ visto.add(q); g.push(q); }
      let m = 0, mx = 0, mz = 0, x0 = 99, x1 = -1, z0 = 99, z1 = -1;
      for (const p of g) for (const [dx, dz, dy] of celulas(p.t, p.r)){
        const x = p.x + dx, z = p.z + dz; m++; mx += x + .5; mz += z + .5;
        if (p.y + dy === 0){ x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); z0 = Math.min(z0, z); z1 = Math.max(z1, z + 1); }
      }
      if (x1 < 0) soltas.push(...g);
      else if (mx / m < x0 || mx / m > x1 || mz / m < z0 || mz / m > z1) tortas.push(...g);
    }
    return { soltas, tortas };
  }
  function simetria(){
    let x0 = 99, x1 = 0, z0 = 99, z1 = 0, n = 0, sx = 0, sz = 0;
    const cel = [];
    for (const p of mesa) for (const [dx, dz, dy] of celulas(p.t, p.r)){
      const x = p.x + dx, z = p.z + dz; cel.push([x, p.y + dy, z]);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    for (const [x, y, z] of cel){ n++; if (ocup[ix(x0 + x1 - x, y, z)]) sx++; if (ocup[ix(x, y, z0 + z1 - z)]) sz++; }
    return n ? { sim: Math.max(sx, sz) / n, comp: Math.max(x1 - x0, z1 - z0) + 1 } : { sim: 0, comp: 0 };
  }
  function avaliar(){
    const tipo = {}, cs = new Set(); let alt = 0, brilho = 0, metal = 0;
    for (const p of mesa){ const t = TIPOS[p.t]; tipo[t.id] = (tipo[t.id] || 0) + 1; cs.add(p.c); alt = Math.max(alt, p.y + t.h); const f = CORES[p.c].fin; if (f === 'vidro' || f === 'neon') brilho++; else if (f === 'metal') metal++; }
    const e = Object.assign({ n: mesa.length, tipo, formatos: Object.keys(tipo).length, cores: cs.size, alt, brilho, metal }, simetria(), estrutura());
    e.ok = e.n >= 10 && e.formatos >= 2 && e.cores >= 2 && e.alt >= 3 && !e.soltas.length && !e.tortas.length;
    const linha = (nome, v, pts) => ({ nome, v, pts: Math.round(pts) });
    e.linhas = [
      linha('Peças', e.n, Math.min(e.n, 150) * .7 + Math.max(0, e.n - 150) * .3),
      linha('Formatos', e.formatos, Math.min(e.formatos, 45) * 5),
      linha('Cores', e.cores, e.cores * 4),
      linha('Altura', (e.alt / 2).toLocaleString('pt-BR') + ' blocos', Math.min(e.alt, 40) * 1.5)
    ];
    if (e.sim >= .92 && e.n >= 10) e.linhas.push(linha('Simetria', Math.round(e.sim * 100) + '%', 10 + Math.min(e.n, 100) * .2));
    if (e.brilho) e.linhas.push(linha('Vidro e neon', e.brilho, Math.min(e.brilho, 20)));
    e.pontos = e.linhas.reduce((s, l) => s + l.pts, 0);
    e.estrelas = 1 + [70, 120, 190, 280].filter(v => e.pontos >= v).length;
    return e;
  }
  /* Impressão digital da criação (16 mínimos de hash), para não pagar de novo por uma cópia */
  function digital(L){
    const x0 = Math.min(...L.map(p => p.x)), z0 = Math.min(...L.map(p => p.z)), m = new Array(16).fill(4294967295);
    for (const p of L){
      const s = p.t + ',' + (p.x - x0) + ',' + p.y + ',' + (p.z - z0) + ',' + p.r;
      let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
      for (let k = 0; k < 16; k++){ let g = Math.imul(h ^ (k * 0x9e3779b1), 0x85ebca6b); g = Math.imul(g ^ (g >>> 13), 0xc2b2ae35); g = (g ^ (g >>> 16)) >>> 0; if (g < m[k]) m[k] = g; }
    }
    return m;
  }
  const parecida = d => est.pagos.find(q => q.s.filter((v, i) => v === d[i]).length >= 8);

  /* ===== Desenho das peças (instâncias por tipo, parte e acabamento) ===== */
  function materiais(env){
    const M = o => new T.MeshStandardMaterial(Object.assign({ roughness: .34, metalness: 0, envMap: env || null, envMapIntensity: .32 }, o));
    const neon = M({ roughness: .5 });
    neon.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * .8;'); };
    return { normal: M(), metal: M(env ? { roughness: .22, metalness: .85, envMapIntensity: 1.25 } : { roughness: .3, metalness: .15 }), vidro: M({ transparent: true, opacity: .5, roughness: .08, envMapIntensity: 1 }), neon,
      fixo: M({ vertexColors: true, roughness: .42 }), janela: M({ color: lin('#bfeaff'), transparent: true, opacity: .42, roughness: .05, envMapIntensity: 1.1 }) };
  }
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _v = new T.Vector3(), _s = new T.Vector3(), _e = new T.Euler(), _c = new T.Color();
  const corLin = CORES.map(c => lin(c.hex));
  function matriz(p, esc){
    _q.setFromEuler(_e.set(0, p.r * Math.PI / 2, 0));
    _v.set(p.x + larg(p.t, p.r) / 2 - MEIO, p.y * LH, p.z + prof(p.t, p.r) / 2 - MEIO);
    return _m.compose(_v, _q, _s.setScalar(esc == null ? 1 : esc));
  }
  class Obra {
    constructor(pai, mats){ this.pai = pai; this.mats = mats; this.b = {}; this.refs = new Map(); }
    set(L){
      const g = {}; this.refs.clear();
      for (const p of L){
        const G = geometria(p.t), fin = CORES[p.c].fin;
        for (const parte in G){
          const mat = parte === 't' ? fin : parte === 'f' ? 'fixo' : parte === 'g' ? 'janela' : 'neon', k = p.t + parte + mat;
          (g[k] || (g[k] = { geo: G[parte], mat, tinge: parte === 't' || parte === 'n', L: [] })).L.push(p);
        }
      }
      for (const k in this.b) if (!g[k]) this.b[k].count = 0;
      for (const k in g){
        const q = g[k]; let m = this.b[k];
        if (!m || m.capacidade < q.L.length){
          if (m){ this.pai.remove(m); m.dispose(); }
          const cap = Math.max(8, Math.ceil(q.L.length * 1.6));
          m = this.b[k] = new T.InstancedMesh(q.geo, this.mats[q.mat], cap);
          if (q.tinge) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3); // o r128 criaria só com `count` cores
          m.capacidade = cap; m.frustumCulled = false; m.castShadow = q.mat !== 'janela' && q.mat !== 'vidro'; m.receiveShadow = true;
          if (q.mat === 'vidro' || q.mat === 'janela') m.renderOrder = 2;
          this.pai.add(m);
        }
        m.count = q.L.length;
        q.L.forEach((p, i) => {
          m.setMatrixAt(i, matriz(p)); if (q.tinge) m.setColorAt(i, corLin[p.c]);
          let r = this.refs.get(p); if (!r) this.refs.set(p, r = []); r.push([m, i, q.tinge]);
        });
        m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }
    escala(p, e){ const r = this.refs.get(p); if (r){ matriz(p, e); r.forEach(([m, i]) => { m.setMatrixAt(i, _m); m.instanceMatrix.needsUpdate = true; }); } }
    tinta(p, c){ const r = this.refs.get(p); if (r) r.forEach(([m, i, t]) => { if (t){ m.setColorAt(i, c); m.instanceColor.needsUpdate = true; } }); }
    fim(){ for (const k in this.b){ this.pai.remove(this.b[k]); this.b[k].dispose(); } this.b = {}; }
  }

  /* ===== Cena ===== */
  const cv = $('c'), view = cv.parentElement;
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
  catch(e){ $('cx').innerHTML = '<h2>Sem 3D neste navegador</h2><p>Ative a aceleração gráfica (WebGL) ou abra em outro navegador para montar.</p>'; return; }
  R.outputEncoding = T.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, .1, 400);
  const env = (() => {
    const s = new T.Scene(), g = new T.SphereGeometry(10, 24, 16), P = g.attributes.position, c = [];
    const a = lin('#ffffff'), b = lin('#9fd0ff'), d = lin('#d9c4a8');
    for (let i = 0; i < P.count; i++){ const y = P.getY(i) / 10; _c.copy(b).lerp(y > 0 ? a : d, Math.min(1, Math.abs(y) * 1.4)); c.push(_c.r, _c.g, _c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    [[4, 6, 3], [-5, 5, -3]].forEach(p => { const m = new T.Mesh(new T.PlaneGeometry(4, 4), new T.MeshBasicMaterial({ color: new T.Color(5, 5, 5), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); });
    const pm = new T.PMREMGenerator(R), t = pm.fromScene(s, .03).texture; pm.dispose(); return t;
  })();
  const mats = materiais(env), obra = new Obra(cena, mats);
  const hemi = new T.HemisphereLight('#ffffff', '#ffffff', .7), sol = new T.DirectionalLight('#ffffff', 1);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; sol.shadow.radius = 3;
  cena.add(hemi, sol, sol.target);
  let cenario = null, nuvens = [], ar = null;
  const sombra = () => { R.shadowMap.needsUpdate = true; };

  const sorteio = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const bolinha = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); return new T.CanvasTexture(c); })();
  function malhas(E, pai){
    const G = E.fim();
    if (G.f) pai.add(new T.Mesh(G.f, new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 })));
    if (G.l) pai.add(new T.Mesh(G.l, new T.MeshBasicMaterial({ vertexColors: true })));
  }
  function montarCena(){
    if (cenario){ cena.remove(cenario); cenario.traverse(o => { if (o.isMesh || o.isPoints){ if (!o.userData.fica) o.geometry.dispose(); o.material.dispose(); } }); }
    cenario = new T.Group(); cena.add(cenario); nuvens = []; ar = null;
    const D = CENARIOS.find(c => c.id === est.cena) || CENARIOS[0], { w: BX, d: BZ } = mesaAtual(), B = Math.max(BX, BZ);
    const W = Math.max(1, B / 36), rnd = sorteio(7), RC = 200 * W; // nas mesas grandes o mundo em volta cresce junto
    cena.fog = new T.Fog('#ffffff', 70 * W, 190 * W); cena.fog.color.copy(lin(D.ceu[1])); cam.far = 400 * W; cam.updateProjectionMatrix();
    // céu
    const g = new T.SphereGeometry(RC, 32, 24), P = g.attributes.position, col = [], c0 = lin(D.ceu[0]), c1 = lin(D.ceu[1]), c2 = lin(D.ceu[2]);
    for (let i = 0; i < P.count; i++){ const y = Math.max(0, P.getY(i) / RC); _c.copy(c2).lerp(c1, Math.min(1, y / .16)); if (y > .16) _c.lerp(c0, Math.min(1, (y - .16) / .55)); col.push(_c.r, _c.g, _c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    cenario.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })));
    const chao = new T.Mesh(new T.CircleGeometry(195 * W, 48), new T.MeshStandardMaterial({ color: lin(D.chao), roughness: 1 }));
    chao.rotation.x = -Math.PI / 2; chao.position.y = -.75; chao.receiveShadow = true; cenario.add(chao);
    // mesa com pinos
    const M = new Malha();
    M.add('f', window.BB.caixa(BX + 2.2, .5, BZ + 2.2, .2), 0, -.52, 0, '#ffffff');
    M.add('f', window.BB.caixa(BX, .4, BZ, .06), 0, -.2, 0, D.mesa);
    const tampo = new T.Mesh(M.fim().f, new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, envMap: env, envMapIntensity: .35 })); tampo.receiveShadow = true; cenario.add(tampo);
    const pin = new T.InstancedMesh(window.BB.pino(), new T.MeshStandardMaterial({ color: lin(D.mesa), roughness: .45, envMap: env, envMapIntensity: .35 }), BX * BZ);
    pin.userData.fica = true; pin.receiveShadow = true; pin.frustumCulled = false;
    for (let i = 0; i < BX * BZ; i++) pin.setMatrixAt(i, _m.makeTranslation(i % BX + .5 - BX / 2, -.012, Math.floor(i / BX) + .5 - BZ / 2));
    cenario.add(pin);
    // horizonte e enfeites
    const E = new Malha(), esf = window.BB.esfera, fundo = FUNDOS[D.fundo] || FUNDOS.morros, enfeite = ENFEITES[D.enfeite];
    for (let i = 0; i < 22; i++){ const a = i / 22 * Math.PI * 2 + rnd() * .2, r = (88 + rnd() * 34) * W; fundo(E, Math.cos(a) * r, -2, Math.sin(a) * r, (13 + rnd() * 15) * W, D.morros[i % 3], i, rnd); }
    for (let i = 0; i < 46; i++){ const a = i * 2.39996 + rnd() * .3, r = B * .82 + 6 + Math.sqrt(i / 46) * 44 * W; enfeite(E, Math.cos(a) * r, -.75, Math.sin(a) * r, (.8 + rnd() * .9) * W, i, rnd); }
    if (D.astro === 'planetas') [[-70, 62, -110, 13, '#ff8fb8'], [85, 48, -95, 8, '#7fe0d0'], [20, 80, 120, 10, '#ffc86b']].forEach(([x, y, z, r, c]) => { E.add('f', esf(r * W, 28), x * W, y * W, z * W, c); const t = new T.TorusGeometry(r * 1.6 * W, r * .12 * W, 6, 40); t.scale(1, 1, .3); E.add('f', t, x * W, y * W, z * W, '#fff0c9', 1.25, .3); });
    if (D.noite){
      const pts = []; for (let i = 0; i < 500; i++){ const a = rnd() * Math.PI * 2, h = rnd(), q = Math.sqrt(1 - h * h); pts.push(Math.cos(a) * q * 185 * W, h * 185 * W, Math.sin(a) * q * 185 * W); }
      const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      cenario.add(new T.Points(pg, new T.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false })));
    } else if (!D.semNuvem) for (let i = 0; i < 9; i++){
      const n = new Malha(); [[0, 0, 3], [-3, -.5, 2.1], [3.1, -.4, 2.3], [1.2, 1.2, 2.2]].forEach(q => n.add('f', esf(q[2], 14), q[0], q[1], 0, '#ffffff'));
      const m = new T.Mesh(n.fim().f, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: lin('#8fa6c4'), emissiveIntensity: .45, fog: false }));
      const a = i / 9 * Math.PI * 2; m.position.set(Math.cos(a) * (80 + rnd() * 40) * W, (26 + rnd() * 26) * W, Math.sin(a) * (80 + rnd() * 40) * W); m.scale.setScalar((1 + rnd() * .9) * W); m.lookAt(0, m.position.y, 0);
      cenario.add(m); nuvens.push(m);
    }
    if (D.astro === 'lua'){ const m = new T.Mesh(esf(11 * W, 30), new T.MeshBasicMaterial({ color: lin('#fff3cf'), fog: false })); m.position.set(-75 * W, 62 * W, -120 * W); cenario.add(m); }
    malhas(E, cenario);
    // neve, folhas, bolhas…
    const A = ARES[D.cai];
    if (A){
      const n = 260, r = B * .6 + 26, h = 34 * W, pos = new Float32Array(n * 3), fase = Array.from({ length: n }, () => rnd() * 6.3), pg = new T.BufferGeometry();
      for (let i = 0; i < n; i++){ pos[i * 3] = (rnd() * 2 - 1) * r; pos[i * 3 + 1] = rnd() * h; pos[i * 3 + 2] = (rnd() * 2 - 1) * r; }
      pg.setAttribute('position', new T.BufferAttribute(pos, 3));
      const m = new T.Points(pg, new T.PointsMaterial({ color: lin(A.cor), size: A.tam * .7, map: bolinha, transparent: true, opacity: .85, depthWrite: false })); m.frustumCulled = false; cenario.add(m);
      ar = { anda(dt, ts){ for (let i = 0; i < n; i++){ const j = i * 3; pos[j] += Math.sin(ts / 900 + fase[i]) * A.b * dt; pos[j + 2] += Math.cos(ts / 1100 + fase[i]) * A.b * dt; pos[j + 1] += A.v * (.7 + fase[i] * .1) * dt; if (pos[j + 1] < 0) pos[j + 1] += h; else if (pos[j + 1] > h) pos[j + 1] -= h; } pg.attributes.position.needsUpdate = true; } };
    }
    hemi.color.copy(lin(D.noite ? '#b9b4ff' : '#ffffff')); hemi.groundColor.copy(lin(D.chao)); hemi.intensity = D.amb * .56; sol.color.copy(lin(D.sol)); sol.intensity = D.noite ? .5 : .66;
    sol.position.set(20, 40, 24).multiplyScalar(W); const s = sol.shadow.camera, q = B * .75 + 8; s.left = s.bottom = -q; s.right = s.top = q; s.near = 1; s.far = 110 * W; s.updateProjectionMatrix();
    const px = B > 40 && matchMedia('(pointer:fine)').matches ? 4096 : 2048; if (sol.shadow.mapSize.x !== px){ sol.shadow.mapSize.set(px, px); if (sol.shadow.map){ sol.shadow.map.dispose(); sol.shadow.map = null; } }
    sombra();
  }

  /* ===== Câmera ===== */
  const C = { th: .65, ph: .55, d: 24, x: 0, y: 1.5, z: 0 }, A = Object.assign({}, C);
  function limita(){
    C.ph = Math.max(.06, Math.min(1.5, C.ph)); const m = mesaAtual(), a = m.w / 2, b = m.d / 2; C.d = Math.max(5, Math.min(Math.max(62, a * 3.2), C.d));
    C.x = Math.max(-a, Math.min(a, C.x)); C.z = Math.max(-b, Math.min(b, C.z)); C.y = Math.max(0, Math.min(ALT * LH, C.y));
  }
  function camera(dt){
    const k = 1 - Math.exp(-dt * 12); for (const q in C) A[q] += (C[q] - A[q]) * k;
    cam.position.set(A.x + Math.sin(A.th) * Math.cos(A.ph) * A.d, A.y + Math.sin(A.ph) * A.d, A.z + Math.cos(A.th) * Math.cos(A.ph) * A.d);
    cam.lookAt(A.x, A.y, A.z);
  }
  function desloca(dx, dy){
    const k = C.d * .0016, s = Math.sin(C.th), c = Math.cos(C.th);
    C.x -= dx * k * c; C.z += dx * k * s;
    C.x -= dy * k * s * Math.sin(C.ph); C.z -= dy * k * c * Math.sin(C.ph); C.y += dy * k * Math.cos(C.ph); limita();
  }
  /* Enquadra a criação inteira */
  function enquadra(L){
    if (!L.length){ C.x = C.z = 0; C.y = 1.5; C.d = Math.max(mesaAtual().w, mesaAtual().d) * 1.45; limita(); return; }
    let a = 99, b = 0, c = 99, d = 0, h = 0;
    L.forEach(p => { a = Math.min(a, p.x); b = Math.max(b, p.x + larg(p.t, p.r)); c = Math.min(c, p.z); d = Math.max(d, p.z + prof(p.t, p.r)); h = Math.max(h, (p.y + TIPOS[p.t].h) * LH); });
    C.x = (a + b) / 2 - MEIO; C.z = (c + d) / 2 - MEIO; C.y = h * .42;
    C.d = Math.max(9, Math.hypot(b - a, h, d - c) * 1.35 / Math.min(1, Math.max(.55, cam.aspect)) * (1 + .75 * doca / Math.max(1, view.clientHeight))); limita();
  }

  /* ===== Mira: anda pela grade e devolve a casa e a face atingidas ===== */
  const raio = new T.Raycaster(), ndc = new T.Vector2();
  function mira(px, py){
    const b = cv.getBoundingClientRect();
    ndc.set((px - b.left) / b.width * 2 - 1, -(py - b.top) / b.height * 2 + 1); raio.setFromCamera(ndc, cam);
    const o = [raio.ray.origin.x + MEIO, raio.ray.origin.y / LH, raio.ray.origin.z + MEIO], d = [raio.ray.direction.x, raio.ray.direction.y / LH, raio.ray.direction.z];
    const mx = [LADO, ALT, LADO]; let t0 = 0, t1 = 1e9, eixo = -1;
    for (let i = 0; i < 3; i++){
      if (Math.abs(d[i]) < 1e-9){ if (o[i] < 0 || o[i] > mx[i]) return null; continue; }
      let a = -o[i] / d[i], c = (mx[i] - o[i]) / d[i]; if (a > c) [a, c] = [c, a];
      if (a > t0){ t0 = a; eixo = i; } t1 = Math.min(t1, c);
    }
    if (t0 > t1) return null;
    const p = [0, 1, 2].map(i => Math.max(0, Math.min(mx[i] - 1, Math.floor(o[i] + d[i] * (t0 + 1e-6))))), st = d.map(Math.sign), n = [0, 0, 0];
    const tm = d.map((v, i) => Math.abs(v) < 1e-9 ? 1e9 : ((st[i] > 0 ? p[i] + 1 : p[i]) - o[i]) / v), td = d.map(v => Math.abs(v) < 1e-9 ? 1e9 : Math.abs(1 / v));
    if (eixo >= 0) n[eixo] = -st[eixo];
    let t = t0;
    for (let k = 0; k < LADO * 2 + ALT; k++){
      const q = ocup[ix(p[0], p[1], p[2])];
      if (q) return { p: q, y: p[1], n: n.slice(), hx: o[0] + d[0] * t, hz: o[2] + d[2] * t };
      const i = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : (tm[1] < tm[2] ? 1 : 2);
      t = tm[i]; p[i] += st[i]; tm[i] += td[i]; n[0] = n[1] = n[2] = 0; n[i] = -st[i];
      if (i === 1 && p[1] < 0){
        const hx = o[0] + d[0] * t, hz = o[2] + d[2] * t, a = lim();
        return hx < a.x0 - .8 || hz < a.z0 - .8 || hx > a.x1 + .8 || hz > a.z1 + .8 ? null : { p: null, y: -1, n: [0, 1, 0], hx, hz };
      }
      if (p[i] < 0 || p[i] >= mx[i]) return null;
    }
    return null;
  }
  /* Onde a peça da mão encaixa a partir da mira */
  function alvo(h){
    const t = sel.t, r = sel.r, W = larg(t, r), D = prof(t, r), H = TIPOS[t].h, a = lim();
    const p = { t, r, c: sel.c, x: Math.round(h.hx + h.n[0] * W / 2 - W / 2), z: Math.round(h.hz + h.n[2] * D / 2 - D / 2), y: 0 };
    p.x = Math.max(a.x0, Math.min(a.x1 - W, p.x)); p.z = Math.max(a.z0, Math.min(a.z1 - D, p.z));
    const tenta = [];
    if (h.n[1] > 0) for (let y = h.y + 1; y < Math.min(ALT, h.y + 14); y++) tenta.push(y);
    else if (h.n[1] < 0){ for (let y = h.y - H; y >= Math.max(0, h.y - H - 8); y--) tenta.push(y); }
    else { tenta.push(h.y, h.p.y); for (let y = h.y - 1; y >= 0; y--) tenta.push(y); for (let y = h.y + 1; y < Math.min(ALT, h.y + 14); y++) tenta.push(y); }
    for (const y of tenta){ p.y = y; if (cabe(p)) return { p, ok: true }; }
    p.y = Math.max(0, tenta[0] || 0); return { p, ok: false };
  }
  const reflexo = p => ({ t: p.t, c: p.c, r: TIPOS[p.t].diag ? 3 - p.r : ((TIPOS[p.t].vira ? 6 : 4) - p.r) % 4, x: LADO - p.x - larg(p.t, p.r), y: p.y, z: p.z });

  /* Fantasma e contorno */
  const fGrupo = new T.Group(); cena.add(fGrupo);
  const fMat = [0, 1].map(() => new T.MeshStandardMaterial({ transparent: true, opacity: .62, roughness: .4, depthWrite: true }));
  const fMesh = [0, 1].map(i => { const m = new T.Mesh(geometria(0).t, fMat[i]); m.visible = false; m.renderOrder = 3; fGrupo.add(m); return m; });
  const borda = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), new T.LineBasicMaterial({ color: '#ffffff' })); borda.visible = false; cena.add(borda);
  function fantasma(i, p, ok){
    const m = fMesh[i]; m.visible = !!p; if (!p) return;
    const G = geometria(p.t); m.geometry = G.t || G.f; matriz(p).decompose(m.position, m.quaternion, m.scale);
    fMat[i].color.copy(ok ? corLin[p.c] : lin('#ff2a3d')); fMat[i].opacity = ok ? .66 : .4;
  }
  function limpaMira(){ fantasma(0); fantasma(1); borda.visible = false; }

  /* ===== Jogada ===== */
  const sel = { t: IDX.b22, c: 0, r: 0 };
  let ferr = 'por', volta = null, espelho = false, feitos = [], refeitos = [], mouse = null, animas = [], estr = { soltas: [], tortas: [] };
  const usadas = t => mesa.reduce((s, p) => s + (p.t === t ? 1 : 0), 0);
  const resta = t => (est.dono[TIPOS[t].id] || 0) - usadas(t);

  function aplica(tira, poe){
    tira.forEach(p => { marca(p, false); mesa.splice(mesa.indexOf(p), 1); });
    poe.forEach(p => { marca(p, true); mesa.push(p); animas.push({ p, t: 0 }); });
    refaz();
  }
  function refaz(){ obra.set(mesa); estr = estrutura(); sombra(); salvaLogo(); hud(); }
  function faz(tira, poe){ aplica(tira, poe); feitos.push([tira, poe]); if (feitos.length > 200) feitos.shift(); refeitos = []; hud(); }
  function desfaz(){ const o = feitos.pop(); if (!o) return; refeitos.push(o); aplica(o[1], o[0]); S.sfx('flip'); remira(); }
  function refazer(){ const o = refeitos.pop(); if (!o) return; feitos.push(o); aplica(o[0], o[1]); S.sfx('flip'); remira(); }

  const centro = p => [p.x + larg(p.t, p.r) / 2 - MEIO, (p.y + TIPOS[p.t].h / 2) * LH, p.z + prof(p.t, p.r) / 2 - MEIO];
  function usar(px, py, f){
    const h = mira(px, py); if (!h) return;
    f = f || ferr;
    if (f === 'por'){
      if (resta(sel.t) < 1){ S.sfx('error'); S.toast('Acabou: ' + TIPOS[sel.t].nome + '. Compre mais na loja ou retire uma da mesa.'); return; }
      if (mesa.length >= maxP()){ S.sfx('error'); S.toast('A mesa chegou ao limite de ' + fmt(maxP()) + ' peças.' + (maxP() < 2200 ? ' Numa mesa maior cabem mais.' : '')); return; }
      const a = alvo(h); if (!a.ok){ S.sfx('error'); S.toast('Não encaixa aqui. Procure um pino livre.'); return; }
      const L = [a.p];
      if (espelho){ const q = reflexo(a.p); marca(a.p, true); if ((q.x !== a.p.x || q.r !== a.p.r) && resta(sel.t) > 1 && mesa.length + 1 < maxP() && cabe(q)) L.push(q); marca(a.p, false); }
      faz([], L);
      S.sfx('clack', .8, .8 + Math.min(1, a.p.y / 30)); S.fx.vibrar(12);
      L.forEach(p => { const c = centro(p); faisca(c[0], p.y * LH + .1, c[2], CORES[p.c].hex, 7); });
      if (volta){ const v = volta; volta = null; ferramenta(v); }
    } else {
      if (!h.p){ return; }
      const L = [h.p];
      if (espelho && f !== 'mover'){ const q = reflexo(h.p), m = mesa.find(p => p !== h.p && p.t === q.t && p.x === q.x && p.y === q.y && p.z === q.z && p.r === q.r); if (m) L.push(m); }
      if (f === 'tirar'){ faz(L, []); S.sfx('flip', 1, .9); L.forEach(p => { const c = centro(p); faisca(c[0], c[1], c[2], CORES[p.c].hex, 6); }); S.fx.vibrar(8); }
      else if (f === 'pintar'){ const M = L.filter(p => p.c !== sel.c); if (M.length){ faz(M, M.map(p => Object.assign({}, p, { c: sel.c }))); S.sfx('card', 1, 1.3); } }
      else { Object.assign(sel, { t: h.p.t, c: h.p.c, r: h.p.r }); faz([h.p], []); S.sfx('sling'); bandeja(); volta = 'mover'; ferramenta('por', true); S.toast('Clique no novo lugar da peça.'); }
    }
    remira();
  }
  function remira(){
    limpaMira(); if (!mouse || !iniciado || !$('ov').hidden) return;
    const h = mira(mouse[0], mouse[1]); if (!h) return;
    if (ferr === 'por'){
      const a = alvo(h), tem = resta(sel.t) > 0; fantasma(0, a.p, a.ok && tem);
      if (espelho && a.ok){ const q = reflexo(a.p); if (q.x !== a.p.x || q.r !== a.p.r) fantasma(1, q, cabe(q) && resta(sel.t) > 1); }
    } else if (h.p){
      const p = h.p, c = centro(p); borda.visible = true; borda.position.set(c[0], c[1], c[2]);
      borda.scale.set(larg(p.t, p.r) + .06, TIPOS[p.t].h * LH + .06, prof(p.t, p.r) + .06); borda.material.color.set(ferr === 'tirar' ? '#ff3b4e' : '#ffffff');
    }
  }

  /* ===== Entrada ===== */
  const dedos = new Map(); let arr = null;
  cv.addEventListener('pointerdown', e => {
    if (!iniciado) return;
    try { cv.setPointerCapture(e.pointerId); } catch(err){}
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 1) arr = { x: e.clientX, y: e.clientY, b: e.button, mexeu: false, shift: e.shiftKey, toque: e.pointerType !== 'mouse' };
    else { if (arr) arr.mexeu = true; const [a, b] = [...dedos.values()]; arr.dist = Math.hypot(a[0] - b[0], a[1] - b[1]); arr.cx = (a[0] + b[0]) / 2; arr.cy = (a[1] + b[1]) / 2; }
  });
  cv.addEventListener('pointermove', e => {
    if (!iniciado) return;
    const d = dedos.get(e.pointerId);
    if (!d){ if (e.pointerType === 'mouse'){ mouse = [e.clientX, e.clientY]; pedeMira = true; } return; }
    const dx = e.clientX - d[0], dy = e.clientY - d[1];
    if (dedos.size > 1){
      dedos.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...dedos.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
      C.d *= arr.dist / Math.max(20, q); desloca(cx - arr.cx, cy - arr.cy); arr.dist = Math.max(20, q); arr.cx = cx; arr.cy = cy; return;
    }
    if (!arr.mexeu && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < (arr.toque ? 10 : 6)) return;
    if (!arr.mexeu){ arr.mexeu = true; limpaMira(); }
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (arr.b === 2 || arr.b === 1 || arr.shift) desloca(dx, dy); else { C.th -= dx * .0065; C.ph += dy * .0055; limita(); }
  });
  function solta(e){
    if (!dedos.has(e.pointerId)) return; dedos.delete(e.pointerId);
    if (dedos.size || !arr) return;
    const a = arr; arr = null; mouse = a.toque ? null : [e.clientX, e.clientY];
    if (e.type === 'pointerup' && !a.mexeu) usar(e.clientX, e.clientY, a.b === 2 ? 'tirar' : null); else pedeMira = true;
  }
  let pedeMira = false;
  cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
  cv.addEventListener('pointerleave', () => { if (!dedos.size){ mouse = null; limpaMira(); } });
  cv.addEventListener('wheel', e => { if (!iniciado) return; e.preventDefault(); C.d *= Math.exp(Math.max(-90, Math.min(90, e.deltaY)) * .0016); limita(); pedeMira = true; }, { passive: false });
  ['cores', 'pecas'].forEach(id => $(id).addEventListener('wheel', e => { if (!e.deltaX){ e.preventDefault(); $(id).scrollLeft += e.deltaY; } }, { passive: false }));

  const teclas = new Set();
  const CAMS = { ArrowUp: 1, KeyW: 1, ArrowDown: 1, KeyS: 1, ArrowLeft: 1, KeyA: 1, ArrowRight: 1, KeyD: 1 };
  window.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input')) return;
    if (e.code === 'Escape' && !$('ov').hidden && fechavel){ fecha(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || !iniciado || !$('ov').hidden) return;
    if (CAMS[e.code]){ teclas.add(e.code); e.preventDefault(); return; }
    if (e.code === 'KeyZ'){ desfaz(); return; } if (e.code === 'KeyY'){ refazer(); return; }
    if (e.repeat) return;
    const f = { KeyB: 'por', KeyV: 'mover', KeyC: 'pintar', KeyX: 'tirar', Delete: 'tirar' }[e.code];
    if (f) ferramenta(f);
    else if (e.code === 'KeyR') gira(); else if (e.code === 'KeyQ') troca(-1); else if (e.code === 'KeyE') troca(1);
    else if (e.code === 'KeyM') alternaEspelho(); else if (e.code === 'KeyG') S.telaCheia.alternar();
  });
  window.addEventListener('keyup', e => teclas.delete(e.code)); window.addEventListener('blur', () => teclas.clear());

  /* ===== Interface ===== */
  function ferramenta(f, mantem){ ferr = f; if (!mantem) volta = null; document.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === (volta || f)))); remira(); }
  function gira(){ sel.r = (sel.r + 1) % 4; S.sfx('tick'); remira(); }
  function alternaEspelho(){ espelho = !espelho; $('bEsp').setAttribute('aria-pressed', String(espelho)); S.sfx('tick'); S.toast(espelho ? 'Espelho ligado: o que você faz de um lado se repete do outro.' : 'Espelho desligado.'); remira(); }
  const minhas = () => TIPOS.map((t, i) => i).filter(i => est.dono[TIPOS[i].id] > 0);
  function troca(d){ const L = minhas(); sel.t = L[(L.indexOf(sel.t) + d + L.length) % L.length]; S.sfx('tick'); if (ferr !== 'por') ferramenta('por'); marcaSel(true); remira(); }
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.sfx('tick'); ferramenta(b.dataset.f); });
  $('bGira').onclick = gira; $('bEsp').onclick = alternaEspelho; $('bDes').onclick = desfaz; $('bRef').onclick = refazer;
  $('bLoja').onclick = () => loja('pecas'); $('bAlb').onclick = verAlbum; $('bEnc').onclick = encomendas; $('bVer').onclick = apresentar;
  $('hud').addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.blur(); });

  /* Fotos (peças da bandeja, loja e álbum) num segundo renderizador pequeno */
  let foto = null;
  function tiraFoto(tela, L, w, h, giro){
    if (!foto){
      const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.outputEncoding = T.sRGBEncoding;
      const s = new T.Scene(), l = new T.DirectionalLight('#ffffff', .85); l.position.set(3, 6, 5); s.add(l, new T.HemisphereLight('#ffffff', '#b9c4e0', .72));
      foto = { r, s, c: new T.PerspectiveCamera(28, 1, .1, 300), m: materiais(null) };
    }
    foto.r.setSize(w, h, false); tela.width = w; tela.height = h;
    const o = new Obra(foto.s, foto.m); o.set(L);
    let a = 99, b = 0, c = 99, d = 0, y0 = 99, y1 = 0;
    L.forEach(p => { a = Math.min(a, p.x); b = Math.max(b, p.x + larg(p.t, p.r)); c = Math.min(c, p.z); d = Math.max(d, p.z + prof(p.t, p.r)); y0 = Math.min(y0, p.y * LH); y1 = Math.max(y1, (p.y + TIPOS[p.t].h) * LH); });
    const alv = new T.Vector3((a + b) / 2 - MEIO, (y0 + y1) / 2, (c + d) / 2 - MEIO), q = Math.hypot(b - a, y1 - y0, d - c) / 2 + .1, g = giro == null ? .55 : giro;
    foto.c.aspect = w / h; foto.c.updateProjectionMatrix(); foto.c.position.set(Math.sin(g) * .87, .5, Math.cos(g) * .87).multiplyScalar(q / Math.sin(.244)).add(alv); foto.c.lookAt(alv);
    foto.r.render(foto.s, foto.c); tela.getContext('2d').drawImage(foto.r.domElement, 0, 0); o.fim();
  }
  const COR_FOTO = { arv: 'floresta', pin: 'floresta', pal: 'floresta', cac: 'limao', arb: 'floresta', ped: 'pedra', mur: 'pedra', sei: 'pedra', tor: 'pedra', mcu: 'pedra', tij: 'cereja', cha: 'cereja', cao: 'areia', gat: 'tangerina', pat: 'girassol', din: 'limao', lag: 'areia', rua: 'pedra' };
  const corDe = (t, c) => c != null ? c : COR_FOTO[TIPOS[t].id] ? CORES.findIndex(q => q.id === COR_FOTO[TIPOS[t].id]) : [0, 5, 2, 1, 6, 3][t % 6];
  const fotoPeca = (tela, t, c, px) => tiraFoto(tela, [{ t, x: MEIO, y: 0, z: MEIO, r: 0, c: corDe(t, c) }], px, px);
  /* Fotos em fila, algumas por quadro e as que estão na tela primeiro, para a loja e a paleta não travarem; L = [tela, dado]; uma fila nova com o mesmo nome cancela a anterior */
  const filas = {};
  const naTela = ([c]) => { const a = c.getBoundingClientRect(), b = view.getBoundingClientRect(); return a.width && a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right; };
  function emFila(nome, L, faz){
    const eu = filas[nome] = {}, passo = () => { const t0 = performance.now(); while (L.length && performance.now() - t0 < 10) faz(L.splice(Math.max(0, L.findIndex(naTela)), 1)[0]); if (L.length) requestAnimationFrame(() => { if (filas[nome] === eu) passo(); }); };
    passo();
  }
  const vistas = {}; // fotos prontas da loja (peças e cenários)
  function fotoPronta(tela, k, faz){ const o = vistas[k] || (vistas[k] = document.createElement('canvas')); if (!o.dataset.ok){ faz(o); o.dataset.ok = 1; } tela.width = o.width; tela.height = o.height; tela.getContext('2d').drawImage(o, 0, 0); }
  /* Amostra do cenário: alguns enfeites e o horizonte; o céu e o chão são o fundo em CSS */
  function fotoCena(tela, D){
    fotoPeca(tela, 0, 0, 8); // garante o renderizador de fotos
    const E = new Malha(), rnd = sorteio(7), g = new T.Group(), w = 320, h = 190;
    for (let i = 0; i < 5; i++) (FUNDOS[D.fundo] || FUNDOS.morros)(E, (i - 2) * 24, -2, -92 - i % 2 * 8, 13, D.morros[i % 3], [1, 4, 2, 8, 3][i], rnd);
    for (let i = 0; i < 7; i++) ENFEITES[D.enfeite](E, (i - 3) * 4.7, -.75, -15 - i % 2 * 5, 1.05, i, rnd);
    malhas(E, g); foto.s.add(g); foto.r.setSize(w, h, false); tela.width = w; tela.height = h;
    foto.c.aspect = w / h; foto.c.updateProjectionMatrix(); foto.c.position.set(0, 5, 19); foto.c.lookAt(0, 2.6, -16);
    foto.r.render(foto.s, foto.c); tela.getContext('2d').drawImage(foto.r.domElement, 0, 0); foto.s.remove(g); g.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
  }

  function paleta(){
    const el = $('cores'); el.innerHTML = '';
    CORES.forEach((c, i) => {
      if (!est.cores.includes(c.id)) return;
      const b = document.createElement('button'); b.className = 'cb ' + c.fin + '-c' + (i === sel.c ? ' on' : ''); b.style.backgroundColor = c.hex; b.style.setProperty('--n', c.hex); b.title = c.nome; b.setAttribute('aria-label', c.nome); b.dataset.c = i;
      b.onclick = () => { sel.c = i; S.sfx('tick', 1, 1.2); el.querySelectorAll('.cb').forEach(q => q.classList.toggle('on', q === b)); fotosBandeja(); remira(); };
      el.appendChild(b);
    });
  }
  let bot = {};
  function bandeja(){
    const el = $('pecas'); el.innerHTML = ''; bot = {};
    minhas().forEach(i => {
      const b = document.createElement('button'); b.className = 'pb'; b.title = TIPOS[i].nome; b.innerHTML = '<canvas></canvas><b></b>';
      b.onclick = () => { if (resta(i) < 1){ loja('pecas', i); return; } sel.t = i; S.sfx('tick'); if (ferr !== 'por' || volta) ferramenta('por'); marcaSel(); remira(); };
      el.appendChild(b); bot[i] = b;
    });
    const m = document.createElement('button'); m.className = 'pb mais'; m.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Comprar'; m.onclick = () => loja('pecas'); el.appendChild(m);
    fotosBandeja(); marcaSel(true); hud(); paleta();
  }
  function fotosBandeja(){ emFila('bandeja', Object.keys(bot).map(i => [bot[i].firstChild, +i]), ([c, i]) => fotoPeca(c, i, sel.c, 128)); }
  function marcaSel(rola){
    for (const i in bot) bot[i].classList.toggle('on', +i === sel.t);
    const b = bot[sel.t]; if (b && rola){ const e = $('pecas'); e.scrollLeft = b.offsetLeft - e.clientWidth / 2 + 34; }
    $('nomePeca').textContent = TIPOS[sel.t].nome;
  }
  function hud(){
    if (!iniciado) return;
    const conta = {}; mesa.forEach(p => { conta[p.t] = (conta[p.t] || 0) + 1; });
    for (const i in bot){ const q = (est.dono[TIPOS[i].id] || 0) - (conta[i] || 0); bot[i].lastChild.textContent = q; bot[i].classList.toggle('zero', q < 1); bot[i].setAttribute('aria-label', TIPOS[i].nome + ', restam ' + q); }
    $('hMo').textContent = fmt(est.moedas); $('hPe').innerHTML = mesa.length + ' <small>' + (mesa.length === 1 ? 'peça na mesa' : 'peças na mesa') + '</small>';
    $('bDes').disabled = !feitos.length; $('bRef').disabled = !refeitos.length; $('bVer').disabled = !mesa.length;
    const s = estr.soltas.length, al = $('alerta'); al.hidden = !s && !estr.tortas.length;
    if (!al.hidden) al.textContent = s ? (s === 1 ? '1 peça solta no ar' : s + ' peças soltas no ar') : 'Está pendendo: apoie melhor a base';
    $('sRec').textContent = fmt(S.store.get(K + 'recorde', 0)); $('sCri').textContent = fmt(est.criacoes); $('sEnc').textContent = est.feitas.length + '/' + ENCOMENDAS.length;
    $('sPec').textContent = fmt(Object.values(est.dono).reduce((a, b) => a + b, 0));
  }
  function ganha(v){ est.moedas += v; const e = $('hMo'); e.classList.remove('sobe'); void e.offsetWidth; e.classList.add('sobe'); hud(); }

  /* ===== Janelas ===== */
  let fechavel = true;
  function janela(html, cls, trava){ const c = $('cx'); c.className = 'result ' + (cls || ''); c.innerHTML = html; fechavel = !trava; $('ov').classList.toggle('leve', cls === 'inicio'); $('ov').hidden = false; $('ov').scrollTop = 0; limpaMira(); teclas.clear(); c.querySelectorAll('[data-fecha]').forEach(b => b.onclick = fecha); }
  function fecha(){ $('ov').hidden = true; $('cx').innerHTML = ''; if (document.activeElement) document.activeElement.blur(); remira(); }
  $('ov').addEventListener('pointerdown', e => { if (e.target === $('ov') && fechavel) fecha(); });
  const cab = t => `<div class="jt"><h2>${t}</h2><span class="moeda">${fmt(est.moedas)}</span><button class="btn" data-fecha>Fechar</button></div>`;
  function paga(v){ if (est.moedas < v){ S.sfx('error'); S.toast('Faltam ' + fmt(v - est.moedas) + ' moedas. Apresente uma criação para ganhar mais.'); return false; } est.moedas -= v; S.sfx('coin'); S.fx.vibrar(15); return true; }

  let categoria = 'Tudo';
  function loja(aba, foco){
    const abas = [['pecas', 'Peças'], ['cores', 'Cores'], ['cenas', 'Cenários'], ['mesa', 'Mesas']];
    const rol = $('ov').scrollTop, mesma = $('ov').dataset.aba === aba && !$('ov').hidden;
    janela(cab('Loja') + `<div class="seg">${abas.map(([k, n]) => `<button data-aba="${k}" aria-pressed="${k === aba}">${n}</button>`).join('')}</div><div id="lj"></div>`, 'jan');
    $('ov').dataset.aba = aba; const el = $('lj');
    $('cx').querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { S.sfx('tick'); loja(b.dataset.aba); });
    const item = (html, on) => { const d = document.createElement('div'); d.className = 'it' + (on ? ' on' : ''); d.innerHTML = html; return d; };
    const depois = () => { salva(); loja(aba); };
    if (aba === 'pecas'){
      if (foco != null) categoria = 'Tudo';
      const cats = ['Tudo', ...new Set(TIPOS.map(t => t.cat))];
      el.innerHTML = `<div class="reqs" style="margin-bottom:12px">${cats.map(c => `<button class="btn${c === categoria ? ' primary' : ''}" style="padding:5px 11px;font-size:.78rem" data-cat="${c}">${c}</button>`).join('')}</div><div class="grade"></div>`;
      el.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { categoria = b.dataset.cat; S.sfx('tick'); loja('pecas'); });
      const gr = el.lastChild, fotos = [];
      TIPOS.map((t, i) => [t, i]).sort((a, b) => cats.indexOf(a[0].cat) - cats.indexOf(b[0].cat)).forEach(([t, i]) => {
        if (categoria !== 'Tudo' && t.cat !== categoria) return;
        const tem = est.dono[t.id] || 0, d = item(`<canvas></canvas><b>${t.nome}</b><small>${tem ? 'Você tem ' + tem : 'Formato novo'}</small><button class="btn moeda${est.moedas >= t.preco ? ' primary' : ''}">${t.preco} · +${PACOTE}</button>`, i === foco);
        fotos.push([d.firstChild, i]);
        const b = d.querySelector('.btn'); b.setAttribute('aria-label', `Comprar ${PACOTE} de ${t.nome} por ${t.preco} moedas`);
        b.onclick = () => { if (!paga(t.preco)) return; est.dono[t.id] = tem + PACOTE; sel.t = i; bandeja(); S.toast('+' + PACOTE + ' ' + t.nome); depois(); };
        gr.appendChild(d); if (i === foco) setTimeout(() => d.scrollIntoView({ block: 'center' }), 0);
      });
      emFila('loja', fotos, ([c, i]) => fotoPronta(c, 'p' + i, o => fotoPeca(o, i, null, 160)));
    } else if (aba === 'cores'){
      el.className = 'grade';
      CORES.forEach((c, i) => {
        if (!c.preco) return; const tem = est.cores.includes(c.id);
        const d = item(`<div class="amostra cb ${c.fin}-c" style="width:auto;height:58px;background-color:${c.hex};--n:${c.hex}"></div><b>${c.nome}</b><small>${{ normal: 'Cor sólida', vidro: 'Transparente', metal: 'Brilho metálico', neon: 'Acende no escuro' }[c.fin]}</small><button class="btn${tem ? '' : ' moeda'}${!tem && est.moedas >= c.preco ? ' primary' : ''}" ${tem ? 'disabled' : ''}>${tem ? 'Na paleta' : c.preco}</button>`);
        d.querySelector('.btn').onclick = () => { if (tem || !paga(c.preco)) return; est.cores.push(c.id); sel.c = i; bandeja(); S.toast(c.nome + ' entrou na sua paleta.'); depois(); };
        el.appendChild(d);
      });
    } else if (aba === 'cenas'){
      el.className = 'grade larga'; const fotos = [];
      CENARIOS.forEach(c => {
        const tem = est.cenas.includes(c.id), uso = est.cena === c.id;
        const d = item(`<div class="amostra cena" style="background:linear-gradient(180deg,${c.ceu[0]},${c.ceu[1]} 45%,${c.ceu[2]} 64%,${c.chao} 64%)"><canvas></canvas></div><b>${c.nome}</b><button class="btn${tem ? '' : ' moeda'}${!uso && (tem || est.moedas >= c.preco) ? ' primary' : ''}" ${uso ? 'disabled' : ''}>${uso ? 'Em uso' : tem ? 'Usar' : c.preco}</button>`, uso);
        d.querySelector('.btn').onclick = () => { if (uso || (!tem && !paga(c.preco))) return; if (!tem) est.cenas.push(c.id); est.cena = c.id; montarCena(); hud(); depois(); };
        el.appendChild(d); fotos.push([d.querySelector('canvas'), c]);
      });
      emFila('loja', fotos, ([t, c]) => fotoPronta(t, 'c' + c.id, o => fotoCena(o, c)));
    } else {
      el.className = 'grade';
      MESAS.forEach(m => {
        const tem = est.tampos.includes(m.id), uso = mesaAtual() === m, u = 100 / LADO;
        const d = item(`<div class="amostra planta"><i style="width:${m.w * u}%;height:${m.d * u}%"></i></div><b>${m.nome}</b><small>${m.w}×${m.d} · ${fmt(m.w * m.d)} pinos</small><button class="btn${tem ? '' : ' moeda'}${!uso && (tem || est.moedas >= m.preco) ? ' primary' : ''}" ${uso ? 'disabled' : ''}>${uso ? 'Em uso' : tem ? 'Usar' : fmt(m.preco)}</button>`, uso);
        d.querySelector('.btn').onclick = () => {
          if (uso) return;
          if (!cabeNa(mesa, m)){ S.sfx('error'); S.toast('A criação da mesa não cabe nesse tamanho. Guarde no álbum ou tire as peças da borda.'); return; }
          if (!tem){ if (!paga(m.preco)) return; est.tampos.push(m.id); S.toast(m.nome + ': mais espaço para criar!'); } else S.sfx('tick');
          est.tampo = m.id; montarCena(); enquadra(mesa); hud(); depois();
        };
        el.appendChild(d);
      });
    }
    if (mesma && foco == null) $('ov').scrollTop = rol;
  }

  let tema = 'Todas';
  const brindeTxt = q => Object.entries(q.brinde).map(([id, v]) => '+' + v + ' ' + TIPOS[IDX[id]].nome).join(' · ');
  /* As mais perto de ficar prontas com a criação da mesa vêm primeiro; as entregues ficam no aviso próprio */
  function encomendas(){
    const e = avaliar(), feita = q => est.feitas.includes(q.id), perto = q => q.req.reduce((s, r) => s + Math.min(1, r.v(e) / r.q), 0) / q.req.length;
    const abertas = ENCOMENDAS.filter(q => !feita(q)), da = t => t === 'Todas' ? abertas : t === 'Entregues' ? ENCOMENDAS.filter(feita) : abertas.filter(q => q.tema === t);
    janela(cab('Encomendas') + `<div class="reqs temas">${['Todas', ...new Set(ENCOMENDAS.map(q => q.tema)), 'Entregues'].map(t => `<button class="btn${t === tema ? ' primary' : ''}" aria-pressed="${t === tema}" data-tema="${t}">${t} · ${da(t).length}</button>`).join('')}</div><div class="enc"></div>`, 'jan'); const el = $('cx').lastChild;
    $('cx').querySelectorAll('[data-tema]').forEach(b => b.onclick = () => { tema = b.dataset.tema; S.sfx('tick'); encomendas(); });
    const L = da(tema).map(q => [q, perto(q)]).sort((a, b) => b[1] - a[1] || a[0].premio - b[0].premio);
    if (!L.length) el.innerHTML = `<p class="vazio">${tema === 'Entregues' ? 'Nenhuma encomenda entregue ainda. Monte uma e toque em Apresentar.' : 'Você entregou todas daqui!'}</p>`;
    L.forEach(([q]) => {
      const f = feita(q), d = document.createElement('div'); d.className = 'it' + (f ? ' feita' : '');
      d.innerHTML = `<div class="cab"><b>${q.nome}</b><span class="premio ${f ? '' : 'moeda'}">${f ? 'Entregue' : fmt(q.premio)}</span></div><small>${q.quem}: “${q.fala}”</small>` + (f ? '' : `<small class="brinde">Brinde: ${brindeTxt(q)}</small><div class="reqs">${q.req.map(r => { const v = r.v(e); return `<span class="${v >= r.q ? 'ok' : ''}">${r.txt} · ${Math.min(v, r.q)}/${r.q}</span>`; }).join('')}</div>`);
      el.appendChild(d);
    });
  }

  /* ===== Apresentação ===== */
  let cine = 0;
  function apresentar(){
    if (!mesa.length || cine) return;
    const e = avaliar();
    if (!e.ok){
      S.sfx('error');
      const l = (ok, t, v) => `<li class="${ok ? '' : 'nao'}">${t}<b>${v}</b></li>`;
      janela(`<div class="eyebrow">Quase lá</div><h2>Falta pouco para valer moedas</h2><ul class="crit">${l(e.n >= 10, 'Pelo menos 10 peças', e.n + '/10')}${l(e.formatos >= 2, 'Pelo menos 2 formatos', e.formatos + '/2')}${l(e.cores >= 2, 'Pelo menos 2 cores', e.cores + '/2')}${l(e.alt >= 3, 'Altura de 3 placas', Math.min(e.alt, 3) + '/3')}${l(!e.soltas.length, 'Tudo encaixado', e.soltas.length ? e.soltas.length + ' solta' + (e.soltas.length > 1 ? 's' : '') : 'sim')}${l(!e.tortas.length, 'Fica em pé sem tombar', e.tortas.length ? 'não' : 'sim')}</ul><div class="row"><button class="btn primary" data-fecha>Continuar montando</button></div>`, 'fim');
      return;
    }
    cine = calmo() ? .01 : 2.6; $('hud').hidden = true; limpaMira(); tamanho(); enquadra(mesa); C.ph = .42; S.sfx('power');
    setTimeout(() => { cine = 0; $('hud').hidden = false; tamanho(); resultado(e); }, cine * 1000);
  }
  function resultado(e){
    const d = digital(mesa), igual = parecida(d), ja = Math.max(est.pago, igual ? igual.v : 0), ganho = Math.max(0, e.pontos - ja);
    const enc = ENCOMENDAS.filter(q => !est.feitas.includes(q.id) && q.req.every(r => r.v(e) >= r.q)), premio = enc.reduce((s, q) => s + q.premio, 0);
    est.pago = Math.max(ja, e.pontos); est.criacoes++;
    if (igual){ igual.s = d; igual.v = est.pago; } else { est.pagos.push({ s: d, v: est.pago }); if (est.pagos.length > 60) est.pagos.shift(); }
    enc.forEach(q => { est.feitas.push(q.id); for (const id in q.brinde) est.dono[id] = (est.dono[id] || 0) + q.brinde[id]; });
    if (enc.length) bandeja();
    const rec = S.store.get(K + 'recorde', 0), novoRec = e.pontos > rec; if (novoRec) S.store.set(K + 'recorde', e.pontos);
    ganha(ganho + premio); salva();
    S.sfx('win'); if (ganho + premio) setTimeout(() => S.sfx('coin'), 500); festa(); S.fx.vibrar([20, 40, 20, 40, 60]);
    janela(`<div class="eyebrow">${novoRec ? 'Sua melhor criação!' : 'Criação aprovada'}</div>
      <div class="estrelas" role="img" aria-label="${e.estrelas} de 5 estrelas">${[0, 1, 2, 3, 4].map(i => `<svg viewBox="0 0 24 24" class="${i < e.estrelas ? 'on' : ''}" style="--i:${i}"><path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z"/></svg>`).join('')}</div>
      <div class="ganho"><span class="moeda"></span>+${fmt(ganho + premio)}</div>
      <ul class="crit">${e.linhas.map(l => `<li>${l.nome}: ${l.v}<b>+${l.pts}</b></li>`).join('')}${ja ? `<li>Já pago por esta criação<b>−${Math.min(ja, e.pontos)}</b></li>` : ''}${enc.map(q => `<li><span>Encomenda: ${q.nome}<small class="brinde">Brinde: ${brindeTxt(q)}</small></span><b>+${fmt(q.premio)}</b></li>`).join('')}</ul>
      <label class="campo">Nome da criação<input id="nm" maxlength="28" autocomplete="off" placeholder="Minha criação"></label>
      <div class="row"><button class="btn primary" id="rG">Guardar e montar outra</button><button class="btn" id="rC">Continuar esta</button></div>`, 'fim', true);
    const nm = $('nm'); nm.value = est.nome || ''; nm.oninput = () => { est.nome = nm.value.trim(); salvaLogo(); };
    $('rC').onclick = fecha;
    $('rG').onclick = () => {
      if (!guardaNoAlbum()) return;
      limpaMesa(); fecha(); S.toast('Guardada no álbum. As peças voltaram para a caixa!');
      if (S.anuncios && S.anuncios.intervalo) S.anuncios.intervalo('nova-criacao');
    };
  }

  /* ===== Álbum ===== */
  function guardaNoAlbum(){
    if (!mesa.length) return true;
    const i = album.findIndex(a => a.id === est.idA), r = { id: est.idA || Date.now(), nome: est.nome || 'Minha criação', p: guarda(mesa), pago: est.pago };
    if (i >= 0) album[i] = r;
    else { if (album.length >= ALBUM_MAX){ S.sfx('error'); S.toast('O álbum está cheio (' + ALBUM_MAX + '). Apague uma criação para guardar esta.'); return false; } album.unshift(r); }
    salvaAlbum(); return true;
  }
  function limpaMesa(L){
    if (L && !cabeNa(L, mesaAtual())){ const m = [...MESAS].sort((a, b) => est.tampos.includes(b.id) - est.tampos.includes(a.id) || a.w * a.d - b.w * b.d).find(m => cabeNa(L, m)); if (m){ est.tampo = m.id; montarCena(); } } // criação de uma mesa maior
    mesa.forEach(p => marca(p, false)); mesa = []; feitos = []; refeitos = []; animas = [];
    (L || []).forEach(p => { if (livre(p)){ marca(p, true); mesa.push(p); } });
    est.idA = 0; est.nome = ''; est.pago = 0; refaz(); if (L) enquadra(mesa); else { C.th = .65; C.ph = .55; enquadra([]); }
  }
  function verAlbum(){
    janela(cab('Álbum') + (mesa.length ? '<div class="row" style="justify-content:flex-start;margin-bottom:12px"><button class="btn primary" id="aG">Guardar a da mesa</button><button class="btn" id="aL">Esvaziar a mesa</button></div>' : '') + (album.length ? '<div class="grade"></div>' : '<p class="vazio">Nenhuma criação guardada ainda. Monte algo e guarde aqui para reabrir quando quiser.</p>'), 'jan');
    if ($('aG')) $('aG').onclick = () => { if (!guardaNoAlbum()) return; limpaMesa(); salva(); S.sfx('card'); S.toast('Guardada. A mesa está livre.'); verAlbum(); };
    if ($('aL')) $('aL').onclick = ev => confirma(ev.target, 'Esvaziar mesmo?', () => { limpaMesa(); salva(); fecha(); });
    const gr = $('cx').querySelector('.grade'); if (!gr) return;
    album.forEach(a => {
      const L = abreTxt(a.p), d = document.createElement('div'); d.className = 'it' + (a.id === est.idA ? ' on' : '');
      d.innerHTML = `<canvas></canvas><b></b><small>${L.length} peças</small><button class="btn primary">${a.id === est.idA ? 'Na mesa' : 'Abrir'}</button><button class="btn">Apagar</button>`;
      d.querySelector('b').textContent = a.nome; if (L.length) tiraFoto(d.firstChild, L, 260, 260, .5);
      const [ab, ap] = d.querySelectorAll('.btn'); ab.disabled = a.id === est.idA;
      ab.onclick = () => { if (!guardaNoAlbum()) return; limpaMesa(L); est.idA = a.id; est.nome = a.nome; est.pago = a.pago || 0; salva(); S.sfx('shuffle'); fecha(); };
      ap.onclick = () => confirma(ap, 'Apagar mesmo?', () => { album = album.filter(q => q !== a); if (est.idA === a.id) est.idA = 0; salvaAlbum(); salva(); S.sfx('flip'); verAlbum(); });
      gr.appendChild(d);
    });
  }
  function confirma(b, txt, fn){ if (b.dataset.c){ fn(); return; } const o = b.textContent; b.dataset.c = 1; b.textContent = txt; setTimeout(() => { delete b.dataset.c; b.textContent = o; }, 2600); }

  /* ===== Partículas ===== */
  const NP = 170, PM = new T.InstancedMesh(window.BB.pino(), new T.MeshStandardMaterial({ roughness: .4 }), NP), parts = []; PM.frustumCulled = false; PM.instanceColor = new T.InstancedBufferAttribute(new Float32Array(NP * 3), 3); PM.count = 0; cena.add(PM);
  function solto(x, y, z, vx, vy, vz, hex, e, vida){ if (parts.length < NP && !calmo()) parts.push({ x, y, z, vx, vy, vz, c: lin(hex), e, v: vida, g: Math.random() * 6 }); }
  function faisca(x, y, z, hex, n){ for (let i = 0; i < n; i++){ const a = Math.random() * 6.3; solto(x, y, z, Math.cos(a) * 3.2, 2 + Math.random() * 2.5, Math.sin(a) * 3.2, hex, .45, .6); } }
  function festa(){ for (let i = 0; i < 150; i++){ const a = Math.random() * 6.3, r = Math.random() * 5; solto(C.x + Math.cos(a) * 4, C.y + 2, C.z + Math.sin(a) * 4, Math.cos(a) * r, 7 + Math.random() * 8, Math.sin(a) * r, CORES[i % 10].hex, 1 + Math.random() * .5, 3); } }
  function particulas(dt){
    let j = 0;
    for (const p of parts){ p.v -= dt; if (p.v <= 0) continue; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05 && p.vy < 0){ p.y = .05; p.vy *= -.4; p.vx *= .7; p.vz *= .7; } p.g += dt * 7; parts[j++] = p; }
    parts.length = j; PM.count = j; if (!j) return;
    parts.forEach((p, i) => { _q.setFromEuler(_e.set(p.g, p.g * .7, 0)); PM.setMatrixAt(i, _m.compose(_v.set(p.x, p.y, p.z), _q, _s.setScalar(p.e * Math.min(1, p.v * 2)))); PM.setColorAt(i, p.c); });
    PM.instanceMatrix.needsUpdate = true; PM.instanceColor.needsUpdate = true;
  }

  /* ===== Modelos montando sozinhos (abertura e demonstração) ===== */
  const vit = { i: 0, L: [], n: 0, t: 0, fim: 0 };
  function vitrine(dt){
    if (!vit.L.length){ vit.L = MODELOS[vit.i++ % MODELOS.length](); vit.L.sort((a, b) => a.y - b.y); vit.n = 0; vit.fim = 0; mesa.forEach(p => marca(p, false)); mesa = []; enquadra(vit.L); C.d *= 1.05; C.ph = .4; obra.set(mesa); }
    C.th += dt * .28; vit.t += dt;
    if (vit.n < vit.L.length){ while (vit.t > .13 && vit.n < vit.L.length){ vit.t -= .13; const p = vit.L[vit.n++]; marca(p, true); mesa.push(p); animas.push({ p, t: 0 }); obra.set(mesa); sombra(); } }
    else { if (!vit.fim) festa(); vit.fim += dt; if (vit.fim > 6) vit.L = []; }
  }

  /* ===== Laço ===== */
  let doca = 0, ant = 0, lento = 0, quad = 0, ratio = Math.min(window.devicePixelRatio || 1, 2); const vermelho = lin('#ff2038');
  function tamanho(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 52 : 42;
    doca = iniciado && !cine ? document.querySelector('.doca').offsetHeight : 0; // a doca (ou o convite de abertura) cobre a parte de baixo
    const sobe = iniciado ? doca * .4 : S.demo ? 0 : h * .17;
    if (sobe) cam.setViewOffset(w, h, 0, Math.round(sobe), w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix(); }
  new ResizeObserver(tamanho).observe(view); window.addEventListener('resize', tamanho);
  function laco(ts){
    requestAnimationFrame(laco);
    const real = (ts - ant) / 1000, dt = Math.min(.05, real || 0); ant = ts;
    if (real < .5){ lento += real; if (++quad === 50){ if (lento / 50 > .034 && ratio > .8){ ratio = Math.max(.75, ratio * .75); tamanho(); } quad = 0; lento = 0; } }
    if (!iniciado) vitrine(dt);
    if (cine) C.th += dt * 1.5;
    if (teclas.size){
      const v = dt * 1.7; if (teclas.has('ArrowLeft') || teclas.has('KeyA')) C.th -= v; if (teclas.has('ArrowRight') || teclas.has('KeyD')) C.th += v;
      if (teclas.has('ArrowUp') || teclas.has('KeyW')) C.ph += v * .7; if (teclas.has('ArrowDown') || teclas.has('KeyS')) C.ph -= v * .7; limita(); pedeMira = true;
    }
    camera(dt);
    if (pedeMira && !dedos.size){ pedeMira = false; remira(); }
    if (animas.length){
      animas = animas.filter(a => { a.t += dt / .24; const t = Math.min(1, a.t); obra.escala(a.p, calmo() ? 1 : t >= 1 ? 1 : .55 + .45 * (1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2))); return t < 1; });
      sombra();
    }
    const ruins = iniciado ? estr.soltas.concat(estr.tortas) : [];
    if (ruins.length){ const k = .35 + .35 * Math.sin(ts / 180); ruins.forEach(p => obra.tinta(p, _c.copy(corLin[p.c]).lerp(vermelho, k))); }
    if (ar && !calmo()) ar.anda(dt, ts);
    nuvens.forEach((n, i) => { const a = dt * (.004 + i % 3 * .002), x = n.position.x, z = n.position.z; n.position.x = x * Math.cos(a) - z * Math.sin(a); n.position.z = x * Math.sin(a) + z * Math.cos(a); });
    particulas(dt); R.render(cena, cam);
  }

  /* Música: melodia própria, bem leve */
  const musica = S.fx.musica({ bpm: 84, vozes: [
    { notas: [392, 0, 494, 587, 0, 494, 440, 0, 330, 0, 392, 494, 0, 440, 392, 0, 349, 0, 440, 523, 0, 440, 392, 0, 294, 0, 370, 440, 0, 494, 440, 0], tipo: 'triangle', vol: .016, dura: 1.6 },
    { notas: [196, 0, 0, 0, 0, 0, 0, 0, 165, 0, 0, 0, 0, 0, 0, 0, 175, 0, 0, 0, 0, 0, 0, 0, 147, 0, 0, 0, 0, 0, 0, 0], tipo: 'sine', vol: .03, dura: 6 }] });

  function comeca(){
    mesa.forEach(p => marca(p, false)); mesa = []; animas = []; parts.length = 0;
    abreTxt(est.mesa).forEach(p => { if (livre(p)){ marca(p, true); mesa.push(p); } });
    iniciado = true; $('hud').hidden = false; tamanho(); fecha(); refaz(); bandeja(); tamanho(); ferramenta('por'); C.th = .65; C.ph = .46; enquadra(mesa); musica.tocar(); S.sfx('power');
  }
  montarCena(); tamanho();
  if (S.demo) $('ov').hidden = true;
  else {
    const volta1 = !!est.mesa || est.criacoes || album.length;
    janela(`<div class="eyebrow">Ateliê de montar</div><h2>Bloco a Bloco</h2><p>${volta1 ? 'Sua mesa está do jeitinho que você deixou.' : 'Você começa com uma caixa cheia de peças. Monte o que quiser, apresente e ganhe moedas para escolher peças novas.'}</p><div class="row"><button class="btn primary" id="ini">${volta1 ? 'Continuar montando' : 'Abrir a caixa'}</button></div>`, 'inicio', true);
    $('ini').onclick = comeca;
  }
  requestAnimationFrame(laco);

  if (window.__testeBloco) Object.assign(window.__testeBloco, { est, C, cam, sel, comeca, avaliar, estrutura, apresentar, loja, verAlbum, encomendas, fecha, faz, cabe, limpaMesa, montarCena, mira, usar, remira, ganha, bandeja, hud, enquadra, MODELOS, TIPOS, CORES, CENARIOS, MESAS, guarda, abreTxt, reflexo, mesaAtual, salva, tiraFoto, info: () => R.info.render, mesa: () => mesa, album: () => album });
})();
