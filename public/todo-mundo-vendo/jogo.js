/* Todo Mundo Vendo — temporada, telas, controles e laço principal. */
(function(){
'use strict';
const S = window.Salao, V = window.TMV, FX = S.fx, { rand, clamp, pick } = V;
const ID = 'todo-mundo-vendo', K = ID + ':', DEMO = !!S.demo;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ler = (k, d) => S.store.get(K + k, d), grava = (k, v) => S.store.set(K + k, v);

/* ===== Elenco (personagens originais) ===== */
const EL = [
  ['Dandara', 'chef de cozinha', .62, { pele: 5, corCabelo: 0, cabelo: 4, roupa: 5, cor1: 1, cor2: 8, tenis: 2, acessorio: 6 }],
  ['Tonhão', 'vaqueiro', .5, { pele: 3, corCabelo: 1, cabelo: 0, barba: 1, roupa: 2, cor1: 0, cor2: 5, tenis: 9, acessorio: 9 }],
  ['Kika', 'DJ', .7, { pele: 1, corCabelo: 6, cabelo: 9, roupa: 1, estampa: 3, cor1: 9, cor2: 4, tenis: 7, acessorio: 4 }],
  ['Breno', 'surfista', .8, { pele: 2, corCabelo: 3, cabelo: 1, roupa: 1, estampa: 4, cor1: 4, cor2: 1, tenis: 2, acessorio: 2 }],
  ['Soraia', 'professora', .55, { pele: 4, corCabelo: 0, cabelo: 5, roupa: 4, estampa: 0, cor1: 6, cor2: 2, tenis: 0, acessorio: 1 }],
  ['Juca', 'motoboy', .66, { pele: 5, corCabelo: 0, cabelo: 10, barba: 2, roupa: 3, estampa: 0, cor1: 3, cor2: 9, tenis: 8, acessorio: 0 }],
  ['Zuleide', 'costureira', .42, { pele: 3, corCabelo: 5, cabelo: 3, roupa: 4, estampa: 4, cor1: 7, cor2: 4, tenis: 6, acessorio: 5 }],
  ['Otávio', 'contador', .46, { pele: 0, corCabelo: 4, cabelo: 0, barba: 3, roupa: 0, estampa: 0, cor1: 8, cor2: 6, tenis: 9, acessorio: 1 }],
  ['Nanda', 'fisioterapeuta', .76, { pele: 2, corCabelo: 2, cabelo: 6, roupa: 1, estampa: 2, cor1: 5, cor2: 7, tenis: 3, acessorio: 6 }],
  ['Caíque', 'dançarino', .84, { pele: 6, corCabelo: 8, cabelo: 7, roupa: 0, estampa: 3, cor1: 2, cor2: 6, tenis: 0, acessorio: 0 }],
  ['Yumi', 'ilustradora', .6, { pele: 1, corCabelo: 0, cabelo: 8, roupa: 5, cor1: 3, cor2: 7, tenis: 5, acessorio: 5 }]
].map(([nome, prof, sk, l], id) => ({ id, nome, prof, sk, look: V.lookOk(Object.assign({ estampa: 1 }, l, { nome })) }));

const PAPOS = [
  ['Sumiu o último pedaço de bolo da geladeira e a casa inteira quer saber quem foi.', [['Assumir que fui eu e fazer outro', 7, 'Sinceridade com cobertura. O público adorou.'], ['Ficar em silêncio', -2, 'As câmeras viram a sua cara de culpa.'], ['Montar uma investigação', 4, 'Virou o quadro mais engraçado do dia.']]],
  ['Duas pessoas discutem por causa da louça e chamam você para decidir.', [['Propor um rodízio para todos', 6, 'A paz voltou à cozinha.'], ['Tomar um lado', -3, 'Metade da casa torceu o nariz.'], ['Lavar tudo cantando', 5, 'O vídeo rodou o país inteiro.']]],
  ['Na festa, pedem para você abrir a pista.', [['Dançar como se ninguém visse', 7, 'Todo mundo viu. E amou.'], ['Puxar todo mundo junto', 5, 'Ninguém ficou parado.'], ['Ir dormir cedo', -3, 'O público queria festa.']]],
  ['Um aliado pede que você prometa o seu voto.', [['Dizer que decide na hora', 4, 'Jogo aberto, respeito garantido.'], ['Prometer e cumprir', 3, 'Aliança selada.'], ['Prometer para todos', -6, 'A edição juntou todas as promessas.']]],
  ['Alguém está com saudade de casa e chora no jardim.', [['Sentar junto e ouvir', 8, 'O momento mais bonito da semana.'], ['Contar uma piada', 3, 'Meio fora de hora, mas funcionou.'], ['Usar isso na estratégia', -8, 'Pegou muito mal.']]],
  ['Só sobrou comida básica nesta semana.', [['Inventar uma receita', 6, 'O arroz com criatividade fez sucesso.'], ['Dividir a minha parte', 7, 'Gesto que o público não esquece.'], ['Reclamar o dia todo', -5, 'Foram nove horas de reclamação.']]],
  ['Na roda da verdade, pedem que você aponte quem joga menos.', [['Falar com respeito', 6, 'Firme e elegante.'], ['Apontar para mim', 4, 'Rir de si mesmo rende carinho.'], ['Gritar um nome e sair', -4, 'Virou meme, mas dos ruins.']]],
  ['Você ouve sem querer um plano para mandar você à berlinda.', [['Chamar para conversar', 6, 'Maturidade em horário nobre.'], ['Fingir que não sabe', 3, 'O público virou seu cúmplice.'], ['Espalhar para a casa', -3, 'A confusão durou dois dias.']]],
  ['Falta pouco para a final. O que você faz na última noite livre?', [['Agradecer a quem ficou', 7, 'Teve gente chorando no sofá de casa.'], ['Treinar equilíbrio', 3, 'Foco total no prêmio.'], ['Fazer campanha', -2, 'Soou ensaiado demais.']]]
];

/* ===== Estado ===== */
let look = V.lookOk(ler('look', null)), novato = ler('look', null) == null;
let dif = ler('dificuldade', 'normal'); if (!['facil', 'normal', 'dificil'].includes(dif)) dif = 'normal';
const valida = t => t && Array.isArray(t.vivos) && t.vivos.length > 1 && t.sem >= 0 && t.sem < 10 ? t : null;
let T = valida(ler('jogo', null)), estado = 'menu', naTemporada = false, pausado = false, iniciado = false;
let C = null, pr = null, def = null, aoFim = null, conta = 0, fimT = 0, ordem = 0, relogio = 0, hudT = 0;
S.progresso && S.progresso(K + 'jogo', { jogando: () => iniciado, pausar: () => { if (estado === 'joga') pausa(true); }, salvar: () => { if (T) grava('jogo', T); } });
const abertas = () => clamp(ler('torre', 1) | 0, 1, 10);
const tela = $('#tela'), hud = $('#hud'), view = $('#view');

/* ===== Música ===== */
const n = (s, o) => s == null ? 0 : 130.81 * Math.pow(2, (s + (o || 0) * 12) / 12), _ = null;
const musCasa = FX.musica({ bpm: 104, vozes: [
  { notas: [0, _, 7, _, 9, _, 7, _, 5, _, 9, _, 7, _, 4, _].map(x => n(x)), tipo: 'triangle', vol: .035 },
  { notas: [16, _, _, 19, _, 16, _, _, 21, _, 19, _, 14, _, _, _, 17, _, _, 21, _, 17, _, 16, _, _, 14, _, 12, _, _, _].map(x => n(x, 1)), tipo: 'sine', vol: .022 }] });
const musProva = FX.musica({ bpm: 146, vozes: [
  { notas: [2, 2, _, 2, 5, _, 2, _, -2, -2, _, -2, 3, _, 0, _].map(x => n(x)), tipo: 'sawtooth', vol: .016, dura: .6 },
  { notas: [14, _, 17, _, 21, _, 17, 19, _, 14, _, _, 12, _, 14, _, 10, _, 14, _, 17, _, 19, 17, _, 15, _, 12, _, _, _, _].map(x => n(x, 1)), tipo: 'square', vol: .011, dura: .7 }] });
const musica = m => { if (DEMO) return; for (const x of [musCasa, musProva]) x === m ? x.tocar() : x.parar(); };

/* ===== Casa (cenário das telas) ===== */
let casa = null, moradores = [], casaChave = '';
function abreCasa(ids, pose, euLook){
  CV.fecha();
  const ch = JSON.stringify([ids, euLook || look]);
  if (!casa){ fechaProva(); V.agua(null); V.ceu(['#2a1160', '#6b2fb0', '#ff8fb8']); V.C.modo = 'fixa'; V.camCorta(); casa = V.casa(); V.cena.add(casa); casaChave = ''; V.luzEm(0, 0); musica(musCasa); }
  if (ch !== casaChave){
    moradores.forEach(a => { V.limpa(a.b.root); V.cena.remove(a.b.sombra); }); casaChave = ch;
    moradores = [V.ator(look, { eu: true, z: 0, y: .23, fixaYaw: 0, yaw: 0 })]; moradores[0].seta.visible = false;
    ids.forEach((id, i) => { const g = (i - (ids.length - 1) / 2) * Math.min(.33, 2.7 / ids.length), r = 5.6; moradores.push(V.ator(EL[id].look, { x: Math.sin(g) * r, z: -Math.cos(g) * r + .2, y: .03, fixaYaw: -g * .7, yaw: -g * .7, sk: EL[id].sk })); });
    moradores.forEach(a => V.cena.add(a.b.root, a.b.sombra));
  }
  moradores[0].b.pose = pose || '';
}
function fechaCasa(){ if (!casa) return; moradores.forEach(a => { V.limpa(a.b.root); V.cena.remove(a.b.sombra); }); moradores = []; V.limpa(casa); casa = null; casaChave = ''; V.C.olha = null; }
const alto = () => view.clientHeight > view.clientWidth * .95;
function enquadra(perto){ const v = alto(); V.C.modo = 'fixa'; V.C.pos = perto ? [0, 1.75, v ? 5.4 : 4.4] : [0, 2.9, v ? 9.6 : 7.8]; V.C.mira = perto ? [0, 1.08, 0] : [0, 1.35, -1]; const semP = tela.hidden; V.desvio(semP || v ? 0 : .2, semP || !v ? 0 : .27); }

/* ===== Telas ===== */
let acoes = {}, telaAtual = null;
function mostra(html, ac, o){
  o = o || {}; acoes = ac || {}; hud.hidden = true; tela.hidden = false; tela.className = 'tela ' + (o.cls || ''); tela.innerHTML = '<div class="pn">' + html + '</div>'; tela.scrollTop = 0;
  if (casa) enquadra(o.perto); else if (/vida/.test(o.cls)){ const v = alto(); V.desvio(v ? 0 : .2, v ? .27 : 0); } else V.desvio(0, 0);
  telaAtual = o; const b = tela.querySelector('.primary'); if (b && !matchMedia('(pointer:coarse)').matches) b.focus({ preventScroll: true });
}
tela.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, v] = b.dataset.a.split(':'); if (acoes[a]){ S.sfx('tick'); acoes[a](v, b); } });
const foto = (l, cls) => `<img class="foto ${cls || ''}" src="${V.retrato(l)}" alt="" draggable="false">`;
const de = id => id === 'eu' ? { nome: look.nome, look, prof: 'você' } : EL[id];
const nomeDe = id => id === 'eu' ? 'Você' : EL[id].nome;
const bt = (a, t, p, x) => `<button class="btn ${p ? 'primary' : ''}" data-a="${a}" ${x || ''}>${t}</button>`;
const popDe = id => clamp(Math.round(T.pop[id] || 0), 0, 100);

