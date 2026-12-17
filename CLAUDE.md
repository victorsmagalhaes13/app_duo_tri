# Duotri

Plataforma de jogos no navegador. O dashboard é **Next.js (App Router) + React + TypeScript**, exportado como site estático (`output: 'export'` → `out/`). Os jogos são páginas HTML independentes servidas de `public/`.

- `npm run dev` — desenvolvimento (http://localhost:3000)
- `npm run build` — gera `out/` (dashboard + jogos), pronto para qualquer host estático
- `npm start` — serve `out/` localmente

Estrutura:
- `app/` — layout, página inicial e `globals.css` (tema do dashboard)
- `components/` — `Dashboard` (busca, abas de categoria, seções), `GameCard`, `GameArt`, `Logo`, `Icons`
- `lib/games.ts` — catálogo (`CATEGORIES`, `GAMES`), busca sem acento e recordes
- `lib/art.js` — arte SVG de cada card
- `public/shared/` — `salao.css` / `salao.js` compartilhados pelos jogos
- `public/shared/efeitos.js` — opcional, depois de `salao.js`: `Salao.fx` (vibração, controle de videogame, partículas, tremor, pausa de impacto, música)
- `public/shared/cartas.js` — opcional, depois de `efeitos.js`: `Salao.cartas` (voo, virada, fichas e seletor de nível dos jogos de cartas)
- `public/shared/inverno.js` + `inverno.css` — opcional, depois de `salao.js`/`three.min.js` (e o CSS depois de `salao.css`): `Salao.inverno` para os esportes de inverno (curling, hóquei, esqui, patinação, snowboard): 20 países com bandeira e cores, seletor de país/botões segmentados/tabela de resultado, botões de toque, e cenário three.js (céu, montanhas, pinheiros, neve, atleta articulado). O CSS traz palco imersivo, HUD, toque e painel
- `public/shared/teclas.js` — depois de `salao.js`: `Salao.teclas` (teclas configuráveis; botão "Teclas" no cabeçalho, editor, salvo em `<id>:teclas`). O jogo segue escutando as teclas originais; o módulo traduz as escolhidas pelo jogador para elas
- `public/shared/palavras.js` + `palavras.css` — depois de `salao.js`/`salao.css`, nos jogos de palavras e quiz (forca, palavra-cruzada, roda-do-saber, quem-sou-eu): `Salao.idioma` (pt/en/es, uma escolha só para todos, em `palavras:idioma`; `.seletor(el)`, `.on(fn)`) e `Salao.nivel({ id, xp, tabela, unidade })` (10 níveis pelo xp; `.faixa(pools)`/`.ordenar(itens, faixaDe)` sorteiam conteúdo fácil/médio/difícil conforme o nível, `.painel(el)` desenha o card com setas para treinar em nível menor, `.checar()` depois de ganhar xp). O CSS traz o palco colorido (`.stage.pv-vivo` + `<div class="pv-confete">`, cores por `--pv-a/b/c` no `body`), `.pv-painel`, `.pv-chip-a/b/c` e o selo `.pv-faixa f1|f2|f3`. O conteúdo de cada um desses jogos fica em `public/<id>/dados.js`, por idioma e faixa
- `public/<id>/` — cada jogo
- `app/perfil/` + `components/Perfil.tsx` — painel do perfil (só logado): dados da conta, apelido do ranking, resumo, jogos jogados com a posição no ranking de cada um e o ranking por jogo
- `components/Conta.tsx` — botão "Entrar" do dashboard (Google, link no e-mail ou jogar sem conta com apelido); logado, vira atalho para o perfil
- `app/painel_admin/` + `components/PainelAdmin.tsx` — painel admin (sem link no site, só pela rota): ativa/desativa jogos, marca jogos como "Novo" e escolhe até 6 destaques (faixa "Em destaque" no topo do dashboard). Cada jogo é registrado no banco (`lancamentos: { id: { data, novo } }`, criado com o `added` ao abrir o painel); marcado e criado há até 7 dias = novo, entra na frente dos destaques, do mais recente ao mais antigo; passou de 6, sai o de data mais antiga (`montarDestaques` em `lib/plataforma.ts`). Dados no Firestore (`plataforma/config`; login é uma conta Google ou um usuário e-mail/senha do Firebase listado em `admins/{uid}`, conferido pelas regras); `salao.js` lê ao abrir qualquer página, guarda em `localStorage` `duotri-plataforma` e cobre jogo desativado com "Jogo indisponível". No Next, use `usePlataforma()` de `lib/plataforma.ts` e filtre `GAMES` pelos ativos

## Anúncios

- Google AdSense (H5 Games Ads). IDs em `public/shared/config.js` (`anuncios: { adsense: 'ca-pub-…', banner: '<id do bloco>', teste }`; sem `adsense` = nunca há anúncio). Ligar/desligar, faixas, intervalos e frequência ficam no painel admin (`plataforma/config` → `anuncios: { ativo, banners, intervalos, frequencia }`).
- `public/shared/anuncios.js` (carregado pelo `salao.js`; nunca no app nativo nem no painel admin): só baixa o script do Google com anúncios ligados. `Salao.anuncios.intervalo(nome)` (Promise; chame no fim de partida/"jogar de novo" e siga depois que resolver) e `Salao.anuncios.recompensa(nome)` (Promise<boolean>). Sair de um jogo por `href="../"` já conta como oportunidade de intervalo. Durante o anúncio o áudio do `Salao` é suspenso e sai o evento `duotri:anuncio` (`'inicio'`/`'fim'`).
- Faixas só no dashboard (`components/Anuncio.tsx`), nunca sobre a área de jogo. Em localhost os anúncios são sempre de teste.

## Contas e sincronização (offline-first)

- Os jogos só usam `Salao.store` (localStorage). `public/shared/conta.js` (carregado pelo `salao.js`) espelha as chaves no Firestore (`usuarios/{uid}/kv`) quando há conta e internet; sem internet, acumula e envia depois. Login pelo Firebase Auth (link no e-mail ou Google; Google só fora do app nativo, `Salao.conta.google`). Sem login, o jogador é convidado: só um apelido no navegador (`duotri-apelido`, `Salao.conta.definirConvidado`), progresso só no aparelho e **fora do ranking**. Placares públicos em `placares/{chave}/jogadores/{uid}`, só de contas (regra barra `sign_in_provider == anonymous`); sessões anônimas antigas têm os placares apagados e são desconectadas ao abrir.
- Nuvem = **Firebase**. Configuração em `public/shared/config.js` (`firebase: { apiKey, authDomain, projectId, appId }`). Vazio = modo só-local, sem botão de conta.
- `public/shared/nuvem.js` (carregado pelo `salao.js` depois do `config.js`): `Salao.nuvem`, acesso ao Firestore pela API REST (`ler`, `escrita`, `gravar`, `consultar`, `contar`, `id`). Use-o em vez do SDK do Firestore.
- Contador geral de visitas: `salao.js` incrementa `visitas/geral` uma vez por sessão do navegador, em qualquer página; resultado em `Salao.visitas` + evento `duotri:visitas`, exibido no topo do dashboard. Independe de `contas`; `visitas: false` desliga.
- Regras de segurança: [firebase/firestore.rules](firebase/firestore.rules) (toda coleção nova precisa de regra). Passo a passo em [firebase/README.md](firebase/README.md).
- `public/shared/vendor/` (`firebase-app-compat.js`, `firebase-auth-compat.js`, `three.min.js`) é copiado de `node_modules` no `postinstall` (não versionado).
- `public/sw.js` + `manifest.webmanifest`: PWA, funciona offline no navegador.
- App nativo: Capacitor (`capacitor.config.ts`, pasta `android/`). `npm run app:android` gera o build e abre o Android Studio.
- Mesclagem quando o mesmo dado muda em dois aparelhos é decidida pelo **sufixo da chave**: `:vitorias|derrotas|partidas|titulos|gols|aparos|aberturas|acertos` somam (`<id>:aberturas` é gravado pelo `salao.js` a cada abertura do jogo e define o "Mais jogado" do dashboard); `:recorde|torre` maior vence; `:melhor` menor vence; o resto, o mais recente vence. `som` e `hub:filtro` nunca sobem.
- **Save de jogo longo** (mundo aberto, carreira, qualquer save lido só ao abrir a página): registre `Salao.progresso(K + 'jogo', { jogando: () => iniciado, pausar: () => pausa(), salvar: () => salva() })` logo depois de declarar `iniciado`. Quando a nuvem traz outro save com a página aberta, ele recarrega a página (no menu) ou pausa e pergunta qual fica (jogando ou em conflito), e trava as gravações dessa chave até a escolha. Com a chave registrada, o `conta.js` não mescla sozinho quando os dois lados mudaram.

## Regra: todo jogo novo

Sempre que criar um jogo:

1. **Pasta própria** em `public/<id-do-jogo>/` (kebab-case, ex.: `public/vinte-e-um/`), com todos os arquivos do jogo dentro dela (página principal `<id>/<id>.html` e quaisquer assets/scripts extras).
2. **Usar o que é compartilhado** em `public/shared/`:
   - `<link rel="stylesheet" href="../shared/salao.css">` e `<script src="../shared/salao.js"></script>`
   - `<body data-game="<id>">` (registra "Último jogado")
   - `<header data-header data-title="..." data-em="..." data-sub="...">` (cabeçalho padrão: barra com a marca Duotri, botão de som e "Todos os jogos"; o `<svg class="logo">` dentro do header vira o ícone do jogo)
   - **Tamanho de tela padrão**: nunca usar `100vh - Npx` nem tetos fixos para a área de jogo; usar as variáveis de `salao.css`: `--palco-h` (altura confortável abaixo do cabeçalho; desconte só o que fica junto na coluna, ex.: `calc(var(--palco-h) - 20px)` para o padding da `.stage`), `--tab-max` (lado máx. de tabuleiro quadrado) e `--palco-max`. Proporção fixa: `width:min(100%, calc((var(--palco-h) - 20px) * 16 / 9)); aspect-ratio:16/9`. Largura da página é `--app-max` (não sobrescrever `.app{max-width}`)
   - **Responsivo em qualquer aparelho**: piso de altura nunca fixo; use `min-height:min(380px, var(--palco-h))` / `max(min(440px, var(--palco-h)), ...)` para o palco caber em celular deitado (em conteúdo dentro do padding da `.stage`, o piso também desconta o padding: `min(440px, calc(var(--palco-h) - 20px))`). Tabuleiros/grades que crescem pela largura também precisam de teto pela altura (ex.: `max-width:min(600px, calc((var(--palco-h) - <hud>) * <largura/altura>))`), senão ficam maiores que a tela no celular deitado. Controles de toque nunca em largura fixa somada maior que ~260px: encolha em `@media (max-width:420px)` (em telas baixas `--palco-min` cai para 200px e o cabeçalho vira uma barra só). Teste em 320×568, 390×844, 844×390 (deitado), 768×1024 e desktop, sem rolagem lateral. Overlays `.overlay` já rolam e compactam a `.result` sozinhos (container query); modais próprios em `position:fixed` precisam de `overflow:auto` e filhos com `margin:auto`. Regras de `.layout` próprias do jogo devem repetir a de paisagem baixa de `salao.css`
   - **Tela cheia** vem pronta (botão no cabeçalho, `Salao.telaCheia.alternar()/.ativa()/.on(fn)`); o canvas só precisa se redimensionar no `resize`/`ResizeObserver`. Outros botões de tela cheia: atributo `data-tela-cheia-btn`. Palco que deve cobrir a tela toda (jogos imersivos com HUD dentro dele): `<div class="stage" data-imersivo>` com o conteúdo em `.view`. Orientação no celular: `<body data-orientacao="paisagem|retrato">`
   - Cores de interface sempre pelas variáveis de `salao.css` (`--bg`, `--surface`, `--surface-2`, `--line`, `--ink`, `--muted`, `--brand`, `--brand-hi`, `--on-brand`), nunca hex fixo; molduras de canvas (`.stage`) usam `--surface-2`/`--surface` com borda `--line`
   - Links de volta para a plataforma usam `href="../"` (nunca `../index.html`)
   - **Teclas configuráveis** (todo jogo jogado com teclado): `<script src="../shared/teclas.js"></script>` logo depois de `salao.js` e `Salao.teclas.definir({ acoes: [['id','Nome','KeyX','Space'], ...] })` com as teclas padrão de cada ação (até 3; `e.code`). Jogos de 2 jogadores no mesmo teclado usam `perfis` + `ativos()` (ver guerreiros-do-ki). Esc nunca é configurável. Para ajuda que acompanha a troca, use `<span data-k="acao">` (ou `data-k1` só a 1ª tecla); `.kbd` com a tecla padrão também são atualizados
   - Sons via `Salao.sfx(...)`, recordes via `Salao.store` com chaves `<id>:...` (ex.: `<id>:vitorias`, `<id>:recorde`); use os sufixos padrão (ver "Contas e sincronização") para a nuvem mesclar certo, e nunca grave direto no `localStorage`
3. **Adicionar ao Duotri**:
   - Nova entrada no array `GAMES` em [lib/games.ts](lib/games.ts) (`id`, `name`, `cat` = `tabuleiro` | `cartas` | `palavras` | `quebra-cabeca` | `arcade` | `corrida` | `luta` | `tiro` | `esporte` | `simulacao` | `mundo-aberto` | `sobrevivencia` | `moda` (gênero principal; categoria nova = entrada em `CATEGORIES` + ícone em `CATEGORY_ICONS` de `components/Icons.tsx`), `tag`, `href`, `accent`, `bg`, `desc`, `players`, `added` = data de criação, obrigatória: agora `AAAA-MM-DDTHH:mm` (ou só `AAAA-MM-DD`) — por 7 dias (`NOVIDADE_DIAS`) o jogo é "Novidade": selo "Novo", spotlight "Novidade" e lugar no começo de "Em destaque", antes dos escolhidos no painel admin, o mais recente sempre em 1º — e `rec` se houver recorde)
   - Nova arte SVG em `ART` em [lib/art.js](lib/art.js) (viewBox `0 0 320 200`); se o `id` tiver hífen, usar `art:` com uma chave sem hífen
   - Contagens de jogos/categorias no dashboard são calculadas automaticamente
