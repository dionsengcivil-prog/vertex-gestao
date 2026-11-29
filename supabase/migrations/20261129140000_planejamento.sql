-- Planejamento da obra (Last Planner): atividades da EAP, restrições do médio prazo e
-- calendário de trabalho (sábado e feriados). As quatro abas leem a MESMA lista de
-- atividades: por isso ela é uma tabela só, e não uma cópia por aba.

-- Atividades da EAP. Hierarquia por pai_id (uma atividade pode ter subatividades, em
-- qualquer profundidade). kanban e causa são do curto prazo; subtarefas é o checklist.
create table public.planejamento_atividades (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  pai_id uuid references public.planejamento_atividades (id) on delete cascade,
  ordem integer not null check (ordem >= 1),
  titulo text not null check (length(trim(titulo)) > 0),
  inicio date not null,
  fim date not null,
  progresso numeric(5, 2) not null default 0 check (progresso >= 0 and progresso <= 100),
  arquivada boolean not null default false,
  kanban text not null default 'A Fazer' check (kanban in ('A Fazer', 'Em Andamento', 'Concluído')),
  causa text check (causa in ('Material', 'Projeto', 'Mão de obra', 'Clima', 'Equipamento', 'Outro')),
  subtarefas jsonb not null default '[]'::jsonb check (jsonb_typeof(subtarefas) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint planejamento_atividades_datas check (fim >= inicio),
  -- Atividade concluída não tem causa de não realização.
  constraint planejamento_atividades_causa check (kanban <> 'Concluído' or causa is null)
);

-- Subatividade tem que ser da mesma obra que o pai (uma FK não consegue checar isso).
create or replace function public.planejamento_pai_da_mesma_obra() returns trigger
language plpgsql as $$
begin
  if new.pai_id is not null and not exists (
    select 1 from public.planejamento_atividades p where p.id = new.pai_id and p.obra_id = new.obra_id
  ) then
    raise exception 'A atividade de cima é de outra obra' using errcode = '23503';
  end if;
  return new;
end $$;

create trigger planejamento_atividades_pai before insert or update of pai_id, obra_id on public.planejamento_atividades
  for each row execute function public.planejamento_pai_da_mesma_obra();

-- Restrições do médio prazo: o que trava uma atividade, em que semana, e quem destrava.
-- semana_inicio é sempre uma segunda-feira (isodow = 1).
create table public.planejamento_restricoes (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  atividade_id uuid not null references public.planejamento_atividades (id) on delete cascade,
  tipo text not null check (tipo in ('Material', 'Mão de obra', 'Método', 'Equipamento', 'Projeto', 'Segurança', 'Logística')),
  descricao text not null check (length(trim(descricao)) > 0),
  semana_inicio date not null check (extract(isodow from semana_inicio) = 1),
  prazo date not null,
  responsavel_id uuid not null,
  resolvida boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A restrição é da mesma obra da atividade que ela trava.
create or replace function public.planejamento_restricao_da_mesma_obra() returns trigger
language plpgsql as $$
begin
  if not exists (
    select 1 from public.planejamento_atividades a where a.id = new.atividade_id and a.obra_id = new.obra_id
  ) then
    raise exception 'A atividade travada é de outra obra' using errcode = '23503';
  end if;
  return new;
end $$;

create trigger planejamento_restricoes_mesma_obra before insert or update of atividade_id, obra_id on public.planejamento_restricoes
  for each row execute function public.planejamento_restricao_da_mesma_obra();

-- Calendário da obra: um por obra. Feriado é dia que não conta como dia útil.
create table public.planejamento_calendario (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null unique references public.obras (id) on delete restrict,
  sabado boolean not null default false,
  feriados date[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index planejamento_atividades_obra_id_idx on public.planejamento_atividades (obra_id);
create index planejamento_atividades_pai_id_idx on public.planejamento_atividades (pai_id);
create index planejamento_restricoes_obra_id_idx on public.planejamento_restricoes (obra_id);
create index planejamento_restricoes_obra_semana_idx on public.planejamento_restricoes (obra_id, semana_inicio);
create index planejamento_restricoes_atividade_id_idx on public.planejamento_restricoes (atividade_id);

create trigger planejamento_atividades_updated_at before update on public.planejamento_atividades
  for each row execute function public.tocar_updated_at();
create trigger planejamento_restricoes_updated_at before update on public.planejamento_restricoes
  for each row execute function public.tocar_updated_at();
create trigger planejamento_calendario_updated_at before update on public.planejamento_calendario
  for each row execute function public.tocar_updated_at();

-- RLS ligada. As políticas abertas abaixo são PROVISÓRIAS (modo desenvolvimento, sem
-- login, anon liberado): o passo 10 (login e banco) troca por políticas por membro e perfil.
alter table public.planejamento_atividades enable row level security;
alter table public.planejamento_restricoes enable row level security;
alter table public.planejamento_calendario enable row level security;

create policy "dev_provisorio_ler_planejamento_atividades" on public.planejamento_atividades for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_planejamento_atividades" on public.planejamento_atividades for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_planejamento_atividades" on public.planejamento_atividades for update to anon, authenticated using (true) with check (true);
create policy "dev_provisorio_apagar_planejamento_atividades" on public.planejamento_atividades for delete to anon, authenticated using (true);

create policy "dev_provisorio_ler_planejamento_restricoes" on public.planejamento_restricoes for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_planejamento_restricoes" on public.planejamento_restricoes for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_planejamento_restricoes" on public.planejamento_restricoes for update to anon, authenticated using (true) with check (true);
create policy "dev_provisorio_apagar_planejamento_restricoes" on public.planejamento_restricoes for delete to anon, authenticated using (true);

create policy "dev_provisorio_ler_planejamento_calendario" on public.planejamento_calendario for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_planejamento_calendario" on public.planejamento_calendario for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_planejamento_calendario" on public.planejamento_calendario for update to anon, authenticated using (true) with check (true);

-- Só o que o app usa. Apagar é usado na importação (substituir) e nas restrições.
grant select, insert, update, delete on public.planejamento_atividades to anon, authenticated;
grant select, insert, update, delete on public.planejamento_restricoes to anon, authenticated;
grant select, insert, update on public.planejamento_calendario to anon, authenticated;