function menu(){
  estado = 'menu'; naTemporada = false; iniciado = false; T = valida(ler('jogo', null)); abreCasa(T ? T.vivos.filter(x => x !== 'eu') : [2, 3, 9, 0, 10, 8], 'vibra');
  const v = ler('vitorias', 0), r = ler('recorde', 0);
  mostra(`<p class="olho">Reality de provas em 3D</p><h2 class="titulo">Todo Mundo <em>Vendo</em></h2>
    <p class="txt">Doze pessoas, dez semanas, uma casa cheia de câmeras. Vença as provas, escape da berlinda e chegue à final.</p>
    <div class="col">${T ? bt('segue', `Continuar: semana ${T.sem + 1} de 10`, 1) + bt('nova', 'Nova temporada') : bt('nova', 'Começar temporada', 1)}
    <div class="par">${bt('perso', 'Meu personagem')}${bt('treino', 'Treinar provas')}</div></div>
    <p class="label">Dificuldade</p><div class="seg">${[['facil', 'Fácil'], ['normal', 'Normal'], ['dificil', 'Difícil']].map(([k, t]) => `<button data-a="dif:${k}" aria-pressed="${dif === k}">${t}</button>`).join('')}</div>
    <div class="stats"><div class="stat"><span>Títulos</span><b>${v}</b></div><div class="stat"><span>Recorde</span><b>${r}</b></div><div class="stat"><span>Provas</span><b>${abertas()}/10</b></div></div>`,
  { segue: () => { naTemporada = true; telaCasa(); }, perso: () => personagem(menu), treino, dif: k => { dif = k; grava('dificuldade', k); menu(); },
    nova: () => { const vai = () => novato ? personagem(novaTemporada, true) : novaTemporada(); if (!T) return vai(); mostra(`<p class="olho">Nova temporada</p><h2>Começar do zero?</h2><p class="txt">A temporada atual, na semana ${T.sem + 1}, será apagada.</p><div class="col">${bt('sim', 'Começar outra', 1)}${bt('nao', 'Voltar')}</div>`, { sim: vai, nao: menu }); } });
}

/* ===== Convivência na casa (convivio.js) ===== */
const CV = V.convivio({ get T(){ return T; }, get look(){ return look; }, get dif(){ return dif; }, S, EL, PAPOS, esc, bt, foto, de, nomeDe, popDe, msg: (...a) => msg(...a), solta: () => solta(), entrada: (a, dt) => lerEntrada(a, dt), mostra,
  tecla: a => { if (!S.teclas || matchMedia('(pointer:coarse)').matches) return ''; const c = (S.teclas.de(a) || []).filter(Boolean)[0]; return c ? '<span class="kbd">' + S.teclas.nome(c) + '</span>' : ''; },
  fechaPainel(){ tela.hidden = true; hud.hidden = false; V.desvio(0, 0); if (document.activeElement) document.activeElement.blur(); } , fim: r => fimVoto && fimVoto(r) });
let fimVoto = null;
function vaiCasa(fase, dados, fim){ fechaCasa(); fechaProva(); def = null; estado = 'vida'; hud.classList.add('vida'); $('#msg').textContent = ''; solta(); V.animo = .7; musica(musCasa); CV.abre(fase, dados, fim); }

