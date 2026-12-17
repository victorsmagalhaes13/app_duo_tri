/* Duotri — jogos de palavras e quiz: idioma do conteúdo e níveis de dificuldade.
   Carregue depois de salao.js (e o palavras.css depois de salao.css).

   Salao.idioma — idioma das palavras/perguntas, o mesmo para todos os jogos de palavras.
     .atual()            'pt' | 'en' | 'es'
     .definir(l)         troca e avisa quem escuta
     .on(fn)             fn(l) a cada troca
     .seletor(el)        desenha os botões (bandeira + nome) dentro de el
     .de(obj)            obj[atual] (ou obj.pt)
     .LINGUAS            [{ id, nome, curto }]

   Salao.nivel({ id, xp, tabela, unidade }) — 10 níveis que sobem com o progresso.
     xp()       número que só cresce (ex.: vitórias, acertos; use sufixo somado na nuvem)
     tabela     xp mínimo de cada nível (10 números, o 1º é 0)
     unidade    [singular, plural] do xp, para o painel ("vitória", "vitórias")
   Devolve:
     .nivel()   nível em jogo: o escolhido pelo jogador ou o maior liberado (automático)
     .maximo()  maior nível liberado
     .pesos(n)  [fácil, médio, difícil] do nível n
     .faixa(pools)   sorteia 1|2|3 pelos pesos, só entre faixas com itens ({1:[],2:[],3:[]})
     .ordenar(itens, faixaDe)   embaralha dando preferência às faixas do nível (some com peso 0)
     .painel(el)     desenha o card de nível (barra, nome, setas para treinar em nível menor)
     .checar()       chame depois de ganhar xp: anuncia quando sobe de nível; true se subiu
     .on(fn)         fn(nivel) quando o nível em jogo muda */
