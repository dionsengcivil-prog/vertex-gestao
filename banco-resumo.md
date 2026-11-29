# Memória do banco (Supabase)

Projeto **vertex-gestao**, em São Paulo (sa-east-1), plano gratuito. Atualizado em 29/11/2026.

O app ainda é meio a meio: **Obras**, **Suprimentos** e **Planejamento** já moram no banco; todo o resto (estrutura, avanço, diário, medição, notas, estoque, orçamento, pessoas) continua nos dados de exemplo, em memória, até a vez de cada módulo.

## Tabelas que existem

### `obras`
Cada obra que a empresa toca: nome, código curto (RM-01, CM-02), endereço, cliente, data de início, data-meta de entrega e situação (Em andamento, Concluída ou Parada). O seletor de obra no topo do app lê daqui. Obra não se apaga pelo app.

### `suprimentos`
O cronograma de suprimentos: cada linha é algo que precisa chegar na obra. Guarda o tipo (Insumo por torre ou Pacote de compra), o insumo e a quantidade (ou a descrição do pacote), para onde vai (fase, torre, pavimento), a necessidade na obra, o prazo de entrega em dias, e as datas do pedido, da promessa do fornecedor e da chegada, com quem registrou cada uma. Nenhum valor em reais. A etapa (A pedir, Pedido feito, Entregue) e a situação (Em dia, Atenção, Atrasado) não são guardadas: o app calcula pelas datas.

Toda linha tem `obra_id`, obrigatório, apontando para `obras`.

### `planejamento_atividades`
A EAP da obra (o Last Planner): cada linha é uma atividade, que pode ser subatividade de outra (`pai_id`, em qualquer profundidade). Guarda o título, as datas de início e fim, o progresso (0 a 100), se está arquivada, a coluna do Kanban (A Fazer, Em Andamento, Concluído), a causa de não realização e o checklist de subtarefas (uma lista dentro da própria linha). As quatro abas do Planejamento leem esta mesma tabela.
- Uma atividade concluída não tem causa de não realização (CHECK).
- A subatividade tem que ser da mesma obra que o pai (gatilho).

### `planejamento_restricoes`
O médio prazo: o que trava uma atividade. Guarda o tipo (Material, Mão de obra, Método, Equipamento, Projeto, Segurança, Logística), a descrição, a semana em que trava (sempre uma segunda-feira), o prazo para resolver, quem destrava e se já foi resolvida. Cai junto se a atividade travada for apagada.
- A atividade travada tem que ser da mesma obra (gatilho).

### `planejamento_calendario`
O calendário de trabalho de cada obra (uma linha por obra): se trabalha aos sábados e a lista de feriados. Feriado não conta como dia útil nas durações.

## Como as duas metades conversam

- O banco só aceita códigos no formato uuid; os dados de exemplo usam códigos curtos (`o1`, `t1`, `in2`, `p5`, `pa3`). O app traduz um no outro sem perder nada (`src/lib/idsDoBanco.js`): `o1` vira `00000000-0000-0000-0000-000000006f31`. Atividades criadas pela importação de planilha já nascem com um uuid de verdade.
- Por isso, em `suprimentos`, as colunas que apontam para o que ainda está nos dados de exemplo (insumo, fornecedor, fase, torre, pavimento, pessoas) **ainda não têm trava** de chave estrangeira. Só `obra_id` tem. A trava entra quando cada uma dessas tabelas vier para o banco.
- Em `planejamento_restricoes`, `responsavel_id` também não tem trava: as pessoas (`profiles`) ainda não estão no banco.
- `membros` (quem enxerga qual obra) ainda está nos dados de exemplo. Uma obra nova aberta pelo app fica gravada no banco, mas some do seletor depois do F5, até o passo do login.

## Regras que já valem

- Lista fechada vira CHECK com o mesmo texto da tela: `situacao` da obra, `tipo` do suprimento, `kanban`, `causa` e `tipo` da restrição. O banco também recusa pedido pela metade, data prometida antes do pedido e chegada antes do pedido.
- Datas são `date`, sem fuso: o dia digitado é o dia gravado.
- `updated_at` se atualiza sozinho a cada alteração.
- Índices em `obra_id` e nas colunas de filtro (necessidade, fase, torre, semana, pai).

## Provisório até o passo do login (passo 10)

- **Segurança aberta de propósito.** As tabelas têm RLS ligada, mas com políticas provisórias (nome começa com `dev_provisorio_`) que deixam qualquer um ler e gravar, inclusive sem login (`anon`). O app roda só no computador do dono. No passo do login: tirar o acesso de `anon`, trocar as políticas por "só membros da obra" e conferir a permissão por perfil no banco.
- A permissão por perfil hoje é conferida só no app (`negado(...)` em `dados.js`).

## Arquivos

- `supabase/migrations/`: cada mudança do banco, em ordem. Nunca mudar o banco pelo painel. (`20261129140000_planejamento.sql` cria as tabelas do Planejamento; `20261129140100_planejamento_search_path.sql` corrige o caminho das funções de segurança.)
- `supabase-seed.sql`: carga inicial com os dados de exemplo. Pode rodar de novo; o que já existe é pulado. Gerado por `node supabase/gerar-seed.mjs`.
- `tests/check-schema.mjs`: confere que o código e o banco têm as mesmas colunas. Mudou uma migration, atualize a foto ali.
- `.env.local`: endereço do banco e chave publicável. Fica fora do Git.