/* Personagem */
let aba = 'rosto';
function personagem(volta, primeira){
  abreCasa([], ''); const O = V.OP;
  const cores = (k, l) => `<div class="cores">${l.map((c, i) => `<button data-a="${k}:${i}" style="--c:${c}" aria-pressed="${look[k] === i}" aria-label="Cor ${i + 1}"></button>`).join('')}</div>`;
  const chips = (k, l) => `<div class="chips">${l.map((c, i) => `<button data-a="${k}:${i}" aria-pressed="${look[k] === i}">${c}</button>`).join('')}</div>`;
  const g = (t, h) => `<p class="label">${t}</p>${h}`, muda = k => v => { look[k] = +v; look = V.lookOk(look); salvaLook(); desenha(); moradores[0].b.batida(1.6); };
  function desenha(){
    const y = tela.scrollTop, py = tela.querySelector('.rol') ? tela.querySelector('.rol').scrollTop : 0;
    const pag = { rosto: g('Tom de pele', cores('pele', O.pele)) + g('Barba', chips('barba', O.barba)), cabelo: g('Cabelo', chips('cabelo', O.cabelo)) + g('Cor do cabelo', cores('corCabelo', O.corCabelo)),
      roupa: g('Peça', chips('roupa', O.roupa)) + g('Cor principal', cores('cor1', O.cor)) + g('Segunda cor', cores('cor2', O.cor)) + g('Estampa', chips('estampa', O.estampa)) + g('Tênis', cores('tenis', O.cor)), extra: g('Acessório', chips('acessorio', O.acessorio)) + g('Cor do acessório (segunda cor)', cores('cor2', O.cor)) }[aba];
    mostra(`<p class="olho">Ficha de inscrição</p><label class="nome"><span class="label">Seu nome na casa</span><input id="nome" maxlength="12" value="${esc(look.nome)}" autocomplete="off"></label>
      <div class="seg">${[['rosto', 'Rosto'], ['cabelo', 'Cabelo'], ['roupa', 'Roupa'], ['extra', 'Extra']].map(([k, t]) => `<button data-a="aba:${k}" aria-pressed="${aba === k}">${t}</button>`).join('')}</div><div class="rol">${pag}</div>
      <div class="par">${bt('sorteia', 'Sortear visual')}${bt('ok', primeira ? 'Entrar na casa' : 'Pronto', 1)}</div>`, ac, { perto: true });
    tela.scrollTop = y; const r = tela.querySelector('.rol'); if (r) r.scrollTop = py; $('#nome').oninput = e => { look.nome = e.target.value.trim().slice(0, 12) || 'Você'; salvaLook(); };
  }
  const salvaLook = () => { grava('look', look); novato = false; if (moradores[0]){ moradores[0].b.veste(look); casaChave = JSON.stringify([[], look]); } };
  const ac = { aba: v => { aba = v; desenha(); }, ok: () => { grava('look', look); novato = false; volta(); }, sorteia: () => { for (const k of ['pele', 'corCabelo', 'cabelo', 'barba', 'roupa', 'estampa', 'acessorio']) look[k] = Math.random() * O[k].length | 0; if (Math.random() < .6) look.barba = 0; for (const k of ['cor1', 'cor2', 'tenis']) look[k] = Math.random() * O.cor.length | 0; salvaLook(); desenha(); moradores[0].b.batida(2); } };
  ['pele', 'corCabelo', 'cabelo', 'barba', 'roupa', 'estampa', 'cor1', 'cor2', 'tenis', 'acessorio'].forEach(k => { ac[k] = muda(k); });
  desenha();
}

/* Treino */
function treino(){
  const ab = abertas(), m = ler('colocacoes', {}) || {};
  abreCasa([2, 3, 9, 0, 10, 8], '');
  mostra(`<p class="olho">Treino livre</p><h2>Escolha a prova</h2><p class="txt">Novas provas abrem conforme você avança na temporada.</p><div class="provas">${V.PROVAS.map((p, i) => `<button data-a="vai:${i}" ${i < ab ? '' : 'disabled'}><i>${i < ab ? p.icone : '🔒'}</i><b>${p.nome}</b><small>${i < ab ? (m[p.id] ? 'Melhor: ' + m[p.id] + 'º' : p.categoria) : 'Semana ' + (i + 1)}</small></button>`).join('')}</div>${bt('volta', 'Voltar')}`,
  { volta: menu, vai: i => { iniciado = true; const p = V.PROVAS[i], ids = S.shuffle(EL.map(e => e.id)).slice(0, p.id === 'final' ? 5 : 11); intro(p, ids, r => { const pos = r.findIndex(a => a.eu) + 1; guardaPos(p, pos); abreCasa(ids, pos <= Math.ceil(r.length / 2) ? 'vibra' : 'triste');
    mostra(`<p class="olho">${p.nome}</p><h2>${pos}º lugar</h2>${tabela(r)}<div class="col">${bt('de', 'Jogar de novo', 1)}${bt('volta', 'Outras provas')}</div>`, { de: () => anuncio(() => { acoes = {}; treino(); acoes.vai(i); }), volta: () => { iniciado = false; treino(); } }); }, treino); } });
}
const guardaPos = (p, pos) => { const m = ler('colocacoes', {}) || {}; if (!m[p.id] || pos < m[p.id]){ m[p.id] = pos; grava('colocacoes', m); } };
const anuncio = async f => { try { if (S.anuncios && !DEMO) await S.anuncios.intervalo(ID + '-fim'); } catch(e){} f(); };

/* ===== Temporada ===== */
function novaTemporada(){
  T = { sem: 0, vivos: ['eu', ...EL.map(e => e.id)], pop: { eu: 50 }, pts: 0, chefias: 0, refez: 0, papos: S.shuffle(PAPOS.map((p, i) => i)) };
  EL.forEach(e => { T.pop[e.id] = Math.round(rand(35, 65)); }); CV.garante(T); grava('jogo', T); grava('partidas', ler('partidas', 0) + 1); naTemporada = true; telaCasa();
}
function telaCasa(){
  estado = 'casa'; iniciado = true; CV.garante(T); grava('jogo', T); grava('torre', Math.max(abertas(), T.sem + 1)); const p = V.PROVAS[T.sem], fim = T.sem === 9;
  abreCasa(T.vivos.filter(x => x !== 'eu'), '');
  mostra(`<p class="olho">Semana ${T.sem + 1} de 10</p><h2>${fim ? 'A grande final' : T.sem ? 'Mais uma semana na casa' : 'Bem-vindo à casa'}</h2>
    <div class="trilha">${V.PROVAS.map((q, i) => `<i class="${i < T.sem ? 'ok' : i === T.sem ? 'on' : ''}">${i < T.sem ? '✓' : i + 1}</i>`).join('')}</div>
    <div class="elenco">${T.vivos.slice().sort((a, b) => popDe(b) - popDe(a)).map(id => `<div class="${id === 'eu' ? 'eu' : ''}" title="${esc(de(id).prof)}">${foto(de(id).look)}<b>${esc(nomeDe(id))}</b><span><u style="width:${popDe(id)}%"></u></span></div>`).join('')}</div>
    ${CV.barra('Sua convivência', CV.conv('eu'), 'var(--mar)')}
    ${T.avisos.map(a => `<p class="txt aviso">${esc(a)}</p>`).join('')}${T.ali ? `<p class="txt">🤝 <b>${esc(T.ali.nome)}</b>: você, ${CV.nomes(T.ali.m)}.</p>` : ''}
    <p class="mini">Sob cada foto, o carinho do público. Na berlinda, contam o carinho e a convivência.</p>
    <div class="prox"><i>${p.icone}</i><div><small>Próxima prova · ${p.categoria}</small><b>${p.nome}</b></div></div>
    <div class="par">${bt('sai', 'Menu')}${bt('vai', fim ? 'Ir para a final' : 'Entrar na casa', 1)}</div>`, { sai: menu, vai: () => fim ? provaSemana() : convive() });
}
const convive = () => vaiCasa('dia', null, provaSemana);
function provaSemana(){ const p = V.PROVAS[T.sem]; intro(p, T.vivos.filter(x => x !== 'eu'), r => { guardaPos(p, r.findIndex(a => a.eu) + 1); T.sem === 9 ? grandeFinal(r) : resultado(p, r); }, T.sem === 9 ? telaCasa : convive); }
/* quantos escapam da berlinda: na reta final a zona segura encolhe, para a casa sempre ter em quem votar */
const corteDe = q => naTemporada && { 7: 3, 6: 2, 5: 1 }[q] || Math.ceil(q / 2);
const tabela = (r, corte) => `<ol class="tab">${r.map((a, i) => `<li class="${a.eu ? 'eu' : ''} ${corte && i >= corte ? 'risco' : ''}"><b>${i + 1}</b>${foto(a.look)}<span>${esc(a.eu ? 'Você' : a.nome)}</span><em>${a.det || ''}</em></li>${corte && i === corte - 1 ? '<li class="corte">zona de risco</li>' : ''}`).join('')}</ol>`;

