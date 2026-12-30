/* Olho de Águia — regras, mira, HUD e base (central de solicitações, campanha, arsenal). */
(function(){
'use strict';
const S = window.Salao, A = window.Aguia, N = A.cena, T = THREE, TAU = Math.PI * 2, $ = s => document.querySelector(s);
const ID = 'olho-de-aguia', K = ID + ':jogo';
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const fmt = n => Math.round(n).toLocaleString('pt-BR'), dec = n => n.toLocaleString('pt-BR', {maximumFractionDigits: 1}), R$ = n => '$ ' + fmt(n);
const mmss = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const FONT = '"Bricolage Grotesque", system-ui, sans-serif', MONO = '"JetBrains Mono", ui-monospace, monospace';
const DOT = .0028, X = N.W / 2 - .9;              /* um ponto da mira, em radianos; até onde se anda no prédio */
const view = $('#view'), hud = $('#hud'), ctx = hud.getContext('2d'), ov = $('#overlay'), box = $('#ovBox');
const coarse = matchMedia('(pointer:coarse)').matches;

/* ===== Progresso ===== */
const feito = () => S.store.get(ID + ':torre', 0), best = n => S.store.get(`${ID}:m${n}:recorde`, 0);
let sv = S.store.get(K, null);
if (!sv){ /* quem já jogava começa com o que as missões cumpridas teriam rendido */
  const n = feito(); sv = {v: 1, din: 500 + n * 450, xp: n * 700, arma: 'quiriquiri', armas: {quiriquiri: {cor: 'grafite', cores: ['grafite']}}, equip: {}, feitos: 0};
}
const salva = () => S.store.set(K, sv);
const defDe = id => A.ARMAS.find(a => a.id === id), minha = () => sv.armas[sv.arma], pintura = id => A.PINTURAS.find(p => p.id === id);
const atr = () => A.atributos(defDe(sv.arma), minha(), sv.equip);
const empunha = () => N.empunhar(defDe(sv.arma), minha(), pintura(minha().cor), !!sv.equip.supressor);

/* ===== Estado ===== */
let W = 1, H = 1, dpr = 1, L = null, g = null, mode = 'menu', M = A.MISSOES[0], at = atr(), clock = 0, aba = 'central';
let scoped = false, scopeK = 0, zoom = 5, holding = false, breath = 1, tired = 0, swayT = 0, termica = false, filme = null, pedidos = [], novoEm = 1;
const aim = {yaw: 0, pitch: 0}, sway = {x: 0, y: 0}, balanco = {x: 0, y: 0}, ptr = {x: 0, y: 0, dentro: false, drag: null, mouse: false};
const raio = new T.Raycaster(), VA = new T.Vector3(), VB = new T.Vector3(), VC = new T.Vector3(), VD = new T.Vector3();
raio.near = 20; raio.far = 1200;
const voo = m => m.dist / (880 * at.vel);

/* ===== Aparências ===== */
const PELES = ['#e3bc9f', '#cb9d7c', '#9a6a4c', '#6b4530', '#b58462'], CABELOS = [['preto', '#1d1815'], ['castanho', '#573a27'], ['loiro', '#c79c56'], ['ruivo', '#9c4a26'], ['grisalho', '#aeaaa4']];
const PANOS = [['vermelha', '#b5262f'], ['azul', '#27559c'], ['amarela', '#dcab22'], ['verde', '#33774a'], ['branca', '#e9e7e1'], ['preta', '#25272b'], ['laranja', '#d9692b'], ['roxa', '#643a96'], ['rosa', '#d97a9b'], ['turquesa', '#2b9496']];
const M_ = {vermelha: 'vermelho', amarela: 'amarelo', branca: 'branco', preta: 'preto', roxa: 'roxo'}, masc = n => M_[n] || n;
const CALCAS = ['#34455c', '#26292e', '#85745a', '#5d6166', '#453b4a', '#cfc8b8'];
function civil(r){
  const p = a => a[Math.floor(r() * a.length)], b = p(PANOS), h = p(CABELOS), t = {b, h, pele: p(PELES), calca: p(CALCAS), chapeu: null, oculos: r() < .35, mochila: r() < .28 ? p(PANOS) : null, barba: r() < .25, tipoCabelo: p(['curto', 'curto', 'longo', 'coque', 'crespo', 'careca'])};
  if (r() < .5) t.chapeu = {tipo: p(['bone', 'chapeu', 'gorro']), c: p(PANOS)};
  if (t.barba && t.tipoCabelo !== 'careca') t.tipoCabelo = 'curto';
  t.saia = !t.barba && r() < .2; t.aberta = r() < .5; return t;
}
const corpoDe = t => N.pessoa({tipo: 'civil', pele: t.pele, cabelo: t.h[1], tipoCabelo: t.tipoCabelo, blusa: t.b[1], calca: t.calca, chapeu: t.chapeu && {tipo: t.chapeu.tipo, cor: t.chapeu.c[1]}, oculos: t.oculos ? '#0b0d10' : null, mochila: t.mochila && t.mochila[1], barba: t.barba, saia: t.saia, aberta: t.aberta ? (t.b[0] === 'branca' ? '#2a4f8f' : '#f6f2ea') : null});
const NCH = {bone: 'boné', chapeu: 'chapéu', gorro: 'gorro'};
const descreve = t => [`jaqueta ${t.b[0]}`, t.chapeu ? `${NCH[t.chapeu.tipo]} ${masc(t.chapeu.c[0])}` : `sem chapéu, ${t.tipoCabelo === 'careca' ? 'careca' : 'cabelo ' + t.h[0]}`, t.oculos ? 'óculos escuros' : 'sem óculos', t.mochila ? `mochila ${t.mochila[0]}` : '', t.barba ? 'barba' : ''].filter(Boolean).join(', ');
const chave = t => [t.b[0], t.chapeu && t.chapeu.tipo + t.chapeu.c[0], t.oculos, t.mochila && t.mochila[0]].join('|');
const CARROS = {sedan: 'Sedã', suv: 'SUV', esportivo: 'Esportivo', van: 'Van'};

/* quem é procurado em cada missão: sai da semente, então a foto do pedido é a mesma pessoa que aparece lá */
function ficha(m){
  if (m._f) return m._f;
  const r = A.sorteio(m.seed + 999), f = m._f = {alvos: [], carro: null};
  if (m.tipo === 'procurado') while (f.alvos.length < m.cap){ const t = civil(r); t.saia = false; if (!t.chapeu && !t.oculos && !t.mochila) t.oculos = true; if (!f.alvos.some(a => chave(a) === chave(t))) f.alvos.push(t); }
  if (m.tipo === 'protecao') f.vip = Array.from({length: m.hos}, () => { const t = civil(r); t.chapeu = null; return t; });
  if (m.tipo === 'fuga') f.carro = {tipo: ['sedan', 'suv', 'esportivo', 'van'][Math.floor(r() * 4)], cor: PANOS[Math.floor(r() * PANOS.length)]};
  return f;
}
const capanga = chefe => N.pessoa({tipo: 'cap', chefe, pele: pick(PELES), blusa: chefe ? '#2a2226' : pick(['#4a5462', '#5a6148', '#5c5146']), calca: pick(['#363d49', '#55573f', '#474c55']), cabelo: '#000'});
function retrato(p, w, h){ p.uL.value = .12; N.posar(p, p.fuzil ? 'mira' : 'parado', .6); p.g.rotation.y = .28; if (p.fuzil) p.g.rotation.y = -.5; const c = N.foto(p.g, w, h, [0, 1.62, 2.3], [0, 1.45, 0], 22 * Math.max(1, h / w)); N.remover(p.g); return c; }
function fotoDe(m, i){
  const f = ficha(m), w = 150, h = 190;
  if (m.tipo === 'procurado') return retrato(corpoDe(f.alvos[i || 0]), w, h);
  if (m.tipo === 'protecao') return retrato(corpoDe(f.vip[i || 0]), w, h);
  if (m.tipo === 'fuga'){ const c = N.carro(f.carro.cor[1], f.carro.tipo), k = N.foto(c, w, h, [6, 3.6, 11.5], [0, .7, 0], 27); N.remover(c); k.className = 'inteira'; return k; }
  if (m.tipo === 'drones'){ const c = N.drone('#e63946'), k = N.foto(c, w, h, [1.2, .9, 3], [0, 0, 0], 26); N.remover(c); k.className = 'inteira'; return k; }
  return retrato(capanga(m.dif > 5), w, h);
}
const rotulo = (m, i) => { const f = ficha(m); return m.tipo === 'procurado' ? descreve(f.alvos[i]) : m.tipo === 'fuga' ? `${CARROS[f.carro.tipo]} ${f.carro.tipo === 'van' ? f.carro.cor[0] : masc(f.carro.cor[0])}` : m.tipo === 'protecao' ? 'proteja esta pessoa' : ''; };

/* ===== Personagens ===== */
const andarY = f => f === -2 ? .13 : f < 0 ? L.telhado : L.andares[f].y;
const lugarEm = f => { if (f >= 0 && Math.random() < .75){ const o = pick(L.andares[f].ops); return o.x + o.w / 2 + rand(-o.w * .3, o.w * .3); } return rand(-X, X); };
const naJanela = (f, x) => f < 0 || L.andares[f].ops.some(o => x > o.x + .25 && x < o.x + o.w - .25);
function poe(a){ L.G.add(a.p.g); a.p.uL.value = a.f < 0 ? L.luzFora : L.luzDentro; a.y = andarY(a.f); N.posar(a.p, a.pose || 'parado', a.ph); g.atores.push(a); return a; }
function novoCap(f, x, chefe){ const c = g.m.cool; return poe({tipo: 'cap', p: capanga(chefe), chefe, f, x, z: f === -1 ? -1.3 : rand(-3.1, -2.3), dir: Math.random() < .5 ? -1 : 1, st: 'idle', t: rand(.5, 2.5), tx: x, cool: rand(c[0], c[1]), th: 0, alvo: null, agacha: 0, ph: rand(0, 9), vira: 0, fade: 0}); }
function novoRef(f, x, t, vip){ return poe({tipo: 'hos', p: corpoDe(t), f, x, z: rand(-1.9, -1.5), vip, joelho: !vip && Math.random() < .5, pose: vip ? 'fala' : 'maos', ph: rand(0, 9), vira: 0, fade: 0}); }
const livre = Math.random;
function povoa(){
  const m = g.m, na = L.andares.length, f = ficha(m), andares = S.shuffle(Array.from({length: na}, (_, i) => i));
  if (m.tipo === 'resgate'){
    const nG = Math.min(m.cap, m.hos, Math.max(1, Math.ceil(m.hos / 1.5)), na), gr = andares.slice(0, nG).map(k => ({f: k, hs: [], us: []}));
    for (let i = 0; i < m.hos; i++){ const q = gr[i % nG], ops = L.andares[q.f].ops, lv = ops.map((o, j) => j).filter(j => !q.us.includes(j) && Math.abs(ops[j].x + 1) < 17), j = pick(lv.length ? lv : [0]); q.us.push(j); const o = ops[j]; q.hs.push(novoRef(q.f, o.x + o.w / 2 + rand(-.4, .4), civil(livre))); }
    let n = m.cap, ch = m.dif > 1;
    for (const q of gr){ const h = q.hs[0], c = novoCap(q.f, clamp(h.x + rand(-4, 4), -X, X), ch); ch = false;
      if (Math.random() < m.shield){ c.st = 'escudo'; c.alvo = h; h.joelho = false; c.lado = Math.random() < .5 ? -1 : 1; c.base = clamp(h.x, -X + 1, X - 1); c.sw = rand(0, TAU); c.z = h.z - .42; } n--; }
    const ex = m.roof ? [-1] : []; while (n-- > 0){ const k = ex.length ? ex.shift() : Math.random() < .6 ? pick(gr).f : pick(andares); novoCap(k, lugarEm(k)); }
  }
  if (m.tipo === 'protecao'){ const k = andares.filter(i => i > 0).concat(0); f.vip.forEach((t, i) => { const o = L.andares[k[i]].ops, c = o[Math.floor(o.length / 2)]; novoRef(k[i], c.x + c.w / 2, t, true); }); g.fila = m.cap; g.prox = 3.5; }
  if (m.tipo === 'procurado'){
    const luga = () => { const u = Math.random(); return u < .22 ? -2 : u < .3 ? -1 : pick(andares); }, gente = [];
    f.alvos.forEach(t => gente.push([t, true])); const ks = f.alvos.map(chave);
    while (gente.length < m.civis + m.cap){ let t = civil(livre); if (gente.length < m.cap + 1 + m.civis * .5){ const b = pick(f.alvos), o = civil(livre); t = Object.assign({}, b, {pele: o.pele}); const q = Math.floor(Math.random() * 3); if (q === 0) t.b = o.b; if (q === 1) t.chapeu = o.chapeu; if (q === 2){ t.oculos = !b.oculos; } } if (!ks.includes(chave(t))) gente.push([t, false]); }
    for (const [t, alvo] of gente){ const k = luga(), x = lugarEm(k); poe({tipo: 'civ', alvo, p: corpoDe(t), f: k, x, z: k === -2 ? rand(1.2, 3.6) : k === -1 ? rand(-2.4, -1.2) : rand(-3.2, -1.6), dir: 1, st: 'idle', t: rand(.5, 6), tx: x, ph: rand(0, 9), vira: 0, fade: 0, fala: Math.random() < .4, medo: 0}); }
  }
  if (m.tipo === 'drones') for (let i = 0; i < m.cap; i++){ const p = N.drone(pick(['#e63946', '#ffb703', '#f1f1f1', '#23c4d8', '#22262d'])); L.G.add(p); g.atores.push({tipo: 'drone', p: {g: p}, f: -3, u: rand(0, 90), cx: rand(-11, 11), cy: rand(6, L.alt + 2), ax: rand(5, 12), ay: rand(1.5, 5), z: rand(2.5, 9), w1: rand(.32, .55), w2: rand(.5, .9), ph: rand(0, 9), fade: 0, x: 0, y: 0}); }
  /* trânsito */
  const fuga = m.tipo === 'fuga', lim = fuga ? 62 : 90, faixas = fuga ? [8, 11.3, 14.7, 18] : [11.3, 14.7, 18], tipos = Object.keys(CARROS); g.lim = lim; g.carros = [];
  faixas.forEach((z, i) => { const v = (fuga ? m.speed : 7) * (.85 + i * .13), n = fuga ? Math.ceil(m.trafego / 4) + (i === 1 ? 1 : 0) : 2; for (let j = 0; j < n; j++) g.carros.push({z, dir: z < 13 ? 1 : -1, v, x: -lim + (j + rand(.2, .7)) * lim * 2 / n}); });
  const da = fuga ? pick(g.carros) : null;
  g.carros.forEach((c, i) => {
    let tp = pick(tipos), co = pick(PANOS);
    if (fuga){ const q = f.carro; if (c === da){ tp = q.tipo; co = q.cor; c.alvo = true; c.vida = 2; c.x = -c.dir * lim * .75; } else { if (i % 4 === 0) co = q.cor; else if (i % 4 === 1) tp = q.tipo; while (tp === q.tipo && co === q.cor){ tp = pick(tipos); co = pick(PANOS); } } }
    c.o = N.carro(co[1], tp, {farol: !!L.H.aceso, taxi: tp === 'sedan' && co[0] === 'amarela'}); c.o.rotation.y = c.dir > 0 ? 0 : Math.PI; L.G.add(c.o);
  });
  if (fuga) g.carroAlvo = da;
}
const caps = () => g.atores.filter(a => a.tipo === 'cap' || a.tipo === 'drone' || a.alvo && a.tipo === 'civ'), refs = () => g.atores.filter(a => a.tipo === 'hos');
const faltam = () => g.carroAlvo ? (g.carroAlvo.vida > 0 ? 1 : 0) : caps().filter(c => !c.down).length + (g.fila || 0);
const total = () => g.carroAlvo ? 1 : g.m.cap;

/* ===== Partida ===== */
function monta(m){
  M = m; L = N.montar(m); at = atr(); empunha();
  g = {m, atores: [], t: m.time, clock: 0, score: 0, shots: 0, hits: 0, heads: 0, chefe: 0, multa: 0, alerta: false, over: false, won: false, ammo: at.pente, ferro: 0, somF: 0, recarga: 0, coice: 0, clarao: 0, batida: 0, balas: [], fx: [], pops: [], marcas: [], fila: 0};
  povoa(); scoped = false; scopeK = 0; holding = false; breath = 1; tired = 0; filme = null; termica = false; zoom = clamp(at.zoom * .8, 3, at.zoom); aim.yaw = 0; aim.pitch = -Math.atan((16.5 - L.alt * .52) / L.dist); syncToque();
  const fc = $('#ficha'); fc.innerHTML = ''; fc.hidden = !(m.tipo === 'procurado' || m.tipo === 'fuga'); if (!fc.hidden) for (let i = 0; i < m.cap; i++){ const s = document.createElement('span'); s.textContent = rotulo(m, i); const f = fotoDe(m, i); f.dataset.i = i; if (m.cap > 1) f.style.height = '84px', f.style.objectFit = 'cover', f.style.objectPosition = '50% 30%'; fc.append(f, s); }
  painel(); desenha();
}
const hh = () => clamp(25.5 / (W / H), 14.5, 27);
const tanBase = () => hh() / L.dist, tanAtual = () => 1 / lerp(1 / tanBase(), zoom / tanBase(), scopeK), lente = () => Math.min(W, H) * .465;
function limita(){ const d = L.dist; aim.yaw = clamp(aim.yaw, -Math.atan(31 / d), Math.atan(31 / d)); aim.pitch = clamp(aim.pitch, -Math.atan(21 / d), Math.atan((L.alt - 5) / d)); }
function gira(dx, dy){ if (mode !== 'play' || filme) return; const k = 2 * tanAtual() / H * (scoped ? .85 : 1.15); aim.yaw += dx * k; aim.pitch -= dy * k; limita(); }
const direcao = (y, p, v) => v.set(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));

function acerta(ray, max){
  /* o mais próximo entre pessoas, drones e carros, até a distância max */
  let melhor = null; const r = ray.ray, prova = (o, d, cab) => { if (d > 0 && d < max && (!melhor || d < melhor.d)) melhor = {o, d, cab}; };
  for (const a of g.atores){
    if (a.down || a.lost || a.fade > .5) continue;
    a.p.g.updateWorldMatrix(true, true);
    if (a.tipo === 'drone'){ VA.setFromMatrixPosition(a.p.g.matrixWorld); if (r.distanceSqToPoint(VA) < .42 * .42) prova(a, VA.distanceTo(r.origin), false); continue; }
    const q = a.p, mt = (o, x, y, z, v) => v.set(x, y, z).applyMatrix4(o.matrixWorld);
    mt(q.cabeca, 0, .11, 0, VA); if (r.distanceSqToPoint(VA) < .145 * .145){ prova(a, VA.distanceTo(r.origin) - .1, true); continue; }
    mt(q.tronco, 0, .46, 0, VA); mt(q.corpo, 0, 0, 0, VB); if (r.distanceSqToSegment(VA, VB, VC) < .215 * .215){ prova(a, VC.distanceTo(r.origin) - .12, false); continue; }
    for (const s of [q.E, q.D]){ mt(s.cn, 0, 0, 0, VA); mt(s.cn, 0, -.42, 0, VD); if (r.distanceSqToSegment(VB, VA, VC) < .012 || r.distanceSqToSegment(VA, VD, VC) < .009) prova(a, VC.distanceTo(r.origin), false); }
  }
  for (const c of g.carros){ const l = c.o.largCarro / 2, b = new T.Box3(new T.Vector3(c.x - 2.3, .05, c.z - l), new T.Vector3(c.x + 2.3, c.o.alturaCarro, c.z + l)); if (r.intersectBox(b, VA)) prova({tipo: 'carro', c, pneu: VA.y < .72 && Math.abs(Math.abs(VA.x - c.x) - 1.38) < .5}, VA.distanceTo(r.origin), false); }
  return melhor;
}
function trajeto(y, p){ direcao(y, p, VD); raio.set(N.cam.position.clone(), VD.clone()); const h = raio.intersectObjects(L.solidos, false)[0]; return {h, a: acerta(raio, h ? h.distance : 1200)}; }

function atira(){
  if (mode !== 'play' || g.over || filme || g.recarga > 0 || g.ferro > 0) return;
  if (g.ammo <= 0){ recarrega(); return; }
  g.ammo--; g.ferro = at.ferrolho; g.somF = at.ferrolho * .42; g.shots++;
  let y = aim.yaw + sway.x, p = aim.pitch + sway.y + g.coice * .0055;
  const e = scopeK < .6 ? .55 / L.dist : .02 / L.dist, a = rand(0, TAU), q = Math.sqrt(Math.random()) * e; y += Math.cos(a) * q + g.m.wind * at.vento * DOT; p += Math.sin(a) * q;
  g.coice = 1; g.clarao = 1; S.sfx('sniper', sv.equip.supressor ? .35 : 1, sv.equip.supressor ? 1.5 : 1); S.fx.vibrar(35);
  if (!sv.equip.supressor) alarme();
  /* último alvo parado na mira: câmera acompanha a bala */
  if (faltam() === 1 && scopeK > .6 && !S.fx.menosMovimento()){ const t = trajeto(y, p), o = t.a && t.a.o; if (o && (o.tipo === 'cap' || o.tipo === 'civ' && o.alvo) && (o.st === 'idle' || o.st === 'ameaca' || o.st === 'escudo')){ rodaFilme(y, p, t.a.d); return; } }
  g.balas.push({y, p, t0: g.clock, t: g.clock + voo(g.m), rastro: rastro(y, p)});
}
function rastro(y, p){ const m = new T.Mesh(new T.CylinderGeometry(.018, .018, 7, 6), new T.MeshBasicMaterial({color: new T.Color(3, 2.2, 1.1), transparent: true, opacity: .55, depthWrite: false})); m.material.userData.proprio = true; direcao(y, p, VD); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), VD); m.dir = VD.clone(); m.visible = false; L.G.add(m); return m; }
function rodaFilme(y, p, d){
  const b = new T.Group(), l = new N.Lote(); l.add(new T.LatheGeometry([[0, .5], [.05, .38], [.09, .2], [.1, 0], [.1, -.28], [.08, -.34], [0, -.34]].map(q => new T.Vector2(q[0], q[1])), 20), N.matriz(0, 0, 0, 0, 0, 0, .3), '#b87a45');
  b.add(l.malha(N.MT.armaMetal)); const o = new T.Mesh(new T.CylinderGeometry(.01, .05, 5, 14, 1, true), new T.MeshBasicMaterial({color: new T.Color(.9, 1, 1.15), transparent: true, opacity: .05, depthWrite: false, side: T.DoubleSide})); o.position.y = -2.6; o.material.userData.proprio = true; b.add(o);
  direcao(y, p, VD); b.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), VD); L.G.add(b);
  filme = {b, y, p, d: d - .25, dir: VD.clone(), t: 0, dur: 1.75, orig: N.cam.position.clone()}; S.sfx('whoosh', 1, .5);
}
function fimFilme(){ const f = filme; filme = null; N.remover(f.b); N.cam.position.copy(f.orig); impacto(f); }
function alarme(){ if (g.alerta) return; g.alerta = true; for (const c of caps()) if (c.cool) c.cool *= .6; for (const c of g.atores) if (c.tipo === 'civ') assusta(c); }
function assusta(c){ if (c.down || c.st === 'foge') return; if (c.alvo){ c.st = 'foge'; c.susto = rand(1, 1.8); c.tx = (Math.abs(c.x) > 9 ? -Math.sign(c.x) : c.x > 0 ? 1 : -1) * (X + .6); if (c.f === -2) c.tx *= 1.4; pop(c, 'Ele vai fugir!', '#ff8a7a'); } else { c.medo = rand(5, 9); c.st = 'idle'; } }
function recarrega(){ if (!g || g.over || g.recarga > 0 || g.ammo === at.pente || mode !== 'play') return; g.recarga = at.recarga; S.sfx('reload'); }
function luneta(v){ if (mode !== 'play' || filme) return; const n = v == null ? !scoped : v; if (n === scoped) return; scoped = n; S.sfx('whoosh', .25); syncToque(); }
function trocaTermica(){ if (mode !== 'play' || !sv.equip.noturno) return; termica = !termica; S.sfx('tick'); syncToque(); }

