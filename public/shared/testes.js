/* Miolim — avaliação de jogos em teste. Carregado pelo salao.js só quando um testador aprovado abre um jogo
   em homologação (fase implantacao). Mostra o selo "Versão de teste" com o
   botão "Avaliar" e o formulário: nota, voto (aprovar / precisa de ajustes / reprovar), temas e comentários.
   Grava por Salao.conta.testes (testes/{jogo}/avaliacoes/{uid}); quem protege é firebase/firestore.rules.
   Abrir o jogo com #avaliar abre o formulário direto (link "Avaliar" do perfil). Estilos em salao.css (.teste-*). */
(function(){
  'use strict';
  const S = window.Salao;
  if (!S || S.testesUI) return;

  const VOTOS = [
    ['aprovar', 'Aprovar', 'Pronto para lançar'],
    ['ajustes', 'Precisa de ajustes', 'Bom, mas falta corrigir'],
    ['reprovar', 'Reprovar', 'Não está pronto'],
  ];
  const TEMAS = ['Bugs', 'Controles', 'Dificuldade', 'Desempenho', 'Visual', 'Som', 'Celular/toque', 'Diversão'];
  const jogo = () => (document.body && document.body.dataset.game) || '';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  let barra = null, modal = null, visivel = false;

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
    if (!barra.isConnected) document.body.appendChild(barra);
    if (/(^#|[#&])avaliar\b/.test(location.hash)){
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch(e){}
      abrir();
    }
  }
  function esconder(){
    visivel = false;
    if (barra) barra.remove();
    fechar();
  }

  function fechar(){
    if (!modal) return;
    modal.remove(); modal = null;
    if (barra) barra.querySelector('button').focus();
  }

  async function abrir(){
    if (modal) return;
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
    const temas = new Set(Array.isArray(a.temas) ? a.temas : []);
    caixa(m,
      '<form class="teste-form" novalidate>'
      + '<p class="teste-rotulo">Versão de teste</p>'
      + '<h2 id="teste-tit">Avaliar ' + esc(titulo) + '</h2>'
      + (atual ? '<p class="teste-msg">Você já avaliou este jogo. Pode mudar o que quiser e enviar de novo.</p>' : '<p class="teste-msg">Sua avaliação vai só para a equipe do Miolim.</p>')
      + '<fieldset><legend>Nota</legend><div class="teste-estrelas" role="radiogroup" aria-label="Nota de 1 a 5">'
      + [1, 2, 3, 4, 5].map(n => '<button type="button" role="radio" data-nota="' + n + '" aria-label="' + n + (n === 1 ? ' estrela' : ' estrelas') + '">★</button>').join('')
      + '</div></fieldset>'
      + '<fieldset><legend>O jogo está pronto?</legend><div class="teste-votos" role="radiogroup">'
      + VOTOS.map(([v, t, d]) => '<button type="button" role="radio" data-voto="' + v + '"><b>' + t + '</b><small>' + d + '</small></button>').join('')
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
        fechar();
        S.toast && S.toast('Avaliação enviada. Obrigado por testar!');
      } catch(err){
        erro.textContent = (err && err.message) || 'Não foi possível enviar.';
        erro.hidden = false;
        enviar.disabled = false; enviar.textContent = 'Enviar avaliação';
        S.sfx && S.sfx('error');
      }
    });
  }

  S.testesUI = { mostrar, esconder, abrir, visivel: () => visivel };
})();