function resultado(p, r){
  estado = 'casa'; const ids = r.map(a => a.eu ? 'eu' : a.id), corte = corteDe(ids.length), pos = ids.indexOf('eu'), chefe = ids[0]; T.chefe = chefe; T.treino = 0;
  const pts = Math.round(1000 * (ids.length - pos) / ids.length) + (pos === 0 ? 500 : 0) + (pos < corte ? 200 : 0); T.pts += pts;
  ids.forEach((id, i) => { T.pop[id] = clamp(T.pop[id] + (i === 0 ? 9 : i < corte ? 3 : -2) + (id === 'eu' ? 0 : rand(-5, 5)), 5, 100); }); if (pos === 0) T.chefias++;
  abreCasa(T.vivos.filter(x => x !== 'eu'), pos < corte ? 'vibra' : 'triste'); if (pos === 0) V.confete(0, 4, 0, 70); S.sfx(pos < corte ? 'win' : 'lose');
  mostra(`<p class="olho">Resultado · ${p.nome}</p><h2>${pos === 0 ? 'Você é Chefe da Casa!' : pos < corte ? 'Classificado!' : 'Zona de risco…'}</h2>
    <p class="txt">${pos === 0 ? 'Está imune e indica alguém para a berlinda.' : pos < corte ? `Ficou em ${pos + 1}º e está a salvo nesta semana. ${esc(nomeDe(chefe))} é Chefe da Casa.` : pos === ids.length - 1 ? 'O último lugar vai direto para a berlinda.' : `Ficou em ${pos + 1}º. Agora depende do Chefe e dos votos da casa.`} <b>+${pts} pontos</b></p>${tabela(r, corte)}${bt('vai', 'Formar a berlinda', 1)}`, { vai: () => berlinda(ids, corte) });
}
function berlinda(ids, corte){
  const chefe = ids[0], risco = ids.slice(corte), dir = risco[risco.length - 1], b = [dir], motivo = { [dir]: 'último lugar na prova' }, resto = () => risco.filter(x => !b.includes(x));
  const cartas = (l, a) => `<div class="votos">${l.map(x => `<button data-a="${a}:${x}">${foto(de(x).look)}<b>${esc(nomeDe(x))}</b><small>${CV.aliado(x) ? 'sua aliança' : 'afinidade ' + T.rel[x]}</small></button>`).join('')}</div>`;
  const indica = x => { b.push(x); motivo[x] = 'indicação do Chefe'; if (CV.aliado(x)){ CV.publico(-4, 'Indicou alguém da própria aliança'); T.ali.m = T.ali.m.filter(m => m !== x); if (!T.ali.m.length) T.ali = null; } CV.muda('eu', x, -16); voto(); };
  function voto(){
    if (!resto().length || b.length >= 3) return fecha();
    fimVoto = r => { fimVoto = null; b.push(r.top); motivo[r.top] = r.ct[r.top] + (r.ct[r.top] === 1 ? ' voto' : ' votos') + ' da casa'; estado = 'casa'; abreCasa(T.vivos.filter(x => x !== 'eu'), ''); fecha(r.ord, r.nota); };
    mostra(`<p class="olho">A casa vai votar</p><h2>Hora de articular</h2><p class="txt">${esc(nomeDe(dir))} e ${esc(nomeDe(b[1]))} já estão na berlinda. Podem receber votos: <b>${CV.nomes(resto())}</b>.</p><p class="txt">Converse, ${T.ali ? 'combine o voto com a aliança' : 'peça votos'} e entre no confessionário para votar.</p>${bt('vai', 'Voltar para a casa', 1)}`, { vai: () => vaiCasa('voto', { resto: resto(), b: b.slice(), chefe }) });
  }
  function fecha(v, nota){
    const eu = b.includes('eu'); moradores[0].b.pose = eu ? 'triste' : 'vibra'; S.sfx(eu ? 'lose' : 'power');
    mostra(`<p class="olho">Berlinda formada</p><h2>${eu ? 'Você está na berlinda' : 'Você escapou!'}</h2><div class="votos tres">${b.map(x => `<div class="${x === 'eu' ? 'eu' : ''}">${foto(de(x).look)}<b>${esc(nomeDe(x))}</b><small>${motivo[x]}</small></div>`).join('')}</div>${v && v.length > 1 ? `<p class="mini">Votos da casa: ${v.map(([x, q]) => esc(nomeDe(x)) + ' ' + q).join(' · ')}</p>` : ''}${(nota || []).map(t => `<p class="mini">${t}</p>`).join('')}
      <p class="txt">${b.length > 2 ? 'Quem vencer a <b>Última Chance</b> se salva. Os outros dois encaram o voto do público.' : 'É um duelo: quem vencer a <b>Última Chance</b> fica, o outro sai.'}</p>${bt('vai', eu ? 'Disputar a Última Chance' : 'Ver quem se salva', 1)}`, { vai: () => { if (eu) return intro(V.CHANCE, b.filter(x => x !== 'eu'), r => depois(b, r[0].eu ? 'eu' : r[0].id), null); depois(b, b.slice().sort((x, y) => EL[y].sk * Math.random() - EL[x].sk * Math.random())[0]); } });
  }
  if (!resto().length) return fecha();
  if (chefe === 'eu') mostra(`<p class="olho">Decisão do Chefe</p><h2>Quem você indica?</h2><p class="txt">${esc(nomeDe(dir))} já está na berlinda por ter ficado em último.</p>${cartas(resto(), 'i')}`, { i: x => indica(+x) });
  else if (CV.aliado(chefe) && resto().some(x => x !== 'eu' && !CV.aliado(x))) mostra(`<p class="olho">Chefe da sua aliança</p><h2>${esc(EL[chefe].nome)} quer ouvir você</h2><p class="txt">“Quem você acha que eu devo indicar?” Quanto maior a lealdade, maior a chance de seguir a sua ideia.</p>${cartas(resto().filter(x => x !== 'eu' && !CV.aliado(x)), 's')}${bt('nao', 'Decide você')}`, { nao: () => chefeIndica(CV.escolhe(chefe, resto())), s: x => { x = +x; chefeIndica(CV.af(chefe, x) < 78 && Math.random() < .5 + T.rel[chefe] / 220 ? x : CV.escolhe(chefe, resto())); } });
  else chefeIndica(CV.escolhe(chefe, resto()));
  function chefeIndica(x){ b.push(x); motivo[x] = 'indicação de ' + EL[chefe].nome; mostra(`<p class="olho">Decisão do Chefe</p><h2>${esc(EL[chefe].nome)} indicou ${x === 'eu' ? 'você' : esc(nomeDe(x))}</h2><div class="votos tres"><div>${foto(EL[chefe].look)}<b>${esc(EL[chefe].nome)}</b><small>Chefe da Casa</small></div><div class="${x === 'eu' ? 'eu' : ''}">${foto(de(x).look)}<b>${esc(nomeDe(x))}</b><small>na berlinda</small></div></div>${bt('vai', 'Continuar', 1)}`, { vai: voto }); }
}
function depois(b, salvo){
  estado = 'casa'; const dois = b.filter(x => x !== salvo); abreCasa(T.vivos.filter(x => x !== 'eu'), salvo === 'eu' ? 'vibra' : ''); if (salvo === 'eu'){ T.pts += 300; T.pop.eu = clamp(T.pop.eu + 5, 5, 100); }
  const f = dois.map(x => Math.pow(112 - CV.forca(x), 1.7) * rand(.85, 1.15)), s = f.reduce((a, c) => a + c, 0), pc = f.map(v => v / s * 100), sai = dois.length === 1 ? dois[0] : dois[pc[0] >= pc[1] ? 0 : 1];
  mostra(`<p class="olho">Última Chance</p><h2>${salvo === 'eu' ? 'Você se salvou!' : esc(nomeDe(salvo)) + ' se salvou'}</h2>${foto(de(salvo).look, 'grande')}<p class="txt">${dois.length > 1 ? `${esc(nomeDe(dois[0]))} e ${esc(nomeDe(dois[1]))} estão nas mãos do público.` : 'O duelo está decidido.'}</p>${bt('vai', 'Ver o resultado', 1)}`, { vai: () => {
    const eu = sai === 'eu', q = dois.map((x, i) => [x, pc[i]]); S.sfx(eu ? 'lose' : 'win'); moradores[0].b.pose = eu ? 'triste' : '';
    const pct = q.length > 1 ? `<div class="barras">${q.map(([x, v]) => `<div><span>${esc(nomeDe(x))}</span><i><u style="width:${v.toFixed(1)}%"></u></i><b>${v.toFixed(1).replace('.', ',')}%</b></div>`).join('')}</div>` : '';
    if (dois.includes('eu') && dois.length > 1){ const dia = T.diario.slice().sort((a, c) => c[1] - a[1]), bom = dia[0], mau = dia[dia.length - 1]; pct += `${CV.barra('Carinho', popDe('eu'), 'var(--rosa)')}${CV.barra('Convivência', CV.conv('eu'), 'var(--mar)')}<p class="mini">${bom && bom[1] > 0 ? 'O público gostou: ' + esc(bom[0].toLowerCase()) + '. ' : ''}${mau && mau[1] < 0 ? 'Pesou contra: ' + esc(mau[0].toLowerCase()) + '.' : ''}</p>`; }
    if (eu) return eliminado(pct);
    T.vivos = T.vivos.filter(x => x !== sai); T.sem++; if (b.includes('eu')) T.pop.eu = clamp(T.pop.eu + 6, 5, 100); const eraAliado = CV.aliado(sai); CV.viraSemana(); if (eraAliado) T.avisos.unshift(EL[sai].nome + ' saiu, e a sua aliança perdeu uma pessoa.'); grava('jogo', T); grava('torre', Math.max(abertas(), T.sem + 1));
    mostra(`<p class="olho">Quem sai é…</p><h2>${esc(nomeDe(sai))}</h2>${foto(de(sai).look, 'grande sai')}${pct}<p class="txt">${esc(nomeDe(sai))}, ${esc(EL[sai].prof)}, deixa a casa. Restam ${T.vivos.length} participantes.</p>${bt('vai', 'Próxima semana', 1)}`, { vai: () => anuncio(telaCasa) });
  } });
}
function eliminado(pct){
  const lug = T.vivos.length, total = T.pts; recorde(total);
  mostra(`<p class="olho">Fim da linha</p><h2>Você saiu em ${lug}º lugar</h2>${pct || ''}<p class="txt">Pontos da temporada: <b>${total}</b>. Dá para refazer esta semana por 300 pontos ou encerrar por aqui.</p><div class="col">${bt('refaz', 'Refazer a semana ' + (T.sem + 1), 1)}${bt('fim', 'Encerrar temporada')}</div>`,
  { refaz: () => anuncio(() => { T = valida(ler('jogo', null)) || T; T.refez++; T.pts = Math.max(0, T.pts - 300); telaCasa(); }), fim: () => { T = null; grava('jogo', null); anuncio(menu); } });
}
const recorde = p => { if (p > ler('recorde', 0)) grava('recorde', p); };
function grandeFinal(r){
  estado = 'casa'; const ids = r.map(a => a.eu ? 'eu' : a.id), s = ids.reduce((t, x) => t + CV.forca(x), 0) || 1, pc = ids.map((x, i) => [50, 15, 0][i] + CV.forca(x) / s * 35), ord = ids.map((x, i) => [x, pc[i]]).sort((a, b) => b[1] - a[1]), pos = ord.findIndex(o => o[0] === 'eu');
  T.pts += [3000, 1500, 800][pos] + popDe('eu') * 10; const pts = T.pts, camp = pos === 0; recorde(pts); if (camp) grava('vitorias', ler('vitorias', 0) + 1); T = null; grava('jogo', null);
  abreCasa(ids.filter(x => x !== 'eu'), camp ? 'vibra' : ''); if (camp) for (let i = 0; i < 4; i++) setTimeout(() => V.confete(rand(-3, 3), 4.5, rand(-1, 1), 60), i * 600); S.sfx('oneup');
  mostra(`<p class="olho">Final da temporada</p><h2>${camp ? 'Você venceu a temporada!' : esc(nomeDe(ord[0][0])) + ' venceu'}</h2>${foto(de(ord[0][0]).look, 'grande')}<div class="barras">${ord.map(([x, v]) => `<div class="${x === 'eu' ? 'eu' : ''}"><span>${esc(nomeDe(x))}</span><i><u style="width:${v.toFixed(1)}%"></u></i><b>${v.toFixed(1).replace('.', ',')}%</b></div>`).join('')}</div><p class="txt">A prova valeu metade do resultado; o carinho do público e a convivência completaram. Pontos: <b>${pts}</b></p><div class="col">${bt('nova', 'Nova temporada', 1)}${bt('menu', 'Menu')}</div>`, { nova: () => anuncio(novaTemporada), menu: () => anuncio(menu) });
}