function fumaca(pos, c, n, tam, vel){ for (let i = 0; i < n; i++){ const s = new T.Sprite(new T.SpriteMaterial({map: N.TX.brilho, color: N.cor(c), transparent: true, opacity: .8, depthWrite: false})); s.material.userData.proprio = true; s.position.copy(pos); s.scale.setScalar(tam); L.G.add(s); g.fx.push({s, v: new T.Vector3(rand(-1, 1), rand(-.4, 1.2), rand(.2, 1.4)).multiplyScalar(vel || 1), t: 0, d: rand(.4, .95), tam}); } }
function marca(h, vidro){ const n = h.face.normal, m = new T.Mesh(new T.PlaneGeometry(1, 1), vidro ? new T.MeshBasicMaterial({map: N.TX.trinca, transparent: true, depthWrite: false}) : new T.MeshBasicMaterial({map: N.TX.brilho, color: 0x050505, transparent: true, depthWrite: false})); m.material.userData.proprio = true; m.scale.setScalar(vidro ? .85 : .22); m.position.copy(h.point).addScaledVector(n, .02); m.lookAt(VA.copy(m.position).add(n)); m.rotation.z += rand(0, 6); m.renderOrder = 6; L.G.add(m); }
function pop(a, texto, c, dy){ g.pops.push({x: a.x, y: (a.y || 0) + 2.15 + (dy || 0), z: a.z, texto, c, t: 0}); }

