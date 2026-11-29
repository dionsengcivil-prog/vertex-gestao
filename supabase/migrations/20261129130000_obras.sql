-- Obras: a unidade principal. Primeira tabela do banco; o seletor de obra lê daqui.
-- grupo_contrato_id ainda não tem trava (FK): grupos_contrato continua na memória do app.

create or replace function public.tocar_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.obras (
  id uuid primary key default gen_random_uuid(),
  grupo_contrato_id uuid not null,
  nome text not null check (length(trim(nome)) > 0),
  codigo text not null unique check (length(trim(codigo)) > 0),
  endereco text,
  cliente text,
  data_inicio date not null,
  data_meta_entrega date,
  situacao text not null default 'Em andamento' check (situacao in ('Em andamento', 'Concluída', 'Parada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger obras_updated_at before update on public.obras
  for each row execute function public.tocar_updated_at();

-- RLS ligada desde já. As políticas abertas abaixo são PROVISÓRIAS (modo
-- desenvolvimento, sem login): o passo do login troca por políticas por membro.
alter table public.obras enable row level security;

create policy "dev_provisorio_ler_obras" on public.obras for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_obras" on public.obras for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_obras" on public.obras for update to anon, authenticated using (true) with check (true);

-- Tabela nova nasce fechada: só o que o app usa. Obra não se apaga pelo app.
-- anon é provisório (sem login); sai no passo do login.
grant select, insert, update on public.obras to anon, authenticated;
