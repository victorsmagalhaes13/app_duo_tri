# Firebase — nuvem do Duotri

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
| `perfis/{uid}` | apelido no ranking |
| `usuarios/{uid}/kv/{chave}` | espelho do `Salao.store` de cada jogador |
| `placares/{chave}/jogadores/{uid}` | ranking público, com apelido e valor |

## 3. Login (Authentication)

**Authentication → Começar → Sign-in method**, ative:

- **E-mail/senha**: é o login do painel admin. Para o login dos jogadores, ative também **Link do e-mail (login sem senha)**.
- **Anônimo**: convidado com ranking antes de criar conta.

Em **Settings → Authorized domains**, adicione o domínio do site publicado. `localhost` já vem incluído.

## 4. Admin do painel

1. **Authentication → Users → Adicionar usuário**, com o e-mail e a senha do admin. Copie o **UID do usuário**.
2. **Firestore → Iniciar coleção** `admins`, com o **ID do documento** igual a esse UID e qualquer campo (ex.: `nome: "Victor"`).
3. Abra `/painel_admin` e entre com esse e-mail e essa senha. Para trocar a senha, use o console (Users → ⋮ → Redefinir senha).

## 5. Ligar as contas

Em `public/shared/config.js`, `contas: false` desliga login, sincronização e ranking. Visitas e painel admin funcionam mesmo assim. Use `contas: true` para ligar.

## Observações

- A `apiKey` do Firebase é pública; quem protege os dados são as regras. Cada jogador só lê e grava os próprios dados. O ranking expõe só apelido e valor.
- Os placares vêm do próprio aparelho, então dá para trapacear editando o `localStorage`. Para um ranking "oficial", seria preciso validar em Cloud Functions, que exigem o plano pago Blaze.
- O login dos jogadores é por **link no e-mail**: abra o link no mesmo navegador em que ele foi pedido. Um convidado que entra mantém o próprio progresso, porque a conta anônima vira a conta do e-mail. No app nativo (Capacitor), o link abre no navegador; para entrar no app, seria preciso configurar deep links do Android.
- Convidados anônimos abandonados podem ser apagados automaticamente: ative a limpeza em **Authentication → Settings → User account management**.