/* ===== Prova ===== */
function fechaProva(){ if (!C) return; C.atores.forEach(a => { V.limpa(a.b.root); V.cena.remove(a.b.sombra); }); V.limpa(C.g); C = pr = null; }
function preparaProva(p, ids, semEu){
  CV.fecha(); hud.classList.remove('vida'); fechaCasa(); fechaProva(); def = p; ordem = 0; const bonus = { facil: -.24, normal: -.04, dificil: .14 }[dif] + (naTemporada && T ? T.sem * .012 : .03);
  const atores = []; if (!semEu) atores.push(V.ator(look, { eu: true, sk: .75, auto: DEMO })); S.shuffle(ids.slice()).forEach(id => { const sk = clamp(EL[id].sk + bonus, .12, .97); atores.push(V.ator(EL[id].look, { id, sk })); });
  C = { g: new THREE.Group(), atores, eu: semEu ? null : atores[0], t: 0, dif, msg, elimina, chega, encerra: () => { if (!fimT) fimT = 1; }, ponto(a, q){ const antes = a.pts; a.pts = Math.max(0, a.pts + q); if (a.eu && a.pts !== antes) flutua((q > 0 ? '+' : '−') + Math.abs(q), q < 0); } };
  atores.forEach(a => { V.zera(a); a.base = a.eu ? 1 + (naTemporada && T && T.treino ? .04 : 0) : .85 + a.sk * .13; a.mult = a.base; });
  V.cena.add(C.g); pr = p.criar(C); V.arena(C.g, { raio: pr.raio || 17, reta: pr.reta, cores: p.cores }); V.ceu(p.ceu); V.agua(pr.agua == null ? -3.4 : pr.agua);
  atores.forEach((a, i) => { const o = pr.inicio(i, atores.length); a.x = o.x; a.z = o.z; a.y = pr.chao(o.x, o.z, .5, a) || 0; a.yaw = o.yaw; a.travado = !!o.trava; if (o.trava) a.fixaYaw = o.yaw; V.cena.add(a.b.root, a.b.sombra); a.b.root.visible = true; });
  const c = V.C; Object.assign(c, pr.cam, { olho: pr.cam.olho || 1.3, piso: pr.piso, yaw: C.eu ? atores[0].yaw - Math.PI : 0, cx: pr.reta ? 0 : pr.centro[0], cz: pr.reta ? -16 : pr.centro[1], raio: pr.reta ? 26 : (pr.raio || 16) * 1.15, modo: 'orbita', t: 0, olha: null }); c.corta = true; V.animo = .7; V.desvio(0, 0);
}
function intro(p, ids, fim, volta){
  estado = 'intro'; aoFim = fim; preparaProva(p, ids); musica(null); const toque = matchMedia('(pointer:coarse)').matches;
  const com = []; if (!p.reflexo && !p.aponta && p.id !== 'pedestal') com.push(toque ? '<b>Arraste à esquerda</b> anda' : '<span data-k1="move"></span> anda'); if (p.id === 'pedestal') com.push(toque ? '<b>Botões ◀ ▶</b> equilibram' : '<span data-k1="left"></span> <span data-k1="right"></span> equilibram'); if (p.aponta) com.push(toque ? '<b>Toque no alvo</b> lança' : '<b>Mouse</b> mira e lança, ou <span data-k1="move"></span> + <span data-k1="jump"></span>');
  if (p.pulo !== null && !p.aponta) com.push((toque ? '<b>Botão ' + (p.pulo || 'Pular') + '</b>' : '<span data-k1="jump"></span> ' + (p.pulo || 'pula').toLowerCase())); if (p.acao) com.push((toque ? '<b>Botão ' : '<span data-k1="acao"></span> ') + (p.acao === 'abaixa' ? (toque ? 'Abaixar</b>' : 'abaixa') : (toque ? 'Arrancar</b>' : 'arranca'))); if (!toque && !p.reflexo && !p.aponta && p.id !== 'pedestal') com.push('<b>Arrastar o mouse</b> gira a câmera');
  const regra = p === V.CHANCE ? '' : p.id === 'final' && naTemporada ? '<p class="mini">A prova final vale metade do resultado. A outra metade é a colocação somada ao carinho do público e à convivência.</p>' : `<p class="mini">${{ resiste: 'Vence quem ficar por último.', corrida: 'Vence quem chegar primeiro.', pontos: 'Vence quem fizer mais pontos.' }[p.tipo]} ${naTemporada ? `${corteDe(C.atores.length) > 1 ? `Os ${corteDe(C.atores.length)} primeiros escapam` : 'Só o primeiro escapa'} da berlinda.` : ''}</p>`;
  mostra(`<div class="icone">${p.icone}</div><p class="olho">${p.categoria}</p><h2>${p.nome}</h2><p class="txt">${p.desc}</p><ul class="dicas">${p.dicas.map(d => `<li>${d}</li>`).join('')}</ul>${regra}<p class="coms">${com.join('<br>')}</p><div class="${volta ? 'par' : 'col'}">${volta ? bt('volta', 'Voltar') : ''}${bt('vai', 'Valendo!', 1)}</div>`, { vai: larga, volta }, { cls: 'intro' });
  S.teclas && S.teclas.on && window.dispatchEvent(new Event('tmv:ajuda')); ajudaTeclas();
}
/* preenche as teclas escolhidas nos textos criados depois da carga */
function ajudaTeclas(){ if (!S.teclas) return; const um = a => { const c = (S.teclas.de(a) || []).filter(Boolean)[0]; return c ? '<span class="kbd">' + S.teclas.nome(c) + '</span>' : ''; }; tela.querySelectorAll('[data-k1]').forEach(e => { const a = e.dataset.k1; e.innerHTML = a === 'move' ? ['up', 'left', 'down', 'right'].map(um).join(' ') : um(a); }); }
function larga(){
  tela.hidden = true; hud.hidden = false; V.desvio(0, 0); V.C.modo = 'segue'; V.C.corta = true; V.C.treme = 0; estado = 'conta'; conta = 3.4; fimT = 0; relogio = def.tempo; V.animo = 1; solta(); musica(musProva); if (document.activeElement) document.activeElement.blur();
  $('#hNome').textContent = def.nome; const pe = def.id === 'pedestal';
  $('#bPulo').hidden = def.pulo === null || !!def.aponta; $('#bPulo').textContent = def.pulo || 'Pular'; $('#bAcao').hidden = !def.acao; $('#bAcao').textContent = def.acao === 'abaixa' ? 'Abaixar' : 'Arrancar'; $('#bEsq').hidden = $('#bDir').hidden = !pe; $('#equil').hidden = !pe; $('#msg').textContent = ''; pintaHud();
}
let msgT = 0; function msg(t, ms, cls){ const m = $('#msg'); m.textContent = t; m.className = 'msg on ' + (cls || ''); void m.offsetWidth; m.classList.add('pop'); msgT = (ms || 1200) / 1000; }
function flutua(t, ruim){ const e = document.createElement('b'); e.className = 'flut' + (ruim ? ' ruim' : ''); e.textContent = t; hud.append(e); setTimeout(() => e.remove(), 800); }
const vivos = () => C.atores.filter(a => a.vivo).length;
function elimina(a){
  if (!a.vivo || estado !== 'joga') return; a.vivo = false; a.ordem = ++ordem; a.fora = C.t; a.b.root.visible = a.b.sombra.visible = false;
  if (a.eu){ msg('Você caiu!', 1500, 'ruim'); S.sfx('lose'); fimT = fimT || 1.5; } else { if (C.eu && C.eu.vivo) aviso(a.nome + ' caiu'); }
  if (vivos() <= 1 && C.atores.length > 1) fimT = fimT || .9;
}
function chega(a){ if (a.chegou || estado !== 'joga') return; a.chegou = ++ordem; a.tempo = C.t; a.b.pose = 'vibra'; a.ix = a.iz = 0; V.solta(a.x, 2, a.z, { n: 24 }); if (a.eu){ S.sfx('win'); fimT = fimT || 1.6; msg(a.chegou === 1 ? 'Você chegou primeiro!' : a.chegou + 'º lugar!', 1500); } else aviso(a.nome + ' chegou em ' + a.chegou + 'º'); if (C.atores.every(x => x.chegou)) fimT = fimT || 1; }
let final = []; let avT = 0; function aviso(t){ const e = $('#aviso'); e.textContent = t; e.classList.add('on'); avT = 1.8; }
function ranking(){
  const eu = (a, b) => (b.eu ? 1 : 0) - (a.eu ? 1 : 0), s = a => a.sorte || (a.sorte = Math.random() * a.sk);
  const r = C.atores.slice().sort((a, b) => def.tipo === 'pontos' ? b.pts - a.pts || eu(a, b) || s(b) - s(a) : def.tipo === 'corrida' ? (a.chegou || 99) - (b.chegou || 99) || a.z - b.z : (b.vivo - a.vivo) || (a.vivo ? eu(a, b) || s(b) - s(a) : b.ordem - a.ordem));
  return r;
}
function detalhes(r){ r.forEach(a => { a.det = def.tipo === 'pontos' ? a.pts + ' pts' : def.tipo === 'corrida' ? (a.chegou ? a.tempo.toFixed(1).replace('.', ',') + ' s' : 'na pista') : a.vivo ? 'ficou de pé' : a.fora.toFixed(0) + ' s'; }); }
function termina(){
  const r = final = ranking(), pos = r.findIndex(a => a.eu); estado = 'fim'; fimT = 0; detalhes(r); pr.fim && pr.fim(); musica(null); solta(); r[0].b.pose = 'vibra'; if (r[0].vivo) V.confete(r[0].x, r[0].y + 3, r[0].z, 60);
  const ok = pos < corteDe(r.length); if (pos >= 0){ if (C.eu.vivo) C.eu.b.pose = pos === 0 || ok ? 'vibra' : 'triste'; msg(pos === 0 ? 'Vitória!' : (pos + 1) + 'º lugar', 2200, ok ? 'ouro' : 'ruim'); S.sfx(pos === 0 ? 'oneup' : ok ? 'win' : 'lose'); if (pos === 0) FX.vibrar([40, 50, 40]); }
  conta = 2.1;
}
function pausa(v){
  if (estado === 'vida'){ if (v && !pausado && tela.hidden){ pausado = true; solta(); mostra(`<p class="olho">Pausa</p><h2>Convivência</h2><div class="col">${bt('vai', 'Continuar', 1)}${bt('sai', 'Sair para o menu')}</div><p class="mini">Saindo agora, você volta ao começo desta semana.</p>`, { vai: () => pausa(false), sai: () => { pausado = false; menu(); } }, { cls: 'intro' }); } else if (!v && pausado){ pausado = false; tela.hidden = true; hud.hidden = false; ultimo = performance.now(); } return; }
  if (v && (estado === 'joga' || estado === 'conta') && !pausado){ pausado = true; solta(); mostra(`<p class="olho">Pausa</p><h2>${def.nome}</h2><div class="col">${bt('vai', 'Continuar', 1)}${bt('re', 'Recomeçar a prova', 0, naTemporada ? 'hidden' : '')}${bt('sai', naTemporada ? 'Sair para o menu' : 'Sair do treino')}</div>${naTemporada ? '<p class="mini">Saindo agora, você volta ao começo desta semana.</p>' : ''}`, { vai: () => pausa(false), re: () => { pausado = false; const ids = C.atores.filter(a => !a.eu).map(a => a.id), f = aoFim; preparaProva(def, ids); aoFim = f; larga(); }, sai: () => { pausado = false; menu(); } }, { cls: 'intro' }); hud.hidden = false; }
  else if (!v && pausado){ pausado = false; tela.hidden = true; hud.hidden = false; ultimo = performance.now(); }
}

