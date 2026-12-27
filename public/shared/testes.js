/* Miolim — avaliação de jogos em teste. Carregado pelo salao.js só quando um testador aprovado abre um jogo
   em homologação (fase implantacao) ou um já lançado que ele pediu para avaliar e o admin aprovou. Mostra o selo "Versão de teste" com o
   botão "Avaliar" e o formulário: nota, voto (aprovar / precisa de ajustes / reprovar), temas e comentários.
   Grava por Salao.conta.testes (testes/{jogo}/avaliacoes/{uid}); quem protege é firebase/firestore.rules.
   Só avalia quem jogou: o botão libera depois de MINIMO de jogo ativo (aba visível e jogador mexendo), somado entre
   aberturas. Enviou a avaliação, o jogo trava para esse testador até o admin reativar o teste (campo liberado).
   Jogo já lançado nunca trava: enviada a avaliação, só some o botão, e ele segue jogando normalmente.
   Abrir o jogo com #avaliar abre o formulário direto, se já jogou o mínimo. Estilos em salao.css (.teste-*). */
(function(){
  'use strict';
  const S = window.Salao;
  if (!S || S.testesUI) return;

  const VOTOS = [
    ['aprovar', 'Aprovar', 'Pronto para lançar'],
    ['ajustes', 'Precisa de ajustes', 'Bom, mas falta corrigir'],
    ['reprovar', 'Reprovar', 'Não está pronto'],
  ];
  const VOTOS_NO_AR = { aprovar: 'Está bom como está', ajustes: 'Bom, mas falta corrigir', reprovar: 'Precisa ser refeito' };
  const TEMAS = ['Bugs', 'Controles', 'Dificuldade', 'Desempenho', 'Visual', 'Som', 'Celular/toque', 'Diversão'];
  const lancado = () => !!S.fase && S.fase() === 'lancado';
  const jogo = () => (document.body && document.body.dataset.game) || '';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  let barra = null, modal = null, visivel = false;

  /* ---------- Tempo jogado e trava (por testador e jogo, só neste aparelho) ----------
     { ms: jogado, rodada: "atualizado" da última avaliação ('' = nenhuma), feito: avaliou e não foi reativado }.
     O servidor é quem vale (conferir()); a cópia local trava na hora ao abrir e também offline. */
  const MINIMO = 2 * 60000, PARADO = 60000;
  let reg = null, regUid = '', ultimaAcao = -Infinity, relogio = 0, conferindo = false, trava = null;
  const uidMarca = () => { try { return (JSON.parse(localStorage.getItem('duotri-testador') || 'null') || {}).uid || ''; } catch(e){ return ''; } };
  const regChave = () => 'duotri-teste:' + regUid + ':' + jogo();
  function carregarReg(uid){
    if (reg && regUid === uid) return;
    regUid = uid;
    let r = null;
    try { r = JSON.parse(localStorage.getItem(regChave()) || 'null'); } catch(e){}
    reg = { ms: Number(r && r.ms) || 0, rodada: (r && r.rodada) || '', feito: !!(r && r.feito) };
  }
  function salvarReg(){ try { localStorage.setItem(regChave(), JSON.stringify(reg)); } catch(e){} }
  const falta = () => Math.max(0, MINIMO - (reg ? reg.ms : 0));
  const tempo = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  function agiu(e){
    const t = e.target;
    if (t && t.closest && t.closest('.teste-barra, .teste-modal, .top, #duotri-adulto, #duotri-testado')) return;
    ultimaAcao = Date.now();
  }
  ['pointerdown', 'pointermove', 'keydown'].forEach(t => window.addEventListener(t, agiu, { capture: true, passive: true }));
  function controleAtivo(){
    try { return Array.from(navigator.getGamepads ? navigator.getGamepads() : []).some(g => g && (g.buttons.some(b => b.pressed) || g.axes.some(a => Math.abs(a) > .4 && Math.abs(a) <= 1))); }
    catch(e){ return false; }
  }
  function tique(){
    if (!visivel || !reg || reg.feito || document.hidden || modal || document.getElementById('duotri-adulto') || !falta()) return;
    if (controleAtivo()) ultimaAcao = Date.now();
    if (Date.now() - ultimaAcao > PARADO) return;
    reg.ms += 1000;
    if (reg.ms % 5000 === 0 || !falta()) salvarReg();
    pintaBotao();
    if (!falta() && S.toast) S.toast('Você já pode avaliar este jogo. Continue jogando se quiser.');
  }
  function pintaBotao(){
    if (!barra) return;
    const b = barra.querySelector('button'), f = falta();
    b.textContent = f ? 'Avaliar em ' + tempo(f) : 'Avaliar';
    b.setAttribute('aria-disabled', String(!!f));
    b.title = f ? 'Jogue um pouco antes de avaliar' : '';
  }

  /** Confere no servidor se este testador já avaliou (trava) ou se o admin reativou o teste (libera). */
  async function conferir(){
    if (conferindo) return;
    conferindo = true;
    try {
      const c = await contaPronta(), st = c && c.state();
      // Sem conta de testador conectada: vale a trava do aparelho.
      if (!c || !c.testes || !st || !st.user || uidMarca() !== st.user.id) return;
      const a = await c.testes.avaliacao(jogo());
      carregarReg(st.user.id);
      const rodada = (a && a.atualizado) || '';
      if (reg.rodada !== rodada){ reg.rodada = rodada; reg.ms = 0; } // cada rodada de teste pede jogar de novo
      reg.feito = !!a && !a.liberado;
      salvarReg();
      if (visivel) aplicar();
    } catch(e){ /* offline: vale a cópia do aparelho */ }
    finally { conferindo = false; }
  }
  function travar(){
    if (barra) barra.remove();
    if (trava) return;
    fechar();
    trava = document.createElement('div');
    trava.id = 'duotri-testado';
    trava.className = 'indisponivel';
    trava.setAttribute('role', 'alertdialog');
    trava.setAttribute('aria-modal', 'true');
    trava.setAttribute('aria-labelledby', 'testado-tit');
    trava.innerHTML = '<div><strong id="testado-tit">Você já avaliou este jogo</strong><p>Obrigado por testar! O teste fica fechado para você até a equipe do Miolim reativar.</p>'
      + '<a class="btn primary" href="../perfil#testes">Ver meus testes</a><a class="btn" href="../">Ver todos os jogos</a></div>';
    document.body.appendChild(trava);
    trava.querySelector('a').focus();
  }
  function destravar(){ if (trava){ trava.remove(); trava = null; } }
  function aplicar(){
    if (reg && reg.feito && !lancado()){ travar(); return; }
    destravar();
    if (reg && reg.feito){ fechar(); barra.remove(); return; }
    barra.querySelector('.teste-selo').textContent = lancado() ? 'Pedido aprovado' : 'Versão de teste';
    if (!barra.isConnected) document.body.appendChild(barra);
    pintaBotao();
  }

  /** Espera o conta.js e o login ser restaurado (até ~8 s). */
  async function contaPronta(){
    for (let i = 0; i < 80; i++){
      const c = S.conta, st = c && c.state();
      if (c && st && st.status !== 'iniciando') return c;
      await new Promise(r => setTimeout(r, 100));
    }
    return S.conta || null;
  }

  function mostrar(){
    visivel = true;
    if (!document.body) return;
    if (!barra){
      barra = document.createElement('div');
      barra.className = 'teste-barra';
      barra.innerHTML = '<span class="teste-selo">Versão de teste</span><button type="button" class="teste-btn">Avaliar</button>';
      barra.querySelector('button').addEventListener('click', abrir);
    }
    carregarReg(uidMarca() || S.testadoAqui(jogo()));
    if (!relogio) relogio = setInterval(tique, 1000);
    aplicar();
    conferir();
    if (/(^#|[#&])avaliar\b/.test(location.hash)){
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch(e){}
      if (!reg.feito && !falta()) abrir();
    }
  }
  function esconder(){
    visivel = false;
    destravar();
    if (barra) barra.remove();
    fechar();
  }

  function fechar(){
    if (!modal) return;
    modal.remove(); modal = null;
    if (barra) barra.querySelector('button').focus();
  }

  async function abrir(){
    if (modal || !reg || reg.feito) return;
    if (falta()){
      S.toast && S.toast('Jogue mais ' + tempo(falta()) + ' para poder avaliar.');
      return;
    }
    modal = document.createElement('div');
    modal.id = 'duotri-avaliar';
    modal.className = 'teste-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'teste-tit');
    modal.innerHTML = '<div class="teste-box"><p class="teste-msg">Carregando…</p></div>';
    modal.addEventListener('click', e => { if (e.target === modal) fechar(); });
    modal.addEventListener('keydown', e => { if (e.key === 'Escape'){ e.preventDefault(); fechar(); } });
    document.body.appendChild(modal);
    const m = modal;

    const c = await contaPronta();
    if (m !== modal) return;
    const st = c && c.state();
    if (!c || !c.testes || !st || !st.user){
      caixa(m, '<h2 id="teste-tit">Avaliar este jogo</h2><p class="teste-msg">Entre com a sua conta de testador para enviar a avaliação.</p>'
        + '<div class="teste-acoes"><a class="btn primary" href="../perfil">Ir para o perfil</a><button type="button" class="btn ghost" data-fechar>Fechar</button></div>');
      return;
    }
    let atual = null;
    try { atual = await c.testes.avaliacao(jogo()); }
    catch(e){
      if (m !== modal) return;
      if (!navigator.onLine){
        caixa(m, '<h2 id="teste-tit">Avaliar este jogo</h2><p class="teste-msg">Sem internet. A avaliação precisa de conexão para ser enviada; tente de novo quando ela voltar.</p>'
          + '<div class="teste-acoes"><button type="button" class="btn ghost" data-fechar>Fechar</button></div>');
        return;
      }
    }
    if (m !== modal) return;
    if (atual && !atual.liberado){ reg.feito = true; salvarReg(); aplicar(); return; }
    formulario(m, c, atual);
  }

  function caixa(m, html){
    const box = m.querySelector('.teste-box');
    box.innerHTML = html;
    box.querySelectorAll('[data-fechar]').forEach(b => b.addEventListener('click', fechar));
    const f = box.querySelector('button, a, textarea');
    if (f) f.focus();
  }

  function formulario(m, c, atual){
    const nome = (document.querySelector('header[data-header]') || {}).dataset || {};
    const titulo = [nome.title, nome.em].filter(Boolean).join(' ') || document.title;
    const a = atual || {};
    let nota = Number(a.nota) || 0, voto = a.voto || '';
    const noAr = lancado();
    const temas = new Set(Array.isArray(a.temas) ? a.temas : []);
    caixa(m,
      '<form class="teste-form" novalidate>'
      + '<p class="teste-rotulo">' + (noAr ? 'Jogo lançado' : 'Versão de teste') + '</p>'
      + '<h2 id="teste-tit">Avaliar ' + esc(titulo) + '</h2>'
      + (noAr ? '<p class="teste-msg">A equipe aprovou o seu pedido. ' + (atual ? 'Atualize a sua avaliação anterior; ela' : 'Sua avaliação') + ' vai só para a equipe do Miolim.</p>'
        : atual ? '<p class="teste-msg">A equipe reativou este teste. Atualize a sua avaliação anterior; depois de enviar, o teste fecha de novo.</p>' : '<p class="teste-msg">Sua avaliação vai só para a equipe do Miolim. Depois de enviar, o teste deste jogo fecha para você.</p>')
      + '<fieldset><legend>Nota</legend><div class="teste-estrelas" role="radiogroup" aria-label="Nota de 1 a 5">'
      + [1, 2, 3, 4, 5].map(n => '<button type="button" role="radio" data-nota="' + n + '" aria-label="' + n + (n === 1 ? ' estrela' : ' estrelas') + '">★</button>').join('')
      + '</div></fieldset>'
      + '<fieldset><legend>' + (noAr ? 'O que você acha do jogo como está?' : 'O jogo está pronto?') + '</legend><div class="teste-votos" role="radiogroup">'
      + VOTOS.map(([v, t, d]) => '<button type="button" role="radio" data-voto="' + v + '"><b>' + t + '</b><small>' + (noAr ? VOTOS_NO_AR[v] : d) + '</small></button>').join('')
      + '</div></fieldset>'
      + '<fieldset><legend>Sobre o quê? <small>(opcional)</small></legend><div class="teste-temas">'
      + TEMAS.map(t => '<button type="button" data-tema="' + esc(t) + '" aria-pressed="false">' + esc(t) + '</button>').join('')
      + '</div></fieldset>'
      + '<label>O que funcionou bem<textarea name="funcionou" maxlength="1500" rows="3" placeholder="O que você mais gostou?"></textarea></label>'
      + '<label>O que deu problema<textarea name="problemas" maxlength="1500" rows="3" placeholder="Bugs, travamentos, partes confusas… conte o que fez antes de acontecer."></textarea></label>'
      + '<p class="teste-erro" role="alert" hidden></p>'
      + '<div class="teste-acoes"><button type="submit" class="btn primary">Enviar avaliação</button><button type="button" class="btn ghost" data-fechar>Cancelar</button></div>'
      + '</form>');
    const f = m.querySelector('form');
    f.funcionou.value = a.funcionou || '';
    f.problemas.value = a.problemas || '';
    const pinta = () => {
      f.querySelectorAll('[data-nota]').forEach(b => { const on = Number(b.dataset.nota) <= nota; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(Number(b.dataset.nota) === nota)); });
      f.querySelectorAll('[data-voto]').forEach(b => { const on = b.dataset.voto === voto; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
      f.querySelectorAll('[data-tema]').forEach(b => b.setAttribute('aria-pressed', String(temas.has(b.dataset.tema))));
    };
    f.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('button');
      if (!b || !f.contains(b)) return;
      if (b.dataset.nota){ nota = Number(b.dataset.nota); S.sfx && S.sfx('tick'); }
      else if (b.dataset.voto){ voto = b.dataset.voto; S.sfx && S.sfx('tick'); }
      else if (b.dataset.tema){ const t = b.dataset.tema; temas.has(t) ? temas.delete(t) : temas.add(t); }
      else return;
      pinta();
    });
    pinta();
    const erro = f.querySelector('.teste-erro');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      erro.hidden = true;
      const enviar = f.querySelector('[type=submit]');
      enviar.disabled = true; enviar.textContent = 'Enviando…';
      try {
        await c.testes.enviar(jogo(), { nota, voto, temas: [...temas], funcionou: f.funcionou.value, problemas: f.problemas.value });
        S.sfx && S.sfx('win');
        reg.feito = true; reg.ms = 0; salvarReg();
        aplicar();
        S.toast && S.toast('Avaliação enviada. Obrigado por testar!');
        if (noAr) return; // jogo lançado: continua jogando
        // Sai do jogo, que continuaria rodando atrás do aviso.
        setTimeout(() => { location.href = '../perfil#testes'; }, 1600);
      } catch(err){
        if (err && err.code === 'ja-avaliado'){ reg.feito = true; salvarReg(); aplicar(); return; }
        erro.textContent = (err && err.message) || 'Não foi possível enviar.';
        erro.hidden = false;
        enviar.disabled = false; enviar.textContent = 'Enviar avaliação';
        S.sfx && S.sfx('error');
      }
    });
  }

  S.testesUI = { mostrar, esconder, abrir, visivel: () => visivel };
})();