function impacto(b){
  if (g.over && !g.won) return;
  const t = trajeto(b.y, b.p), a = t.a, dir = direcao(b.y, b.p, new T.Vector3()), org = N.cam.position;
  /* vidraça trincada no caminho */
  const kz = -org.z / dir.z, gx = org.x + dir.x * kz, gy = org.y + dir.y * kz;
  if (L.andares.some(f => f.ops.some(o => gx > o.x && gx < o.x + o.w && gy > o.y && gy < o.y + o.h)) && (!a || a.o.tipo !== 'carro' && a.o.tipo !== 'drone')){ marca({point: new T.Vector3(gx, gy, -.12), face: {normal: new T.Vector3(0, 0, 1)}}, true); fumaca(new T.Vector3(gx, gy, .05), '#cfe9ff', 5, .18, 1.2); S.sfx('clack', .4); }
  if (a){
    const o = a.o, pt = org.clone().addScaledVector(dir, a.d);
    if (o.tipo === 'carro'){ carroAtingido(o, pt); return; }
    if (o.tipo === 'hos' || o.tipo === 'civ' && !o.alvo){ if (g.over) return; o.ferido = true; o.joelho = true; S.sfx('error'); pop(o, o.tipo === 'hos' ? (o.vip ? 'Testemunha atingida!' : 'Refém atingido!') : 'Pessoa errada!', '#ff6b6b'); falha(o.tipo === 'hos' ? 'Você atingiu quem devia proteger. A operação foi abortada.' : 'Essa pessoa não batia com a ficha. A operação foi abortada.'); return; }
    if (g.over) return;
    fumaca(pt, o.tipo === 'drone' ? '#ffb347' : '#e8e2d6', o.tipo === 'drone' ? 12 : 6, o.tipo === 'drone' ? .4 : .2, o.tipo === 'drone' ? 2.4 : 1);
    const limite = o.th > .7; o.down = true; o.dt = 0; o.cai = Math.random() < .5 ? -1 : 1; o.vy = 0; g.hits++;
    let pts = 100; if (a.cab){ pts += 60; g.heads++; } if (limite) pts += 50; g.score += pts;
    pop(o, (o.tipo === 'drone' ? 'Derrubado ' : a.cab ? 'Na cabeça ' : 'Neutralizado ') + '+' + pts, a.cab ? '#ffd166' : '#ffffff'); if (limite) pop(o, 'Salvo no limite!', '#8fe0a8', .5); if (o.chefe){ g.chefe++; pop(o, 'Chefe! + $ 150', '#5fe08a', .95); }
    g.marcas.push({t: 0, cab: a.cab}); S.sfx(o.tipo === 'drone' ? 'break' : a.cab ? 'head' : 'hit'); S.fx.vibrar(20);
    for (const c of g.atores) if (c !== o && c.f === o.f && c.tipo === 'cap' && !c.down && Math.random() < .5) c.agacha = rand(.8, 2);
    if (sv.equip.supressor && g.m.tipo !== 'procurado') { if (g.hits > 1) alarme(); } else if (g.m.tipo === 'procurado') for (const c of g.atores) if (c.tipo === 'civ') assusta(c);
    if (!faltam()) vence(); return;
  }
  /* errou: quem estava perto se abaixa e se apressa */
  const pt = t.h ? t.h.point : org.clone().addScaledVector(dir, L.dist);
  for (const c of g.atores){ if (c.down || c.tipo === 'drone' || c.tipo === 'hos') continue; if (Math.hypot(pt.x - c.x, pt.y - c.y - 1.1) < (c.tipo === 'civ' ? 9 : 3)){ if (c.tipo === 'civ') assusta(c); else { c.agacha = 2.2; c.cool = Math.min(c.cool, .6); alarme(); } } }
  if (t.h){ marca(t.h); fumaca(t.h.point, '#cbbfae', 8, .28, 1.2); S.sfx('clack', .3); }
}
function carroAtingido(o, pt){
  const c = o.c; fumaca(pt, '#ffd9a0', 7, .22, 1.6); S.sfx('clack', 1, .7); if (g.over) return;
  if (!c.alvo){ if (g.m.tipo === 'fuga'){ g.multa += 200; g.pops.push({x: c.x, y: 3, z: c.z, texto: 'Carro errado! − $ 200', c: '#ff8a7a', t: 0}); S.sfx('error'); } return; }
  g.hits++; c.vida -= o.pneu ? 2 : 1; const pts = o.pneu ? 260 : 120; g.score += pts; if (o.pneu) g.heads++;
  g.pops.push({x: c.x, y: 3, z: c.z, texto: (o.pneu ? 'No pneu! +' : 'Na lataria +') + pts, c: o.pneu ? '#ffd166' : '#fff', t: 0}); g.marcas.push({t: 0, cab: o.pneu}); S.sfx(o.pneu ? 'break' : 'hit');
  if (c.vida <= 0){ g.freia = c.z; fumaca(pt, '#d8dde2', 14, .7, 1.4); vence(); }
}
function falha(motivo){ if (g.over) return; const q = g; g.over = true; g.motivo = motivo; scoped = holding = false; syncToque(); S.sfx('lose'); setTimeout(() => { if (g === q && mode === 'play') fim(false); }, 1500); }
function vence(){ if (g.over) return; const q = g; g.over = g.won = true; setTimeout(() => S.sfx('win'), 450); setTimeout(() => { if (g === q && mode === 'play'){ scoped = false; syncToque(); fim(true); } }, 2100); }
function leva(c, h){ if (g.over) return; h.lost = true; c.sai = true; falha(h.vip ? 'Os invasores alcançaram a testemunha.' : 'Um refém foi levado pelos sequestradores.'); }

