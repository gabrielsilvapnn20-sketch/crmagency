-- Central das Parceiras: rode este arquivo inteiro no Supabase (SQL Editor > New query > Run).

-- Todos os registros do CRM (influenciadoras, divulgações, movimentos, configurações).
create table if not exists public.records (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner, kind, id)
);

alter table public.records enable row level security;

drop policy if exists "dono lê" on public.records;
drop policy if exists "dono escreve" on public.records;
create policy "dono lê" on public.records for select using (owner = auth.uid());
create policy "dono escreve" on public.records for all using (owner = auth.uid()) with check (owner = auth.uid());

-- Cadastros enviados pelas influenciadoras pelo formulário público.
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  data jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.applications enable row level security;

drop policy if exists "qualquer um envia" on public.applications;
drop policy if exists "equipe lê" on public.applications;
drop policy if exists "equipe apaga" on public.applications;
create policy "qualquer um envia" on public.applications for insert to anon, authenticated with check (true);
create policy "equipe lê" on public.applications for select to authenticated using (true);
create policy "equipe apaga" on public.applications for delete to authenticated using (true);