/* ===== HUD ===== */
let hudChave = '';
function pintaHud(){
  if (!C) return; const t = Math.max(0, Math.ceil(relogio)), h = $('#hTempo'); h.textContent = (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); h.classList.toggle('fim', t <= 10 && estado === 'joga');
  const r = ranking(), pos = r.findIndex(a => a.eu), corte = corteDe(r.length), res = def.tipo === 'resiste'; $('#hPos').innerHTML = res ? `<b>${vivos()}</b><small>de pé</small>` : `<b>${pos + 1}º</b><small>de ${r.length}</small>`; $('#hPos').className = 'cx pos ' + (res ? '' : pos < corte ? 'ok' : 'mal');
  const top = res ? [] : r.slice(0, 5); if (!res && pos > 4) top[4] = r[pos]; const html = top.map(a => `<li class="${a.eu ? 'eu' : ''}"><i>${r.indexOf(a) + 1}</i><span>${esc(a.eu ? 'Você' : a.nome)}</span>${def.tipo === 'pontos' ? '<b>' + a.pts + '</b>' : a.chegou ? '<b>✓</b>' : ''}</li>`).join(''); if (html !== hudChave){ hudChave = html; $('#hRank').innerHTML = html; }
  const u = pr.hud ? pr.hud() : null, sb = $('#simb'); sb.hidden = !(u && (u.simbolo || u.txt || u.luz)); if (!sb.hidden){ if (u.luz){ sb.innerHTML = { verde: 'Ande!', amarela: 'Atenção…', vermelha: 'Congele!' }[u.luz]; sb.style.setProperty('--c', { verde: '#1fae5c', amarela: '#d99400', vermelha: '#e02344' }[u.luz]); sb.style.setProperty('--k', 1); } else { sb.innerHTML = u.simbolo ? '<big>' + u.simbolo[0] + '</big> Corra!' : u.txt; sb.style.setProperty('--c', u.simbolo ? '#33205f' : '#5b3bd0'); sb.style.color = u.simbolo ? u.simbolo[1] : '#fff'; sb.style.setProperty('--k', clamp(u.k, 0, 1)); } if (u.luz) sb.style.color = '#fff'; }
  if (C.eu) $('#bAcao').style.setProperty('--r', def.acao === 'arranca' ? clamp(1 - C.eu.recarga / 1.8, 0, 1) : 1);
}
function pintaEquil(){ const u = pr.hud && pr.hud(); if (!u || u.equil === undefined) return; $('#equil i').style.left = 50 + clamp(u.equil || 0, -1, 1) * 48 + '%'; $('#equil').classList.toggle('mal', Math.abs(u.equil || 0) > .55); $('#jatoE').classList.toggle('on', u.vento > 0); $('#jatoD').classList.toggle('on', u.vento < 0); }

