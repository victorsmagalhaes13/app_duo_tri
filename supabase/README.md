# Supabase — configuração das contas

1. Crie um projeto em https://supabase.com.
2. **SQL Editor** → cole e rode `migrations/20261201000000_contas.sql`.
3. **Authentication → Sign In / Providers**
   - Ative **Allow anonymous sign-ins** (convidado com ranking antes do login).
   - **Email**: ativado. Em **Email Templates → Magic Link**, inclua o código no texto, ex.: `Seu código: {{ .Token }}` — o app nativo entra pelo código.
   - **Google** (opcional): crie o OAuth Client no Google Cloud e cole Client ID/Secret.
4. **Authentication → URL Configuration**: `Site URL` = endereço do site publicado; em **Redirect URLs** adicione também `http://localhost:3000/**`.
5. **Project Settings → API**: copie a URL e a chave `anon`/publishable para `public/shared/config.js`.

Pronto: `npm run dev`, abra o dashboard e o botão **Entrar** aparece ao lado do som.

## Observações

- A chave `anon` é pública; a proteção é o RLS (cada usuário só lê/grava as próprias linhas). O ranking só expõe apelido + valor de chaves de placar.
- Os placares vêm do próprio aparelho, então dá para trapacear editando o localStorage. Para ranking "oficial", valide numa Edge Function.
- No app nativo (Capacitor), o login com Google precisa de deep link (`@capacitor/app` + `@capacitor/browser`); o login por código de e-mail já funciona.
- Convidados anônimos abandonados podem ser apagados periodicamente:
  `delete from auth.users where is_anonymous and created_at < now() - interval '30 days';`