(function(){
  'use strict';
  const S = window.Salao;
  if (!S) return;
  const CHAVE = 'palavras:idioma';

  const LINGUAS = [
    { id: 'pt', nome: 'Português', curto: 'PT' },
    { id: 'en', nome: 'English', curto: 'EN' },
    { id: 'es', nome: 'Español', curto: 'ES' },
  ];
  const BANDEIRA = {
    pt: '<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" rx="2" fill="#1fa055"/><path d="M10 2L18 7L10 12L2 7Z" fill="#ffd400"/><circle cx="10" cy="7" r="2.9" fill="#1f3f9a"/></svg>',
    en: '<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" rx="2" fill="#fff"/><g fill="#c8253a"><rect y="0" width="20" height="2"/><rect y="4" width="20" height="2"/><rect y="8" width="20" height="2"/><rect y="12" width="20" height="2"/></g><rect width="9" height="8" fill="#26357a"/></svg>',
    es: '<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" rx="2" fill="#c8102e"/><rect y="3.5" width="20" height="7" fill="#ffc400"/></svg>',
  };
  const ok = l => LINGUAS.some(x => x.id === l);
  const nav = (navigator.language || 'pt').slice(0, 2).toLowerCase();
  let atual = S.store.get(CHAVE, null);
  if (!ok(atual)) atual = 'pt';
  const ouvintes = [];
  const seletores = [];

  function desenharSeletor(el){
    el.classList.add('seg', 'pv-idioma');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Idioma das palavras');
    el.innerHTML = LINGUAS.map(x => `<button type="button" data-lingua="${x.id}" aria-pressed="${x.id === atual}" title="${x.nome}">${BANDEIRA[x.id]}<span>${x.nome}</span></button>`).join('');
  }

  S.idioma = {
    LINGUAS,
    sugerido: ok(nav) ? nav : 'pt',
    atual: () => atual,
    de: obj => (obj && (obj[atual] || obj.pt)),
    bandeira: l => BANDEIRA[l || atual],
    definir(l){
      if (!ok(l) || l === atual) return;
      atual = l; S.store.set(CHAVE, l);
      document.documentElement.setAttribute('data-lingua', l);
      seletores.forEach(desenharSeletor);
      ouvintes.forEach(fn => { try { fn(l); } catch(e){ console.error(e); } });
    },
    on(fn){ ouvintes.push(fn); },
    seletor(el){
      if (!el) return;
      seletores.push(el);
      desenharSeletor(el);
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-lingua]'); if (!b) return;
        if (b.dataset.lingua !== atual){ S.sfx && S.sfx('tick'); S.idioma.definir(b.dataset.lingua); }
      });
    },
  };
  document.documentElement.setAttribute('data-lingua', atual);

  /* ---------- Níveis ---------- */
  const NOMES = ['Iniciante', 'Aprendiz', 'Curioso', 'Esperto', 'Sabido', 'Craque', 'Expert', 'Mestre', 'Sábio', 'Lenda'];
  const PESOS = [
    [1, 0, 0], [.85, .15, 0], [.65, .35, 0], [.45, .5, .05], [.3, .55, .15],
    [.2, .5, .3], [.12, .43, .45], [.08, .32, .6], [.05, .25, .7], [.03, .17, .8],
  ];
  const CORES = ['#5ad2e6', '#5fd38a', '#9be15d', '#ffd166', '#ffa94d', '#ff7a8a', '#ff6bcb', '#b07cff', '#7c8cff', '#f5d18f'];

  S.nivel = function(o){
    const id = o.id, tabela = o.tabela, MAX = tabela.length;
    const un = o.unidade || ['ponto', 'pontos'];
    const kEsc = id + ':nivel';
    const ouv = [];
    let ultimoMax = null;
    const xp = () => Math.max(0, +o.xp() || 0);
    const maximo = () => { const x = xp(); let n = 1; for (let i = 0; i < MAX; i++) if (x >= tabela[i]) n = i + 1; return n; };
    const escolhido = () => { const e = +S.store.get(kEsc, 0) || 0; return e >= 1 && e <= maximo() ? e : 0; };
    const nivel = () => escolhido() || maximo();
    const pesos = n => PESOS[Math.max(1, Math.min(MAX, n || nivel())) - 1];
    const paineis = [];

    function faixa(pools, n){
      const p = pesos(n);
      const tem = t => !pools || (pools[t] && pools[t].length);
      let soma = 0; const w = [1, 2, 3].map(t => { const v = tem(t) ? p[t - 1] : 0; soma += v; return v; });
      if (!soma){ const t = [1, 2, 3].find(tem); return t || 1; }
      let r = Math.random() * soma;
      for (let i = 0; i < 3; i++){ r -= w[i]; if (r <= 0 && w[i] > 0) return i + 1; }
      return [3, 2, 1].find(t => w[t - 1] > 0);
    }
    function ordenar(itens, faixaDe, n){
      const p = pesos(n);
      // o peso vale para a faixa inteira: dividido pelo tamanho dela, para uma faixa grande não dominar
      const qtd = [0, 0, 0]; itens.forEach(x => qtd[(faixaDe(x) || 1) - 1]++);
      return itens.map(x => { const f = (faixaDe(x) || 1) - 1, w = p[f] / qtd[f]; return [w > 0 ? -Math.log(1 - Math.random()) / w : Infinity, x]; })
        .filter(([k]) => k !== Infinity).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
    }

    function desenhar(el){
      const mx = maximo(), n = nivel(), esc = escolhido(), x = xp();
      const de = tabela[mx - 1], ate = mx < MAX ? tabela[mx] : null;
      const pct = ate == null ? 100 : Math.round((x - de) / (ate - de) * 100);
      const falta = ate == null ? 0 : ate - x;
      const p = pesos(n);
      el.innerHTML = `<div class="pv-nivel" style="--nv:${CORES[n - 1]}">
        <div class="pv-nv-top">
          <span class="pv-nv-num">${n}</span>
          <div class="pv-nv-nome"><b>${NOMES[n - 1]}</b><small>${esc ? `Treino · seu nível é ${mx}` : `Nível ${n} de ${MAX}`}</small></div>
          <div class="pv-nv-setas">
            <button type="button" data-nv="-1" aria-label="Nível mais fácil" ${n <= 1 ? 'disabled' : ''}>‹</button>
            <button type="button" data-nv="1" aria-label="Nível mais difícil" ${n >= mx ? 'disabled' : ''}>›</button>
          </div>
        </div>
        <div class="pv-nv-barra" title="${x} ${x === 1 ? un[0] : un[1]}"><i style="width:${pct}%"></i></div>
        <p class="pv-nv-info">${ate == null ? 'Nível máximo alcançado!' : `Faltam <b>${falta}</b> ${falta === 1 ? un[0] : un[1]} para o nível ${mx + 1}`}</p>
        <div class="pv-nv-mix" aria-label="Mistura de dificuldade">
          <span style="flex:${p[0]}" class="f1" title="Fácil ${Math.round(p[0] * 100)}%"></span><span style="flex:${p[1]}" class="f2" title="Médio ${Math.round(p[1] * 100)}%"></span><span style="flex:${p[2]}" class="f3" title="Difícil ${Math.round(p[2] * 100)}%"></span>
        </div>
        <p class="pv-nv-leg"><span class="f1">Fácil ${Math.round(p[0] * 100)}%</span><span class="f2">Médio ${Math.round(p[1] * 100)}%</span><span class="f3">Difícil ${Math.round(p[2] * 100)}%</span></p>
      </div>`;
    }
    const redesenhar = () => paineis.forEach(desenhar);

    const api = {
      nivel, maximo, pesos, faixa, ordenar, NOMES,
      nome: n => NOMES[(n || nivel()) - 1],
      cor: n => CORES[(n || nivel()) - 1],
      on(fn){ ouv.push(fn); },
      painel(el){
        if (!el) return;
        paineis.push(el); desenhar(el);
        el.addEventListener('click', e => {
          const b = e.target.closest('[data-nv]'); if (!b || b.disabled) return;
          const alvo = Math.max(1, Math.min(maximo(), nivel() + +b.dataset.nv));
          S.store.set(kEsc, alvo >= maximo() ? 0 : alvo);
          S.sfx && S.sfx('tick');
          redesenhar();
          ouv.forEach(fn => fn(nivel()));
        });
      },
      atualizar: redesenhar,
      checar(){
        const mx = maximo();
        const subiu = ultimoMax != null && mx > ultimoMax;
        ultimoMax = mx;
        redesenhar();
        if (subiu){
          setTimeout(() => {
            S.sfx && S.sfx('power');
            S.toast && S.toast(`Subiu para o nível ${mx}: ${NOMES[mx - 1]}! O desafio ficou mais difícil.`, 3200);
          }, 1200);
          if (!escolhido()) ouv.forEach(fn => fn(nivel()));
        }
        return subiu;
      },
    };
    ultimoMax = maximo();
    return api;
  };
})();