/* ===== Atualização ===== */
function passoCap(a, dt, vivo){
  const m = g.m, v = m.speed * (g.alerta ? 1.3 : 1), dur = m.threat / (g.alerta ? 1.2 : 1); let pose = 'parado', alvoV = a.dir * .7;
  if (a.sai){ a.fade = Math.min(1, a.fade + dt * 1.2); return ['anda', a.dir * 1.5]; }
  a.agacha = Math.max(0, a.agacha - dt);
  if (a.st === 'escudo'){ const h = a.alvo; a.sw += dt * .6 * m.speed; if (!h.lost && !h.ferido) h.x = clamp(a.base + Math.sin(a.sw) * .72, -X + .5, X - .5); a.x = h.x + a.lado * .34; h.medo = true; if (vivo){ a.th += dt / (dur * 2.6); if (a.th >= 1) leva(a, h); } return ['mira', -a.lado * .35]; }
  if (a.st === 'ameaca'){ const h = a.alvo; a.dir = Math.sign(h.x - a.x) || 1; h.medo = true; if (vivo){ a.th += dt / dur; if (a.th >= 1) leva(a, h); } return ['mira', a.dir * 1.45]; }
  if (vivo && a.st !== 'chega' && !a.invasor){ a.cool -= dt; if (a.cool <= 0){ const hs = refs().filter(h => h.f === a.f && !h.lost); if (hs.length) vaiAte(a, hs.reduce((b, q) => Math.abs(q.x - a.x) < Math.abs(b.x - a.x) ? q : b)); else a.cool = 6; } }
  if (a.st === 'anda' || a.st === 'chega'){
    if (a.pausa > 0){ a.pausa -= dt; return ['parado', a.dir * .6]; }
    if (a.invasor && a.paradas.length && Math.abs(a.x - a.paradas[0]) < .15){ a.paradas.shift(); a.pausa = rand(.9, 2); }
    const d = a.tx - a.x; if (Math.abs(d) < .05){ if (a.st === 'chega'){ a.st = 'ameaca'; a.th = 0; if (vivo) S.sfx('error'); } else { a.st = 'idle'; a.t = rand(1, 3.5); } }
    else { a.dir = Math.sign(d); const q = v * (a.st === 'chega' && !a.invasor ? 1.35 : 1); a.x += a.dir * Math.min(Math.abs(d), q * dt); a.ph += dt * q * 4.4; pose = 'anda'; alvoV = a.dir * 1.5; }
  } else { a.t -= dt; a.ph += dt; if (a.t <= 0){ a.st = 'anda'; a.tx = lugarEm(a.f); } if (g.alerta && a.agacha <= 0 && Math.random() < dt * .12) a.agacha = rand(1, 2.4); if (a.agacha > 0) pose = 'agacha'; }
  return [pose, alvoV];
}
function vaiAte(a, h){ const l = Math.random() < .5 ? [-1, 1] : [1, -1], ps = l.map(s => h.x + s * .9).filter(x => Math.abs(x) < X); a.alvo = h; a.st = 'chega'; a.tx = ps.find(x => naJanela(a.f, x)) ?? ps[0] ?? h.x; if (a.invasor) a.tx = h.x - a.dir * .9; }
function passoCiv(a, dt, vivo){
  if (a.st === 'foge'){ if (a.susto > 0){ a.susto -= dt; return ['agacha', 0]; } const d = a.tx - a.x; a.dir = Math.sign(d); a.x += a.dir * Math.min(Math.abs(d), 2 * dt); a.ph += dt * 8.5; if (Math.abs(d) < .1){ a.fade = Math.min(1, a.fade + dt * 3); if (a.fade >= 1 && vivo) { a.lost = true; falha('O procurado percebeu e fugiu.'); } } return ['corre', a.dir * 1.5]; }
  if (a.medo > 0){ a.medo -= dt; return ['agacha', 0]; }
  if (a.st === 'anda'){ const d = a.tx - a.x; if (Math.abs(d) < .05){ a.st = 'idle'; a.t = rand(3, 9); a.fala = Math.random() < .4; } else { a.dir = Math.sign(d); a.x += a.dir * Math.min(Math.abs(d), dt * .85); a.ph += dt * 4.2; return ['anda', a.dir * 1.5]; } }
  a.ph += dt * 1.6; a.t -= dt; if (a.t <= 0){ a.st = 'anda'; a.tx = lugarEm(a.f); } return [a.fala ? 'fala' : 'parado', a.dir * .45];
}
function passoDrone(a, dt){
  if (a.down){ a.dt += dt; a.vy -= 9 * dt; a.y = Math.max(.15, a.y + a.vy * dt); a.p.g.rotation.x += dt * 7; a.p.g.rotation.z += dt * 5; if (a.y <= .15 && !a.chao){ a.chao = true; fumaca(a.p.g.position, '#ff9d3c', 12, .6, 2); S.sfx('boom', .4); } if (a.chao) a.p.g.rotation.set(.3, 1, .2); a.p.g.position.set(a.x, a.y, a.z); return; }
  a.u += dt * g.m.speed * (.25 + .95 * Math.pow(.5 + .5 * Math.sin(a.u * .6 + a.ph), 1.4)) * (g.alerta ? 1.15 : 1); const ox = a.x; a.x = a.cx + Math.sin(a.u * a.w1 * 1.6 + a.ph) * a.ax; a.y = clamp(a.cy + Math.sin(a.u * a.w2 * 1.3) * a.ay, 2.5, L.alt + 6); a.p.g.position.set(a.x, a.y + Math.sin(clock * 3 + a.ph) * .06, a.z); a.p.g.rotation.z = clamp(-(a.x - ox) / Math.max(dt, .001) * .07, -.4, .4); a.p.g.helices.forEach(h => { h.rotation.y += dt * 40; });
}
function passoAtor(a, dt, vivo){
  if (a.tipo === 'drone'){ passoDrone(a, dt); return; }
  let r; const p = a.p;
  if (a.down){ a.dt += dt; const k = Math.min(1, a.dt / .5), e = k * k; N.posar(p, 'caido', 0, Math.min(1, dt * 9)); p.g.rotation.x = -e * 1.5; p.g.rotation.y = a.vira + a.cai * e * .5; p.g.position.set(a.x, a.y + e * .16, a.z - .2 * e); return; }
  if (a.tipo === 'cap') r = passoCap(a, dt, vivo); else if (a.tipo === 'civ') r = passoCiv(a, dt, vivo);
  else { a.ph += dt * (a.vip ? 1.6 : 2.4); r = [g.won ? 'comemora' : a.joelho || a.ferido ? 'joelhos' : a.vip ? (a.medo ? 'maos' : 'fala') : 'maos', 0]; if (a.lost) a.fade = Math.min(1, a.fade + dt * 1.3); if (g.won) a.ph += dt * 6; }
  a.vira += (r[1] - a.vira) * Math.min(1, dt * 8); N.posar(p, r[0], a.ph, Math.min(1, dt * 11)); p.g.rotation.y = a.vira;
  p.g.position.set(a.x + (a.medo === true && !a.down ? Math.sin(clock * 38 + a.ph) * .008 : 0), a.y, a.z);
  if (a.fade > 0){ p.mat.transparent = true; p.mat.opacity = 1 - a.fade; if (a.fade >= 1) p.g.visible = false; }
}
function atualiza(dt){
  clock += dt; if (!g) return;
  central(dt); if (mode === 'pause') return;
  const vivo = mode === 'play' && !g.over;
  N.anima(clock, dt);
  if (filme){ filme.t += dt; if (filme.t >= filme.dur) fimFilme(); g.clarao = Math.max(0, g.clarao - dt * 6); return; }
  scopeK += ((scoped && mode === 'play' ? 1 : 0) - scopeK) * Math.min(1, dt * 13);
  /* sem o ponteiro preso, encostar na borda gira a mira */
  if (vivo && ptr.mouse && ptr.dentro && document.pointerLockElement !== view){ const bx = ptr.x < W * .05 ? -1 : ptr.x > W * .95 ? 1 : 0, by = ptr.y < H * .05 ? -1 : ptr.y > H * .95 ? 1 : 0; if (bx || by) gira(bx * W * .5 * dt, by * H * .5 * dt); }
  const seg = holding && scoped && tired <= 0 && breath > 0;
  if (seg){ breath -= dt / at.folego; if (breath <= 0){ breath = 0; tired = 2.5; } } else breath = Math.min(1, breath + dt / (tired > 0 ? 6 : 2.8)); if (tired > 0) tired -= dt; swayT += dt;
  const amp = (seg ? .7 : tired > 0 ? 9 : 4.2) * (L.H.molhado ? 1.25 : 1) * .00034 * at.estab, tx = (Math.sin(swayT * .9) + Math.sin(swayT * 2.1 + 1) * .45) * amp, ty = (Math.sin(swayT * 1.3 + 2) * .8 + Math.cos(swayT * 2.7) * .4) * amp, sk = Math.min(1, dt * 6);
  sway.x += (tx * scopeK - sway.x) * sk; sway.y += (ty * scopeK - sway.y) * sk; balanco.x = Math.sin(clock * 1.1) * .0035; balanco.y = Math.sin(clock * 1.7) * .004;
  g.coice *= Math.exp(-6 * dt); g.clarao = Math.max(0, g.clarao - dt * 9); if (g.ferro > 0) g.ferro -= dt; if (g.somF > 0){ g.somF -= dt; if (g.somF <= 0) S.sfx('clack', .35); }
  if (g.recarga > 0){ g.recarga -= dt; if (g.recarga <= 0){ g.recarga = 0; g.ammo = at.pente; } } else if (g.ammo === 0 && g.ferro <= 0 && vivo) recarrega();
  if (mode === 'play') g.clock += dt;
  if (vivo){ g.t -= dt; if (g.t <= 0){ g.t = 0; falha({resgate: 'O tempo acabou e os sequestradores fugiram com os reféns.', procurado: 'O tempo acabou e o procurado sumiu.', drones: 'O tempo acabou e os drones completaram a missão.', fuga: 'O carro escapou.', protecao: 'O tempo acabou.'}[g.m.tipo]); } }
  for (let i = g.balas.length - 1; i >= 0; i--){ const b = g.balas[i], k = (g.clock - b.t0) / (b.t - b.t0); b.rastro.visible = k > .06; b.rastro.position.copy(N.cam.position).addScaledVector(b.rastro.dir, k * L.dist); if (k >= 1){ g.balas.splice(i, 1); N.remover(b.rastro); impacto(b); } }
  if (vivo && g.fila > 0){ g.prox -= dt; if (g.prox <= 0){ const hs = refs(), h = pick(hs), l = Math.random() < .5 ? -1 : 1, c = novoCap(h.f, l * (X + .5), g.fila === 1 && g.m.dif > 3); g.fila--; c.invasor = true; c.dir = -l; vaiAte(c, h); c.paradas = [l * rand(9, 14), l * rand(3.5, 7)]; g.prox = g.m.onda * rand(.65, 1.15); } }
  for (const h of refs()) h.medo = false;
  for (const a of g.atores) passoAtor(a, dt, vivo);
  for (const c of g.carros){ if (g.freia === c.z) c.v = Math.max(0, c.v - dt * 7); c.x += c.dir * c.v * dt; if (c.x * c.dir > g.lim) c.x -= c.dir * g.lim * 2; c.o.position.set(c.x, 0, c.z); if (c.alvo && c.vida === 1 && Math.random() < dt * 8) fumaca(new T.Vector3(c.x + c.dir * 1.8, 1.1, c.z), '#c4c9ce', 1, .6, .8); }
  const pior = Math.max(0, ...g.atores.filter(c => c.tipo === 'cap' && !c.down && (c.st === 'ameaca' || c.st === 'escudo')).map(c => c.th)); g.perigo = pior;
  if (vivo && pior > .6){ g.batida -= dt; if (g.batida <= 0){ S.sfx('tick'); g.batida = pior > .85 ? .3 : .55; } }
  for (const f of g.fx){ f.t += dt; f.v.y -= dt * .6; f.s.position.addScaledVector(f.v, dt); f.s.material.opacity = .8 * (1 - f.t / f.d); f.s.scale.setScalar(f.tam * (1 + f.t * 3)); if (f.t >= f.d) N.remover(f.s); } g.fx = g.fx.filter(f => f.t < f.d);
  for (const k of g.marcas) k.t += dt; g.marcas = g.marcas.filter(k => k.t < .5); for (const p of g.pops) p.t += dt; g.pops = g.pops.filter(p => p.t < 1.5);
}

