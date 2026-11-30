# Memória do banco (Supabase)

Projeto **vertex-gestao**, em São Paulo (sa-east-1), plano gratuito. Atualizado em 29/11/2026.

O app ainda é meio a meio: **Obras**, **Suprimentos**, **Planejamento**, **Qualidade**, **Programação** e **Diário** já moram no banco; todo o resto (estrutura, avanço, medição, notas, estoque, orçamento, pessoas) continua nos dados de exemplo, em memória, até a vez de cada módulo.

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

### `qualidade_pendencias`
A vistoria rápida: cada linha é um problema achado na obra, com número sequencial por obra, descrição, local, pavimento, a empresa que corrige, quem acompanha, o prazo, a data da vistoria, quem vistoriou, o status (Pendente, Em andamento, Resolvido), a foto do problema, a foto da correção, a data de resolução e o histórico de observações (texto, o mais novo em cima).
- O prazo não pode ser antes da vistoria; a data de resolução existe só quando está Resolvido (CHECK).

### `qualidade_fvs_modelos`
As fichas de verificação de serviço (FVS) de cada obra: código (FVS-01...), nome, categoria, versão e os grupos com os itens a verificar (uma lista dentro da própria linha).

### `qualidade_fvs_vistorias`
Cada vez que um modelo é aplicado num ambiente. Guarda a **cópia** dos grupos do modelo (editar o modelo depois não muda vistoria antiga), o status (Em andamento, Concluída) e as respostas de cada item (OK, NC ou N.A.).
- A vistoria tem que ser da mesma obra do modelo (gatilho). Concluída tem data de conclusão (CHECK).

### `qualidade_fvs_ncs`
As não conformidades: cada NC nasce de um item marcado NC numa vistoria. Código (NC-001...), severidade, responsável, fotos, status (Aberta, Encaminhada, Corrigida, Fechada) e a linha do tempo de tudo que aconteceu.
- Um item de uma vistoria tem no máximo uma NC; a NC tem que ser da mesma obra da vistoria (gatilho). É a única tabela da Qualidade em que o app apaga linha (desfazer o NC de um item ainda Aberta).

### `qualidade_gemba`
A caça aos desperdícios: cada observação tem local, o que foi visto, a causa raiz, a ação, os tipos de desperdício (pelo menos um dos 7), o responsável, o prazo (opcional) e o status (Pendente, Em andamento, Resolvido).

Em toda a Qualidade a foto é só o endereço (texto). Foto escolhida na tela hoje é um endereço local do aparelho (`blob:`), que **não** volta depois de recarregar a página; o envio de arquivo de verdade entra num passo futuro.

### `atividades_semana`
A programação semanal da Programação (a base do PPC): cada linha é uma atividade planejada para uma semana (sempre uma segunda-feira), com torre, pavimento, serviço e empreiteiro. O status é Programada, Concluída ou Não concluída; a causa (Material, Mão de obra, Projeto, Equipamento, Clima ou Outro) é obrigatória na Não concluída e só nela (CHECK).

### `restricoes`
O que está parado e por quê (Material, Mão de obra, Projeto ou Equipamento): descrição, quem resolve, data prometida e a data de abertura. Aberta ou Removida; a Removida tem data de remoção (CHECK). Restrição não se apaga, se remove.

### `diarios`
O diário de obra de cada dia: clima da manhã e da tarde (Sol, Nublado, Chuva fraca ou Chuva forte), ocorrências, e o status Rascunho, Enviado ou Revisado. **Um diário por obra por dia** (CHECK de unicidade). O Revisado tem quem revisou (CHECK).

### `diario_efetivos`, `diario_servicos` e `fotos`
As linhas que pertencem a um diário: quantas pessoas de cada empreiteiro em cada torre (maior que zero), os serviços feitos no dia, e as fotos com a legenda e a chave "publicada" (o que o cliente vê). Todas apontam para o diário (chave estrangeira) e, por gatilho, têm que ser da mesma obra dele. A foto guarda só o endereço (texto); o envio do arquivo entra num passo futuro.

## Como as duas metades conversam

