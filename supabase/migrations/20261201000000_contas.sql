-- Duotri — contas, progresso na nuvem e ranking.
-- Rode no SQL Editor do Supabase (ou `supabase db push` com a CLI).

-- ---------------------------------------------------------------------------
-- Perfis: um por usuário (inclusive convidados anônimos), criado automaticamente.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  apelido    text not null check (char_length(apelido) between 2 and 24),
  criado_em  timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "perfil: ler o próprio" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "perfil: editar o próprio" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  nome text := left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), 24);
begin
  if char_length(nome) < 2 then
    nome := 'Jogador ' || upper(left(replace(new.id::text, '-', ''), 4));
  end if;
  insert into public.profiles (id, apelido) values (new.id, nome);
  return new;
end $$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- ---------------------------------------------------------------------------
-- user_kv: espelho do Salao.store (chave "<jogo>:<dado>" → valor JSON).
-- ---------------------------------------------------------------------------
create table public.user_kv (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key         text not null check (char_length(key) between 1 and 80),
  value       jsonb not null check (pg_column_size(value) <= 65536),
  updated_at  timestamptz not null default now(),
  primary key (user_id, key)
);

create index user_kv_user_updated on public.user_kv (user_id, updated_at);

alter table public.user_kv enable row level security;

create policy "kv: ler os próprios" on public.user_kv
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "kv: inserir os próprios" on public.user_kv
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "kv: alterar os próprios" on public.user_kv
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- O horário vem sempre do servidor: é o cursor da sincronização incremental.
create function public.kv_carimbar() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

create trigger kv_carimbar
  before insert or update on public.user_kv
  for each row execute function public.kv_carimbar();

-- ---------------------------------------------------------------------------
-- Ranking: lido direto do progresso sincronizado, sem os jogos enviarem nada a mais.
-- Só chaves de placar são expostas; ":melhor" (tempo/palpites) ordena do menor para o maior.
-- Devolve o top N e, se estiver fora dele, a posição de quem pergunta.
-- ---------------------------------------------------------------------------
create function public.ranking(p_key text, p_limite int default 10)
returns table (posicao bigint, apelido text, valor numeric, eu boolean)
language sql stable security definer set search_path = '' as $$
  with base as (
    select p.apelido,
           case when jsonb_typeof(k.value) = 'number' then (k.value)::numeric end as n,
           k.user_id = auth.uid() as eu
    from public.user_kv k
    join public.profiles p on p.id = k.user_id
    where k.key = p_key
      and (p_key ~ ':(recorde|vitorias|titulos|melhor)$' or p_key = '21:saldo')
  ),
  ordenado as (
    select row_number() over (order by case when p_key like '%:melhor' then n else -n end, apelido) as posicao,
           apelido, n, eu
    from base
    where n > 0
  )
  select posicao, apelido, n, eu
  from ordenado
  where posicao <= least(greatest(p_limite, 1), 50) or eu
  order by posicao;
$$;

revoke execute on function public.ranking(text, int) from public;
grant execute on function public.ranking(text, int) to anon, authenticated;