/* ===== Desenho ===== */
function rr(x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const circ = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }, fs = () => W < 520 || H < 300 ? 10 : 12.5;
function pill(x, y, t, c, al, fundo){ ctx.font = `600 ${fs()}px ${MONO}`; const w = ctx.measureText(t).width + 20, h = fs() + 13, bx = al === 'right' ? x - w : al === 'center' ? x - w / 2 : x; ctx.fillStyle = fundo || 'rgba(5,8,13,.66)'; rr(bx, y, w, h, h / 2); ctx.fill(); ctx.fillStyle = c || '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, bx + 10, y + h / 2 + .5); return h; }
const tela = (x, y, z) => { VA.set(x, y, z).project(N.cam); return {x: (VA.x + 1) / 2 * W, y: (1 - VA.y) / 2 * H, ok: VA.z < 1}; };
function alerta(x, y, r, p){ ctx.fillStyle = 'rgba(40,0,0,.72)'; circ(x, y, r); ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(p, 0, 1)); ctx.strokeStyle = p > .7 && Math.sin(clock * 18) > 0 ? '#ffd0d0' : '#ff3d3d'; ctx.lineWidth = r * .36; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = `800 ${r * 1.25}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', x, y + r * .06); }
function chuvaNeve(){
  const neve = g.m.lugar === 'neve'; if (!neve && !L.H.molhado) return; const cx = W / 2, cy = H / 2; ctx.save(); if (scopeK > .5){ ctx.beginPath(); ctx.arc(cx, cy, lente(), 0, TAU); ctx.clip(); }
  const n = neve ? 90 : 150; ctx.strokeStyle = 'rgba(205,225,245,.3)'; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 0; i < n; i++){ const a = (i * .6180339) % 1, b = (i * .7548777) % 1, v = .7 + (i % 7) * .1, w = g.m.wind * .012;
    if (neve){ const y = ((b + clock * v * .09) % 1) * (H + 20) - 10, x = ((a + clock * (w + .01) + Math.sin(clock * .8 + i) * .008 + 4) % 1) * W, r = 1 + (i % 4) * .7; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    else { const y = ((b + clock * v * 1.3) % 1) * (H + 80) - 40, x = ((a + clock * w * 2 + 4) % 1) * W, l = H * (.03 + (i % 5) * .008); ctx.moveTo(x, y); ctx.lineTo(x + g.m.wind * l * .14, y + l); } }
  neve ? ctx.fill() : ctx.stroke(); ctx.restore();
}
function reticulo(R){
  const cx = W / 2, cy = H / 2, px = H / 2 / tanAtual(), sp = DOT * px, esc = termica ? 'rgba(255,255,255,.95)' : 'rgba(5,8,10,.94)', dentro = R * .7; ctx.strokeStyle = esc; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx - 6, cy); ctx.moveTo(cx + 6, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy - 6); ctx.moveTo(cx, cy + 6); ctx.lineTo(cx, cy + R); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx - dentro, cy); ctx.moveTo(cx + dentro, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy + dentro); ctx.lineTo(cx, cy + R); ctx.stroke();
  ctx.fillStyle = esc; ctx.font = `600 10px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let i = 1; i * sp < dentro - 4; i++){ const d = i * sp; for (const s of [-1, 1]){ circ(cx + d * s, cy, 2.4); if (sp > 26) ctx.fillText(i, cx + d * s, cy + 7); } circ(cx, cy + d, 2.4); circ(cx, cy - d, 2); if (sp > 40){ ctx.fillRect(cx + d - sp / 2 - .5, cy - 4, 1, 8); ctx.fillRect(cx - d + sp / 2 - .5, cy - 4, 1, 8); } }
  ctx.fillStyle = '#ff2d2d'; ctx.shadowColor = '#ff2d2d'; ctx.shadowBlur = 6; circ(cx, cy, 2.1); ctx.shadowBlur = 0;
  if (sv.equip.calculadora){ const x = cx + g.m.wind * at.vento * sp; ctx.strokeStyle = '#35c8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, cy, 7, 0, TAU); ctx.stroke(); ctx.fillStyle = '#35c8ff'; circ(x, cy, 1.4); }
}
function desenhaHUD(){
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); if (mode === 'menu' || mode === 'brief' || !g) return;
  if (filme){ ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H * .09); ctx.fillRect(0, H * .91, W, H * .09); return; }
  chuvaNeve(); const m = g.m, cx = W / 2, cy = H / 2, R = lente(), pad = W < 520 ? 8 : 12;
  if (scopeK > .6) reticulo(R);
  else { const r = 13; for (const [l, c] of [[3.4, 'rgba(0,0,0,.5)'], [1.5, '#fff']]){ ctx.lineWidth = l; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ ctx.moveTo(cx + a * (r - 4), cy + b * (r - 4)); ctx.lineTo(cx + a * (r + 8), cy + b * (r + 8)); } ctx.stroke(); } ctx.fillStyle = '#ff4d4d'; circ(cx, cy, 1.8); }
  /* alertas: na borda da lente ou da tela quando o refém está fora da vista */
  if (!g.over) for (const c of g.atores){ if (c.down || !(c.st === 'ameaca' || c.st === 'escudo')) continue; const q = tela(c.x, c.y + 2.25, c.z), dx = q.x - cx, dy = q.y - cy, d = Math.hypot(dx, dy), lim = scopeK > .5 ? R - 24 : 1e9; let x = q.x, y = q.y; if (d > lim){ x = cx + dx / d * lim; y = cy + dy / d * lim; } alerta(clamp(x, 18, W - 18), clamp(y, 18, H - 18), scopeK > .5 && d < lim ? 14 : 11, c.th); }
  for (const p of g.pops){ const q = tela(p.x, p.y, p.z), f = scopeK > .5 ? 19 : 15; ctx.globalAlpha = Math.min(1, (1.5 - p.t) * 2.5); ctx.font = `800 ${f}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.75)'; const y = clamp(q.y, 40, H - 40) - p.t * 28; ctx.strokeText(p.texto, q.x, y); ctx.fillStyle = p.c; ctx.fillText(p.texto, q.x, y); ctx.globalAlpha = 1; }
  for (const k of g.marcas){ const s = 11 * (1 + k.t), a = 1 - k.t / .5; ctx.strokeStyle = k.cab ? `rgba(255,209,102,${a})` : `rgba(255,255,255,${a})`; ctx.lineWidth = 2.6; ctx.beginPath(); for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]){ ctx.moveTo(cx + i * s, cy + j * s); ctx.lineTo(cx + i * s * 2, cy + j * s * 2); } ctx.stroke(); }
  /* dados */
  const h = pill(pad, pad, `${A.TIPOS[m.tipo].alvo.toUpperCase()} ${total() - faltam()}/${total()}`), rf = refs(); if (rf.length) pill(pad, pad + h + 6, `${m.tipo === 'protecao' ? 'TESTEMUNHAS' : 'REFÉNS'} ${rf.filter(x => !x.lost && !x.ferido).length}`, '#8fe0a8'); else if (m.tipo === 'fuga' && g.multa) pill(pad, pad + h + 6, 'MULTA ' + R$(g.multa), '#ff8a7a');
  const t = Math.ceil(g.t); if (m.tipo !== 'protecao') pill(cx, pad, mmss(t), t <= 15 ? '#ff8a7a' : '#fff', 'center'); else if (g.fila) pill(cx, pad, `AINDA VÊM ${g.fila}`, '#ffd166', 'center');
  pill(W - pad, pad, m.wind ? `VENTO ${m.wind > 0 ? '▶' : '◀'} ${dec(Math.abs(m.wind * at.vento))}` : 'SEM VENTO', m.wind ? '#8fdcff' : '#b6c0cc', 'right'); pill(W - pad, pad + h + 6, `${m.dist} m · ${dec(voo(m))} s`, '#b6c0cc', 'right'); if (scopeK > .5) pill(W - pad, pad + 2 * (h + 6), `${dec(zoom)}×`, '#ffd166', 'right');
  if (!g.over && g.perigo > .02) pill(cx, pad + h + 6, m.tipo === 'protecao' ? 'TESTEMUNHA EM PERIGO' : 'REFÉM EM PERIGO', '#fff', 'center', `rgba(214,30,40,${.65 + .3 * Math.sin(clock * 10)})`);
  /* munição */
  const by = H - pad, bw = W < 520 ? 5 : 6, bh = W < 520 ? 16 : 21; for (let i = 0; i < at.pente; i++){ const x = W - pad - (i + 1) * (bw + 4), on = g.recarga > 0 ? i < (1 - g.recarga / at.recarga) * at.pente : i < g.ammo; ctx.fillStyle = on ? (g.recarga > 0 ? 'rgba(255,190,90,.5)' : '#ffbe4d') : 'rgba(255,255,255,.2)'; rr(x, by - bh, bw, bh, 2.5); ctx.fill(); }
  const av = g.recarga > 0 ? 'RECARREGANDO' : g.ferro > .1 && at.ferrolho > .5 ? 'ENGATILHANDO' : ''; if (av){ ctx.font = `600 ${fs()}px ${MONO}`; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = '#ffd38a'; ctx.fillText(av, W - pad, by - bh - 7); }
  if (scopeK > .3){ const w = Math.min(160, W * .26), y = H - pad - 8; ctx.font = `600 ${fs()}px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillStyle = tired > 0 ? '#ff8a7a' : '#dfe6ee'; ctx.fillText(tired > 0 ? 'SEM FÔLEGO' : holding ? 'SEGURANDO' : 'FÔLEGO', pad, y - 5); ctx.fillStyle = 'rgba(255,255,255,.2)'; rr(pad, y, w, 6, 3); ctx.fill(); ctx.fillStyle = tired > 0 ? '#ff8a7a' : '#5fe08a'; rr(pad, y, Math.max(6, w * breath), 6, 3); ctx.fill(); }
}
const olhar = new T.Vector3();
function desenha(){
  if (!L) return; const c = N.cam;
  if (filme){ const f = filme, k = f.t / f.dur, e = k < .75 ? k * k * 1.1 : .61875 + (k - .75) * 1.525, d = Math.min(1, e) * f.d, a = lerp(.3, 1.05, k); c.near = .12; c.fov = 34; c.updateProjectionMatrix(); f.b.position.copy(f.orig).addScaledVector(f.dir, Math.max(1.5, d)); f.b.rotateY(.35); const r = lerp(.95, 1.25, k); c.position.copy(f.b.position).addScaledVector(f.dir, Math.cos(a) * -r); c.position.x -= Math.sin(a) * r * .8; c.position.y += .2; c.lookAt(olhar.copy(f.b.position).addScaledVector(f.dir, .5)); }
  else { c.near = 1; c.fov = 2 * Math.atan(tanAtual()) * 180 / Math.PI; c.rotation.set(aim.pitch + sway.y + g.coice * .0055, -(aim.yaw + sway.x), 0, 'YXZ'); if (mode === 'menu' || mode === 'brief'){ c.rotation.y = Math.sin(clock * .09) * .07; } c.updateProjectionMatrix(); }
  c.updateMatrixWorld(); const at2 = at.ferrolho, q = g.ferro > 0 && at2 > .5 ? Math.sin(clamp(1 - g.ferro / at2, 0, 1) * Math.PI) : 0;
  N.desenhar({luneta: filme ? 0 : scopeK, raio: lente() / H, termica: termica && !filme ? scopeK : 0, clarao: filme ? 0 : g.clarao * (scopeK > .5 ? .25 : .04), fogo: filme ? 0 : g.clarao, coice: g.coice, ferro: q, balanco, arma: !filme && (mode === 'play' || mode === 'pause'), dano: 0, t: clock});
  desenhaHUD();
}

