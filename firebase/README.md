# Firebase — nuvem do Miolim

Usado para: contador de visitas, painel admin (`/painel_admin`), contas, sincronização e ranking.
Sem configuração, tudo segue funcionando só no aparelho.

## 1. Criar o projeto

1. Em https://console.firebase.google.com, crie um projeto. Não precisa de Analytics. O plano gratuito (Spark) basta: não usamos Cloud Functions.
2. **Visão geral → Adicionar app → Web (`</>`)**. Copie `apiKey`, `authDomain`, `projectId` e `appId` para `firebase` em `public/shared/config.js`.

## 2. Banco (Firestore)

1. **Firestore Database → Criar banco de dados**, no **modo de produção**. Escolha uma região próxima, por exemplo `southamerica-east1`.
2. **Regras**: cole o conteúdo de [`firestore.rules`](firestore.rules) e publique. Pela linha de comando: `npx firebase-tools login` e depois `npx firebase-tools deploy --only firestore:rules --project <projectId>`.

Coleções criadas pelo site:

| Caminho | O que guarda |
|---|---|
| `plataforma/config` | `desativados`, `destaques` e `lancamentos` (`{ id: { data, novo } }`: data de criação de cada jogo e a marca "Novo"), editados no painel admin |
| `admins/{uid}` | quem pode usar o painel; é criado à mão (ver abaixo) |
| `visitas/geral` | `total` (sessões) e `visitantes` (navegadores) |
| `estatisticas/{jogo}` | `aberturas` (vezes que o jogo foi aberto), `jogadores` (navegadores diferentes) e `ultima`; só admins leem (aba "Estatísticas" do painel) |
| `estatisticas_dia/{AAAA-MM-DD}_{jogo}` | `jogo`, `dia` e `aberturas` do dia (gráfico e períodos de 7/30 dias do painel) |
| `perfis/{uid}` | apelido no ranking (página `/perfil`) |
| `cadastros/{uid}` | cada conta, para a aba "Usuários" do painel: `apelido`, `email`, `provedor`, `criado` (ms), `online` e `visto` (renovado a cada 3 min com o site aberto; online = visto há menos de 5 min); só o dono e admins leem |
| `banidos/{uid}` | conta banida pelo admin na aba "Usuários": `motivo`, `ate` (fim em ms; 0 = permanente) e `desde`. Enquanto vale, as regras recusam apelido, progresso, placar e dados de testador dessa conta; vencido, deixa de valer sozinho. Só o dono e admins leem; admin não pode ser banido |
| `usuarios/{uid}/kv/{chave}` | espelho do `Salao.store` de cada jogador |
| `placares/{chave}/jogadores/{uid}` | ranking público, com apelido e valor |
| `inscricoes_teste/{uid}` | pedido para ser testador (`motivo`, `aparelhos`, `status` pendente/aprovada/recusada, `resposta` do admin); o jogador cria no perfil, o admin responde na aba "Testes" do painel |
| `testadores/{uid}` | testadores aprovados (criado pelo painel ao aprovar; apagado ao encerrar o acesso) |
| `pedidos_teste/{uid}/pedidos/{jogo}` | pedido de um testador para avaliar um jogo específico, mesmo já lançado (`motivo`, `status` pendente/aprovado/recusado/concluido, `resposta` do admin); o admin responde na aba "Testes" do painel e o envio da avaliação conclui o pedido |
| `testes/{jogo}/avaliacoes/{uid}` | avaliação de um testador para um jogo em homologação ou com pedido aprovado (`nota`, `voto` aprovar/ajustes/reprovar, `temas`, `funcionou`, `problemas`, `aparelho`, `tela`); cada testador lê só a sua, admins leem todas. Enviada, trava: só dá para enviar de novo se o admin reativar o teste (`liberado: true`, botão "Reativar teste" no painel) |
| `plataforma/cidade` | controle da Miolim City, editado na aba "Miolim City" do painel: aberta/fechada, quem entra, chat, voz, alcance, pessoas por sala, ambiente (`periodo`), `local` (lugar cuja hora e cujo clima a cidade segue; ausente = São Paulo), festa, recado, destaque, estandes escondidos, `moderacao` (`{ uid: { expulso, mudo, apelido } }`, fim em ms) e `eventos` (salas de competição: `{ id: { nome, jogo, chave, descricao, premio, inicio, fim, cancelado, pvp } }`, horários em ms). Só admins e testadores leem |
| `cidade_presentes/{uid}` | quem está na cidade agora: `apelido`, `sala`, `s` (sessão) e `visto` (renovado a cada 40 s; apagado ao sair). Só admins e testadores leem |
| `cidade_eventos/{evento}/competidores/{uid}` | placar de cada evento: `apelido`, `valor` (vitórias; 0 = ainda não venceu), `partida` (última vencida) e `atualizado`. Só sobe de 1 em 1, com uma partida vencida ainda não contada; admins e testadores leem. Apagado com o evento ou com a conta |
| `cidade_eventos/{evento}/fila/{uid}` | sala de espera: `apelido`, `partida` ('' = procurando), `desde` e `visto` (renovado a cada 10 s) |
| `cidade_eventos/{evento}/partidas/{id}` | partida entre dois jogadores (`a` e `b`): `nomeA/B`, `semente`, `vistoA/B`, `inicio`, `lances`, `vez` e `quando` (frente a frente), `pontosA/B` e `fimA/B` (duelo), `vencedor`, `motivo` e `creditado`. O vencedor só é gravado quando as regras conseguem conferir. Apagada com o evento ou com a conta |
| `cidade_denuncias/{alvo}_{de}_{tipo}` | denúncia entre participantes: `alvo`, `apelidoAlvo`, `de`, `apelidoDe`, `tipo`, `detalhe`, `status` (`aberta`, `resolvida`, `descartada`) e `criado`. Só admins e quem denunciou leem; o admin responde na aba "Miolim City" |
| `passaportes/{numero}` | número de 8 algarismos de cada conta: `uid`, `apelido` e `criado`. Não dá para listar; a equipe e os testadores só acham quem têm o número |
| `passaporte_de/{uid}` | o número da conta (`numero`, `criado`); garante um só por conta. Muda sempre junto com `passaportes` |
| `cidade_celular/{uid}/mensagens/{id}` | caixa do celular da Miolim City: `de`, `para`, `nome`, `nomePara`, `num`, `numPara`, `tipo` (`texto` ou `perdida`), `texto` e `criado`. Cada mensagem é gravada nas duas caixas; só o dono da caixa lê, nem o admin |
| `cidade_sinais/{para}_{de}_l` | recado de ligação do celular (`ligar`, `atende`, `desliga`), apagado depois de usado |
| `cidade_sinais/{para}_{de}` | recado de conexão entre dois navegadores (WebRTC), apagado depois de usado; só os dois envolvidos leem. Chat e voz não passam pelo banco |
## 3. Login (Authentication)