/* ===== Controles ===== */
const tec = {}, joy = { id: null, x: 0, y: 0 }, giro = { id: null }, but = { jump: false, acao: false, esq: false, dir: false }, pad = {};
function solta(){ for (const k in tec) tec[k] = false; for (const k in but) but[k] = false; joy.id = null; joy.x = joy.y = 0; $('#joy').hidden = true; giro.id = null; }
const MAPA = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', KeyJ: 'jump', ShiftLeft: 'acao', KeyK: 'acao', KeyQ: 'camE', KeyE: 'camD' };
const jogando = () => (estado === 'joga' || estado === 'conta' || estado === 'vida' && tela.hidden) && !pausado;
function aperta(a){ if (estado === 'vida'){ if (a === 'jump') CV.aperta(); return; } if (estado !== 'joga' || !C || !C.eu) return; if (a === 'jump') V.pular(C.eu); if (a === 'acao' && def.acao === 'arranca' && !C.eu.travado && !C.eu.chegou) V.arrancar(C.eu); }
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  if (e.code === 'Escape' || e.code === 'KeyP'){ if (pausado){ pausa(false); e.preventDefault(); } else if (estado === 'vida' && !tela.hidden){ if (e.code === 'Escape' && acoes.fecha){ acoes.fecha(); e.preventDefault(); } } else if (jogando()){ pausa(true); e.preventDefault(); } return; }
  if (estado === 'vida' && !tela.hidden && !pausado && /^(Digit|Numpad)[1-9]$/.test(e.code)){ const l = tela.querySelectorAll('[data-a]'), b = l[e.code.slice(-1) - 1]; if (b) b.click(); return; }
  const a = MAPA[e.code]; if (!a || !jogando()) return; e.preventDefault(); if (!e.repeat && !tec[a]) aperta(a); tec[a] = true;
});
addEventListener('keyup', e => { const a = MAPA[e.code]; if (a) tec[a] = false; });
addEventListener('blur', () => { solta(); pausa(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
const cv = V.cv, ndc = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, r]; };
let tq = null; /* toque curto na casa: anda até o ponto ou fala com a pessoa */
cv.addEventListener('pointerdown', e => {
  if (!jogando()) return; e.preventDefault(); const [x, y, r] = ndc(e); try { cv.setPointerCapture(e.pointerId); } catch(_){}
  if (estado === 'vida') tq = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  else if (def.aponta){ if (estado === 'joga') pr.aponta(x, y, true); return; } else if (def.reflexo){ aperta('jump'); return; }
  if (e.pointerType !== 'mouse' && x < 0 && joy.id == null){ joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; const j = $('#joy'); j.hidden = false; j.style.left = e.clientX - r.left + 'px'; j.style.top = e.clientY - r.top + 'px'; j.firstElementChild.style.transform = ''; }
  else if (giro.id == null){ giro.id = e.pointerId; giro.x = e.clientX; }
});
cv.addEventListener('pointermove', e => {
  if (!jogando()) return; if (tq && e.pointerId === tq.id && Math.hypot(e.clientX - tq.x, e.clientY - tq.y) > 9) tq = null; if (def && def.aponta){ const [x, y] = ndc(e); if (estado === 'joga') pr.aponta(x, y, false); return; }
  if (e.pointerId === joy.id){ let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), m = 46; if (d > m){ joy.ox += dx - dx / d * m; joy.oy += dy - dy / d * m; dx *= m / d; dy *= m / d; const r = cv.getBoundingClientRect(), j = $('#joy'); j.style.left = joy.ox - r.left + 'px'; j.style.top = joy.oy - r.top + 'px'; } joy.x = Math.abs(dx) < 5 ? 0 : dx / m; joy.y = Math.abs(dy) < 5 ? 0 : dy / m; $('#joy').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; }
  else if (e.pointerId === giro.id && !(pr && pr.cam.fixa)){ V.C.yaw -= (e.clientX - giro.x) * .006; giro.x = e.clientX; }
});
const fimP = e => { if (e.pointerId === joy.id){ joy.id = null; joy.x = joy.y = 0; $('#joy').hidden = true; } if (e.pointerId === giro.id) giro.id = null; if (tq && e.pointerId === tq.id){ const [x, y, r] = ndc(e), ok = e.type === 'pointerup' && performance.now() - tq.t < 420 && estado === 'vida' && jogando(); tq = null; if (ok) CV.toca(x, y, r.width, r.height); } };
cv.addEventListener('pointerup', fimP); cv.addEventListener('pointercancel', fimP);
[['bPulo', 'jump'], ['bAcao', 'acao'], ['bEsq', 'esq'], ['bDir', 'dir']].forEach(([id, a]) => { const b = $('#' + id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch(_){} but[a] = true; b.classList.add('on'); aperta(a); }); const f = () => { but[a] = false; b.classList.remove('on'); }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, f)); });
$('#bPausa').addEventListener('click', () => pausa(!pausado));
const controle = FX.controle({ up: [12], down: [13], left: [14], right: [15], jump: [0], acao: [1, 2, 5], pause: [9] }, (a, on) => { if (a === 'pause'){ if (on) pausa(!pausado); return; } pad[a] = on; if (on && jogando()) aperta(a); });
function lerEntrada(a, dt){
  let x = (tec.right || pad.right || but.dir ? 1 : 0) - (tec.left || pad.left || but.esq ? 1 : 0) + joy.x, y = (tec.down || pad.down ? 1 : 0) - (tec.up || pad.up ? 1 : 0) + joy.y; const m = Math.hypot(x, y); if (m > 1){ x /= m; y /= m; }
  if (tec.camE) V.C.yaw -= dt * 2.4; if (tec.camD) V.C.yaw += dt * 2.4; const s = Math.sin(V.C.yaw), c = Math.cos(V.C.yaw); a.ix = x * c + y * s; a.iz = -x * s + y * c; a.segura = !!(tec.jump || but.jump || pad.jump); a.abaixa = !!def && def.acao === 'abaixa' && !!(tec.acao || but.acao || pad.acao);
}