/* ===== Painel abaixo do jogo ===== */
const mostra = {}; function txt(id, v){ if (mostra[id] !== v){ mostra[id] = v; $('#' + id).textContent = v; } }
function painel(){ txt('mNum', M.n ? `Missão ${M.n} de ${A.MISSOES.length}` : 'Solicitação · ' + M.cliente); txt('mName', M.nome); txt('score', fmt(g ? g.score : 0)); txt('alvos', g ? `${total() - faltam()}/${total()}` : '–'); txt('din', R$(sv.din)); txt('hi', fmt(S.store.get(ID + ':recorde', 0))); txt('pauseBtn', mode === 'pause' ? 'Continuar' : 'Pausar'); }

/* ===== Base ===== */
const CEU = {manha: ['#2f86e8', '#ffcf8a'], dia: ['#0d6be0', '#7fd3ff'], tarde: ['#5a2f9a', '#ff7a3c'], noite: ['#0a1538', '#2c56b0'], chuva: ['#2b4055', '#6f8da6']};
const difs = d => { const n = Math.ceil(d / 2); return `<span class="difs" title="Dificuldade ${n} de 5">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`; };
function abre(html, cls){ box.className = cls || 'result'; box.innerHTML = html; ov.hidden = false; view.classList.remove('jogando'); $('#ficha').style.display = 'none'; if (document.pointerLockElement) document.exitPointerLock(); ov.scrollTop = 0; }
function topo(){ const n = A.nivelDe(sv.xp), a = n ? A.xpDe(n) : 0, b = A.xpDe(n + 1), ult = n >= A.PATENTES.length - 1; return `<div class="b-topo"><div class="pat"><b>${A.PATENTES[n]}</b><small>nível ${n + 1} de ${A.PATENTES.length}${ult ? '' : ` · faltam ${fmt(b - sv.xp)} xp`}</small><div class="barra"><i style="width:${ult ? 100 : Math.round((sv.xp - a) / (b - a) * 100)}%"></i></div></div><div class="din">${R$(sv.din)}</div></div>
  <div class="abas" role="tablist">${[['central', 'Central', pedidos.length], ['campanha', 'Campanha', `${Math.min(feito(), 30)}/30`], ['arsenal', 'Arsenal', '']].map(([i, t, q]) => `<button role="tab" data-aba="${i}" aria-selected="${aba === i}">${t}${q !== '' ? `<i>${q}</i>` : ''}</button>`).join('')}</div>`; }
