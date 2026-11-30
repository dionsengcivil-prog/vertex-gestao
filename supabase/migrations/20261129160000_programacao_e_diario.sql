-- Programação (atividades da semana e restrições) e Diário de obra (diário, efetivo, serviços e fotos).
-- Nomes e regras do PRD-BACKEND. Toda tabela tem obra_id obrigatório. Os textos de status e de lista
-- fechada são os MESMOS da tela, com acento e maiúscula. As colunas que apontam para o que ainda mora
-- nos dados de exemplo (torre, pavimento, serviço, empreiteiro, pessoa) não têm chave estrangeira,
-- como nas outras tabelas. Foto: só o endereço (texto).

-- ---------------------------------------------------------------- Programação: atividades da semana
create table public.atividades_semana (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  semana_inicio date not null check (extract(isodow from semana_inicio) = 1),
  torre_id uuid not null,
  pavimento_id uuid,
  servico_id uuid not null,
  empreiteiro_id uuid,
  status text not null default 'Programada' check (status in ('Programada', 'Concluída', 'Não concluída')),
  causa text check (causa in ('Material', 'Mão de obra', 'Projeto', 'Equipamento', 'Clima', 'Outro')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A causa é obrigatória na que não foi concluída, e só nela.
  constraint atividades_semana_causa check ((status = 'Não concluída') = (causa is not null))
);

-- ---------------------------------------------------------------- Programação: restrições
create table public.restricoes (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  torre_id uuid not null,
  pavimento_id uuid,
  servico_id uuid,
  tipo text not null check (tipo in ('Material', 'Mão de obra', 'Projeto', 'Equipamento')),
  descricao text not null check (length(trim(descricao)) > 0),
  data_abertura date not null default current_date,
  responsavel_id uuid not null,
  data_prometida date,
  data_remocao date,
  status text not null default 'Aberta' check (status in ('Aberta', 'Removida')),
  criado_por_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Removida exige a data da remoção; aberta não tem.
  constraint restricoes_remocao check ((status = 'Removida') = (data_remocao is not null))
);

-- ---------------------------------------------------------------- Diário
create table public.diarios (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  data date not null,
  clima_manha text not null check (clima_manha in ('Sol', 'Nublado', 'Chuva fraca', 'Chuva forte')),
  clima_tarde text not null check (clima_tarde in ('Sol', 'Nublado', 'Chuva fraca', 'Chuva forte')),
  ocorrencias text,
  status text not null default 'Rascunho' check (status in ('Rascunho', 'Enviado', 'Revisado')),
  autor_id uuid not null,
  revisado_por_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Um diário por obra por dia.
  constraint diarios_um_por_dia unique (obra_id, data),
  -- Quem revisou só existe em diário Revisado.
  constraint diarios_revisao check ((status = 'Revisado') = (revisado_por_id is not null))
);

create table public.diario_efetivos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  diario_id uuid not null references public.diarios (id) on delete restrict,
  empreiteiro_id uuid not null,
  torre_id uuid not null,
  quantidade integer not null check (quantidade > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.diario_servicos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  diario_id uuid not null references public.diarios (id) on delete restrict,
  torre_id uuid not null,
  pavimento_id uuid,
  servico_id uuid not null,
  empreiteiro_id uuid,
  descricao text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.fotos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  diario_id uuid not null references public.diarios (id) on delete restrict,
  torre_id uuid not null,
  pavimento_id uuid,
  servico_id uuid,
  url text not null default '',
  legenda text,
  publicada boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- "Mesma obra"
-- Efetivo, serviço e foto têm que ser da mesma obra do diário a que pertencem.
-- search_path fixo: a função só enxerga o schema public (aviso do get_advisors).
create or replace function public.diario_filho_da_mesma_obra() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.diarios d where d.id = new.diario_id and d.obra_id = new.obra_id) then
    raise exception 'O diário é de outra obra' using errcode = '23503';
  end if;
  return new;
end $$;

create trigger diario_efetivos_mesma_obra before insert or update of diario_id, obra_id on public.diario_efetivos
  for each row execute function public.diario_filho_da_mesma_obra();
create trigger diario_servicos_mesma_obra before insert or update of diario_id, obra_id on public.diario_servicos
  for each row execute function public.diario_filho_da_mesma_obra();
create trigger fotos_mesma_obra before insert or update of diario_id, obra_id on public.fotos
  for each row execute function public.diario_filho_da_mesma_obra();

-- ---------------------------------------------------------------- Índices
-- obra_id em toda tabela (toda leitura filtra por obra); depois o que a tela filtra.
create index atividades_semana_obra_semana_idx on public.atividades_semana (obra_id, semana_inicio);
create index restricoes_obra_status_idx on public.restricoes (obra_id, status);
create index diario_efetivos_obra_id_idx on public.diario_efetivos (obra_id);
create index diario_efetivos_diario_id_idx on public.diario_efetivos (diario_id);
create index diario_servicos_obra_id_idx on public.diario_servicos (obra_id);
create index diario_servicos_diario_id_idx on public.diario_servicos (diario_id);
create index fotos_obra_id_idx on public.fotos (obra_id);
create index fotos_diario_id_idx on public.fotos (diario_id);
create index fotos_pavimento_id_idx on public.fotos (pavimento_id);
create index fotos_publicada_idx on public.fotos (publicada);

-- ---------------------------------------------------------------- updated_at automático
create trigger atividades_semana_updated_at before update on public.atividades_semana for each row execute function public.tocar_updated_at();
create trigger restricoes_updated_at before update on public.restricoes for each row execute function public.tocar_updated_at();
create trigger diarios_updated_at before update on public.diarios for each row execute function public.tocar_updated_at();
create trigger diario_efetivos_updated_at before update on public.diario_efetivos for each row execute function public.tocar_updated_at();
create trigger diario_servicos_updated_at before update on public.diario_servicos for each row execute function public.tocar_updated_at();
create trigger fotos_updated_at before update on public.fotos for each row execute function public.tocar_updated_at();

-- ---------------------------------------------------------------- RLS provisória
-- RLS ligada. As políticas abertas abaixo são PROVISÓRIAS (modo desenvolvimento, sem login, anon
-- liberado, por decisão do dono): o passo 10 (login e banco) troca por políticas por membro e perfil.
-- A regra "diário Revisado não muda mais" continua só no app até lá.
alter table public.atividades_semana enable row level security;
alter table public.restricoes enable row level security;
alter table public.diarios enable row level security;
alter table public.diario_efetivos enable row level security;
alter table public.diario_servicos enable row level security;
alter table public.fotos enable row level security;

create policy "dev_provisorio_ler_atividades_semana" on public.atividades_semana for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_atividades_semana" on public.atividades_semana for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_atividades_semana" on public.atividades_semana for update to anon, authenticated using (true) with check (true);

create policy "dev_provisorio_ler_restricoes" on public.restricoes for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_restricoes" on public.restricoes for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_restricoes" on public.restricoes for update to anon, authenticated using (true) with check (true);

create policy "dev_provisorio_ler_diarios" on public.diarios for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_diarios" on public.diarios for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_diarios" on public.diarios for update to anon, authenticated using (true) with check (true);

create policy "dev_provisorio_ler_diario_efetivos" on public.diario_efetivos for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_diario_efetivos" on public.diario_efetivos for insert to anon, authenticated with check (true);
create policy "dev_provisorio_apagar_diario_efetivos" on public.diario_efetivos for delete to anon, authenticated using (true);

create policy "dev_provisorio_ler_diario_servicos" on public.diario_servicos for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_diario_servicos" on public.diario_servicos for insert to anon, authenticated with check (true);
create policy "dev_provisorio_apagar_diario_servicos" on public.diario_servicos for delete to anon, authenticated using (true);

create policy "dev_provisorio_ler_fotos" on public.fotos for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_fotos" on public.fotos for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_fotos" on public.fotos for update to anon, authenticated using (true) with check (true);
create policy "dev_provisorio_apagar_fotos" on public.fotos for delete to anon, authenticated using (true);

-- Só o que o app usa. Apagar existe no efetivo, no serviço e na foto do diário (a tela tem o "Remover").
grant select, insert, update on public.atividades_semana to anon, authenticated;
grant select, insert, update on public.restricoes to anon, authenticated;
grant select, insert, update on public.diarios to anon, authenticated;
grant select, insert, delete on public.diario_efetivos to anon, authenticated;
grant select, insert, delete on public.diario_servicos to anon, authenticated;
grant select, insert, update, delete on public.fotos to anon, authenticated;
