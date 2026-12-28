/* Miolim — partida de um evento da Miolim City, dentro do jogo. Carregado pelo salao.js só quando a aba traz uma partida.
   Os dois jogadores chegam aqui já com o par formado na sala de espera (lib/cidade/eventos.ts). Este arquivo espera o adversário
   abrir o jogo, faz a contagem e conduz a partida pelo documento cidade_eventos/{evento}/partidas/{id}:
     frente a frente  leva os lances de um para o outro (Salao.evento.partida(), em salao.js) e conta o tempo de cada lance
     duelo            os dois jogam ao mesmo tempo; mostra os pontos do adversário e o relógio
   No fim grava quem venceu e soma a vitória no placar. As regras do banco conferem cada passo, com os mesmos tempos daqui. */
(function(){
  'use strict';
  const S = window.Salao, e = S && S.evento && S.evento.atual();
  if (!e) return;
  const mesa = S.evento.partida(), pai = 'cidade_eventos/' + e.id, DOC = pai + '/partidas/' + e.partida;
  const eu = e.lado, outro = eu === 'a' ? 'b' : 'a', M = eu.toUpperCase(), O = outro.toUpperCase();
  const CONTAGEM = 5000, DUELO = 8 * 60000, LANCE = 120000, SUMIU = 90000, CHEGAR = 60000, SINAL = 20000, FOLGA = 21000;
  const menor = /:melhor$/.test(e.chave);
  const agora = () => Date.now() + (e.desvio || 0), ms = t => Date.parse(t) || 0;
  const p2 = n => String(n).padStart(2, '0'), relogio = t => { const s = Math.max(0, Math.ceil(t / 1000)); return Math.floor(s / 60) + ':' + p2(s % 60); };
  const fmt = v => (!v ? '0' : menor ? relogio(v * 1000) : v.toLocaleString('pt-BR'));

  /* ---------- Tela ---------- */
  const st = document.createElement('style');
  st.textContent = '.evento-barra{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;padding:7px 7px 7px 13px;border-radius:12px;background:var(--brand);color:var(--on-brand);font:600 .88rem/1.3 var(--body)}'
    + '.evento-barra b{font-weight:800;overflow-wrap:anywhere}.evento-barra span{font-variant-numeric:tabular-nums}.evento-barra .ev-acoes{margin-left:auto;display:flex;gap:6px}'
    + '.evento-barra button{min-height:34px;padding:0 12px;border:0;border-radius:9px;background:var(--bg);color:var(--ink);font:700 .82rem var(--body);cursor:pointer}.evento-barra button[hidden]{display:none}'
    + '@media (max-height:540px) and (orientation:landscape){.evento-barra{padding:3px 3px 3px 11px;margin-top:6px;font-size:.76rem;flex-wrap:nowrap;white-space:nowrap}.evento-barra b{overflow:hidden;text-overflow:ellipsis}.evento-barra button{min-height:28px}}'
    + '.ev-tela{position:fixed;inset:0;z-index:9000;display:grid;overflow:auto;padding:20px;background:var(--bg);color:var(--ink);font-family:var(--body)}.ev-tela[hidden]{display:none}'
    + '.ev-tela>div{margin:auto;width:min(480px,100%);text-align:center}.ev-tela h2{margin:0;font:800 clamp(1.7rem,7vw,2.6rem)/1.08 var(--display);overflow-wrap:anywhere;text-wrap:balance}'
    + '.ev-tela p{margin:12px 0 0;color:var(--muted);line-height:1.5}.ev-num{font:800 clamp(4rem,20vw,7rem)/1 var(--display);color:var(--brand-hi);margin-top:18px;font-variant-numeric:tabular-nums}'
    + '.ev-pontos{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px}.ev-pontos div{padding:14px 10px;border-radius:14px;background:var(--surface);border:1px solid var(--line);overflow-wrap:anywhere}.ev-pontos strong{display:block;font:800 1.6rem var(--display)}'
    + '.ev-botoes{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:24px}.ev-botoes button{min-height:48px;padding:0 20px;border-radius:13px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);font:700 1rem var(--body);cursor:pointer}.ev-botoes .cheio{background:var(--brand);border-color:var(--brand);color:var(--on-brand)}';
  document.head.appendChild(st);
  if (mesa) document.documentElement.classList.add('em-partida');
  const el = (tag, texto, classe) => { const x = document.createElement(tag); if (texto != null) x.textContent = texto; if (classe) x.className = classe; return x; }; // nomes vêm de outras pessoas: sempre textContent
  const barra = el('div', null, 'evento-barra'), nomes = el('b', 'Você contra ' + e.rival), situacao = el('span'), acoes = el('span', null, 'ev-acoes');
  const bTerminei = el('button', 'Terminei'), bDesisto = el('button', 'Desistir');
  bTerminei.type = bDesisto.type = 'button'; bTerminei.hidden = !!mesa;
  bTerminei.title = 'Encerra a sua parte com a pontuação que você já fez';
  acoes.append(bTerminei, bDesisto); barra.append(nomes, situacao, acoes);
  const cab = document.querySelector('header[data-header]');
  if (cab) cab.appendChild(barra);
  const capa = el('div', null, 'ev-tela'), miolo = el('div'); capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.setAttribute('aria-live', 'polite'); capa.append(miolo);
  document.body.appendChild(capa);
  let telaAtual = '';
  /** Cobre o jogo com título, texto e o que mais vier; mesma chave = não redesenha. null = mostra o jogo. */
  function tela(chave, titulo, texto, ...resto){
    if (telaAtual === chave) return;
    telaAtual = chave; capa.hidden = !chave;
    miolo.replaceChildren(...(chave ? [el('h2', titulo), ...(texto ? [el('p', texto)] : []), ...resto] : []));
    if (chave && document.activeElement && !capa.contains(document.activeElement)) document.activeElement.blur();
  }
  // Com a tela por cima, o teclado não chega ao jogo.
  ['keydown', 'keyup', 'keypress'].forEach(t => window.addEventListener(t, ev => { if (!capa.hidden && !(t === 'keyup') && !capa.contains(ev.target)) ev.stopImmediatePropagation(); }, true));
  const botoes = (...l) => { const d = el('div', null, 'ev-botoes'); l.forEach(([t, f, cheio]) => { const b = el('button', t, cheio ? 'cheio' : ''); b.type = 'button'; b.onclick = f; d.append(b); }); return d; };
  const voltar = denovo => { e.denovo = !!denovo; e.acabou = true; S.evento.guardar(); location.href = '../miolim-city'; };

  /* ---------- Banco ---------- */
  let P = null, comecou = 0, encerrada = false, ultimoSinal = 0, feitos = 0, semRede = false, desistindo = false, fimMeu = false, invalida = false;
  let N = null; // o nuvem.js pode carregar depois deste arquivo
  const token = () => { N = S.nuvem; const C = S.conta, u = C && C.token && C.state().user; if (!N || !N.ativo || !u || u.id !== e.uid) throw new Error('conta'); return C.token(); };
  const recusado = err => !!err && err.code === 'PERMISSION_DENIED';
  /** Altera campos da partida. false = as regras recusaram (o adversário chegou antes, ou o tempo passou). */
  async function muda(dados, horarios, tk){
    try {
      const r = await N.gravar([N.escrita(DOC, dados, { mesclar: true, agora: horarios || [] })], tk), t = horarios && ms((r[0] || [])[0]);
      if (t) e.desvio = t - Date.now();
      Object.assign(P, dados); (horarios || []).forEach(h => { P[h] = new Date(agora()).toISOString(); });
      return true;
    } catch(err){ if (recusado(err)) return false; throw err; }
  }
  const melhorDe = (x, y) => x > 0 && (!y || (menor ? x < y : x > y));

  let rodando = false, deNovo = false, timer = 0;
  async function volta(){
    if (encerrada) return;
    if (rodando){ deNovo = true; return; }
    rodando = true; deNovo = false; clearTimeout(timer);
    try { await passo(); semRede = false; } catch(err){ semRede = true; }
    rodando = false;
    if (!encerrada) timer = setTimeout(volta, deNovo ? 50 : semRede ? 3000 : mesa && P && P.vez === outro ? 1500 : comecou ? 3000 : 1200);
    mostra();
  }

  async function passo(){
    const tk = await token(), p = await N.ler(DOC, tk);
    if (!p){ acaba('nula', 'apagada'); return; }
    P = p;
    if (p.vencedor){ if (mesa && comecou) await aplica(); await resultado(tk); return; }
    if (desistindo){ if (await muda({ vencedor: p.inicio ? outro : 'nula', motivo: 'desistiu' }, null, tk)) await resultado(tk); return; }
    if (!p['visto' + M] || agora() - ultimoSinal > SINAL){ if (await muda({}, ['visto' + M], tk)) ultimoSinal = agora(); }

    if (!p.inicio){
      if (p['visto' + O]) await muda({}, ['inicio'], tk); // se o outro gravou antes, a próxima leitura traz
      else if (agora() - ms(p.criado) > CHEGAR && await muda({ vencedor: 'nula', motivo: 'ausente' }, null, tk)) await resultado(tk);
      if (!P.inicio) return;
    }
    if (!comecou){
      comecou = ms(P.inicio) + CONTAGEM;
      if (!mesa){ e.inicio = comecou; e.fim = comecou + DUELO; }
      S.evento.guardar();
    }
    if (mesa) await direto(tk); else await duelo(tk);
    if (encerrada || P.vencedor) return;
    // O adversário fechou o jogo ou caiu.
    if ((mesa || !P['fim' + O]) && agora() - ms(P['visto' + O]) > SUMIU + 2000 && await muda({ vencedor: eu, motivo: 'sumiu' }, null, tk)) await resultado(tk);
  }

  /* ---------- Frente a frente ---------- */
  let aplicando = null;
  /** Leva ao jogo os lances que ele ainda não viu, em ordem. */
  function aplica(){
    if (!aplicando) aplicando = (async () => {
      while (mesa.receber && P.lances && feitos < P.lances.length && !invalida){
        const i = feitos++;
        if (await mesa.receber(P.lances[i], i < P.lances.length - 1) === false) invalida = true;
      }
    })().catch(() => { invalida = true; }).then(() => { aplicando = null; });
    return Promise.race([aplicando, S.sleep(2500)]); // aba escondida pode parar a animação do jogo: o sinal de vida continua
  }
  async function direto(tk){
    // Lance meu que chegou ao banco, mas cuja resposta se perdeu: já está no jogo.
    while (mesa.saida.length && feitos < P.lances.length && P.lances[feitos] === mesa.saida[0].texto){ mesa.saida.shift(); feitos++; }
    if (feitos < P.lances.length) await aplica();
    if (invalida){ if (await muda({ vencedor: outro, motivo: 'erro' }, null, tk)) await resultado(tk); return; }
    while (mesa.saida.length && P.vez === eu && feitos === P.lances.length){
      const l = mesa.saida[0];
      if (!await muda({ lances: P.lances.concat(l.texto), vez: l.passa ? outro : eu }, ['quando'], tk)) return;
      mesa.saida.shift(); feitos++;
    }
    if (mesa.saida.length || aplicando) return;
    if (mesa.fim === false){ if (await muda({ vencedor: outro, motivo: 'jogo' }, null, tk)) await resultado(tk); return; }
    if (mesa.fim === null){
      if (P['empate' + O]){ if (await muda({ vencedor: 'empate', motivo: 'jogo' }, null, tk)) await resultado(tk); }
      else if (!P['empate' + M]) await muda({ ['empate' + M]: true }, null, tk);
      return;
    }
    if (mesa.fim === undefined && P.vez === outro && restaLance() < -3000 && await muda({ vencedor: eu, motivo: 'tempo' }, null, tk)) await resultado(tk);
  }
  const restaLance = () => (P.quando ? ms(P.quando) : comecou) + LANCE - agora();

  /* ---------- Duelo ---------- */
  let vistoRival = 0;
  async function duelo(tk){
    const resta = e.fim - agora(), acabou = fimMeu || resta <= 0, meus = P['pontos' + M] || 0, dele = P['pontos' + O] || 0;
    if (dele && dele !== vistoRival && !P['fim' + M]) S.toast(e.rival + ' fez ' + fmt(dele), 2500);
    vistoRival = dele;
    if (!P['fim' + M] && (melhorDe(e.placar, meus) || acabou)) await muda({ ['pontos' + M]: melhorDe(e.placar, meus) ? e.placar : meus, ['fim' + M]: acabou }, null, tk);
    if ((P.fimA && P.fimB) || resta < -FOLGA){
      const a = P.pontosA || 0, b = P.pontosB || 0;
      if (await muda({ vencedor: melhorDe(a, b) ? 'a' : melhorDe(b, a) ? 'b' : 'empate', motivo: 'pontos' }, null, tk)) await resultado(tk);
    }
  }

  /* ---------- Fim ---------- */
  let somada = false;
  async function resultado(tk){
    if (P.vencedor === eu && !P.creditado && !somada){
      const c = pai + '/competidores/' + e.uid, meu = await N.ler(c, tk);
      try {
        await N.gravar([N.escrita(DOC, { creditado: true }, { mesclar: true }), N.escrita(c, { apelido: e.apelido, valor: ((meu && Number(meu.valor)) || 0) + 1, partida: e.partida }, { agora: ['atualizado'] })], tk);
        somada = true;
      } catch(err){ if (!recusado(err)) throw err; }
    } else if (P.vencedor === eu) somada = true;
    acaba(P.vencedor, P.motivo);
  }
  function acaba(vencedor, motivo){
    if (encerrada) return;
    encerrada = true; e.acabou = true; S.evento.guardar();
    clearTimeout(timer);
    barra.remove();
    const venci = vencedor === eu, r = e.rival, empate = vencedor === 'empate', nula = vencedor === 'nula';
    const porque = nula ? { ausente: r + ' não abriu o jogo. A partida não contou.', apagada: 'Este evento foi apagado.' }[motivo] || 'A partida foi cancelada antes de começar e não contou.'
      : empate ? 'Ninguém somou vitória desta vez.'
      : venci ? ({ desistiu: r + ' desistiu.', sumiu: r + ' saiu da partida.', tempo: 'O tempo do lance de ' + r + ' acabou.', erro: 'O jogo de ' + r + ' parou de responder.' }[motivo] || '') + (somada ? ' Mais uma vitória para você no evento.' : ' A vitória não entrou no placar: o evento foi encerrado ou alterado.')
      : { desistiu: 'Você desistiu da partida.', sumiu: 'Você ficou fora da partida por tempo demais.', tempo: 'O tempo do seu lance acabou.', erro: 'A partida se perdeu neste aparelho.' }[motivo] || r + ' levou esta.';
    const extra = [];
    if (!mesa && motivo === 'pontos'){
      const d = el('div', null, 'ev-pontos'), lado = (n, v) => { const x = el('div', n); x.append(el('strong', v ? fmt(v) : 'Sem pontos')); return x; };
      d.append(lado('Você', P['pontos' + M]), lado(r, P['pontos' + O])); extra.push(d);
    }
    const aberto = agora() < e.ate;
    extra.push(botoes(...(aberto ? [['Procurar outro adversário', () => voltar(true), true]] : []), ['Voltar à cidade', () => voltar(false), !aberto]));
    S.sfx(venci ? 'win' : empate || nula ? 'score' : 'lose');
    const mostrar = () => { tela('fim', nula ? 'Partida cancelada' : empate ? 'Empate' : venci ? 'Você venceu!' : r + ' venceu', porque.trim(), ...extra); const b = miolo.querySelector('button'); if (b) b.focus(); };
    if (mesa && motivo === 'jogo') setTimeout(mostrar, 1600); else mostrar(); // deixa ver o último lance
  }

  /* ---------- A cada instante ---------- */
  let ultimoNum = 0;
  function mostra(){
    if (encerrada) return;
    const falta = comecou - agora();
    if (!comecou) tela(semRede ? 'rede' : 'espera', 'Esperando ' + e.rival, semRede ? 'Sem conexão com o servidor. Tentando de novo…' : 'A partida começa assim que vocês dois estiverem aqui.', botoes(['Sair', () => sair()]));
    else if (falta > 0){
      const n = Math.ceil(falta / 1000);
      if (n !== ultimoNum){ ultimoNum = n; S.sfx('tick'); }
      tela('c' + n, 'Você contra ' + e.rival, mesa ? (mesa.primeiro ? 'Você começa.' : e.rival + ' começa.') + ' Cada lance tem até 2 minutos.' : 'Vocês têm 8 minutos. Vale a melhor partida terminada, e dá para jogar mais de uma.', el('div', String(n), 'ev-num'));
    }
    else if (mesa && P && feitos < P.lances.length - 1) tela('volta', 'Voltando à partida…');
    else if (!mesa && P && (P['fim' + M] || fimMeu || agora() > e.fim)) tela('aguarda' + P['pontos' + O] + P['fim' + M] + (agora() > e.fim), agora() > e.fim ? 'Acabou o tempo' : 'Sua parte terminou', agora() > e.fim ? 'Conferindo os pontos…' : 'Você fez ' + fmt(e.placar) + ' e ' + e.rival + ' ainda está jogando, com ' + fmt(P['pontos' + O]) + '.', ...(P['fim' + M] && agora() < e.fim ? [botoes(['Esperar na cidade', () => voltar(false)])] : []));
    else tela('');
    if (!comecou || !P){ situacao.textContent = ''; return; }
    if (mesa) situacao.textContent = semRede ? 'Sem conexão. Tentando de novo…' : mesa.fim !== undefined ? 'Fim de partida' : (P.vez === eu ? (mesa.saida.length ? 'Enviando…' : 'Sua vez: ' + relogio(restaLance())) : 'Vez de ' + e.rival + ': ' + relogio(restaLance()));
    else situacao.textContent = fmt(e.placar) + ' a ' + fmt(P['pontos' + O]) + (P['fim' + O] ? ' (final)' : '') + ' · ' + relogio(e.fim - agora()) + (semRede ? ' · sem conexão' : '');
  }

  function sair(){
    if (mesa && mesa.fim !== undefined){ S.toast('Fechando o resultado da partida…'); return; }
    if (comecou && !confirm('Sair agora conta como derrota. Desistir da partida?')) return;
    desistindo = true; volta();
    if (!comecou) setTimeout(() => { if (!encerrada) voltar(false); }, 1500);
  }
  bDesisto.onclick = sair;
  bTerminei.onclick = () => { if (confirm(e.placar ? 'Encerrar a sua parte com ' + fmt(e.placar) + '?' : 'Você ainda não terminou nenhuma partida. Encerrar sem pontos?')){ fimMeu = true; mostra(); volta(); } };
  // "Voltar à cidade" no meio da partida também é desistir.
  window.addEventListener('click', ev => {
    const a = ev.target && ev.target.closest && ev.target.closest('a[href]');
    if (!a || encerrada || !/^\.\.\//.test(a.getAttribute('href'))) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); sair();
  }, true);
  if (mesa) mesa.mudou = volta;
  window.addEventListener('duotri:evento', volta);
  window.addEventListener('online', volta);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) volta(); });
  setInterval(mostra, 250);
  mostra(); volta();
})();