function base(a){
  const y = a === undefined && mode === 'menu' ? ov.scrollTop : 0; if (a) aba = a; mode = 'menu'; scoped = holding = termica = false; syncToque(); if (g && (g.over || g.clock > 0)) monta(M);
  abre(topo() + '<div id="corpo"></div>', 'base'); ({central: vCentral, campanha: vCampanha, arsenal: vArsenal})[aba](); ov.scrollTop = y; painel();
}
function vCentral(){
  const c = $('#corpo'); if (!c || aba !== 'central') return;
  c.innerHTML = `<p class="nota">As solicitações chegam ao vivo e vencem. Escolha qual alvo vale o seu tiro.</p><div class="peds">${pedidos.map(p => { const t = A.TIPOS[p.tipo], q = CEU[p.hora]; return `<article class="ped" data-p="${p.id}" style="--ct:${t.cor};--c1:${q[0]};--c2:${q[1]}"><div class="foto"></div><div class="info"><div class="tp">${t.nome} · ${p.cliente}${p.urgente ? '<em>Urgente</em>' : ''}</div><h3>${p.nome}</h3><p>${p.brief}</p><div class="dados">${difs(p.dif)} · ${A.LUGARES[p.lugar]}, ${A.HORAS[p.hora].toLowerCase()} · ${p.dist} m</div><div class="pe"><span class="paga">${R$(p.paga)}</span><div><button class="btn" data-nega="${p.id}" aria-label="Recusar ${p.nome}">Recusar</button><button class="btn primary" data-pede="${p.id}">Ver alvo</button></div></div></div><i class="prazo"></i></article>`; }).join('') || '<div class="vazio">Rádio em silêncio. A próxima solicitação chega em instantes.</div>'}</div>`;
  for (const p of pedidos){ if (!p.foto) p.foto = fotoDe(p, 0); c.querySelector(`[data-p="${p.id}"] .foto`).append(p.foto); } prazos();
}
function prazos(){ for (const p of pedidos){ const b = box.querySelector(`[data-p="${p.id}"] .prazo`); if (b) b.style.transform = `scaleX(${clamp(p.resta / p.prazo, 0, 1)})`; } }
let tq = 0;
function central(dt){
  if (mode === 'pause') return; const noMenu = mode === 'menu', antes = pedidos.length;
  if (noMenu){ for (const p of pedidos) p.resta -= dt; pedidos = pedidos.filter(p => p.resta > 0); }
  novoEm -= dt; let chegou = null;
  if (novoEm <= 0){ novoEm = pedidos.length < 3 ? rand(4, 9) : rand(12, 24); if (pedidos.length < 6){ chegou = A.novoPedido(A.nivelDe(sv.xp), pedidos); pedidos.unshift(chegou); } }
  if (chegou || pedidos.length !== antes){ if (chegou && clock > 3){ if (noMenu) S.sfx('bump'); else if (mode === 'play' && !g.over) S.toast(`Rádio: ${A.TIPOS[chegou.tipo].nome} por ${R$(chegou.paga)} na central`); } if (noMenu){ const i = box.querySelector('[data-aba="central"] i'); if (i) i.textContent = pedidos.length; if (aba === 'central') vCentral(); } }
  tq -= dt; if (tq <= 0 && noMenu){ tq = .2; prazos(); }
}
function vCampanha(){
  const n = feito(); $('#corpo').innerHTML = `<p class="nota">${n >= 30 ? 'Campanha completa! Repita as missões para melhorar o recorde.' : 'Cumpra uma missão para liberar a próxima.'}</p>` + A.CAPITULOS.map((c, k) => `<div class="cap-t">${k + 1}. ${c}</div><div class="miss">${A.MISSOES.slice(k * 5, k * 5 + 5).map(m => { const tr = m.n > n + 1, q = CEU[m.hora]; return `<button class="mbtn${m.n === n + 1 ? ' atual' : ''}" data-m="${m.n}" ${tr ? 'disabled' : ''} style="--c1:${q[0]};--c2:${q[1]}"><b>${m.n}. ${m.nome}</b><small>${A.TIPOS[m.tipo].nome} · ${tr ? 'bloqueada' : best(m.n) ? fmt(best(m.n)) + ' pts' : R$(m.paga)}</small></button>`; }).join('')}</div>`).join('');
}
let vendo = null; const fotosA = {};
function fotoArma(id, p, w, h){ const d = defDe(id), k = [id, p.cor, p.luneta, p.cano, p.coronha, p.carregador, sv.equip.supressor, w].join(); if (!fotosA[k]){ const a = N.arma(d, p, pintura(p.cor || 'grafite'), !!sv.equip.supressor), q = (a.comp + .16) / (2 * Math.tan(.1745) * w / h); fotosA[k] = N.foto(a, w, h, [q * .95, q * .2, a.meio - q * .24], [0, -.01, a.meio], 20); N.remover(a); } const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(fotosA[k], 0, 0); return c; }
function vArsenal(){
  vendo = vendo || sv.arma; const d = defDe(vendo), tem = sv.armas[vendo], p = tem || {cor: 'grafite'}, a = A.atributos(d, p, sv.equip), usa = sv.arma === vendo, mx = {zoom: 22.4, vel: 2.59, estab: 1};
  const barra = (n, v, f) => `<div><b>${v}</b>${n}<div class="barra"><i style="width:${Math.round(clamp(f, .04, 1) * 100)}%"></i></div></div>`;
  $('#corpo').innerHTML = `<div class="ars"><div class="armas">${A.ARMAS.map(q => `<button data-ver="${q.id}" aria-current="${q.id === vendo}"><b>${q.nome}</b><small>${sv.arma === q.id ? '<span class="tem">Em uso</span>' : sv.armas[q.id] ? '<span class="tem">Sua</span>' : R$(q.preco)}</small></button>`).join('')}</div><div>
    <div class="vit"></div><div class="a-cab"><div><h3>${d.nome}</h3><p>${d.tipo}. ${d.desc}</p></div>${usa ? '<button class="btn" disabled>Em uso</button>' : tem ? `<button class="btn primary" data-usa="${d.id}">Usar esta arma</button>` : `<button class="btn primary" data-compra="${d.id}" ${sv.din < d.preco ? 'disabled' : ''}>Comprar por ${R$(d.preco)}</button>`}</div>
    <div class="atr">${barra('Aumento', dec(a.zoom) + '×', a.zoom / mx.zoom)}${barra('Firmeza', Math.round((1 - a.estab * .5) * 100) + '%', 1.12 - a.estab)}${barra('Velocidade', Math.round(880 * a.vel) + ' m/s', a.vel / mx.vel)}${barra('Cadência', dec(a.ferrolho) + ' s', .3 / a.ferrolho)}${barra('Pente', a.pente, a.pente / 15)}</div>
    ${tem ? `<div class="pecas">${A.PECAS.map(q => { const n = p[q.id] || 0, c = A.custoPeca(d, n); return `<div class="peca"><div><b>${q.nome}</b><small>${q.efeito}</small></div><div class="pts" title="Nível ${n} de 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>${n >= A.NIVEL_PECA ? '<button class="btn" disabled>Máximo</button>' : `<button class="btn" data-peca="${q.id}" ${sv.din < c ? 'disabled' : ''}>${R$(c)}</button>`}</div>`; }).join('')}</div>
    <div class="sub-t">Pintura</div><div class="pints">${A.PINTURAS.map(q => `<button data-pinta="${q.id}" aria-pressed="${p.cor === q.id}" style="background:${q.cor}" title="${q.nome}" ${!p.cores.includes(q.id) && sv.din < q.preco ? 'disabled' : ''}>${p.cores.includes(q.id) ? q.nome : R$(q.preco)}</button>`).join('')}</div>` : '<p class="nota">Compre para melhorar as peças e trocar a pintura.</p>'}
    <div class="sub-t">Equipamentos (valem para qualquer arma)</div><div class="pecas">${A.EQUIP.map(q => { const n = sv.equip[q.id] || 0, c = q.precos[n]; return `<div class="peca"><div><b>${q.nome}</b><small>${q.efeito}</small></div><div class="pts">${q.precos.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>${c == null ? '<button class="btn" disabled>Seu</button>' : `<button class="btn" data-equip="${q.id}" ${sv.din < c ? 'disabled' : ''}>${R$(c)}</button>`}</div>`; }).join('')}</div></div></div>`;
  $('.vit').append(fotoArma(vendo, p, 760, 250)); box.querySelectorAll('[data-ver]').forEach(b => b.prepend(fotoArma(b.dataset.ver, sv.armas[b.dataset.ver] || {cor: 'grafite'}, 240, 76)));
}
function paga(v){ if (sv.din < v) return false; sv.din -= v; S.sfx('coin'); return true; }

/* ===== Ordem da missão, pausa e fim ===== */
function brief(m){
  mode = 'brief'; if (m) monta(m); m = M; const v = m.wind * at.vento, F = [], q = m.tipo === 'procurado' ? m.cap : m.tipo === 'protecao' ? m.hos : m.tipo === 'fuga' ? 1 : 0;
  F.push(`<b>${A.TIPOS[m.tipo].nome}:</b> ${A.TIPOS[m.tipo].ajuda}`);
  if (m.tipo === 'resgate') F.push(`<b>${m.cap} sequestradores</b> e <b>${m.hos} refé${m.hos > 1 ? 'ns' : 'm'}</b>${m.roof ? ', com vigia no telhado' : ''}.${m.shield > .3 ? ' Alguns se escondem atrás dos reféns.' : ''}`); if (m.tipo === 'protecao' || m.tipo === 'drones') F.push(`<b>${m.cap} ${A.TIPOS[m.tipo].alvo.toLowerCase()}</b> esperados.`);
  F.push(m.wind ? `<b>Vento ${m.wind > 0 ? '▶ para a direita' : '◀ para a esquerda'}:</b> mire ${dec(Math.abs(v))} ponto${Math.abs(v) >= 2 ? 's' : ''} da mira para a ${m.wind > 0 ? 'esquerda' : 'direita'}.` : '<b>Sem vento.</b> Mire direto no alvo.', `<b>${m.dist} m</b>: a bala leva ${dec(voo(m))} s. Adiante a mira em quem anda.`);
  if (m.n === 1) F.push(coarse ? 'Arraste a tela para mirar, ligue a <b>Luneta</b> e segure <b>Fôlego</b> antes de atirar.' : 'Botão direito ou <b>Q</b> liga a luneta. Segure <b>Shift</b> para firmar e clique para atirar.');
  abre(`<div class="eyebrow">${m.n ? `Missão ${m.n} de ${A.MISSOES.length}` : 'Solicitação de ' + m.cliente}</div><h2>${m.nome}</h2><p>${m.brief} <b class="din" style="font-size:1em">${R$(valor(m))}</b></p>${q ? '<div class="dossie"></div>' : ''}<ul class="brief">${F.map(t => `<li>${t}</li>`).join('')}</ul><div class="row"><button class="btn primary" data-act="ir">Aceitar e começar</button><button class="btn" data-act="base">Voltar</button></div>`, 'result larga');
  for (let i = 0; i < q; i++){ const d = document.createElement('div'), s = document.createElement('span'); s.textContent = rotulo(m, i); d.append(fotoDe(m, i), s); $('.dossie').append(d); } painel();
}
const valor = m => m.n ? Math.round(m.paga * (m.n <= feito() ? .4 : 1) / 10) * 10 : m.tentou ? Math.round(m.paga / 20) * 10 : m.paga;
function prende(){ if (coarse && !ptr.mouse) return; try { const p = view.requestPointerLock && view.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch(e){} }
function comeca(){ q.pula = 40; q.t.length = 0; if (g.over || g.clock > 0) monta(M); if (!M.n) pedidos = pedidos.filter(p => p !== M); mode = 'play'; ov.hidden = true; view.classList.add('jogando'); $('#ficha').style.display = ''; prende(); painel(); }
function pausa(on){
  if (on && mode === 'play' && !g.over){ if (filme) fimFilme(); if (g.over) return; mode = 'pause'; scoped = holding = false; syncToque(); abre(`<div class="eyebrow">Pausa</div><h2>Respire fundo</h2><p>${M.nome}</p><div class="row"><button class="btn primary" data-act="volta">Continuar</button><button class="btn" data-act="denovo">Recomeçar</button><button class="btn" data-act="base">Sair para a base</button></div>`); }
  else if (!on && mode === 'pause'){ mode = 'play'; ov.hidden = true; view.classList.add('jogando'); $('#ficha').style.display = ''; prende(); } painel();
}
function fim(won){
  mode = 'end'; const m = g.m;
  if (!won){ if (!m.n) m.tentou = true; abre(`<div class="eyebrow">${m.n ? 'Missão falhou' : 'Solicitação perdida'}</div><h2>${m.nome}</h2><p>${g.motivo}${m.n ? '' : ' O cliente aceita uma nova tentativa pela metade do valor.'}</p><div class="row"><button class="btn primary" data-act="denovo">Tentar de novo</button><button class="btn" data-act="arsenal">Arsenal</button><button class="btn" data-act="base">Base</button></div>`); painel(); return; }
  const salvos = m.tipo === 'procurado' ? m.cap : refs().filter(h => !h.lost && !h.ferido).length, acc = g.shots ? Math.min(1, g.hits / g.shots) : 0, bH = salvos * 150, bT = m.tipo === 'protecao' ? 200 : Math.floor(g.t) * 4, bA = Math.round(acc * 250), tot = g.score + bH + bT + bA;
  const pago = valor(m), extra = g.heads * 40 + g.chefe * 150 + (acc >= 1 ? Math.round(pago * .025) * 10 : 0), grana = Math.max(0, pago + extra - g.multa), xp = Math.round(tot * (1 + m.dif * .06) * (m.n && m.n <= feito() ? .5 : 1)), n0 = A.nivelDe(sv.xp); let rec = false;
  if (m.n){ const k = `${ID}:m${m.n}:recorde`; rec = tot > S.store.get(k, 0); if (rec) S.store.set(k, tot); if (m.n > feito()) S.store.set(ID + ':torre', m.n); let s = 0; for (const q of A.MISSOES) s += best(q.n); if (s > S.store.get(ID + ':recorde', 0)) S.store.set(ID + ':recorde', s); }
  sv.din += grana; sv.xp += xp; sv.feitos++; salva(); const n1 = A.nivelDe(sv.xp), prox = m.n && m.n < A.MISSOES.length;
  abre(`<div class="eyebrow">${m.n ? (prox ? 'Missão cumprida' : 'Campanha concluída') : 'Solicitação cumprida'}</div><h2>${{resgate: 'Reféns a salvo!', procurado: 'Alvo certo!', protecao: 'Testemunha salva!', drones: 'Céu limpo!', fuga: 'Fim da linha!'}[m.tipo]}</h2>${n1 > n0 ? `<div class="sobe">Promoção: agora você é ${A.PATENTES[n1]}!</div>` : ''}<div class="tally">
    <span>Alvos${g.heads ? ` (${g.heads} ${m.tipo === 'fuga' ? 'no pneu' : 'na cabeça'})` : ''}</span><b>${fmt(g.score)}</b>${bH ? `<span>${m.tipo === 'procurado' ? 'Identificação correta' : 'Pessoas salvas × 150'}</span><b>${fmt(bH)}</b>` : ''}<span>Tempo</span><b>${fmt(bT)}</b><span>Precisão ${Math.round(acc * 100)}% (${g.hits}/${g.shots})</span><b>${fmt(bA)}</b>
    <span class="tot">Total${rec ? ' · novo recorde!' : ''}</span><b>${fmt(tot)}</b><span class="grana">Pagamento${extra ? ` (+ ${fmt(extra)} de bônus)` : ''}${g.multa ? ` (− ${fmt(g.multa)} de multa)` : ''}</span><b>${R$(grana)}</b><span>Experiência</span><b>+${fmt(xp)} xp</b></div>
    <div class="row">${prox ? '<button class="btn primary" data-act="prox">Próxima missão</button>' : ''}<button class="btn${prox ? '' : ' primary'}" data-act="central">Central</button><button class="btn" data-act="arsenal">Arsenal</button>${m.n ? '<button class="btn" data-act="denovo">Repetir</button>' : ''}</div>`, 'result larga'); painel();
}

/* ===== Entrada ===== */
ov.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, ar = () => { salva(); at = atr(); empunha(); base(); };
  if (d.aba){ S.sfx('tick'); base(d.aba); } else if (d.m){ S.sfx('tick'); brief(A.MISSOES[d.m - 1]); } else if (d.pede){ const p = pedidos.find(q => q.id === +d.pede); if (p){ S.sfx('tick'); brief(p); } } else if (d.nega){ pedidos = pedidos.filter(q => q.id !== +d.nega); base(); }
  else if (d.ver){ vendo = d.ver; S.sfx('tick'); base(); } else if (d.usa){ sv.arma = d.usa; S.sfx('reload'); ar(); }
  else if (d.compra){ const q = defDe(d.compra); if (!sv.armas[q.id] && paga(q.preco)){ sv.armas[q.id] = {cor: 'grafite', cores: ['grafite']}; sv.arma = q.id; S.toast(q.nome + ' é sua!'); ar(); } }
  else if (d.peca){ const p = sv.armas[vendo], n = p[d.peca] || 0; if (n < A.NIVEL_PECA && paga(A.custoPeca(defDe(vendo), n))){ p[d.peca] = n + 1; ar(); } }
  else if (d.pinta){ const p = sv.armas[vendo], q = pintura(d.pinta); if (p.cores.includes(q.id) || paga(q.preco)){ if (!p.cores.includes(q.id)) p.cores.push(q.id); p.cor = q.id; ar(); } }
  else if (d.equip){ const q = A.EQUIP.find(x => x.id === d.equip), n = sv.equip[q.id] || 0; if (n < q.precos.length && paga(q.precos[n])){ sv.equip[q.id] = n + 1; ar(); } }
  else if (d.act === 'ir') comeca(); else if (d.act === 'volta') pausa(false); else if (d.act === 'denovo'){ monta(M); comeca(); } else if (d.act === 'prox') brief(A.MISSOES[M.n]); else if (d.act === 'base') base(M.n ? 'campanha' : 'central'); else if (d.act) base(d.act);
});
$('#menuBtn').addEventListener('click', () => { if (mode === 'play') pausa(true); else base(); });
$('#pauseBtn').addEventListener('click', () => pausa(mode === 'play'));
const rel = e => { const r = hud.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
hud.addEventListener('contextmenu', e => e.preventDefault());
function aperta(e){
  if (e.pointerType === 'mouse'){ ptr.mouse = true; const p = rel(e); ptr.x = p.x; ptr.y = p.y; if (filme){ filme.t = filme.dur; return; } if (e.button === 0) atira(); else if (e.button === 2) luneta(); if (mode === 'play' && document.pointerLockElement !== view) prende(); }
  else { ptr.mouse = false; if (filme){ filme.t = filme.dur; return; } const p = rel(e); ptr.drag = {id: e.pointerId, x: p.x, y: p.y}; try { hud.setPointerCapture(e.pointerId); } catch(err){} } e.preventDefault();
}
hud.addEventListener('pointerdown', aperta); view.addEventListener('pointerdown', e => { if (e.target === view) aperta(e); });
view.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse'){ ptr.mouse = true; if (document.pointerLockElement === view){ gira(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160)); return; } const p = rel(e); if (ptr.dentro) gira(p.x - ptr.x, p.y - ptr.y); ptr.dentro = true; ptr.x = p.x; ptr.y = p.y; }
  else if (ptr.drag && ptr.drag.id === e.pointerId){ const p = rel(e); gira((p.x - ptr.drag.x) * 1.3, (p.y - ptr.drag.y) * 1.3); ptr.drag.x = p.x; ptr.drag.y = p.y; }
});
view.addEventListener('pointerleave', () => { ptr.dentro = false; });
['pointerup', 'pointercancel'].forEach(t => hud.addEventListener(t, e => { if (ptr.drag && ptr.drag.id === e.pointerId) ptr.drag = null; }));
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'play' && !g.over) S.soltouMouse(() => { if (mode === 'play' && !g.over) pausa(true); }); });
view.addEventListener('wheel', e => { if (mode !== 'play') return; e.preventDefault(); if (e.deltaY < 0){ if (!scoped) luneta(true); else zoom = Math.min(at.zoom, zoom * 1.15); } else if (scoped){ if (zoom <= 3.05) luneta(false); else zoom = Math.max(3, zoom / 1.15); } }, {passive: false});
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea')) return; const k = e.key.toLowerCase();
  if (k === 'shift' || k === ' '){ if (mode === 'play'){ holding = true; e.preventDefault(); } return; } if (e.repeat) return;
  if (k === 'q' || k === 'e' || k === 'z') luneta(); else if (k === 'r') recarrega(); else if (k === 'n') trocaTermica(); else if (k === 'p' || k === 'escape'){ if (mode === 'play') pausa(true); else if (mode === 'pause' && k === 'p') pausa(false); }
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'shift' || k === ' ') holding = false; }); addEventListener('blur', e => { holding = false; if (!e.isTrusted) pausa(true); });
function syncToque(){ $('#tScope').setAttribute('aria-pressed', String(scoped)); $('#tBreath').setAttribute('aria-pressed', String(holding)); $('#tTerm').hidden = !sv.equip.noturno; $('#tTerm').setAttribute('aria-pressed', String(termica)); }
const toca = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); S.unlock(); f(); });
toca('#tScope', () => luneta()); toca('#tFire', () => { if (filme) filme.t = filme.dur; else atira(); }); toca('#tReload', recarrega); toca('#tTerm', trocaTermica); toca('#tBreath', () => { if (mode === 'play'){ holding = true; syncToque(); } }); toca('#tZoom', () => { if (!scoped) luneta(true); else zoom = zoom >= at.zoom - .05 ? Math.max(3, at.zoom * .45) : Math.min(at.zoom, zoom * 1.4); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => $('#tBreath').addEventListener(t, () => { holding = false; syncToque(); }));

/* ===== Tela e laço ===== */
function mede(){ const r = view.getBoundingClientRect(); W = Math.max(2, r.width); H = Math.max(2, r.height); dpr = Math.min(2, window.devicePixelRatio || 1); hud.width = Math.round(W * dpr); hud.height = Math.round(H * dpr); N.tamanho(W, H, Math.min(dpr, coarse ? 1.5 : 2)); if (L) desenha(); }
let ult = 0, ultD = 0;
/* aparelho não acompanha: desce um nível de qualidade (o achado vale para a aba toda). Se descer não adianta, o limite não é a placa de vídeo: volta */
const CQ = 'aguia-qualidade', q = {t: [], pula: 40, med: 0, de: null, sem: 0, fim: false};
function nivel(n){ N.qualidade(n); try { sessionStorage.setItem(CQ, N.qualidade()); } catch(e){} mede(); q.t.length = 0; q.pula = 12; }
function ritmo(s){
  if (q.fim || mode !== 'play' || filme || s > .5) return; if (q.pula > 0){ q.pula--; return; } q.t.push(s); if (q.t.length < 36) return;
  const m = q.t.sort((a, b) => a - b)[18], n = N.qualidade(); q.t.length = 0;
  if (q.med){ if (m > q.med * .93){ if (++q.sem >= 2){ q.fim = true; nivel(q.de); return; } } else { q.sem = 0; q.de = n; } }
  if (m < .0195 || n >= N.NIVEIS.length - 1){ q.med = 0; q.sem = 0; return; }
  if (q.de == null || !q.med) q.de = n; q.med = m; nivel(n + (m > .036 ? 2 : 1));
}
function laco(now){
  const bruto = (now - ult) / 1000, dt = Math.min(.05, bruto); ult = now; atualiza(dt); ritmo(bruto);
  /* fora da partida a cena é só fundo: metade dos quadros basta */
  if (mode === 'play' || now - ultD > 30){ ultD = now; desenha(); } if (mode === 'play') painel();
  requestAnimationFrame(laco);
}
function inicia(){
  try { N.iniciar($('#c')); } catch(e){ console.error(e); box.innerHTML = '<h2>Sem 3D neste navegador</h2><p>Ative a aceleração de vídeo (WebGL) ou abra em outro navegador para jogar.</p>'; return; }
  try { const n = sessionStorage.getItem(CQ); if (n != null) N.qualidade(+n); } catch(e){}
  mede(); monta(A.MISSOES[Math.min(feito(), A.MISSOES.length - 1)]); new ResizeObserver(mede).observe(view);
  for (let i = 0; i < 3; i++) pedidos.push(A.novoPedido(A.nivelDe(sv.xp), pedidos)); novoEm = 8; base('central'); requestAnimationFrame(t => { ult = t; laco(t); });
}
S.progresso(K, {jogando: () => mode === 'play' || mode === 'pause', pausar: () => pausa(true), salvar: salva});
if (window.__testeAguia) Object.assign(window.__testeAguia, {g: () => g, L: () => L, sv: () => sv, aim, monta, brief, comeca, base, atira, luneta, atualiza, desenha, trajeto, A, N, mode: () => mode, filme: () => filme, sway, set: o => { if (o.zoom) zoom = o.zoom; if (o.scopeK != null) scopeK = o.scopeK; if (o.termica != null) termica = o.termica; }, faltam, fim, pedidos: () => pedidos, ar: () => { at = atr(); }});
setTimeout(inicia, 30);
})();