- O banco só aceita códigos no formato uuid; os dados de exemplo usam códigos curtos (`o1`, `t1`, `in2`, `p5`, `pa3`). O app traduz um no outro sem perder nada (`src/lib/idsDoBanco.js`): `o1` vira `00000000-0000-0000-0000-000000006f31`. Atividades criadas pela importação de planilha já nascem com um uuid de verdade.
- Por isso, em `suprimentos`, as colunas que apontam para o que ainda está nos dados de exemplo (insumo, fornecedor, fase, torre, pavimento, pessoas) **ainda não têm trava** de chave estrangeira. Só `obra_id` tem. A trava entra quando cada uma dessas tabelas vier para o banco.
- Em `planejamento_restricoes` e em toda a Qualidade, as colunas de pessoa e de empresa (`responsavel_id`, `empreiteiro_id`, `vistoriado_por_id`, `criada_por_id`) também não têm trava: as pessoas (`profiles`) e os empreiteiros ainda não estão no banco. Já as ligações entre as tabelas da Qualidade têm trava: modelo → vistoria → NC.
- Na Programação e no Diário, empreiteiro, torre, pavimento, serviço e pessoa também não têm trava, pelo mesmo motivo. Já `diario_efetivos`, `diario_servicos` e `fotos` têm trava para `diarios`.
- O `item_id` da NC aponta para um item que vive **dentro** do modelo (jsonb), por isso também não tem trava; os ids dos itens novos de modelo são uuid gerados pelo app.
- `membros` (quem enxerga qual obra) ainda está nos dados de exemplo. Uma obra nova aberta pelo app fica gravada no banco, mas some do seletor depois do F5, até o passo do login.

## Regras que já valem

- Lista fechada vira CHECK com o mesmo texto da tela: `situacao` da obra, `tipo` do suprimento, `kanban`, `causa` e `tipo` da restrição, e na Qualidade os status, a categoria, a severidade e os 7 desperdícios. O banco também recusa pedido pela metade, data prometida antes do pedido e chegada antes do pedido.
- A regra "diário Revisado não muda mais" (do PRD) é conferida só no app até o passo do login: travá-la no banco impediria plantar os dados de exemplo, que já têm diários revisados.
- Datas são `date`, sem fuso: o dia digitado é o dia gravado.
- `updated_at` se atualiza sozinho a cada alteração.
- Índices em `obra_id` e nas colunas de filtro (necessidade, fase, torre, semana, pai; status e prazo na Qualidade).

## Provisório até o passo do login (passo 10)

- **Segurança aberta de propósito.** As tabelas têm RLS ligada, mas com políticas provisórias (nome começa com `dev_provisorio_`) que deixam qualquer um ler e gravar, inclusive sem login (`anon`). O app roda só no computador do dono. No passo do login: tirar o acesso de `anon`, trocar as políticas por "só membros da obra" e conferir a permissão por perfil no banco.
- A permissão por perfil hoje é conferida só no app (`negado(...)` em `dados.js`).

## Arquivos

- `supabase/migrations/`: cada mudança do banco, em ordem. Nunca mudar o banco pelo painel. (`20261129140000_planejamento.sql` cria as tabelas do Planejamento; `20261129140100_planejamento_search_path.sql` corrige o caminho das funções de segurança; `20261129160000_programacao_e_diario.sql` cria as seis tabelas da Programação e do Diário; `20261129150000_qualidade.sql` cria as cinco tabelas da Qualidade.)
- `supabase-seed.sql`: carga inicial com os dados de exemplo. Pode rodar de novo; o que já existe é pulado. Gerado por `node supabase/gerar-seed.mjs`. As tabelas da Programação e do Diário entram em forma compacta: os dados vão com os códigos curtos do app e uma função temporária da própria carga os converte em uuid, do mesmo jeito que `src/lib/idsDoBanco.js`.
- `tests/check-schema.mjs`: confere que o código e o banco têm as mesmas colunas. Mudou uma migration, atualize a foto ali.
- `.env.local`: endereço do banco e chave publicável. Fica fora do Git.