/* ===== Laço ===== */
function sub(dt){
  C.t += dt; if (!fimT) relogio -= dt;
  for (const a of C.atores){ if (!a.vivo) continue; if (a.chegou){ a.ix = a.iz = 0; a.abaixa = false; } else if (a.eu && !a.auto) lerEntrada(a, dt); else pr.ia(a, dt); if (a.eu && a.auto) a.segura = true;
    if (a.travado) a.quer -= dt; else V.move(a, dt, pr); }
  V.separa(C.atores.filter(a => !a.travado && !a.caindo)); pr.passo(dt); if (estado !== 'joga') return;
  const nivel = (pr.agua == null ? -3.4 : pr.agua) - .3; for (const a of C.atores) if (a.vivo && a.y < nivel){ V.solta(a.x, nivel + .4, a.z, { n: 18, cores: ['#ffffff', '#8fe6ff', '#38c4ff'], vel: 6 }); if (a.eu || C.eu && Math.hypot(C.eu.x - a.x, C.eu.z - a.z) < 10) S.sfx('pocket'); if (pr.caiu) pr.caiu(a); else elimina(a); }
  if (relogio <= 0 && !fimT) fimT = .01; if (fimT){ fimT -= dt; if (fimT <= 0) termina(); }
}
let ultimo = performance.now();
function quadro(agora){
  requestAnimationFrame(quadro); const dt = Math.min(.05, Math.max(0, (agora - ultimo) / 1000)); ultimo = agora; controle(); if (!pausado) avanca(dt); V.desenha();
}
function avanca(dt){
  if (estado === 'conta'){ const a = Math.ceil(conta - .4); conta -= dt; const b = Math.ceil(conta - .4); if (b !== a || !$('#msg').textContent){ msg(b > 0 ? String(b) : 'Já!', 900, 'conta'); S.sfx(b > 0 ? 'bump' : 'power'); } if (C.eu && !C.eu.auto) C.eu.ix = C.eu.iz = 0; if (conta <= .4) estado = 'joga'; }
  if (estado === 'joga'){ const q = Math.max(1, Math.ceil(dt * 60 - .2)); for (let i = 0; i < q && estado === 'joga'; i++) sub(dt / q); }
  if (estado === 'fim'){ conta -= dt; for (const a of C.atores) if (a.vivo && !a.travado){ a.ix = a.iz = 0; a.abaixa = false; V.move(a, dt, pr); if (a.y < -12) a.b.root.visible = false; } if (conta <= 0){ const f = aoFim, r = final; if (f){ aoFim = null; f(r); } } }
  if (CV.aberta) CV.passo(dt);
  if (C){ for (const a of C.atores) if (a.vivo) V.pinta(a, dt, pr); } for (const a of moradores) V.pinta(a, dt, null); if (casa) casa.drone.passo(dt, V.C.t);
  if (msgT > 0 && (msgT -= dt) <= 0) $('#msg').classList.remove('on', 'pop'); if (avT > 0 && (avT -= dt) <= 0) $('#aviso').classList.remove('on');
  hudT -= dt; if (C && hudT <= 0 && !hud.hidden){ hudT = .1; pintaHud(); } if (C && def.id === 'pedestal' && !hud.hidden) pintaEquil();
  const f = C && (C.eu || C.atores[0]); if (f && f.vivo && !leveFora(f)) foco = { x: f.x, y: f.y, z: f.z }; if (CV.aberta){ const e = CV.eu; foco = { x: e.x, y: Math.max(0, e.y), z: e.z }; } V.camera(dt, foco); if (C && pr && pr.reta) V.luzEm(0, foco.z - 4); else if (CV.aberta) V.luzEm(Math.round(foco.x), Math.round(foco.z)); else V.luzEm(0, 0); V.mundo(dt);
}
let foco = { x: 0, y: 0, z: 0 }; const leveFora = a => a.y < -3 && pr.piso == null;
new ResizeObserver(() => { if (casa && !tela.hidden) enquadra(telaAtual && telaAtual.perto); }).observe(view);

function demo(i){ const l = ['varre', 'circuito', 'chuva', 'final'], p = V.PROVAS.find(p => p.id === l[i % l.length]); aoFim = () => demo(i + 1); preparaProva(p, S.shuffle(EL.map(e => e.id)).slice(0, p.id === 'final' ? 5 : 9)); larga(); hud.hidden = true; }
window.__testeTMV = { CV, get acoes(){ return acoes; }, berlinda, vaiCasa, get C(){ return C; }, get pr(){ return pr; }, get def(){ return def; }, get estado(){ return estado; }, get T(){ return T; }, set T(v){ T = v; }, get relogio(){ return relogio; }, V, EL, intro, larga, menu, novaTemporada, telaCasa, preparaProva, avanca, ranking, personagem, resultado, grandeFinal, setTemp: v => { naTemporada = v; }, clica: a => { const b = tela.querySelector(`[data-a^="${a}"]:not([disabled])`); if (b) b.click(); return !!b; }, set dif(v){ dif = v; } };
V.ajusta(); if (DEMO) demo(0); else menu(); requestAnimationFrame(quadro);
})();
