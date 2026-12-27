/* Todo Mundo Vendo — convivência: afinidade, público, aliança, articulação e confessionário.
   V.convivio(X) recebe do jogo.js as telas e o estado (X.T = temporada) e devolve a API usada por ele.
   Campos na temporada: rel {id: 0..100} (você × morador), af {'a_b': 0..100} (entre moradores), ali {nome, m} | null (sua aliança),
   riv {nome, m} | null (grupo rival), mom (momentos livres da semana), hoje {id: conversas}, feito {atividade: 1}, diario [[motivo, pontos]], treino, ev, avisos. */
(function(){
'use strict';
const V = window.TMV, { rand, clamp, pick } = V;

/* traço, assunto preferido, assunto que irrita */
const JEITO = [['sincera', 'vida', 'fofoca'], ['leal', 'piada', 'fofoca'], ['festeira', 'piada', 'jogo'], ['tranquila', 'vida', 'jogo'], ['conselheira', 'vida', 'fofoca'], ['desconfiada', 'jogo', 'elogio'], ['curiosa', 'fofoca', 'jogo'], ['estrategista', 'jogo', 'piada'], ['competitiva', 'jogo', 'elogio'], ['vaidosa', 'elogio', 'vida'], ['observadora', 'elogio', 'fofoca']];
const ASSUNTO = {
  vida: ['Perguntar da vida lá fora', 2, ['“Ninguém tinha me perguntado isso aqui dentro. Obrigado por ouvir.”', '“Falar de casa me deu força para mais uma semana.”'], ['“Ah, tudo certo lá fora. E você?”', '“Tenho saudade da minha cama, viu?”'], ['“Prefiro não falar da minha vida pessoal.”', '“Isso é coisa minha, tá?”']],
  piada: ['Contar uma piada', 1, ['“Para, que eu vou engasgar!” A casa inteira ouviu a risada.', '“Essa eu vou contar na final!”'], ['“Essa é velha, mas valeu.”', 'Um sorriso de canto de boca. Já é alguma coisa.'], ['“Você leva alguma coisa a sério?”', 'Silêncio. Dava para ouvir as câmeras girando.']],
  jogo: ['Falar de estratégia', 0, ['“Finalmente alguém que pensa o jogo como eu.”', '“Gostei da leitura. Vamos conversar mais.”'], ['“Vou pensar nisso aí.”', '“Cada um joga do seu jeito, né?”'], ['“Só sabe falar de jogo? Relaxa um pouco.”', '“Me chama quando quiser conversar de verdade.”']],
  fofoca: ['Fofocar sobre a casa', -1, ['“Mentira! Conta tudo, com detalhes!”', '“Eu sabia! Eu sabia!”'], ['“Hum, não sei se foi bem assim.”', '“Melhor não espalhar isso.”'], ['“Se você fala dos outros para mim, fala de mim para os outros.”', '“Não gosto desse tipo de conversa.”']],
  elogio: ['Elogiar', 0, ['“Ah, para! Quer dizer, continua.”', '“Você reparou? Que atenção boa.”'], ['“Obrigado, viu?”', '“Você também manda bem.”'], ['“O que você está querendo de mim?”', '“Elogio demais me deixa com o pé atrás.”']]
};
const NOMES = ['Os Inseparáveis', 'Bonde do Sofá', 'Tropa da Cozinha', 'Clube da Madrugada', 'Os Improváveis', 'Quarto Lilás'], RIVAIS = ['Grupo da Piscina', 'Turma do Jardim', 'Os Certinhos'];
const NIVEL = r => r >= 80 ? ['Fecha com você', '💛'] : r >= 60 ? ['Amizade', '😊'] : r >= 42 ? ['Colega de casa', '🙂'] : r >= 25 ? ['Clima frio', '😐'] : ['Rixa', '😠'];
const MOTIVOS = [['afinidade', 'É a pessoa com quem menos convivo', 1], ['jogo', 'É estratégia, nada pessoal', 0], ['ataque', 'Não aguento mais essa pessoa', -3]];

V.convivio = function(X){
  const { S, EL, esc, bt, foto, de, nomeDe, popDe } = X, $ = s => document.querySelector(s);
  let M = null, eu = null, gente = [], fase = 'dia', D = null, rota = null, alvoRota = null, perto = null, painel = false, sala = '', fimFase = null, anda = null, hudT = 0;
  const T = () => X.T, outros = () => T().vivos.filter(x => x !== 'eu'), n0 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);

  /* ===== Relações ===== */
  const ch = (a, b) => Math.min(a, b) + '_' + Math.max(a, b), limita = v => clamp(Math.round(v), 0, 100);
  const af = (a, b) => a === 'eu' ? T().rel[b] : b === 'eu' ? T().rel[a] : T().af[ch(a, b)];
  function muda(a, b, d){ if (a === b) return 0; const t = T(); if (a === 'eu' || b === 'eu'){ const k = a === 'eu' ? b : a, v = t.rel[k]; t.rel[k] = limita(v + d); return t.rel[k] - v; } const k = ch(a, b), v = t.af[k]; t.af[k] = limita(v + d); return t.af[k] - v; }
  const conv = x => { const l = T().vivos.filter(y => y !== x); return l.length ? Math.round(l.reduce((s, y) => s + af(x, y), 0) / l.length) : 50; };
  /* força diante do público: carinho direto + como a pessoa convive na casa */
  const forca = x => popDe(x) * .7 + conv(x) * .3;
  const ALI = () => T().ali ? T().ali.m : [], aliado = x => ALI().includes(x);
  const juntos = (a, b) => { const t = T(), g = [t.ali ? ['eu', ...t.ali.m] : [], t.riv ? t.riv.m : []]; return g.some(m => m.includes(a) && m.includes(b)); };
  const querFora = (v, x) => Math.exp((50 - af(v, x)) / 13) * (juntos(v, x) ? .05 : 1) * (x === 'eu' ? { facil: .7, normal: 1, dificil: 1.35 }[X.dif] : 1);
  function escolhe(v, l){ let s = l.reduce((t, x) => t + querFora(v, x), 0) * Math.random(); for (const x of l) if ((s -= querFora(v, x)) <= 0) return x; return l[l.length - 1]; }
  function publico(d, motivo){ const t = T(), v = t.pop.eu; d = Math.round(d > 0 && v > 72 ? d * .55 : d); t.pop.eu = clamp(v + d, 5, 100); if (d) t.diario.push([motivo, d]); return d; }

  /* completa temporadas salvas antes da convivência e tira quem já saiu */
  function garante(t){
    if (!t) return; const vs = t.vivos.filter(x => x !== 'eu'); t.rel = t.rel || {}; t.af = t.af || {}; t.hoje = t.hoje || {}; t.feito = t.feito || {}; t.sabe = t.sabe || {}; t.diario = t.diario || []; t.avisos = t.avisos || []; t.treino = t.treino || 0;
    EL.forEach(a => { if (t.rel[a.id] == null) t.rel[a.id] = Math.round(rand(36, 52)); EL.forEach(b => { if (a.id < b.id && t.af[ch(a.id, b.id)] == null) t.af[ch(a.id, b.id)] = Math.round(rand(26, 72)); }); });
    if (t.mom == null) t.mom = momentos(); for (const k of ['ali', 'riv']) if (t[k]){ t[k].m = t[k].m.filter(x => vs.includes(x)); if (t[k].m.length < (k === 'riv' ? 2 : 1)) t[k] = null; }
    if (!t.riv && t.sem >= 2 && vs.length >= 6 && !t.teveRiv){ const l = vs.filter(x => !(t.ali && t.ali.m.includes(x))); if (l.length >= 4){ const lider = l.slice().sort((a, b) => t.rel[a] - t.rel[b])[0]; const m = l.filter(x => x !== lider).sort((a, b) => t.af[ch(lider, b)] - t.af[ch(lider, a)]).slice(0, 2); t.riv = { nome: pick(RIVAIS), m: [lider, ...m] }; t.teveRiv = true; for (const a of t.riv.m) for (const b of t.riv.m) if (a < b) t.af[ch(a, b)] = Math.max(t.af[ch(a, b)], 68); t.avisos.push('Há cochichos pela casa: um grupo rival combina votos em segredo.'); } }
  }
  const momentos = () => ({ facil: 8, normal: 7, dificil: 6 })[X.dif] || 7;
  function viraSemana(){
    const t = T(); t.avisos = []; const vs = outros();
    vs.forEach(a => { t.rel[a] = limita(t.rel[a] + (45 - t.rel[a]) * .07 + rand(-2, 2)); vs.forEach(b => { if (a < b) t.af[ch(a, b)] = limita(t.af[ch(a, b)] + rand(-6, 6)); }); });
    if (t.ali){ const sai = t.ali.m.filter(x => vs.includes(x) && t.rel[x] < 38); sai.forEach(x => t.avisos.push(EL[x].nome + ' deixou a sua aliança: a convivência esfriou.')); t.ali.m = t.ali.m.filter(x => !sai.includes(x)); if (t.ali.m.length >= 4){ publico(-1, 'A casa chama a sua aliança de panelinha'); vs.filter(x => !t.ali.m.includes(x)).forEach(x => muda('eu', x, -2)); } }
    t.diario = t.diario.slice(-1).filter(d => /panelinha/.test(d[0])); t.hoje = {}; t.feito = {}; t.mom = null; t.treino = 0; t.ev = 0; garante(t);
  }

  /* ===== Painéis dentro da casa ===== */
  const barra = (t, v, c) => `<div class="bar"><span>${t}</span><i><u style="width:${clamp(v, 0, 100)}%;background:${c}"></u></i><b>${Math.round(v)}</b></div>`;
  const chips = l => `<p class="efeitos">${l.filter(Boolean).map(([t, v]) => `<span class="${v > 0 ? 'bom' : v < 0 ? 'mau' : ''}">${t} ${v === '' ? '' : n0(v)}</span>`).join('')}</p>`;
  function abrePainel(h, ac, o){ painel = true; X.solta(); rota = alvoRota = null; X.mostra(h, ac, Object.assign({ cls: 'vida', fecha: ac && ac.fecha }, o)); const b = document.activeElement; if (b && b.blur && b !== document.body) b.blur(); }
  function fecha(){ painel = false; gente.forEach(a => { a.preso = false; if (!a.sent){ const f = a.modo === 'fica' && a.lug; a.fixaYaw = f ? a.lug.yaw : null; a.b.pose = f ? a.lug.pose : ''; } }); if (eu && !eu.sent) eu.fixaYaw = null; eu.b.pose = ''; X.fechaPainel(); V.C.modo = 'segue'; pinta(); }
  function encara(a){
    a.preso = true; const g = Math.atan2(eu.x - a.x, eu.z - a.z); if (!a.sent){ a.fixaYaw = g; a.b.pose = 'fala'; } eu.vx = eu.vz = eu.ix = eu.iz = 0; eu.fixaYaw = g + Math.PI; eu.b.pose = 'fala';
    const mx = (a.x + eu.x) / 2, mz = (a.z + eu.z) / 2, c = V.cam.position; let px = Math.cos(g), pz = -Math.sin(g); if ((c.x - mx) * px + (c.z - mz) * pz < 0){ px = -px; pz = -pz; } Object.assign(V.C, { modo: 'fixa', pos: [mx + px * 3.7, 2.35, mz + pz * 3.7], mira: [mx, 1.05, mz] });
  }
  const ator = id => gente.find(a => a.id === id), gasta = () => { if (fase === 'dia') T().mom--; else D.mom--; }, resta = () => fase === 'dia' ? T().mom : D.mom;
  const cab = id => { const r = T().rel[id], n = NIVEL(r); return `<div class="quem">${foto(EL[id].look)}<div><h2>${esc(EL[id].nome)}</h2><small>${esc(EL[id].prof)}, pessoa ${JEITO[id][0]}${aliado(id) ? ' · <b>sua aliança</b>' : ''}</small></div></div>${barra(n[1] + ' ' + n[0], r, 'var(--mar)')}`; };
  const semM = () => resta() > 0 ? '' : '<p class="mini">Seus momentos acabaram. Só dá para ouvir por hoje.</p>';
  const cartas = (l, a, f) => `<div class="votos">${l.map(x => `<button data-a="${a}:${x}">${foto(de(x).look)}<b>${esc(nomeDe(x))}</b><small>${f ? f(x) : NIVEL(T().rel[x])[0]}</small></button>`).join('')}</div>`;
  function resposta(id, txt, ef, humor){ const a = ator(id); V.balao(a, humor || (ef[0] && ef[0][1] > 0 ? '😊' : '😠'), 3); S.sfx(ef[0] && ef[0][1] < 0 ? 'error' : 'coin'); a.b.pose = a.sent ? 'senta' : 'fala'; abrePainel(cab(id) + `<p class="fala">${txt}</p>${chips(ef)}<div class="par">${bt('mais', 'Continuar')}${bt('fecha', 'Sair da conversa')}</div>`, { mais: () => conversa(id), fecha }); }

  function conversa(id){
    const a = ator(id), t = T(); if (!a) return fecha(); encara(a); if (fase === 'voto') return articula(id); if (!t.ev && D.ev === id) return evento(id);
    const m = resta() > 0, k = t.hoje[id] || 0, cansou = k >= 3, sb = t.sabe[id] || {}, off = m && !cansou ? '' : 'disabled', al = aliado(id);
    const ic = s => sb[s] === 1 ? ' 💛' : sb[s] === -1 ? ' 👎' : '';
    abrePainel(cab(id) + semM() + (cansou && m ? '<p class="mini">Vocês já conversaram bastante nesta semana.</p>' : '') + `<p class="label">Conversar</p><div class="ops">${Object.keys(ASSUNTO).map(s => bt('as:' + s, ASSUNTO[s][0] + ic(s), 0, off)).join('')}${t.rel[id] < 40 ? bt('pazes', 'Fazer as pazes', 0, off) : ''}</div>
      <p class="label">Jogo</p><div class="ops">${al ? bt('expulsa', 'Tirar da aliança') : bt('alia', '🤝 Propor aliança', 0, m && !(t.feito['ali' + id]) ? '' : 'disabled')}${bt('sonda', 'Quem você quer fora?', 0, m ? '' : 'disabled')}${bt('intriga', 'Falar mal de alguém', 0, m ? '' : 'disabled')}${bt('briga', 'Bater de frente', 0, m ? '' : 'disabled')}</div>${bt('fecha', 'Sair da conversa')}`,
    { fecha, as: s => assunto(id, s), pazes: () => { gasta(); soma(id); const ok = Math.random() < .7, r = muda('eu', id, ok ? 16 : 3), p = publico(ok ? 3 : 1, 'Pediu desculpas a ' + EL[id].nome); resposta(id, ok ? '“Vamos zerar. Aqui dentro a gente já sofre demais.”' : '“Desculpa se conquista com atitude.”', [['Afinidade', r], ['Público', p]]); },
      alia: () => propoe(id), expulsa: () => { t.ali.m = t.ali.m.filter(x => x !== id); if (!t.ali.m.length) t.ali = null; const r = muda('eu', id, -26), p = publico(-2, 'Tirou ' + EL[id].nome + ' da aliança'); resposta(id, '“Entendi com quem eu estava lidando.”', [['Afinidade', r], ['Público', p]]); },
      sonda: () => { gasta(); const l = outros().filter(x => x !== id).concat('eu'), x = l.slice().sort((p, q) => querFora(id, q) - querFora(id, p))[0], rv = t.riv && t.riv.m.includes(id); if (t.rel[id] < 42) return resposta(id, '“E por que eu contaria isso para você?”', [['Afinidade', muda('eu', id, -1)]], '🤐');
        if (rv && t.rel[id] >= 55) D.viuRiv = t.viuRiv = 1; resposta(id, x === 'eu' ? '“Quer sinceridade? Hoje eu votaria em você.”' : `“Se fosse hoje, eu iria em ${esc(EL[x].nome)}.”` + (rv && t.rel[id] >= 55 ? ` E solta sem querer: “O ${esc(t.riv.nome)} combina voto toda semana: ${nomes(t.riv.m)}.”` : ''), [['Afinidade', muda('eu', id, 2)]], '🤫'); },
      intriga: () => { const l = outros().filter(x => x !== id); abrePainel(cab(id) + `<p class="txt">De quem você vai falar mal? A afinidade entre os dois cai. Se vazar, sobra para você.</p>${cartas(l, 'x', x => 'entre eles: ' + af(id, x))}${bt('volta', 'Deixar para lá')}`, { volta: () => conversa(id), fecha, x: x => intriga(id, +x) }); },
      briga: () => { gasta(); const fraco = popDe(id) < 48, r = muda('eu', id, -24), p = publico(fraco ? 5 : -5, 'Bateu de frente com ' + EL[id].nome); eu.b.pose = 'vibra'; V.C.treme = .12; resposta(id, fraco ? 'A discussão parou a casa. Lá fora, muita gente disse: “finalmente alguém falou!”' : 'A discussão parou a casa. Lá fora, o público ficou do lado de ' + esc(EL[id].nome) + '.', [['Afinidade', r], ['Público', p]], '😡'); } });
  }
  const soma = id => { T().hoje[id] = (T().hoje[id] || 0) + 1; }, nomes = l => l.map(x => esc(nomeDe(x))).join(', ').replace(/, ([^,]*)$/, ' e $1');
  function assunto(id, s){
    const A = ASSUNTO[s], j = JEITO[id], q = s === j[1] ? 1 : s === j[2] ? -1 : 0, k = T().hoje[id] || 0; gasta(); soma(id); (T().sabe[id] = T().sabe[id] || {})[s] = q || 2;
    const base = q > 0 ? rand(10, 14) : q < 0 ? rand(-7, -4) : rand(4, 7), r = muda('eu', id, Math.round(base * (base > 0 ? 1 - k * .25 : 1))), p = publico(q < 0 ? Math.min(0, A[1]) - 1 : A[1], A[0] + ' (' + EL[id].nome + ')');
    resposta(id, pick(A[q > 0 ? 2 : q < 0 ? 4 : 3]), [['Afinidade', r], ['Público', p]], q > 0 ? (s === 'piada' ? '😂' : '💛') : q < 0 ? '🙄' : '🙂');
  }
  function intriga(id, x){ gasta(); const cola = Math.random() < .4 + T().rel[id] / 220, vaza = Math.random() < (JEITO[id][1] === 'fofoca' ? .6 : .28); if (cola) muda(id, x, -18); let p = publico(-1, 'Falou mal de ' + EL[x].nome), ef = [['Entre eles', cola ? -18 : 0]]; let tx = cola ? '“Eu já desconfiava. Agora ficou claro.”' : '“Não vejo assim. Vamos deixar isso quieto.”'; if (vaza){ ef.push(['Com ' + EL[x].nome, muda('eu', x, -17)]); p += publico(-4, 'A intriga sobre ' + EL[x].nome + ' vazou'); tx += ` Em dez minutos, ${esc(EL[x].nome)} já sabia de tudo.`; } ef.push(['Público', p]); resposta(id, tx, ef, vaza ? '😱' : cola ? '😠' : '😐'); }

  /* ===== Aliança ===== */
  function propoe(id){
    const t = T(); if (ALI().length >= 4) return resposta(id, 'A sua aliança já tem quatro pessoas além de você. Mais gente que isso vira a casa inteira.', [], '✋');
    gasta(); t.feito['ali' + id] = 1; const r = t.rel[id], choque = ALI().find(x => af(x, id) < 32), rv = t.riv && t.riv.m.includes(id), ch2 = clamp((r - 38) / 26, 0, 1) - (choque != null ? .35 : 0) - (rv ? .3 : 0), ok = Math.random() < ch2;
    if (!ok) return resposta(id, choque != null ? `“Com ${esc(EL[choque].nome)} no grupo? Nem pensar.”` : r < 45 ? '“A gente mal se fala. Vamos nos conhecer antes.”' : rv ? '“Eu já fechei com outras pessoas.”' : '“Prefiro jogar por conta própria, por enquanto.”', [['Afinidade', muda('eu', id, -2)]], '🙅');
    if (rv){ t.riv.m = t.riv.m.filter(x => x !== id); if (t.riv.m.length < 2) t.riv = null; }
    const entra = nome => { if (!t.ali) t.ali = { nome, m: [] }; t.ali.m.push(id); const q = muda('eu', id, 8); ALI().forEach(x => muda(x, id, 8)); V.solta(eu.x, 1.6, eu.z, { n: 26 }); S.sfx('power'); resposta(id, `“Fechado. Eu protejo você, você me protege.” ${esc(EL[id].nome)} entrou em <b>${esc(t.ali.nome)}</b>.`, [['Afinidade', q]], '🤝'); };
    if (t.ali) return entra(); const l = S.shuffle(NOMES.slice()).slice(0, 3); abrePainel(cab(id) + `<p class="fala">“Topo! Mas todo grupo precisa de um nome.”</p><div class="col">${l.map((x, i) => bt('n:' + i, x)).join('')}</div>`, { n: i => entra(l[i]) });
  }
  function telaAlianca(){
    if (painel || !eu) return; const t = T(), vot = fase === 'voto'; let h = '<p class="olho">Aliança</p>';
    if (!t.ali) h += '<h2>Você joga por conta própria</h2><p class="txt">Converse com alguém até virar amizade e escolha “Propor aliança”. Aliados não votam em você e podem fechar o voto com você depois da prova.</p>';
    else h += `<h2>${esc(t.ali.nome)}</h2><div class="lista">${t.ali.m.map(x => `<div>${foto(EL[x].look)}<div>${barra(esc(EL[x].nome), t.rel[x], 'var(--mar)')}${vot ? `<small>${D.chefe === x ? 'Chefe da Casa, não vota' : D.sim[x] === 1 ? 'Fechado com o combinado' : D.sim[x] === 0 ? 'Ainda em dúvida' : 'Sem voto combinado'}</small>` : ''}</div></div>`).join('')}</div><p class="mini">A barra é a lealdade. Abaixo de 38, a pessoa sai do grupo na virada da semana.</p>`;
    if (vot && D.alvo != null) h += `<p class="txt">Voto combinado: <b>${esc(nomeDe(D.alvo))}</b>.</p>`; if (t.riv && t.viuRiv) h += `<p class="txt">Grupo rival, ${esc(t.riv.nome)}: <b>${nomes(t.riv.m)}</b>.</p>`;
    const pode = vot && ALI().some(x => D.plano[x] !== undefined) && D.mom > 0; abrePainel(h + (vot && t.ali ? bt('comb', 'Combinar o voto', 0, pode ? '' : 'disabled') : '') + bt('fecha', 'Fechar'), { fecha, comb: () => combina() });
  }
  function combina(){
    const l = D.resto.filter(x => x !== 'eu' && !aliado(x)); if (!l.length) return abrePainel(`<p class="olho">Aliança</p><h2>Só há aliados na mira</h2><p class="txt">Desta vez, todo mundo que pode receber votos é do grupo. Cada um vota como quiser.</p>${bt('fecha', 'Entendi')}`, { fecha });
    abrePainel(`<p class="olho">${esc(T().ali.nome)}</p><h2>Em quem o grupo vota?</h2><p class="txt">Quem gosta muito do alvo pode hesitar.</p>${cartas(l, 'x')}${bt('fecha', 'Agora não')}`, { fecha, x: x => {
      x = +x; D.mom--; D.alvo = x; D.sim = {}; const ls = ALI().filter(m => D.plano[m] !== undefined && m !== x); ls.forEach(m => { const p = clamp(.5 + T().rel[m] / 130 - Math.max(0, af(m, x) - 55) / 45, .08, 1), sim = p > .72; D.sim[m] = sim ? 1 : 0; if (sim || Math.random() < p) D.plano[m] = x; const a = ator(m); V.balao(a, sim ? '👍' : '🤔', 4); }); S.sfx('power');
      abrePainel(`<p class="olho">${esc(T().ali.nome)}</p><h2>Combinado: ${esc(EL[x].nome)}</h2><div class="lista">${ls.map(m => `<div>${foto(EL[m].look)}<div><b>${esc(EL[m].nome)}</b><small>${D.sim[m] ? '“Fechado. Pode contar comigo.”' : '“É complicado, eu gosto dessa pessoa. Vou pensar.”'}</small></div></div>`).join('') || '<p class="txt">Ninguém do grupo vota nesta semana.</p>'}</div><p class="mini">Se você votar em outra pessoa, o grupo vai descobrir.</p>${bt('fecha', 'Seguir')}`, { fecha }); } });
  }

  /* ===== Articulação (depois da prova, antes do voto) ===== */
  function articula(id){
    const t = T(), vota = D.plano[id] !== undefined, m = D.mom > 0, off = m && vota ? '' : 'disabled', risco = D.resto.includes('eu');
    abrePainel(cab(id) + (D.chefe === id ? '<p class="mini">É Chefe da Casa e já indicou: não vota.</p>' : !vota ? '<p class="mini">Não tem voto nesta formação.</p>' : semM()) + `<div class="col">${bt('quem', 'Em quem você vai votar?', 0, off)}${aliado(id) ? bt('comb', '🤝 Combinar o voto da aliança', 0, off) : bt('pede', 'Pedir voto em alguém', 0, off)}${risco ? bt('poupa', 'Pedir para não votar em mim', 0, off) : ''}${bt('fecha', 'Sair da conversa')}</div>`,
    { fecha, comb: () => combina(), quem: () => { D.mom--; if (t.rel[id] < 40 && !aliado(id)) return resposta(id, '“Voto é secreto. Pelo menos até a edição.”', [], '🤐'); const x = D.plano[id]; resposta(id, x === 'eu' ? '“Vou ser sincero: meu voto é em você.”' : `“Vou votar em ${esc(EL[x].nome)}.”`, [], '🤫'); },
      pede: () => { const l = D.resto.filter(x => x !== 'eu' && x !== id); if (!l.length) return resposta(id, '“Não sobrou outra opção para mim.”', [], '🤷'); abrePainel(cab(id) + `<p class="txt">Pedir voto em quem?</p>${cartas(l, 'x', x => 'entre eles: ' + af(id, x))}${bt('volta', 'Voltar')}`, { volta: () => conversa(id), x: x => { x = +x; D.mom--; const ok = Math.random() < clamp(.1 + t.rel[id] / 115 - (af(id, x) - 45) / 70, .04, .95); if (ok) D.plano[id] = x; resposta(id, ok ? `“Faz sentido. Meu voto vai para ${esc(EL[x].nome)}.”` : '“Não. Essa pessoa nunca me fez nada.”', [['Afinidade', muda('eu', id, ok ? 2 : -3)]], ok ? '👍' : '👎'); } }); },
      poupa: () => { D.mom--; const l = D.resto.filter(x => x !== 'eu' && x !== id), ok = l.length && Math.random() < clamp(t.rel[id] / 85, .08, .95); if (ok && D.plano[id] === 'eu') D.plano[id] = escolhe(id, l); resposta(id, ok ? '“Pode dormir tranquilo. De mim, não vem voto.”' : '“Não posso prometer isso.”', [['Afinidade', muda('eu', id, ok ? 2 : -1)]], ok ? '🤞' : '😬'); } });
  }

  /* ===== Assunto da casa (um por semana) ===== */
  function evento(id){
    const p = X.PAPOS[T().papos[T().sem % X.PAPOS.length]]; abrePainel(`<p class="olho">Assunto da casa</p><div class="quem">${foto(EL[id].look)}<div><h2>${esc(EL[id].nome)} chama você</h2></div></div><p class="txt">${p[0]}</p><div class="col">${p[1].map((o, i) => bt('op:' + i, o[0])).join('')}</div>`, { op: i => {
      const o = p[1][i], t = T(); t.ev = 1; if (ator(id).bal) ator(id).bal.visible = false; const d = o[1] > 0 ? 3 : -4; outros().forEach(x => muda('eu', x, d)); const q = publico(o[1], o[0]); resposta(id, o[2], [['Casa inteira', d], ['Público', q]], o[1] > 0 ? '👏' : '😬'); } });
  }

  /* ===== Atividades ===== */
  function fez(titulo, txt, ef, dep){ S.sfx(ef.some(e => e[1] < 0) ? 'error' : 'win'); abrePainel(`<p class="olho">${titulo}</p><p class="fala">${txt}</p>${chips(ef)}${bt('fecha', 'Continuar')}`, { fecha: () => { fecha(); dep && dep(); } }); }
  const aqui = (x, z, r) => gente.filter(a => Math.hypot(a.x - x, a.z - z) < r), grupo = (l, d) => { let s = 0; l.forEach(a => { s += muda('eu', a.id, d); V.balao(a, '😊', 3); }); return l.length ? Math.round(s / l.length) : 0; };
  function usa(id){
    const t = T(), o = M.porta(id);
    if (id === 'conf') return fase === 'voto' ? sentaConf() : producao();
    if (id === 'arena') return abrePainel(`<p class="olho">Arena</p><h2>Encerrar a convivência?</h2><p class="txt">${t.mom > 0 ? `Você ainda tem ${t.mom} ${t.mom === 1 ? 'momento' : 'momentos'} para conversar.` : 'A casa inteira já está a caminho.'}${!t.ev ? ` ${esc(EL[D.ev].nome)} ainda quer falar com você.` : ''}</p><div class="par">${bt('fecha', 'Ficar na casa')}${bt('vai', 'Ir para a prova')}</div>`, { fecha, vai: () => { const f = fimFase; painel = false; f(); } });
    if (id === 'chefe' && t.chefe !== 'eu') return fez('Quarto do Chefe', `Só o Chefe da Casa pode convidar gente para cá.${t.chefe != null && t.vivos.includes(t.chefe) ? ' O último foi ' + esc(EL[t.chefe].nome) + '.' : ''} Vença a próxima prova e o quarto é seu.`, []);
    if (t.feito[id]) return fez(o.nome, 'Você já fez isso nesta semana. Tente outra coisa na casa.', []);
    if (t.mom <= 0) return fez(o.nome, 'Seus momentos acabaram. É hora de ir para a arena.', []);
    const faz = () => { t.mom--; t.feito[id] = 1; };
    if (id === 'fogao') return abrePainel(`<p class="olho">Cozinha</p><h2>O que sai hoje?</h2><div class="col">${bt('c:0', 'Arroz, feijão e carinho para todos')}${bt('c:1', 'Uma receita ousada')}${bt('c:2', 'Um prato só para mim')}${bt('fecha', 'Sair da cozinha')}</div>`, { fecha, c: i => { faz(); i = +i; if (i === 2){ outros().forEach(x => muda('eu', x, -5)); return fez('Cozinha', 'Você comeu bem. O resto da casa ficou olhando.', [['Casa inteira', -5], ['Público', publico(-4, 'Cozinhou só para si')]]); } const ok = !i || Math.random() < .55, d = i ? ok ? 8 : -2 : 4; outros().forEach(x => muda('eu', x, d)); fez('Cozinha', !i ? 'Todo mundo repetiu. Comida une mais que qualquer discurso.' : ok ? 'Ficou maravilhoso! Pediram a receita até no confessionário.' : 'Queimou por fora e ficou cru por dentro. Pelo menos teve risada.', [['Casa inteira', d], ['Público', publico(i ? ok ? 4 : 1 : 2, 'Cozinhou para a casa')]]); } });
    if (id === 'roda'){ gente.filter(a => V.salaDe(a.x, a.z) !== 'Sala').slice(0, 4).forEach(a => M.chama(a, s => s.sent && V.salaDe(s.x, s.z) === 'Sala')); const l = S.shuffle(gente.slice()).slice(0, 5); faz(); const d = grupo(l, 6); for (const a of l) for (const b of l) if (a.id < b.id) muda(a.id, b.id, 3); return fez('Sala', `Você puxou histórias de infância no sofá. ${nomes(l.map(a => a.id))} ficaram até tarde.`, [['Quem participou', d], ['Público', publico(2, 'Reuniu a casa no sofá')]]); }
    if (id === 'som'){ faz(); const l = S.shuffle(gente.slice()).slice(0, 5); l.forEach(a => M.chama(a, s => s.pose === 'danca')); const d = grupo(l, 5), extra = l.find(a => JEITO[a.id][0] === 'festeira'); if (extra) muda('eu', extra.id, 6); return fez('Festa no jardim', 'O som subiu e a pista encheu. O seu passinho já está nos melhores momentos.', [['Quem dançou', d], ['Público', publico(4, 'Abriu a pista de dança')]], () => { eu.b.pose = 'danca'; eu.danca = 5; V.confete(eu.x, 4, eu.z, 60); }); }
    if (id === 'treino'){ faz(); t.treino = 1; const l = aqui(-11.5, 13.5, 5); grupo(l, 4); return fez('Academia', 'Treino pago! Na próxima prova você corre um pouco mais.' + (l.length ? ' E ainda fez companhia para quem estava aqui.' : ''), [['Velocidade na prova', 1], ['Público', publico(1, 'Treinou para a prova')]], () => { eu.b.pose = 'treina'; eu.danca = 2.5; }); }
    if (id === 'piscina'){ faz(); const l = S.shuffle(gente.slice()).slice(0, 3); l.forEach(a => M.chama(a, s => V.salaDe(s.x, s.z) === 'Piscina')); return fez('Piscina', `${nomes(l.map(a => a.id))} toparam o convite. Conversa boa com os pés na água.`, [['Quem veio', grupo(l, 8)], ['Público', publico(1, 'Tarde na piscina')]]); }
    if (id === 'chefe'){ faz(); const l = gente.slice().sort((a, b) => t.rel[b.id] - t.rel[a.id]), v = l.slice(0, 3), f = l.slice(3); const d = grupo(v, 9); f.forEach(a => muda('eu', a.id, -2)); return fez('Quarto do Chefe', `Sessão de cinema com ${nomes(v.map(a => a.id))}. Quem ficou de fora reparou.`, [['Convidados', d], ['Os outros', -2]]); }
    if (id === 'cama'){ faz(); const pego = Math.random() < .3, rv = t.riv; if (pego){ outros().forEach(x => muda('eu', x, -3)); return fez('Quarto', 'Você fingiu que dormia, mas alguém viu o olho aberto. A história correu pela casa.', [['Casa inteira', -3], ['Público', publico(2, 'Foi pego fingindo dormir')]]); }
      if (rv){ t.viuRiv = 1; return fez('Quarto', `De olhos fechados, você ouviu tudo: o <b>${esc(rv.nome)}</b> existe e tem ${nomes(rv.m)}. O nome que eles mais repetem é <b>${esc(nomeDe(alvoRival(t.vivos)))}</b>.`, [['Público', publico(2, 'Descobriu o grupo rival')]]); }
      const l = outros(), v = pick(l), x = l.concat('eu').filter(x => x !== v).sort((p, q) => querFora(v, q) - querFora(v, p))[0]; return fez('Quarto', `De olhos fechados, você ouviu ${esc(EL[v].nome)} dizer que quer ver <b>${x === 'eu' ? 'você' : esc(EL[x].nome)}</b> fora da casa.`, [['Público', publico(1, 'Ouviu conversa fingindo dormir')]]); }
    if (id === 'espelho') return abrePainel(`<p class="olho">Câmera do espelho</p><h2>O que você diz ao público?</h2><div class="col">${bt('e:0', 'Contar o que estou sentindo')}${bt('e:1', 'Imitar os colegas')}${bt('e:2', 'Pedir voto e torcida')}${bt('fecha', 'Só lavar o rosto')}</div>`, { fecha, e: i => { faz(); i = +i; const q = i === 0 ? 4 : i === 1 ? (Math.random() < .6 ? 7 : -3) : conv('eu') >= 55 ? 3 : -4; fez('Câmera do espelho', [['Você falou sem roteiro. O país inteiro ficou em silêncio para ouvir.'], [q > 0 ? 'A imitação ficou idêntica. Já é figurinha no celular de todo mundo.' : 'A imitação passou do ponto e pegou mal.'], [q > 0 ? 'O público viu como você trata a casa e comprou a ideia.' : '“Pede torcida, mas nem conversa com os colegas”, comentaram lá fora.']][i][0], [['Público', publico(q, 'Desabafo no espelho')]]); } });
  }
  const alvoRival = l => { const t = T(); if (!t.riv) return null; const c = l.filter(x => !t.riv.m.includes(x)); return c.length ? c.slice().sort((a, b) => t.riv.m.reduce((s, m) => s + af(m, a) - af(m, b), 0))[0] : null; };

  /* ===== Confessionário ===== */
  function cadeira(a){ M.tira(a); Object.assign(a, { x: 8.5, z: -8.35, y: .06, vx: 0, vy: 0, vz: 0, ix: 0, iz: 0, sent: true, fixaYaw: 0, yaw: 0, preso: true }); a.b.pose = 'senta'; a.b.root.visible = true; }
  const camConf = () => Object.assign(V.C, { modo: 'fixa', pos: [8.5, 1.75, -4.75], mira: [8.5, 1.12, -8.6], corta: true });
  function levanta(){ if (!eu || !eu.sent) return; Object.assign(eu, { sent: false, x: 8.5, z: -6.9, y: 0, preso: false, fixaYaw: null, yaw: 0 }); eu.b.pose = ''; if (eu.placaV) eu.placaV = null; V.C.yaw = 0; V.C.corta = true; }
  const sai = () => { levanta(); fecha(); };
  function producao(){
    const t = T(), l = t.vivos.slice().sort((a, b) => forca(b) - forca(a)), pos = l.indexOf('eu') + 1, dia = t.diario.slice().sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4); cadeira(eu); camConf();
    abrePainel(`<p class="olho">Confessionário</p><h2>“Fala com a gente”</h2><p class="txt">${pos <= Math.ceil(l.length / 3) ? 'O público está com você. Continue assim.' : pos <= Math.ceil(l.length * .67) ? 'O público ainda está decidindo o que acha de você.' : 'O público está distante. Mostre mais convivência.'} Hoje você é o <b>${pos}º</b> mais querido entre ${l.length}.</p>${barra('Carinho', popDe('eu'), 'var(--rosa)')}${barra('Convivência', conv('eu'), 'var(--mar)')}${dia.length ? `<p class="label">O que o público viu nesta semana</p><ul class="dia">${dia.map(d => `<li><span>${esc(d[0])}</span><b class="${d[1] > 0 ? 'bom' : 'mau'}">${n0(d[1])}</b></li>`).join('')}</ul>` : ''}<p class="mini">Na berlinda, o voto do público pesa 70% de carinho e 30% de convivência.</p>${bt('fecha', 'Voltar para a casa')}`, { fecha: sai });
  }
  function sentaConf(){
    const l = D.resto.filter(x => x !== 'eu'); cadeira(eu); camConf(); if (!l.length) return abrePainel(`<p class="olho">Confessionário</p><h2>Não há em quem votar</h2><p class="txt">Entre quem pode receber votos, só sobrou você.</p>${bt('vai', 'Ouvir os votos')}`, { vai: () => apura(null) });
    abrePainel(`<p class="olho">Confessionário</p><h2>Em quem você vota?</h2><p class="txt">${nomes(D.b)} já ${D.b.length > 1 ? 'estão' : 'está'} na berlinda. O mais votado completa o trio.${D.alvo != null ? ` A aliança combinou <b>${esc(nomeDe(D.alvo))}</b>.` : ''}</p>${cartas(l, 'v', x => aliado(x) ? 'sua aliança' : NIVEL(T().rel[x])[0])}${bt('fecha', 'Ainda não decidi')}`, { fecha: sai, v: x => { x = +x; abrePainel(`<p class="olho">Confessionário</p><div class="quem">${foto(EL[x].look, 'media')}<div><h2>Seu voto é em ${esc(EL[x].nome)}</h2></div></div><p class="txt">E qual é o motivo?</p><div class="col">${MOTIVOS.map((m, i) => bt('m:' + i, m[1])).join('')}${bt('volta', 'Mudar o voto')}</div>`, { volta: sentaConf, m: i => { D.motivo = MOTIVOS[i]; apura(x); } }); } });
  }
  function apura(meu){
    const t = T(); D.meu = meu; D.notas = []; const pub = (p, m) => { publico(p, m); D.notas.push(m); };
    if (meu != null){ if (D.motivo && D.motivo[2]) publico(D.motivo[2], 'Justificativa do voto'); muda('eu', meu, -5);
      if (aliado(meu)){ t.ali.m = t.ali.m.filter(x => x !== meu); muda('eu', meu, -18); if (!t.ali.m.length) t.ali = null; pub(-4, 'Votou em ' + EL[meu].nome + ', da própria aliança'); }
      if (D.alvo != null && meu !== D.alvo){ ALI().forEach(x => muda('eu', x, -13)); pub(-4, 'Quebrou o voto combinado'); } }
    const v = Object.keys(D.plano).map(k => [+k, D.plano[k]]); S.shuffle(v); if (meu != null) v.unshift(['eu', meu]); const ct = {}; D.resto.forEach(x => { ct[x] = 0; });
    anda = { v, i: 0, t: 0, ct }; D.sentado = eu; quadroVotos('A casa vota', null); passaVoto();
  }
  function quadroVotos(tit, voto){ const l = D.resto, mx = Math.max(1, ...l.map(x => anda.ct[x])); abrePainel(`<p class="olho">Confessionário</p><h2>${tit}</h2>${voto ? `<div class="voto1">${foto(de(voto[0]).look)}<span>${esc(nomeDe(voto[0]))} ${voto[0] === 'eu' ? 'votou' : 'vota'} em</span>${foto(de(voto[1]).look)}<b>${voto[1] === 'eu' ? 'você' : esc(nomeDe(voto[1]))}</b></div>` : ''}<div class="barras votosb">${l.map(x => `<div class="${x === 'eu' ? 'eu' : ''}"><span>${esc(nomeDe(x))}</span><i><u style="width:${anda.ct[x] / mx * 100}%"></u></i><b>${anda.ct[x]}</b></div>`).join('')}</div>${bt('pula', 'Pular apuração')}`, { pula: fimVotos }, { quieto: anda.i > 0 }); }
  function passaVoto(){
    if (anda.i >= anda.v.length) return fimVotos(); const [q, x] = anda.v[anda.i++], a = q === 'eu' ? eu : ator(q), s = D.sentado; anda.ct[x]++; anda.t = 1.35;
    if (a !== s){ if (s){ s.sent = false; s.preso = true; s.b.root.visible = s.b.sombra.visible = false; Object.assign(s, { x: 8.5, z: -6, y: 0 }); } cadeira(a); D.sentado = a; } V.balao(a, x === 'eu' ? '😬' : '🗳️', 1.3); S.sfx(x === 'eu' ? 'error' : 'tick'); quadroVotos('A casa vota', [q, x]);
  }
  function fimVotos(){
    const v = anda.v, ct = {}; D.resto.forEach(x => { ct[x] = 0; }); v.forEach(([, x]) => { ct[x]++; }); anda = null;
    const o = D.resto.slice().sort((x, y) => ct[y] - ct[x] || (x === 'eu' ? 1 : y === 'eu' ? -1 : 0)), top = o[0], t = T(); v.forEach(([q, x]) => { if (q !== 'eu') muda(q, x, x === 'eu' ? -2 : -5); });
    const nota = []; const fiel = ALI().filter(x => D.plano[x] !== undefined); if (D.alvo != null && fiel.length){ const ok = fiel.filter(x => D.plano[x] === D.alvo), nao = fiel.filter(x => D.plano[x] !== D.alvo); if (ok.length) nota.push(`${nomes(ok)} ${ok.length > 1 ? 'cumpriram' : 'cumpriu'} o combinado.`); if (nao.length) nota.push(`${nomes(nao)} não ${nao.length > 1 ? 'seguiram' : 'seguiu'} a aliança.`); if (top === D.alvo && D.meu === D.alvo){ publico(3, 'A articulação da aliança funcionou'); ok.forEach(x => muda('eu', x, 4)); nota.push('A articulação funcionou!'); } }
    D.notas.forEach(m => nota.push(m + '. O público viu.')); const contra = v.filter(([q, x]) => x === 'eu').map(p => p[0]); if (contra.length) nota.push('Votaram em você: ' + nomes(contra) + '.');
    X.fim({ top, ct, ord: o.map(x => [x, ct[x]]), nota });
  }

  /* ===== Abrir, fechar e andar pela casa ===== */
  function abre(f, d, fim){
    fase = f; fimFase = fim; painel = false; rota = alvoRota = null; perto = null; anda = null; sala = '';
    if (!M){ M = V.mansao(); V.cena.add(M.g); V.agua(null); eu = V.ator(X.look, { eu: true }); V.zera(eu); gente = outros().map(id => { const a = V.ator(EL[id].look, { id, sk: EL[id].sk }); V.zera(a); a.mult = .4; a.modo = 'fica'; M.poe(a); return a; }); [eu, ...gente].forEach(a => V.cena.add(a.b.root, a.b.sombra)); }
    eu.mult = .74; Object.assign(eu, f === 'voto' ? { x: 1.6, z: 3, y: 0, yaw: Math.PI } : { x: 0, z: 11.5, y: 0, yaw: Math.PI });
    V.ceu(f === 'voto' ? ['#120a38', '#3a1f7e', '#e0709a'] : ['#2f8ee8', '#7fd0ff', '#fff0c8']); M.objs.forEach(o => { o.on = f === 'dia' || o.id === 'conf'; });
    if (f === 'dia'){ D = { ev: pick(outros()) }; if (!T().ev) V.balao(ator(D.ev), '❗', 1e9); }
    else { D = Object.assign({ mom: X.dif === 'dificil' ? 2 : 3, plano: {}, sim: {}, alvo: null }, d); const rl = alvoRival(D.resto); outros().forEach(v => { if (v === D.chefe) return; const l = D.resto.filter(x => x !== v); if (l.length) D.plano[v] = T().riv && T().riv.m.includes(v) && l.includes(rl) && Math.random() < .85 ? rl : escolhe(v, l); }); }
    Object.assign(V.C, { modo: 'segue', dist: 7.6, alt: 5.4, olho: 1.1, piso: null, yaw: 0, treme: 0, corta: true, olha: null }); V.desvio(0, 0); X.fechaPainel(); pinta();
    X.msg(f === 'dia' ? 'Bem-vindo à casa!' : 'Articule e vote!', 1500, 'ouro');
  }
  function fechaCasa(){ if (!M) return; [eu, ...gente].forEach(a => { if (a.bal) a.bal.material.dispose(); V.limpa(a.b.root); V.cena.remove(a.b.sombra); }); V.limpa(M.g); M = eu = null; gente = []; painel = false; anda = null; V.C.piso = null; }
  function vaiAte(o){ alvoRota = o; rota = M.caminho(eu.x, eu.z, o.x, o.z); }
  function interage(o){ if (!o || painel) return; rota = alvoRota = null; if (o.b) conversa(o.id); else { Object.assign(eu, { vx: 0, vz: 0, ix: 0, iz: 0 }); V.C.modo = 'segue'; usa(o.id); } }
  const alcance = o => Math.hypot(o.x - eu.x, o.z - eu.z);
  function acha(){ let m = null, md = 9; for (const a of gente){ const d = alcance(a); if (d < 2 && d < md){ md = d; m = a; } } for (const o of M.objs) if (o.on){ const d = alcance(o) * .9; if (d < 1.25 && d < md){ md = d; m = o; } } return m; }
  const rotulo = o => o.b ? (fase === 'dia' && !T().ev && D.ev === o.id ? 'Ouvir ' : 'Conversar com ') + EL[o.id].nome : fase === 'voto' && o.id === 'conf' ? 'Votar no confessionário' : o.nome;
  function pinta(){
    if (!M) return; const t = T(), m = resta(), tot = fase === 'dia' ? momentos() : X.dif === 'dificil' ? 2 : 3; $('#vdFase').textContent = fase === 'dia' ? `Semana ${t.sem + 1} · convivência` : `Semana ${t.sem + 1} · votação`; $('#vdMom').innerHTML = `<small>Momentos</small><span>${Array.from({ length: Math.max(tot, m) }, (_, i) => `<i class="${i < m ? 'on' : ''}"></i>`).join('')}</span>`; $('#vdMom').title = m + ' momentos livres';
    $('#vdPop').style.width = popDe('eu') + '%'; $('#vdConv').style.width = conv('eu') + '%'; $('#vdAli').innerHTML = `🤝 <span>${t.ali ? esc(t.ali.nome) : 'Aliança'}</span>`; $('#vdIr').textContent = fase === 'dia' ? 'Ir para a prova' : 'Ir votar';
    $('#vdObj').textContent = fase === 'voto' ? (t.ali && D.alvo == null && D.mom > 0 ? 'Combine o voto com a aliança e siga para o confessionário' : 'Siga para o confessionário para votar') : !t.ev ? `${EL[D.ev].nome} quer falar com você (❗)` : m > 0 ? (t.ali ? 'Converse, faça atividades ou reforce a aliança' : 'Faça amizade e proponha uma aliança') : 'Momentos esgotados: siga para a arena';
  }
  function passo(dt){
    if (!M) return; if (anda && (anda.t -= dt) <= 0) passaVoto(); if (!M) return;
    if (!eu.sent){
      if (painel){ eu.ix = eu.iz = 0; } else { X.entrada(eu, dt); const mexe = Math.hypot(eu.ix, eu.iz) > .12; if (mexe){ rota = alvoRota = null; if (eu.danca) eu.danca = .01; }
        if (rota){ if (alvoRota && alvoRota.b && alcance(alvoRota) < 1.5) rota.length = 0; if (M.segue(eu, rota, 1)){ const o = alvoRota; rota = alvoRota = null; if (o && alcance(o) < 2.6) interage(o); } } if (!M) return; }
      V.move(eu, dt, M); if (eu.danca > 0 && (eu.danca -= dt) <= 0){ eu.danca = 0; if (!painel) eu.b.pose = ''; }
    }
    for (const a of gente) M.npc(a, dt); V.separa([eu, ...gente].filter(a => !a.sent && a.b.root.visible)); for (const a of [eu, ...gente]) if (!a.sent) M.colide(a);
    M.passo(dt, eu, gente); if (painel) M.objs.forEach(o => { o.q.visible = false; }); eu.seta.visible = !painel; for (const a of [eu, ...gente]) V.pinta(a, dt, M); for (const a of gente) if (a.placa) a.placa.visible = !anda;
    if (eu.sent && D && D.sentado && D.sentado !== eu) eu.b.root.visible = false;
    if (!painel){ perto = acha(); const b = $('#vdAcao'); b.hidden = !perto; if (perto){ const h = X.tecla('jump') + '<span>' + esc(rotulo(perto)) + '</span>'; if (b._h !== h){ b._h = h; b.innerHTML = h; } } const s = V.salaDe(eu.x, eu.z); if (s !== sala){ sala = s; $('#vdSala').textContent = s; } hudT -= dt; if (hudT <= 0){ hudT = .5; pinta(); } }
  }
  /* toque ou clique no cenário: fala com a pessoa, usa o ponto ou anda até lá */
  const rc = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), pj = new THREE.Vector3();
  function toca(nx, ny, w, h){
    if (!M || painel || eu.sent) return; let m = null, md = 46; const testa = (o, y) => { pj.set(o.x, y, o.z).project(V.cam); if (pj.z > 1) return; const d = Math.hypot((pj.x - nx) * w / 2, (pj.y - ny) * h / 2); if (d < md){ md = d; m = o; } }; gente.forEach(a => { testa(a, 1.35); testa(a, .7); }); M.objs.forEach(o => { if (o.on){ testa(o, 1.9); testa(o, .1); } });
    if (m){ if (alcance(m) < (m.b ? 2 : 1.3)) interage(m); else vaiAte(m); return; } rc.setFromCamera({ x: nx, y: ny }, V.cam); if (rc.ray.intersectPlane(pl, hit)){ alvoRota = null; rota = M.caminho(eu.x, eu.z, clamp(hit.x, -14.5, 14.5), clamp(hit.z, -9.5, 16.5)); V.solta(hit.x, .1, hit.z, { n: 4, cores: ['#ffd23f'], vel: 1.4, vida: .4, g: 2, r: .6 }); }
  }
  $('#vdAcao').addEventListener('click', () => { $('#vdAcao').blur(); interage(perto); }); $('#vdAli').addEventListener('click', () => { $('#vdAli').blur(); telaAlianca(); }); $('#vdIr').addEventListener('click', () => { $('#vdIr').blur(); if (M && !painel){ const o = M.porta(fase === 'dia' ? 'arena' : 'conf'); if (alcance(o) < 1.3) interage(o); else vaiAte(o); } });

  return { garante, viraSemana, abre, fecha: fechaCasa, passo, toca, af, muda, conv, forca, aliado, escolhe, querFora, publico, nomes, barra, get aberta(){ return !!M; }, get painel(){ return painel; }, get eu(){ return eu; }, get gente(){ return gente; }, get M(){ return M; }, get D(){ return D; }, conversa, usa, vaiAte, sentaConf, telaAlianca, aperta(){ if (perto) interage(perto); }, fechaPainel: () => fecha() };
};
})();
