-- Qualidade: Pendências de vistoria, FVS (modelos, vistorias, não conformidades) e Gemba Walk.
-- Toda tabela tem obra_id obrigatório. Os textos de status e de lista fechada são os MESMOS
-- da tela (src/lib/qualidade.js), com acento e maiúscula: se divergir, o salvamento falha.
-- Foto: só o endereço (texto). Colunas que apontam para o que ainda mora nos dados de exemplo
-- (empresa, pessoas) não têm chave estrangeira, como nas outras tabelas.

-- ---------------------------------------------------------------- Pendências
create table public.qualidade_pendencias (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  numero_registro integer not null check (numero_registro >= 1),
  descricao text not null check (length(trim(descricao)) > 0),
  local text not null check (length(trim(local)) > 0),
  pavimento text,
  empreiteiro_id uuid not null,
  responsavel_id uuid not null,
  prazo date not null,
  data_vistoria date not null,
  vistoriado_por_id uuid not null,
  status text not null default 'Pendente' check (status in ('Pendente', 'Em andamento', 'Resolvido')),
  foto text,
  foto_evidencia text,
  data_resolucao date,
  observacoes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint qualidade_pendencias_numero unique (obra_id, numero_registro),
  constraint qualidade_pendencias_prazo check (prazo >= data_vistoria),
  -- Resolvida tem data de resolução; as outras não têm. (A foto da correção é exigida pelo app, não pelo banco.)
  constraint qualidade_pendencias_resolucao check (
    (status = 'Resolvido') = (data_resolucao is not null)
  )
);

-- ---------------------------------------------------------------- FVS: modelos
create table public.qualidade_fvs_modelos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  codigo text not null check (length(trim(codigo)) > 0),
  nome text not null check (length(trim(nome)) > 0),
  categoria text not null check (categoria in ('Impermeabilização', 'Estrutura', 'Instalações', 'Acabamento')),
  versao integer not null default 1 check (versao >= 1),
  grupos jsonb not null check (jsonb_typeof(grupos) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint qualidade_fvs_modelos_codigo unique (obra_id, codigo)
);

