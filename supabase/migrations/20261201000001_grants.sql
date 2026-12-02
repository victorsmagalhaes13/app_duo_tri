-- Duotri — permissões das tabelas para a API (PostgREST).
-- Projetos novos do Supabase não concedem acesso automático às tabelas criadas
-- por SQL; sem isto a sincronização falha com "permission denied for table user_kv".
-- O RLS continua valendo: cada usuário só enxerga/grava as próprias linhas.

grant usage on schema public to anon, authenticated;

-- Progresso sincronizado: upsert precisa de select + insert + update.
grant select, insert, update on table public.user_kv to authenticated;

-- Perfil: ler e trocar o apelido (a criação é feita pelo gatilho criar_perfil).
grant select, update (apelido) on table public.profiles to authenticated;
