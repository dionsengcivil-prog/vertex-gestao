-- Cronograma de suprimentos (módulo 13). Sem valor em reais.
-- A etapa (A pedir, Pedido feito, Entregue) e a situação não são colunas: saem das datas.
-- insumo, fornecedor, fase, torre, pavimento e pessoas ainda moram na memória do
-- app; por isso essas colunas ainda não têm trava (FK). Só obra_id tem.

create table public.suprimentos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete restrict,
  tipo text not null check (tipo in ('Insumo por torre', 'Pacote de compra')),
  insumo_id uuid,
  quantidade numeric(14, 3) check (quantidade > 0),
  descricao text,
  fase_id uuid not null,
  torre_id uuid,
  pavimento_id uuid,
  data_necessidade date not null,
  prazo_entrega_dias integer not null check (prazo_entrega_dias >= 0),
  fornecedor_id uuid,
  data_pedido date,
  data_prometida date,
  data_chegada date,
  observacao text,
  observacao_chegada text,
  criado_por_id uuid not null,
  criado_em date not null default current_date,
  pedido_por_id uuid,
  chegada_por_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Insumo por torre precisa de insumo, quantidade e torre; pacote precisa de descrição.
  constraint suprimentos_campos_do_tipo check (
    (tipo = 'Insumo por torre' and insumo_id is not null and quantidade is not null and torre_id is not null)
    or (tipo = 'Pacote de compra' and descricao is not null and length(trim(descricao)) > 0)
  ),
  -- O pedido entra inteiro (fornecedor, data e prometida) ou não entra.
  constraint suprimentos_pedido_completo check (
    (fornecedor_id is null) = (data_pedido is null) and (data_pedido is null) = (data_prometida is null)
  ),
  constraint suprimentos_prometida_depois_do_pedido check (data_prometida is null or data_prometida >= data_pedido),
  constraint suprimentos_chegada_depois_do_pedido check (data_chegada is null or (data_pedido is not null and data_chegada >= data_pedido))
);

create index suprimentos_obra_id_idx on public.suprimentos (obra_id);
create index suprimentos_obra_necessidade_idx on public.suprimentos (obra_id, data_necessidade);
create index suprimentos_fase_id_idx on public.suprimentos (fase_id);
create index suprimentos_torre_id_idx on public.suprimentos (torre_id);

create trigger suprimentos_updated_at before update on public.suprimentos
  for each row execute function public.tocar_updated_at();

-- RLS ligada; políticas abertas PROVISÓRIAS até o passo do login.
alter table public.suprimentos enable row level security;

create policy "dev_provisorio_ler_suprimentos" on public.suprimentos for select to anon, authenticated using (true);
create policy "dev_provisorio_criar_suprimentos" on public.suprimentos for insert to anon, authenticated with check (true);
create policy "dev_provisorio_editar_suprimentos" on public.suprimentos for update to anon, authenticated using (true) with check (true);
create policy "dev_provisorio_apagar_suprimentos" on public.suprimentos for delete to anon, authenticated using (true);

grant select, insert, update, delete on public.suprimentos to anon, authenticated;