**Authentication → Começar → Sign-in method**, ative:

- **E-mail/senha**: é o login do painel admin. Para o login dos jogadores, ative também **Link do e-mail (login sem senha)**.
- **Anônimo**: não é mais usado (convidado agora joga sem login, só com apelido, e fica fora do ranking). Pode desativar.
- **Google**: botão "Entrar com Google" para jogadores (só no navegador/PWA; no app nativo o Google bloqueia login dentro do WebView, e lá fica só o link no e-mail) e no painel admin. Ao ativar, escolha o e-mail de suporte do projeto.

Em **Settings → Authorized domains**, adicione o domínio do site publicado. `localhost` já vem incluído. O login com Google também depende disso: domínio fora da lista = erro "domínio não autorizado".

Deixe **Settings → User account linking** em "Vincular contas que usam o mesmo e-mail" (padrão): quem entrou por link e depois entra com Google com o mesmo e-mail cai na mesma conta.

## 4. Admin do painel

**Com Google (recomendado):** abra `/painel_admin` e clique em "Entrar com Google". Na primeira vez aparece "A conta … não é admin" com o UID. Crie em **Firestore** a coleção `admins` com o **ID do documento** igual a esse UID e qualquer campo (ex.: `nome: "Victor"`), e entre de novo. Ative a **verificação em duas etapas** nessa conta Google: a segurança do painel passa a ser a dela.

**Com e-mail e senha:**

1. **Authentication → Users → Adicionar usuário**, com o e-mail e uma senha longa e única. Copie o **UID do usuário**.
2. Crie `admins/{UID}` no Firestore como acima.
3. Abra `/painel_admin` e entre com esse e-mail e essa senha. Para trocar a senha, use o console (Users → ⋮ → Redefinir senha).

Testador (`testadores/{uid}`) não é admin: as regras só deixam ele gravar a própria avaliação, e o painel recusa quem não está em `admins/`.

Qualquer pessoa consegue entrar com Google e virar um usuário do projeto, mas isso não dá acesso a nada: as regras só deixam gravar `plataforma/config` quem está em `admins/`. Por isso nenhuma regra pode liberar algo só por `request.auth != null` além dos dados do próprio usuário.

## 5. Ligar as contas

Em `public/shared/config.js`, `contas: false` desliga login, sincronização e ranking. Visitas e painel admin funcionam mesmo assim. Use `contas: true` para ligar.

## Observações

- **Excluir conta** (perfil) só funciona com a versão atual de `firestore.rules` publicada: é ela que deixa o jogador apagar os próprios dados.

- A `apiKey` do Firebase é pública; quem protege os dados são as regras. Cada jogador só lê e grava os próprios dados. O ranking expõe só apelido e valor.
- Os placares vêm do próprio aparelho, então dá para trapacear editando o `localStorage`. Para um ranking "oficial", seria preciso validar em Cloud Functions, que exigem o plano pago Blaze.
- O ranking é só de quem entra com conta (Google ou link no e-mail). O convidado joga sem login e o progresso fica no aparelho; ao entrar, ele sobe para a conta (mesclado se a conta já tinha progresso). Placares de convidados anônimos antigos: quem abrir o site tem os seus apagados automaticamente; os de quem não voltar podem ser apagados à mão em `placares/*/jogadores` (os UIDs anônimos aparecem em Authentication → Users sem provedor). O apelido inicial é só o primeiro nome da conta Google, nunca o nome completo.
- O login dos jogadores também pode ser por **link no e-mail**: abra o link no mesmo navegador em que ele foi pedido. O progresso do aparelho vai junto para a conta. No app nativo (Capacitor), o link abre no navegador; para entrar no app, seria preciso configurar deep links do Android.
- Convidados anônimos abandonados podem ser apagados automaticamente: ative a limpeza em **Authentication → Settings → User account management**.
