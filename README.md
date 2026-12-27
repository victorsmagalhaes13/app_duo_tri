# Miolim

Plataforma de jogos que roda no navegador, funciona offline e também vira app Android.

O projeto tem duas partes:

| Parte | O que é | Onde fica |
|---|---|---|
| **Dashboard** | O site: lista de jogos, busca, perfil e painel admin. Feito em Next.js, React e TypeScript. | `app/`, `components/`, `lib/` |
| **Jogos** | Páginas HTML comuns, uma pasta por jogo. Não usam React. | `public/<id-do-jogo>/` |

Não há servidor próprio: o build gera arquivos estáticos. Login, ranking e estatísticas usam o Firebase.

**Neste guia:** [Rodar](#rodar-o-projeto) · [Pastas](#onde-fica-cada-coisa) · [Como funciona](#como-funciona) · [Criar um jogo](#criar-um-jogo) · [Lançar um jogo](#lançar-um-jogo) · [Publicar](#publicar) · [Problemas comuns](#problemas-comuns)

## Rodar o projeto

Você precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm run dev
```

Abra http://localhost:3000. No Windows, dois cliques em `jogar.bat` fazem o mesmo, na porta 3002.

> **Atenção:** `public/shared/config.js` aponta para o Firebase de produção. Mesmo em `localhost`, visitas, partidas abertas e mudanças no painel admin são reais. Para testar isolado, deixe `apiKey` e `projectId` vazios nesse arquivo e não envie essa mudança no commit.

| Comando | O que faz |
|---|---|
| `npm run dev` | Abre o projeto para desenvolvimento |
| `npm run build` | Gera o site pronto na pasta `out/` |
| `npm start` | Mostra localmente o que está em `out/` (rode o build antes) |
| `npm run app:sync` | Faz o build e atualiza o app nativo |
| `npm run app:android` | Faz o mesmo para o Android e abre o Android Studio |

## Onde fica cada coisa

```
app/               páginas: início, /perfil e /painel_admin
components/        peças da tela (Dashboard, GameCard, Perfil, PainelAdmin...)
lib/
  games.ts         catálogo: todos os jogos e categorias
  art.js           desenho (SVG) do card de cada jogo
  plataforma.ts    fases de lançamento, destaques e funções do painel admin
public/
  <id-do-jogo>/    um jogo por pasta
  shared/          código usado por todos os jogos
  sw.js            faz o site funcionar offline
firebase/          regras de segurança do banco e guia de configuração
android/           projeto do app Android
```

`out/`, `.next/`, `.next-dev/` e `public/shared/vendor/` são gerados automaticamente. Não edite.

**Quero mudar...**

| ...isto | Mexa aqui |
|---|---|
| Nome, descrição ou categoria de um jogo | `lib/games.ts` |
| Imagem do card | `lib/art.js` |
| Regras de um jogo | `public/<id-do-jogo>/` |
| Visual do dashboard | `app/globals.css` |
| Visual comum aos jogos | `public/shared/salao.css` |
| Quem pode ler ou gravar no banco | `firebase/firestore.rules` |
| Destaques, selos "Novo" e "18+", ligar ou desligar um jogo | Painel admin, sem código |

## Como funciona

### O objeto `Salao`

Todo jogo carrega `public/shared/salao.js`, que cria o objeto `Salao`. O básico:

| Código | Para que serve |
|---|---|
| `Salao.store.get('dama:vitorias', 0)` | Lê um dado salvo (o `0` é o valor padrão) |
| `Salao.store.set('dama:vitorias', 5)` | Salva um dado |
| `Salao.sfx('win')` | Toca um som (`move`, `card`, `coin`, `lose`... lista em `salao.js`) |
| `Salao.toast('Sua vez!')` | Mostra um aviso rápido |
| `Salao.telaCheia.alternar()` | Entra ou sai da tela cheia |

Ele também monta o cabeçalho e bloqueia copiar, colar e imprimir em todas as páginas. Não crie nada que dependa disso.

Os outros módulos de `public/shared/` são opcionais. Carregue só o que o jogo usar, depois de `salao.js`:

| Arquivo | Quando usar |
|---|---|
| `teclas.js` | Jogo de teclado: o jogador escolhe as próprias teclas |
| `efeitos.js` | Vibração, partículas, tremor, música e controle de videogame |
| `cartas.js` | Jogos de cartas (precisa de `efeitos.js`) |
| `palavras.js` + `palavras.css` | Jogos de palavras e quiz: idiomas e níveis |
| `inverno.js` + `inverno.css` | Esportes de inverno em 3D (precisa de `vendor/three.min.js`) |

### Onde o progresso é salvo

1. O jogo salva com `Salao.store`, sempre no próprio aparelho.
2. Se o jogador tem conta e internet, os dados são copiados para o Firebase.
3. Sem internet, o envio espera a conexão voltar.

Quem joga sem conta tem só o progresso local e não entra no ranking.

**O final da chave importa.** Quando o mesmo dado muda em dois aparelhos, é ele que define como juntar os valores:

| Final da chave | O que acontece |
|---|---|
| `:vitorias` `:derrotas` `:partidas` `:titulos` `:gols` `:aparos` `:aberturas` `:acertos` | Soma |
| `:recorde` `:torre` | Fica o maior |
| `:melhor` (tempo, por exemplo) | Fica o menor |
| Qualquer outro | Fica o mais recente |

Nunca use `localStorage` direto: o dado não seria sincronizado. Jogos com save longo (carreira, mundo aberto) devem usar também `Salao.progresso`, explicado no [CLAUDE.md](CLAUDE.md).

## Criar um jogo

Exemplo com um jogo chamado `clique-rapido`.

**1. Crie a página** `public/clique-rapido/clique-rapido.html`. O nome da pasta é o `id` do jogo: minúsculas, sem acento e com hífen. Este exemplo já funciona:

```html
<!doctype html>
<html lang="pt-BR">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Clique Rápido · Miolim</title>
<link rel="icon" href="../icon.svg">
<link rel="stylesheet" href="../shared/salao.css">
<style>
  .stage{height:var(--palco-h);display:grid;place-items:center;
         background:var(--surface);border:1px solid var(--line);border-radius:18px}
</style>

<body data-game="clique-rapido">
<div class="app">
  <header data-header data-title="Clique" data-em="Rápido" data-sub="Clique o máximo que puder"></header>
  <main class="stage">
    <button class="btn primary" id="botao">Pontos: 0</button>
  </main>
</div>

<script src="../shared/salao.js"></script>
<script>
  let pontos = 0;
  const botao = document.getElementById('botao');
  botao.onclick = () => {
    pontos++;
    botao.textContent = 'Pontos: ' + pontos;
    Salao.sfx('coin');
    if (pontos > Salao.store.get('clique-rapido:recorde', 0))
      Salao.store.set('clique-rapido:recorde', pontos);
  };
</script>
</body>
</html>
```

**2. Coloque no catálogo**, dentro de `GAMES`, em `lib/games.ts`:

```ts
{ id: 'clique-rapido', name: 'Clique Rápido', cat: 'arcade', tag: 'Reflexo',
  href: 'clique-rapido/clique-rapido.html', accent: '#e9b75f', bg: '#2a2010',
  art: 'cliquerapido', added: '2026-12-27T14:00', // data e hora de hoje
  desc: 'Clique o máximo que puder.', players: '1 jogador',
  rec: () => recScore('clique-rapido') },
```

**3. Desenhe o card**, dentro de `ART`, em `lib/art.js`. A chave é o valor de `art`, sem hífen:

```js
cliquerapido: () => '<svg viewBox="0 0 320 200"><circle cx="160" cy="100" r="50" fill="#e9b75f"/></svg>',
```

**4. Teste** em http://localhost:3000/clique-rapido/clique-rapido.html. Se aparecer "Jogo em desenvolvimento", entre em `/painel_admin` no mesmo navegador: isso libera a prévia por 12 horas.

**Antes de dar por pronto, confira:**

- [ ] Cabe na tela sem rolagem lateral em 320×568, 390×844, 844×390 (celular deitado), 768×1024 e desktop
- [ ] A altura da área de jogo vem de `--palco-h`, não de `100vh` ou valores fixos
- [ ] As cores da interface vêm das variáveis de `salao.css` (`--bg`, `--surface`, `--ink`, `--brand`...)
- [ ] Funciona com toque e, se usa teclado, com `teclas.js`
- [ ] Links de volta usam `href="../"`

## Lançar um jogo

Jogo novo **não aparece no site sozinho**. Ele avança por fases na aba **Lançamentos** de `/painel_admin`:

| Fase | Aparece no dashboard? | Quem abre pelo link? |
|---|---|---|
| 1. Em desenvolvimento | Não | Só o admin |
| 2. Homologação | Só para testadores | Todos |
| 3. Agendamento e implantação | Não | Todos |
| 4. Lançado | Sim | Todos |

- **Testadores** são jogadores aprovados na aba **Testes**. Eles avaliam os jogos em homologação, mas quem decide avançar é o admin.
- **O agendamento** sugere a próxima quinta-feira livre às 10h (quarta, se a quinta for feriado). Na hora marcada, o jogo é lançado sozinho.
- **Depois de lançado**, a aba **Gerenciar** permite desativar o jogo a qualquer momento.

Para ser admin, a conta precisa estar cadastrada no Firebase: veja [firebase/README.md](firebase/README.md#4-admin-do-painel).

## Publicar

**Site:** rode `npm run build` e hospede a pasta `out/` em qualquer serviço de arquivos estáticos. O repositório já traz a configuração da Vercel (`vercel.json`).

**Regras do banco:** não vão junto com o site. Se mudou `firebase/firestore.rules`, publique à parte:

```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules --project <projectId>
```

**Android:** rode `npm run app:android` e gere o app pelo Android Studio. O app leva uma cópia do site, então cada mudança exige gerar uma nova versão.

**Domínio novo:** autorize-o no Firebase, senão o login falha. O passo a passo está em [firebase/README.md](firebase/README.md#3-login-authentication).

## Problemas comuns

| Problema | Solução |
|---|---|
| Meu jogo não aparece no dashboard | É o esperado para jogo novo. Avance-o na aba Lançamentos. |
| "Jogo em desenvolvimento" ao abrir o link | Entre em `/painel_admin` no mesmo navegador. |
| "Jogo indisponível" | O jogo foi desativado no painel, aba Gerenciar. |
| O card aparece sem desenho | A chave em `lib/art.js` deve ser igual ao `art` do jogo (ou ao `id`, se não houver `art`). |
| Jogo 3D ou login não carrega | Falta a pasta `public/shared/vendor/`. Rode `npm install`. |
| Login com erro de "domínio não autorizado" | Adicione o domínio no Firebase Authentication. |
| `npm start` mostra uma versão antiga | Rode `npm run build` antes. |

## Para saber mais

- [CLAUDE.md](CLAUDE.md): referência técnica completa, com todas as regras e módulos
- [firebase/README.md](firebase/README.md): configurar banco, login e admin
- [public/shared/config.js](public/shared/config.js): chaves do Firebase e dos anúncios