-- ---------------------------------------------------------------- FVS: vistorias
-- A vistoria guarda a sua cópia dos grupos do modelo: editar o modelo depois não muda vistoria antiga.
create table public.qualidade_fvs_vistorias (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  modelo_id uuid not null references public.qualidade_fvs_modelos (id) on delete restrict,
  modelo_codigo text not null,
  modelo_nome text not null,
  ambiente text not null check (length(trim(ambiente)) > 0),
  grupos jsonb not null check (jsonb_typeof(grupos) = 'array'),
  status text not null default 'Em andamento' check (status in ('Em andamento', 'Concluída')),
  criada_em date not null,
  criada_por_id uuid not null,
  concluida_em date,
  respostas jsonb not null default '{}'::jsonb check (jsonb_typeof(respostas) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint qualidade_fvs_vistorias_conclusao check ((status = 'Concluída') = (concluida_em is not null))
);

-- ---------------------------------------------------------------- FVS: não conformidades
create table public.qualidade_fvs_ncs (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  codigo text not null check (length(trim(codigo)) > 0),
  vistoria_id uuid not null references public.qualidade_fvs_vistorias (id) on delete restrict,
  item_id uuid not null,
  item_numero text not null,
  titulo text not null,
  ambiente text not null,
  descricao text not null check (length(trim(descricao)) > 0),
  solucao text,
  severidade text not null check (severidade in ('Baixa', 'Média', 'Alta')),
  responsavel_id uuid not null,
  fotos jsonb not null default '[]'::jsonb check (jsonb_typeof(fotos) = 'array'),
  status text not null default 'Aberta' check (status in ('Aberta', 'Encaminhada', 'Corrigida', 'Fechada')),
  aberta_em date not null,
  fechada_em date,
  timeline jsonb not null default '[]'::jsonb check (jsonb_typeof(timeline) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint qualidade_fvs_ncs_codigo unique (obra_id, codigo),
  -- Um item de uma vistoria tem no máximo uma NC.
  constraint qualidade_fvs_ncs_item unique (vistoria_id, item_id),
  constraint qualidade_fvs_ncs_fechamento check ((status = 'Fechada') = (fechada_em is not null))
);

-- ---------------------------------------------------------------- Gemba Walk
create table public.qualidade_gemba (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  local text not null check (length(trim(local)) > 0),
  descricao text not null check (length(trim(descricao)) > 0),
  causa_raiz text not null check (length(trim(causa_raiz)) > 0),
  acao text not null check (length(trim(acao)) > 0),
  desperdicios text[] not null check (
    cardinality(desperdicios) >= 1
    and desperdicios <@ array['Retrabalho', 'Espera', 'Transporte', 'Movimentação', 'Estoque', 'Superprodução', 'Processo desnecessário']
  ),
  responsavel_id uuid not null,
  prazo date,
  status text not null default 'Pendente' check (status in ('Pendente', 'Em andamento', 'Resolvido')),
  foto text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- "Mesma obra"
-- A vistoria tem que ser da mesma obra do modelo, e a NC da mesma obra da vistoria.
-- search_path fixo: a função só enxerga o schema public (aviso do get_advisors).
create or replace function public.qualidade_vistoria_da_mesma_obra() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.qualidade_fvs_modelos m where m.id = new.modelo_id and m.obra_id = new.obra_id) then
    raise exception 'O modelo da vistoria é de outra obra' using errcode = '23503';
  end if;
  return new;
end $$;

create or replace function public.qualidade_nc_da_mesma_obra() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.qualidade_fvs_vistorias v where v.id = new.vistoria_id and v.obra_id = new.obra_id) then
    raise exception 'A vistoria da NC é de outra obra' using errcode = '23503';
  end if;
  return new;
end $$;

create trigger qualidade_fvs_vistorias_mesma_obra before insert or update of modelo_id, obra_id on public.qualidade_fvs_vistorias
  for each row execute function public.qualidade_vistoria_da_mesma_obra();
create trigger qualidade_fvs_ncs_mesma_obra before insert or update of vistoria_id, obra_id on public.qualidade_fvs_ncs
  for each row execute function public.qualidade_nc_da_mesma_obra();

-- ---------------------------------------------------------------- Índices
-- obra_id em toda tabela (toda leitura filtra por obra); depois o que a tela filtra.
create index qualidade_pendencias_obra_status_idx on public.qualidade_pendencias (obra_id, status);
create index qualidade_pendencias_obra_prazo_idx on public.qualidade_pendencias (obra_id, prazo);
create index qualidade_fvs_modelos_obra_id_idx on public.qualidade_fvs_modelos (obra_id);
create index qualidade_fvs_vistorias_obra_status_idx on public.qualidade_fvs_vistorias (obra_id, status);
create index qualidade_fvs_vistorias_modelo_id_idx on public.qualidade_fvs_vistorias (modelo_id);
create index qualidade_fvs_ncs_obra_status_idx on public.qualidade_fvs_ncs (obra_id, status);
create index qualidade_gemba_obra_status_idx on public.qualidade_gemba (obra_id, status);

-- ---------------------------------------------------------------- updated_at automático
create trigger qualidade_pendencias_updated_at before update on public.qualidade_pendencias
  for each row execute function public.tocar_updated_at();
create trigger qualidade_fvs_modelos_updated_at before update on public.qualidade_fvs_modelos
  for each row execute function public.tocar_updated_at();
create trigger qualidade_fvs_vistorias_updated_at before update on public.qualidade_fvs_vistorias
  for each row execute function public.tocar_updated_at();
create trigger qualidade_fvs_ncs_updated_at before update on public.qualidade_fvs_ncs
  for each row execute function public.tocar_updated_at();
create trigger qualidade_gemba_updated_at before update on public.qualidade_gemba
  for each row execute function public.tocar_updated_at();

-- ---------------------------------------------------------------- RLS provisória
-- RLS ligada. As políticas abertas abaixo são PROVISÓRIAS (modo desenvolvimento, sem login,
-- anon liberado, por decisão do dono): o passo 10 (login e banco) troca por políticas por
-- membro e perfil.
alter table public.qualidade_pendencias enable row level security;
alter table public.qualidade_fvs_modelos enable row level security;
alter table public.qualidade_fvs_vistorias enable row level security;
alter table public.qualidade_fvs_ncs enable row level security;
alter table public.qualidade_gemba enable row level security;

create policy "dev_provisorio_ler_qualidade_pendencias" on public.qualidade_pendencias for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_qualidade_pendencias" on public.qualidade_pendencias for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_qualidade_pendencias" on public.qualidade_pendencias for update to anon, authenticated using (true) with check (true);

create policy "dev_provisorio_ler_qualidade_fvs_modelos" on public.qualidade_fvs_modelos for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_qualidade_fvs_modelos" on public.qualidade_fvs_modelos for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_qualidade_fvs_modelos" on public.qualidade_fvs_modelos for update to anon, authenticated using (true) with check (true);

create policy "dev_provisorio_ler_qualidade_fvs_vistorias" on public.qualidade_fvs_vistorias for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_qualidade_fvs_vistorias" on public.qualidade_fvs_vistorias for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_qualidade_fvs_vistorias" on public.qualidade_fvs_vistorias for update to anon, authenticated using (true) with check (true);

create policy "dev_provisorio_ler_qualidade_fvs_ncs" on public.qualidade_fvs_ncs for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_qualidade_fvs_ncs" on public.qualidade_fvs_ncs for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_qualidade_fvs_ncs" on public.qualidade_fvs_ncs for update to anon, authenticated using (true) with check (true);
create policy "dev_provisorio_apagar_qualidade_fvs_ncs" on public.qualidade_fvs_ncs for delete to anon, authenticated using (true);

create policy "dev_provisorio_ler_qualidade_gemba" on public.qualidade_gemba for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_qualidade_gemba" on public.qualidade_gemba for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_qualidade_gemba" on public.qualidade_gemba for update to anon, authenticated using (true) with check (true);

-- Só o que o app usa. Apagar existe só na NC (tirar o NC de um item da vistoria desfaz a NC).
grant select, insert, update on public.qualidade_pendencias to anon, authenticated;
grant select, insert, update on public.qualidade_fvs_modelos to anon, authenticated;
grant select, insert, update on public.qualidade_fvs_vistorias to anon, authenticated;
grant select, insert, update, delete on public.qualidade_fvs_ncs to anon, authenticated;
grant select, insert, update on public.qualidade_gemba to anon, authenticated;
