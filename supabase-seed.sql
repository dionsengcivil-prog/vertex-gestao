-- Carga inicial do banco com os dados de exemplo (gerado por supabase/gerar-seed.mjs).
-- Pode rodar de novo: linha que já existe é pulada (on conflict do nothing).
-- Datas relativas a "hoje" = 13/11/2026, o mesmo dia fixo dos dados de exemplo.

insert into public.obras (id, grupo_contrato_id, nome, codigo, endereco, cliente, data_inicio, data_meta_entrega, situacao) values
  ('00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000006731', 'Residencial Modelo', 'RM-01', 'Av. das Palmeiras, 1200', 'Incorporadora Modelo S.A.', '2025-03-10', '2028-06-30', 'Em andamento'),
  ('00000000-0000-0000-0000-000000006f32', '00000000-0000-0000-0000-000000006732', 'Condomínio Modelo II', 'CM-02', 'Rua dos Ipês, 450', 'Habitacional Modelo Ltda.', '2026-09-01', '2027-12-20', 'Em andamento')
on conflict (id) do nothing;

insert into public.suprimentos (id, obra_id, tipo, insumo_id, quantidade, descricao, fase_id, torre_id, pavimento_id, data_necessidade, prazo_entrega_dias, fornecedor_id, data_pedido, data_prometida, data_chegada, observacao, observacao_chegada, criado_por_id, criado_em, pedido_por_id, chegada_por_id) values
  ('00000000-0000-0000-0000-000000737531', '00000000-0000-0000-0000-000000006f31', 'Insumo por torre', '00000000-0000-0000-0000-000000696e31', 12000, null, '00000000-0000-0000-0000-000000006631', '00000000-0000-0000-0000-000000007431', '00000000-0000-0000-0000-74312d703136', '2026-11-20', 10, null, null, null, null, null, null, '00000000-0000-0000-0000-000000007032', '2026-11-02', null, null),
  ('00000000-0000-0000-0000-000000737532', '00000000-0000-0000-0000-000000006f31', 'Insumo por torre', '00000000-0000-0000-0000-000000696e32', 400, null, '00000000-0000-0000-0000-000000006631', '00000000-0000-0000-0000-000000007432', null, '2026-11-30', 13, null, null, null, null, null, null, '00000000-0000-0000-0000-000000007032', '2026-11-06', null, null),
  ('00000000-0000-0000-0000-000000737533', '00000000-0000-0000-0000-000000006f31', 'Insumo por torre', '00000000-0000-0000-0000-000000696e36', 1850, null, '00000000-0000-0000-0000-000000006631', '00000000-0000-0000-0000-000000007431', '00000000-0000-0000-0000-0074312d7032', '2026-12-20', 10, null, null, null, null, 'Pisos do 1º ao 4º pavimento.', null, '00000000-0000-0000-0000-000000007032', '2026-11-05', null, null),
  ('00000000-0000-0000-0000-000000737534', '00000000-0000-0000-0000-000000006f31', 'Pacote de compra', null, null, 'Esquadrias de alumínio · Fase 1', '00000000-0000-0000-0000-000000006631', null, null, '2027-03-01', 90, null, null, null, null, 'Fabricação sob medida.', null, '00000000-0000-0000-0000-000000007032', '2026-10-20', null, null),
  ('00000000-0000-0000-0000-000000737535', '00000000-0000-0000-0000-000000006f31', 'Insumo por torre', '00000000-0000-0000-0000-000000696e34', 30, null, '00000000-0000-0000-0000-000000006631', '00000000-0000-0000-0000-000000007431', null, '2026-11-18', 5, '00000000-0000-0000-0000-000000666f34', '2026-11-06', '2026-11-12', null, null, null, '00000000-0000-0000-0000-000000007032', '2026-11-03', '00000000-0000-0000-0000-000000007034', null),
  ('00000000-0000-0000-0000-000000737536', '00000000-0000-0000-0000-000000006f31', 'Insumo por torre', '00000000-0000-0000-0000-000000696e39', 120, null, '00000000-0000-0000-0000-000000006631', '00000000-0000-0000-0000-000000007431', null, '2026-11-25', 10, '00000000-0000-0000-0000-000000666f36', '2026-11-10', '2026-11-22', null, 'Enfiação do 1º ao 6º pavimento.', null, '00000000-0000-0000-0000-000000007032', '2026-11-04', '00000000-0000-0000-0000-000000007034', null),
  ('00000000-0000-0000-0000-000000737537', '00000000-0000-0000-0000-000000006f31', 'Insumo por torre', '00000000-0000-0000-0000-000000696e32', 200, null, '00000000-0000-0000-0000-000000006631', '00000000-0000-0000-0000-000000007431', null, '2026-11-16', 5, '00000000-0000-0000-0000-000000666f32', '2026-11-09', '2026-11-18', null, null, null, '00000000-0000-0000-0000-000000007032', '2026-11-04', '00000000-0000-0000-0000-000000007034', null),
  ('00000000-0000-0000-0000-000000737538', '00000000-0000-0000-0000-000000006f31', 'Insumo por torre', '00000000-0000-0000-0000-000000696e33', 4000, null, '00000000-0000-0000-0000-000000006631', '00000000-0000-0000-0000-000000007432', null, '2026-11-10', 7, '00000000-0000-0000-0000-000000666f33', '2026-11-01', '2026-11-08', '2026-11-07', null, null, '00000000-0000-0000-0000-000000007032', '2026-10-25', '00000000-0000-0000-0000-000000007034', '00000000-0000-0000-0000-000000007035'),
  ('00000000-0000-0000-0000-000000737539', '00000000-0000-0000-0000-000000006f31', 'Insumo por torre', '00000000-0000-0000-0000-0000696e3130', 180, null, '00000000-0000-0000-0000-000000006631', '00000000-0000-0000-0000-000000007431', null, '2026-11-05', 5, '00000000-0000-0000-0000-000000666f37', '2026-10-28', '2026-11-04', '2026-11-07', null, 'Chegou com 2 dias de atraso; prumadas do 1º ao 8º.', '00000000-0000-0000-0000-000000007032', '2026-10-22', '00000000-0000-0000-0000-000000007034', '00000000-0000-0000-0000-000000007035'),
  ('00000000-0000-0000-0000-000073753132', '00000000-0000-0000-0000-000000006f31', 'Insumo por torre', '00000000-0000-0000-0000-000000696e38', 90, null, '00000000-0000-0000-0000-000000006631', '00000000-0000-0000-0000-000000007431', null, '2027-01-20', 7, null, null, null, null, 'Pintura interna do 1º ao 4º pavimento.', null, '00000000-0000-0000-0000-000000007032', '2026-11-12', null, null),
  ('00000000-0000-0000-0000-000073753130', '00000000-0000-0000-0000-000000006f32', 'Insumo por torre', '00000000-0000-0000-0000-000000696e35', 3000, null, '00000000-0000-0000-0000-000000006633', '00000000-0000-0000-0000-000000006261', null, '2026-11-24', 10, null, null, null, null, null, null, '00000000-0000-0000-0000-000000007031', '2026-11-08', null, null),
  ('00000000-0000-0000-0000-000073753131', '00000000-0000-0000-0000-000000006f32', 'Insumo por torre', '00000000-0000-0000-0000-000000696e35', 2000, null, '00000000-0000-0000-0000-000000006633', '00000000-0000-0000-0000-000000006262', null, '2026-11-20', 7, '00000000-0000-0000-0000-000000666f35', '2026-11-08', '2026-11-17', null, null, null, '00000000-0000-0000-0000-000000007031', '2026-11-01', '00000000-0000-0000-0000-000000007031', null)
on conflict (id) do nothing;

insert into public.planejamento_atividades (id, obra_id, pai_id, ordem, titulo, inicio, fim, progresso, arquivada, kanban, causa, subtarefas) values
  ('00000000-0000-0000-0000-000000706131', '00000000-0000-0000-0000-000000006f31', null, 1, 'Demolição', '2026-10-19', '2026-11-06', 100, false, 'A Fazer', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000000706132', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000706131', 1, 'Retirada de forro', '2026-10-19', '2026-10-23', 100, false, 'Concluído', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000000706133', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000706131', 2, 'Demolição de alvenaria', '2026-10-26', '2026-11-06', 80, false, 'Em Andamento', null, '[{"id":"st1","titulo":"Isolar o bloco 2","feita":true},{"id":"st2","titulo":"Retirar entulho do 3º andar","feita":false}]'::jsonb),
  ('00000000-0000-0000-0000-000000706134', '00000000-0000-0000-0000-000000006f31', null, 2, 'Hidráulica', '2026-11-02', '2026-12-04', 60, false, 'A Fazer', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000000706135', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000706134', 1, 'Prumadas', '2026-11-02', '2026-11-13', 100, false, 'Concluído', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000000706136', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000706134', 2, 'Ramais e pontos', '2026-11-09', '2026-11-20', 40, false, 'Em Andamento', null, '[{"id":"st3","titulo":"Ramais do bloco 1","feita":true},{"id":"st4","titulo":"Pontos do 5º ao 8º andar","feita":false}]'::jsonb),
  ('00000000-0000-0000-0000-000000706138', '00000000-0000-0000-0000-000000006f31', null, 3, 'Elétrica', '2026-11-09', '2026-12-11', 30, false, 'A Fazer', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000000706139', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000706138', 1, 'Eletrodutos', '2026-11-09', '2026-11-18', 50, false, 'A Fazer', 'Material', '[]'::jsonb),
  ('00000000-0000-0000-0000-000070613130', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000706138', 2, 'Fiação e quadros', '2026-11-16', '2026-11-30', 0, false, 'A Fazer', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000070613131', '00000000-0000-0000-0000-000000006f31', null, 4, 'Reboco', '2026-11-23', '2026-12-18', 0, false, 'A Fazer', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000070613132', '00000000-0000-0000-0000-000000006f31', null, 5, 'Acabamento', '2026-12-07', '2027-01-15', 0, false, 'A Fazer', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000070613133', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000070613132', 1, 'Pintura interna', '2026-12-07', '2026-12-31', 0, false, 'A Fazer', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000000706231', '00000000-0000-0000-0000-000000006f32', null, 1, 'Canteiro e locação', '2026-09-01', '2026-09-12', 100, false, 'Concluído', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000000706232', '00000000-0000-0000-0000-000000006f32', null, 2, 'Fundação', '2026-09-14', '2026-10-30', 70, false, 'A Fazer', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000000706233', '00000000-0000-0000-0000-000000006f32', '00000000-0000-0000-0000-000000706232', 1, 'Estacas', '2026-09-14', '2026-10-02', 100, false, 'Concluído', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000000706234', '00000000-0000-0000-0000-000000006f32', '00000000-0000-0000-0000-000000706232', 2, 'Blocos e vigas', '2026-10-05', '2026-10-30', 40, false, 'Em Andamento', null, '[]'::jsonb),
  ('00000000-0000-0000-0000-000000706235', '00000000-0000-0000-0000-000000006f32', null, 3, 'Estrutura', '2026-11-02', '2026-12-18', 0, false, 'A Fazer', null, '[]'::jsonb)
on conflict (id) do nothing;

insert into public.planejamento_restricoes (id, obra_id, atividade_id, tipo, descricao, semana_inicio, prazo, responsavel_id, resolvida) values
  ('00000000-0000-0000-0000-000000727331', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000706133', 'Método', 'Definir a sequência da demolição do 3º andar', '2026-11-02', '2026-11-06', '00000000-0000-0000-0000-000000007032', true),
  ('00000000-0000-0000-0000-000000727332', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000706136', 'Material', 'Tubos de 25 mm em falta na obra', '2026-11-09', '2026-11-16', '00000000-0000-0000-0000-000000007033', false),
  ('00000000-0000-0000-0000-000000727333', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000706139', 'Projeto', 'Projeto elétrico da Torre 2 com revisão pendente', '2026-11-09', '2026-11-20', '00000000-0000-0000-0000-000000007032', false),
  ('00000000-0000-0000-0000-000000727334', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000070613130', 'Mão de obra', 'Falta eletricista na frente da Torre 1', '2026-11-16', '2026-11-24', '00000000-0000-0000-0000-000000007033', true),
  ('00000000-0000-0000-0000-000000727335', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000070613132', 'Logística', 'Acesso do caminhão de pintura bloqueado', '2026-11-16', '2026-11-17', '00000000-0000-0000-0000-000000007035', true),
  ('00000000-0000-0000-0000-000000727338', '00000000-0000-0000-0000-000000006f32', '00000000-0000-0000-0000-000000706234', 'Método', 'Ordem de concretagem dos blocos', '2026-11-09', '2026-11-13', '00000000-0000-0000-0000-000000007032', false)
on conflict (id) do nothing;

insert into public.planejamento_calendario (obra_id, sabado, feriados) values
  ('00000000-0000-0000-0000-000000006f31', false, '{2026-11-20,2026-12-25,2027-01-01}'::date[]),
  ('00000000-0000-0000-0000-000000006f32', true, '{2026-12-25}'::date[])
on conflict (obra_id) do nothing;

insert into public.qualidade_fvs_modelos (id, obra_id, codigo, nome, categoria, versao, grupos) values
  ('00000000-0000-0000-0000-000000666d31', '00000000-0000-0000-0000-000000006f31', 'FVS-01', 'Impermeabilização — Áreas Molhadas', 'Impermeabilização', 1, '[{"nome":"Pré-execução","itens":[{"id":"fm1-1-1","titulo":"Substrato limpo, seco e regularizado"},{"id":"fm1-1-2","titulo":"Ralos e tubulações fixados e vedados"},{"id":"fm1-1-3","titulo":"Meia-cana e arredondamento dos cantos executados"}]},{"nome":"Execução","itens":[{"id":"fm1-2-1","titulo":"Primer aplicado em toda a superfície"},{"id":"fm1-2-2","titulo":"Número de demãos conforme o projeto"},{"id":"fm1-2-3","titulo":"Reforço em ralos, cantos e rodapés"},{"id":"fm1-2-4","titulo":"Subida na parede na altura mínima exigida"}]},{"nome":"Proteção e acabamento","itens":[{"id":"fm1-3-1","titulo":"Teste de estanqueidade de 24 h sem vazamento"},{"id":"fm1-3-2","titulo":"Proteção mecânica aplicada"},{"id":"fm1-3-3","titulo":"Limpeza e registro fotográfico"}]}]'::jsonb),
  ('00000000-0000-0000-0000-000000666d32', '00000000-0000-0000-0000-000000006f31', 'FVS-02', 'Revestimento Cerâmico', 'Acabamento', 2, '[{"nome":"Preparação","itens":[{"id":"fm2-1-1","titulo":"Base nivelada e curada"},{"id":"fm2-1-2","titulo":"Argamassa colante conforme a especificação"},{"id":"fm2-1-3","titulo":"Paginação e juntas definidas"}]},{"nome":"Assentamento","itens":[{"id":"fm2-2-1","titulo":"Peças sem trincas ou lascas"},{"id":"fm2-2-2","titulo":"Planeza e alinhamento"},{"id":"fm2-2-3","titulo":"Juntas uniformes e preenchidas"},{"id":"fm2-2-4","titulo":"Caimento para o ralo conforme o projeto"}]}]'::jsonb),
  ('00000000-0000-0000-0000-000000666d33', '00000000-0000-0000-0000-000000006f32', 'FVS-01', 'Impermeabilização — Áreas Molhadas', 'Impermeabilização', 1, '[{"nome":"Pré-execução","itens":[{"id":"fm3-1-1","titulo":"Substrato limpo, seco e regularizado"},{"id":"fm3-1-2","titulo":"Ralos e tubulações fixados e vedados"},{"id":"fm3-1-3","titulo":"Meia-cana e arredondamento dos cantos executados"}]},{"nome":"Execução","itens":[{"id":"fm3-2-1","titulo":"Primer aplicado em toda a superfície"},{"id":"fm3-2-2","titulo":"Número de demãos conforme o projeto"},{"id":"fm3-2-3","titulo":"Reforço em ralos, cantos e rodapés"},{"id":"fm3-2-4","titulo":"Subida na parede na altura mínima exigida"}]},{"nome":"Proteção e acabamento","itens":[{"id":"fm3-3-1","titulo":"Teste de estanqueidade de 24 h sem vazamento"},{"id":"fm3-3-2","titulo":"Proteção mecânica aplicada"},{"id":"fm3-3-3","titulo":"Limpeza e registro fotográfico"}]}]'::jsonb)
on conflict (id) do nothing;

insert into public.qualidade_fvs_vistorias (id, obra_id, modelo_id, modelo_codigo, modelo_nome, ambiente, grupos, status, criada_em, criada_por_id, concluida_em, respostas) values
  ('00000000-0000-0000-0000-000000667631', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000666d31', 'FVS-01', 'Impermeabilização — Áreas Molhadas', 'Banheiro Social · Térreo', '[{"nome":"Pré-execução","itens":[{"id":"fm1-1-1","titulo":"Substrato limpo, seco e regularizado"},{"id":"fm1-1-2","titulo":"Ralos e tubulações fixados e vedados"},{"id":"fm1-1-3","titulo":"Meia-cana e arredondamento dos cantos executados"}]},{"nome":"Execução","itens":[{"id":"fm1-2-1","titulo":"Primer aplicado em toda a superfície"},{"id":"fm1-2-2","titulo":"Número de demãos conforme o projeto"},{"id":"fm1-2-3","titulo":"Reforço em ralos, cantos e rodapés"},{"id":"fm1-2-4","titulo":"Subida na parede na altura mínima exigida"}]},{"nome":"Proteção e acabamento","itens":[{"id":"fm1-3-1","titulo":"Teste de estanqueidade de 24 h sem vazamento"},{"id":"fm1-3-2","titulo":"Proteção mecânica aplicada"},{"id":"fm1-3-3","titulo":"Limpeza e registro fotográfico"}]}]'::jsonb, 'Concluída', '2026-11-05', '00000000-0000-0000-0000-000000007033', '2026-11-05', '{"fm1-1-1":"OK","fm1-1-2":"OK","fm1-1-3":"OK","fm1-2-1":"OK","fm1-2-2":"OK","fm1-2-3":"NC","fm1-2-4":"N.A.","fm1-3-1":"OK","fm1-3-2":"NC","fm1-3-3":"OK"}'::jsonb),
  ('00000000-0000-0000-0000-000000667632', '00000000-0000-0000-0000-000000006f31', '00000000-0000-0000-0000-000000666d32', 'FVS-02', 'Revestimento Cerâmico', 'Cozinha · Apto modelo', '[{"nome":"Preparação","itens":[{"id":"fm2-1-1","titulo":"Base nivelada e curada"},{"id":"fm2-1-2","titulo":"Argamassa colante conforme a especificação"},{"id":"fm2-1-3","titulo":"Paginação e juntas definidas"}]},{"nome":"Assentamento","itens":[{"id":"fm2-2-1","titulo":"Peças sem trincas ou lascas"},{"id":"fm2-2-2","titulo":"Planeza e alinhamento"},{"id":"fm2-2-3","titulo":"Juntas uniformes e preenchidas"},{"id":"fm2-2-4","titulo":"Caimento para o ralo conforme o projeto"}]}]'::jsonb, 'Em andamento', '2026-11-12', '00000000-0000-0000-0000-000000007033', null, '{"fm2-1-1":"OK","fm2-1-2":"OK","fm2-1-3":"OK","fm2-2-1":"OK","fm2-2-2":"NC","fm2-2-3":"NC"}'::jsonb),
  ('00000000-0000-0000-0000-000000667633', '00000000-0000-0000-0000-000000006f32', '00000000-0000-0000-0000-000000666d33', 'FVS-01', 'Impermeabilização — Áreas Molhadas', 'Banheiro · Bloco A', '[{"nome":"Pré-execução","itens":[{"id":"fm3-1-1","titulo":"Substrato limpo, seco e regularizado"},{"id":"fm3-1-2","titulo":"Ralos e tubulações fixados e vedados"},{"id":"fm3-1-3","titulo":"Meia-cana e arredondamento dos cantos executados"}]},{"nome":"Execução","itens":[{"id":"fm3-2-1","titulo":"Primer aplicado em toda a superfície"},{"id":"fm3-2-2","titulo":"Número de demãos conforme o projeto"},{"id":"fm3-2-3","titulo":"Reforço em ralos, cantos e rodapés"},{"id":"fm3-2-4","titulo":"Subida na parede na altura mínima exigida"}]},{"nome":"Proteção e acabamento","itens":[{"id":"fm3-3-1","titulo":"Teste de estanqueidade de 24 h sem vazamento"},{"id":"fm3-3-2","titulo":"Proteção mecânica aplicada"},{"id":"fm3-3-3","titulo":"Limpeza e registro fotográfico"}]}]'::jsonb, 'Em andamento', '2026-11-12', '00000000-0000-0000-0000-000000007031', null, '{"fm3-1-1":"OK","fm3-1-2":"OK"}'::jsonb)
on conflict (id) do nothing;

insert into public.qualidade_fvs_ncs (id, obra_id, codigo, vistoria_id, item_id, item_numero, titulo, ambiente, descricao, solucao, severidade, responsavel_id, fotos, status, aberta_em, fechada_em, timeline) values
  ('00000000-0000-0000-0000-0000006e6331', '00000000-0000-0000-0000-000000006f31', 'NC-001', '00000000-0000-0000-0000-000000667631', '00000000-0000-0000-0066-6d312d322d33', '2.3', 'Reforço em ralos, cantos e rodapés', 'Banheiro Social · Térreo', 'Sem reforço de manta nos cantos do box e ao redor do ralo.', 'Refazer o reforço com tela e nova demão.', 'Alta', '00000000-0000-0000-0000-000000007033', '["data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%237A5C5C%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ECanto%20sem%20refor%C3%A7o%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E"]'::jsonb, 'Fechada', '2026-11-05', '2026-11-10', '[{"em":"2026-11-05","hora":"14:18","por_id":"p3","acao":"Aberta","nota":""},{"em":"2026-11-06","hora":"08:40","por_id":"p2","acao":"Encaminhada para correção","nota":"Impermeabilizadora aciona a equipe."},{"em":"2026-11-09","hora":"17:05","por_id":"p3","acao":"Marcada como corrigida","nota":""},{"em":"2026-11-10","hora":"09:30","por_id":"p2","acao":"Aprovada e fechada","nota":""}]'::jsonb),
  ('00000000-0000-0000-0000-0000006e6332', '00000000-0000-0000-0000-000000006f31', 'NC-002', '00000000-0000-0000-0000-000000667631', '00000000-0000-0000-0066-6d312d332d32', '3.2', 'Proteção mecânica aplicada', 'Banheiro Social · Térreo', 'Proteção mecânica com trinca e falha na junta junto à porta.', 'Remover o trecho e refazer a proteção.', 'Média', '00000000-0000-0000-0000-000000007032', '["data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%238A6D4B%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EProte%C3%A7%C3%A3o%20trincada%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E"]'::jsonb, 'Corrigida', '2026-11-05', null, '[{"em":"2026-11-05","hora":"14:20","por_id":"p3","acao":"Aberta","nota":""},{"em":"2026-11-06","hora":"08:42","por_id":"p2","acao":"Encaminhada para correção","nota":""},{"em":"2026-11-12","hora":"16:20","por_id":"p3","acao":"Marcada como corrigida","nota":"Trecho refeito, aguardando a conferência."}]'::jsonb),
  ('00000000-0000-0000-0000-0000006e6333', '00000000-0000-0000-0000-000000006f31', 'NC-003', '00000000-0000-0000-0000-000000667632', '00000000-0000-0000-0066-6d322d322d33', '2.3', 'Juntas uniformes e preenchidas', 'Cozinha · Apto modelo', 'Juntas com largura variando de 2 a 5 mm e falhas de rejunte.', 'Refazer o rejunte e nivelar a largura das juntas.', 'Baixa', '00000000-0000-0000-0000-000000007033', '[]'::jsonb, 'Encaminhada', '2026-11-12', null, '[{"em":"2026-11-12","hora":"15:02","por_id":"p3","acao":"Aberta","nota":""},{"em":"2026-11-12","hora":"15:40","por_id":"p2","acao":"Encaminhada para correção","nota":""}]'::jsonb),
  ('00000000-0000-0000-0000-0000006e6334', '00000000-0000-0000-0000-000000006f31', 'NC-004', '00000000-0000-0000-0000-000000667632', '00000000-0000-0000-0066-6d322d322d32', '2.2', 'Planeza e alinhamento', 'Cozinha · Apto modelo', 'Peças desalinhadas na parede da pia, com desnível visível.', 'Remover e reassentar as peças desalinhadas.', 'Média', '00000000-0000-0000-0000-000000007032', '["data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%234F6B7A%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPe%C3%A7as%20desalinhadas%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E"]'::jsonb, 'Aberta', '2026-11-12', null, '[{"em":"2026-11-12","hora":"15:01","por_id":"p3","acao":"Aberta","nota":""}]'::jsonb)
on conflict (id) do nothing;

insert into public.qualidade_pendencias (id, obra_id, numero_registro, descricao, local, pavimento, empreiteiro_id, responsavel_id, prazo, data_vistoria, vistoriado_por_id, status, foto, foto_evidencia, data_resolucao, observacoes) values
  ('00000000-0000-0000-0000-000000706431', '00000000-0000-0000-0000-000000006f31', 1, 'Fissura diagonal na parede do hall do 5º pavimento, perto da porta do elevador.', 'Torre 1 · Hall', '5º', '00000000-0000-0000-0000-000000006533', '00000000-0000-0000-0000-000000007033', '2026-11-10', '2026-11-04', '00000000-0000-0000-0000-000000007032', 'Pendente', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%236B7A99%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EFissura%20no%20hall%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E', null, null, '[04/11/2026 09:12] Registrada na vistoria de recebimento da alvenaria.'),
  ('00000000-0000-0000-0000-000000706432', '00000000-0000-0000-0000-000000006f31', 2, 'Rejunte irregular e com falhas no banheiro do apartamento modelo.', 'Torre 2 · Apto modelo', '1º', '00000000-0000-0000-0000-000000006534', '00000000-0000-0000-0000-000000007032', '2026-11-20', '2026-11-06', '00000000-0000-0000-0000-000000007033', 'Em andamento', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%238A6D4B%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ERejunte%20com%20falhas%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E', null, null, '[12/11/2026 16:40] Equipe refazendo o rejunte do piso; falta o box.
[06/11/2026 10:05] Registrada na vistoria do apartamento modelo.'),
  ('00000000-0000-0000-0000-000000706433', '00000000-0000-0000-0000-000000006f31', 3, 'Tubulação elétrica sem proteção sobre a laje do 3º pavimento.', 'Torre 1 · Laje', '3º', '00000000-0000-0000-0000-000000006531', '00000000-0000-0000-0000-000000007032', '2026-11-13', '2026-11-11', '00000000-0000-0000-0000-000000007033', 'Pendente', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%235B6F66%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ETubula%C3%A7%C3%A3o%20exposta%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E', null, null, ''),
  ('00000000-0000-0000-0000-000000706434', '00000000-0000-0000-0000-000000006f31', 4, 'Fôrma com folga na borda da laje antes da concretagem.', 'Torre 2 · Laje', '12º', '00000000-0000-0000-0000-000000006531', '00000000-0000-0000-0000-000000007033', '2026-11-18', '2026-11-12', '00000000-0000-0000-0000-000000007032', 'Pendente', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%237A5C5C%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EFolga%20na%20f%C3%B4rma%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E', null, null, ''),
  ('00000000-0000-0000-0000-000000706435', '00000000-0000-0000-0000-000000006f31', 5, 'Guarda-corpo sem rodapé no 8º pavimento.', 'Torre 1 · Periferia', '8º', '00000000-0000-0000-0000-000000006533', '00000000-0000-0000-0000-000000007031', '2026-11-09', '2026-11-05', '00000000-0000-0000-0000-000000007031', 'Resolvido', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%236B7A99%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ESem%20rodap%C3%A9%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%232E9E6B%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ERodap%C3%A9%20instalado%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E', '2026-11-11', '[11/11/2026 11:20] Rodapé instalado e conferido.
[05/11/2026 08:30] Registrada na ronda de segurança.'),
  ('00000000-0000-0000-0000-000000706436', '00000000-0000-0000-0000-000000006f31', 6, 'Falta de tela de proteção no shaft do 6º pavimento.', 'Torre 2 · Shaft', '6º', '00000000-0000-0000-0000-000000006534', '00000000-0000-0000-0000-000000007033', '2026-11-25', '2026-11-12', '00000000-0000-0000-0000-000000007033', 'Pendente', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%234F6B7A%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EShaft%20sem%20tela%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E', null, null, ''),
  ('00000000-0000-0000-0000-000000706437', '00000000-0000-0000-0000-000000006f32', 1, 'Umidade na parede do Bloco A, no 2º pavimento.', 'Bloco A · Parede externa', '2º', '00000000-0000-0000-0000-000000006535', '00000000-0000-0000-0000-000000007032', '2026-11-30', '2026-11-12', '00000000-0000-0000-0000-000000007031', 'Pendente', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%235B7A8A%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EUmidade%20na%20parede%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E', null, null, ''),
  ('00000000-0000-0000-0000-000000706438', '00000000-0000-0000-0000-000000006f32', 2, 'Prumo irregular num pilar do Bloco B.', 'Bloco B · Pilar P4', null, '00000000-0000-0000-0000-000000006536', '00000000-0000-0000-0000-000000007032', '2026-11-16', '2026-11-10', '00000000-0000-0000-0000-000000007031', 'Em andamento', null, null, null, '[12/11/2026 15:10] Topografia vai conferir o prumo na segunda.
[10/11/2026 09:00] Registrada na vistoria da fôrma.')
on conflict (id) do nothing;

insert into public.qualidade_gemba (id, obra_id, local, descricao, causa_raiz, acao, desperdicios, responsavel_id, prazo, status, foto) values
  ('00000000-0000-0000-0000-000000676231', '00000000-0000-0000-0000-000000006f31', 'Almoxarifado · Torre 1', 'Operários caminham 120 m até o almoxarifado para buscar cada ferramenta.', 'Almoxarifado longe da frente de serviço.', 'Criar um ponto de apoio de ferramentas no 4º pavimento.', array['Movimentação', 'Espera']::text[], '00000000-0000-0000-0000-000000007033', '2026-11-20', 'Pendente', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%235B6F66%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EFerramentas%20longe%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E'),
  ('00000000-0000-0000-0000-000000676232', '00000000-0000-0000-0000-000000006f31', 'Armação · Torre 2', 'Pilares refeitos porque as esperas ficaram fora de posição.', 'O gabarito só foi conferido depois da armação.', 'Conferir o gabarito com a topografia antes de armar.', array['Retrabalho']::text[], '00000000-0000-0000-0000-000000007032', '2026-11-10', 'Em andamento', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%237A5C5C%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPilar%20refeito%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E'),
  ('00000000-0000-0000-0000-000000676233', '00000000-0000-0000-0000-000000006f31', 'Pátio de materiais', 'Paletes de bloco estocados além do consumo de duas semanas.', 'Compra em lote grande para ganhar desconto.', 'Programar entregas semanais com o fornecedor.', array['Estoque', 'Superprodução']::text[], '00000000-0000-0000-0000-000000007034', null, 'Pendente', null),
  ('00000000-0000-0000-0000-000000676234', '00000000-0000-0000-0000-000000006f31', 'Central de fôrma', 'Carpinteiros esperando o guincho para içar as fôrmas.', 'Um único guincho para duas torres.', 'Escalonar os horários de içamento por torre.', array['Espera']::text[], '00000000-0000-0000-0000-000000007032', '2026-11-06', 'Resolvido', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%236B7A99%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EEspera%20pelo%20guincho%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E'),
  ('00000000-0000-0000-0000-000000676235', '00000000-0000-0000-0000-000000006f31', 'Acesso à Torre 2', 'Concreto levado em carrinho por 80 m, numa rampa irregular.', 'Bomba posicionada longe da laje.', 'Reposicionar a bomba de concreto mais perto.', array['Transporte']::text[], '00000000-0000-0000-0000-000000007033', '2026-11-13', 'Pendente', null),
  ('00000000-0000-0000-0000-000000676236', '00000000-0000-0000-0000-000000006f31', 'Escritório da obra', 'Três assinaturas para liberar uma requisição de material.', 'Fluxo de aprovação sem alçada definida.', 'Definir a alçada de aprovação por valor.', array['Processo desnecessário']::text[], '00000000-0000-0000-0000-000000007031', '2026-11-27', 'Em andamento', null),
  ('00000000-0000-0000-0000-000000676237', '00000000-0000-0000-0000-000000006f31', 'Torre 1 · 9º pavimento', 'Reboco refeito e equipe parada à espera da liberação da fiscalização.', 'Liberação do serviço sem checklist prévio.', 'Aplicar a ficha de verificação antes de chamar a fiscalização.', array['Retrabalho', 'Espera']::text[], '00000000-0000-0000-0000-000000007032', '2026-11-16', 'Pendente', 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%238A6D4B%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22150%22%20font-family%3D%22Arial%22%20font-size%3D%2222%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EReboco%20refeito%3C%2Ftext%3E%3Ctext%20x%3D%22200%22%20y%3D%22182%22%20font-family%3D%22Arial%22%20font-size%3D%2214%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%20opacity%3D%220.8%22%3Efoto%20de%20exemplo%3C%2Ftext%3E%3C%2Fsvg%3E'),
  ('00000000-0000-0000-0000-000000676238', '00000000-0000-0000-0000-000000006f32', 'Bloco A', 'Blocos movimentados duas vezes até chegar à frente de serviço.', 'Descarga longe de onde o bloco é usado.', 'Descarregar direto no andar de consumo.', array['Transporte', 'Movimentação']::text[], '00000000-0000-0000-0000-000000007032', null, 'Pendente', null),
  ('00000000-0000-0000-0000-000000676239', '00000000-0000-0000-0000-000000006f32', 'Bloco B · Depósito', 'Argamassa ensacada vencendo no depósito.', 'Compra acima do ritmo de uso.', 'Controlar a validade e reduzir o lote de compra.', array['Estoque']::text[], '00000000-0000-0000-0000-000000007032', '2026-11-18', 'Em andamento', null)
on conflict (id) do nothing;

-- Programação e Diário (forma compacta). O diário vem antes dos filhos, por causa da chave estrangeira.
create or replace function pg_temp.u(codigo text) returns uuid language sql immutable as
$$ select lpad(encode(convert_to(codigo, 'UTF8'), 'hex'), 32, '0')::uuid $$;

insert into public.atividades_semana (id, obra_id, semana_inicio, torre_id, pavimento_id, servico_id, empreiteiro_id, status, causa)
select pg_temp.u(v.id), pg_temp.u(v.obra_id), v.semana_inicio::date, pg_temp.u(v.torre_id), pg_temp.u(v.pavimento_id), pg_temp.u(v.servico_id), pg_temp.u(v.empreiteiro_id), v.status, v.causa from (values
  ('at15', 'o1', '2026-09-21', 't1', 't1-p2', 's1', 'e2', 'Concluída', null),
  ('at16', 'o1', '2026-09-21', 't1', 't1-p2', 's2', 'e1', 'Concluída', null),
  ('at17', 'o1', '2026-09-21', 't2', 't2-p1', 's3', 'e1', 'Não concluída', 'Material'),
  ('at18', 'o1', '2026-09-21', 't1', 't1-p1', 's4', 'e3', 'Não concluída', 'Projeto'),
  ('at19', 'o1', '2026-09-28', 't1', 't1-p3', 's1', 'e2', 'Concluída', null),
  ('at20', 'o1', '2026-09-28', 't1', 't1-p3', 's3', 'e1', 'Concluída', null),
  ('at21', 'o1', '2026-09-28', 't2', 't2-p2', 's2', 'e1', 'Não concluída', 'Mão de obra'),
  ('at22', 'o1', '2026-09-28', 't1', 't1-p2', 's4', 'e3', 'Não concluída', 'Clima'),
  ('at23', 'o1', '2026-10-05', 't1', 't1-p5', 's1', 'e2', 'Concluída', null),
  ('at24', 'o1', '2026-10-05', 't1', 't1-p5', 's2', 'e1', 'Concluída', null),
  ('at25', 'o1', '2026-10-05', 't2', 't2-p3', 's3', 'e1', 'Concluída', null),
  ('at26', 'o1', '2026-10-05', 't1', 't1-p3', 's4', 'e3', 'Não concluída', 'Material'),
  ('at27', 'o1', '2026-10-12', 't1', 't1-p7', 's1', 'e2', 'Concluída', null),
  ('at28', 'o1', '2026-10-12', 't1', 't1-p7', 's2', 'e1', 'Concluída', null),
  ('at29', 'o1', '2026-10-12', 't2', 't2-p5', 's3', 'e1', 'Concluída', null),
  ('at30', 'o1', '2026-10-12', 't2', 't2-p4', 's2', 'e1', 'Não concluída', 'Clima'),
  ('at31', 'o1', '2026-10-12', 't1', 't1-p4', 's4', 'e3', 'Não concluída', 'Equipamento'),
  ('at32', 'o1', '2026-10-19', 't1', 't1-p9', 's1', 'e2', 'Concluída', null),
  ('at33', 'o1', '2026-10-19', 't1', 't1-p9', 's3', 'e1', 'Concluída', null),
  ('at34', 'o1', '2026-10-19', 't2', 't2-p7', 's2', 'e1', 'Concluída', null),
  ('at35', 'o1', '2026-10-19', 't1', 't1-p4', 's4', 'e3', 'Não concluída', 'Material'),
  ('at1', 'o1', '2026-11-09', 't1', 't1-p14', 's1', 'e2', 'Concluída', null),
  ('at2', 'o1', '2026-11-09', 't1', 't1-p14', 's2', 'e1', 'Concluída', null),
  ('at3', 'o1', '2026-11-09', 't1', 't1-p14', 's3', 'e1', 'Programada', null),
  ('at4', 'o1', '2026-11-09', 't2', 't2-p12', 's2', 'e1', 'Não concluída', 'Material'),
  ('at5', 'o1', '2026-11-09', 't1', 't1-p6', 's4', 'e3', 'Concluída', null),
  ('at6', 'o1', '2026-11-02', 't1', 't1-p13', 's3', 'e1', 'Concluída', null),
  ('at7', 'o1', '2026-11-02', 't2', 't2-p11', 's3', 'e1', 'Não concluída', 'Clima'),
  ('at8', 'o1', '2026-11-02', 't1', 't1-p5', 's4', 'e3', 'Concluída', null),
  ('at9', 'o1', '2026-11-02', 't2', 't2-p11', 's1', 'e2', 'Concluída', null),
  ('at10', 'o1', '2026-10-26', 't1', 't1-p12', 's3', 'e1', 'Concluída', null),
  ('at11', 'o1', '2026-10-26', 't2', 't2-p10', 's3', 'e1', 'Concluída', null),
  ('at12', 'o1', '2026-10-26', 't1', 't1-p4', 's4', 'e3', 'Não concluída', 'Mão de obra'),
  ('at13', 'o2', '2026-11-09', 'ba', 'ba-p3', 's7', 'e5', 'Concluída', null),
  ('at14', 'o2', '2026-11-09', 'bb', 'bb-p2', 's7', 'e5', 'Programada', null)
) as v(id, obra_id, semana_inicio, torre_id, pavimento_id, servico_id, empreiteiro_id, status, causa)
on conflict do nothing;

insert into public.restricoes (id, obra_id, torre_id, pavimento_id, servico_id, tipo, descricao, data_abertura, responsavel_id, data_prometida, data_remocao, status, criado_por_id)
select pg_temp.u(v.id), pg_temp.u(v.obra_id), pg_temp.u(v.torre_id), pg_temp.u(v.pavimento_id), pg_temp.u(v.servico_id), v.tipo, v.descricao, v.data_abertura::date, pg_temp.u(v.responsavel_id), v.data_prometida::date, v.data_remocao::date, v.status, pg_temp.u(v.criado_por_id) from (values
  ('r1', 'o1', 't2', 't2-p12', 's2', 'Material', 'Aço CA-50 10 mm não entregue', '2026-11-08', 'p4', '2026-11-14', null, 'Aberta', 'p2'),
  ('r2', 'o1', 't1', null, null, 'Equipamento', 'Grua em manutenção preventiva', '2026-11-12', 'p2', null, null, 'Aberta', 'p2'),
  ('r3', 'o1', 't3', 't3-p1', 's1', 'Projeto', 'Revisão de fôrma do térreo pendente', '2026-10-28', 'p2', null, null, 'Aberta', 'p2'),
  ('r4', 'o1', 't1', 't1-p6', 's4', 'Mão de obra', 'Equipe reduzida', '2026-11-03', 'p2', null, '2026-11-06', 'Removida', 'p3'),
  ('r5', 'o2', 'bb', 'bb-p2', 's7', 'Material', 'Bloco estrutural 14 em falta', '2026-11-11', 'p2', '2026-11-16', null, 'Aberta', 'p2')
) as v(id, obra_id, torre_id, pavimento_id, servico_id, tipo, descricao, data_abertura, responsavel_id, data_prometida, data_remocao, status, criado_por_id)
on conflict do nothing;

insert into public.diarios (id, obra_id, data, clima_manha, clima_tarde, ocorrencias, status, autor_id, revisado_por_id)
select pg_temp.u(v.id), pg_temp.u(v.obra_id), v.data::date, v.clima_manha, v.clima_tarde, v.ocorrencias, v.status, pg_temp.u(v.autor_id), pg_temp.u(v.revisado_por_id) from (values
  ('d-1019', 'o1', '2026-10-19', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d-1020', 'o1', '2026-10-20', 'Sol', 'Nublado', null, 'Revisado', 'p6', 'p3'),
  ('d-1021', 'o1', '2026-10-21', 'Nublado', 'Chuva fraca', null, 'Revisado', 'p6', 'p3'),
  ('d-1022', 'o1', '2026-10-22', 'Chuva forte', 'Chuva forte', null, 'Revisado', 'p6', 'p3'),
  ('d-1023', 'o1', '2026-10-23', 'Chuva fraca', 'Nublado', null, 'Revisado', 'p6', 'p3'),
  ('d-1026', 'o1', '2026-10-26', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d-1027', 'o1', '2026-10-27', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d-1028', 'o1', '2026-10-28', 'Nublado', 'Nublado', null, 'Revisado', 'p6', 'p3'),
  ('d-1029', 'o1', '2026-10-29', 'Chuva fraca', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d-1030', 'o1', '2026-10-30', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d-1113', 'o1', '2026-11-13', 'Sol', 'Nublado', null, 'Rascunho', 'p6', null),
  ('d-1112', 'o1', '2026-11-12', 'Sol', 'Sol', 'Grua parada das 14h às 16h para manutenção preventiva.', 'Enviado', 'p6', null),
  ('d-1111', 'o1', '2026-11-11', 'Chuva fraca', 'Nublado', null, 'Revisado', 'p6', 'p3'),
  ('d-1110', 'o1', '2026-11-10', 'Chuva forte', 'Chuva fraca', 'Concretagem do 11º da Torre 2 atrasou por causa da chuva.', 'Revisado', 'p6', 'p3'),
  ('d-1102', 'o1', '2026-11-02', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d-1103', 'o1', '2026-11-03', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d-1104', 'o1', '2026-11-04', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d-1105', 'o1', '2026-11-05', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d-1106', 'o1', '2026-11-06', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d2-1113', 'o2', '2026-11-13', 'Sol', 'Sol', null, 'Enviado', 'p6', null),
  ('d2-1112', 'o2', '2026-11-12', 'Sol', 'Nublado', null, 'Revisado', 'p6', 'p3'),
  ('d2-1103', 'o2', '2026-11-03', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d2-1104', 'o2', '2026-11-04', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d2-1105', 'o2', '2026-11-05', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3'),
  ('d2-1106', 'o2', '2026-11-06', 'Sol', 'Sol', null, 'Revisado', 'p6', 'p3')
) as v(id, obra_id, data, clima_manha, clima_tarde, ocorrencias, status, autor_id, revisado_por_id)
on conflict do nothing;

insert into public.diario_efetivos (id, obra_id, diario_id, empreiteiro_id, torre_id, quantidade)
select pg_temp.u(v.id), pg_temp.u(v.obra_id), pg_temp.u(v.diario_id), pg_temp.u(v.empreiteiro_id), pg_temp.u(v.torre_id), v.quantidade::integer from (values
  ('d-1019-e0', 'o1', 'd-1019', 'e1', 't1', 22),
  ('d-1019-e1', 'o1', 'd-1019', 'e1', 't2', 16),
  ('d-1019-e2', 'o1', 'd-1019', 'e2', 't1', 15),
  ('d-1019-e3', 'o1', 'd-1019', 'e2', 't2', 14),
  ('d-1019-e4', 'o1', 'd-1019', 'e3', 't1', 24),
  ('d-1019-e5', 'o1', 'd-1019', 'e4', 't1', 12),
  ('d-1020-e0', 'o1', 'd-1020', 'e1', 't1', 22),
  ('d-1020-e1', 'o1', 'd-1020', 'e1', 't2', 16),
  ('d-1020-e2', 'o1', 'd-1020', 'e2', 't1', 15),
  ('d-1020-e3', 'o1', 'd-1020', 'e2', 't2', 14),
  ('d-1020-e4', 'o1', 'd-1020', 'e3', 't1', 24),
  ('d-1020-e5', 'o1', 'd-1020', 'e4', 't1', 12),
  ('d-1021-e0', 'o1', 'd-1021', 'e1', 't1', 19),
  ('d-1021-e1', 'o1', 'd-1021', 'e1', 't2', 14),
  ('d-1021-e2', 'o1', 'd-1021', 'e2', 't1', 13),
  ('d-1021-e3', 'o1', 'd-1021', 'e2', 't2', 12),
  ('d-1021-e4', 'o1', 'd-1021', 'e3', 't1', 20),
  ('d-1021-e5', 'o1', 'd-1021', 'e4', 't1', 10),
  ('d-1022-e0', 'o1', 'd-1022', 'e1', 't1', 12),
  ('d-1022-e1', 'o1', 'd-1022', 'e1', 't2', 9),
  ('d-1022-e2', 'o1', 'd-1022', 'e2', 't1', 8),
  ('d-1022-e3', 'o1', 'd-1022', 'e2', 't2', 8),
  ('d-1022-e4', 'o1', 'd-1022', 'e3', 't1', 13),
  ('d-1022-e5', 'o1', 'd-1022', 'e4', 't1', 7),
  ('d-1023-e0', 'o1', 'd-1023', 'e1', 't1', 19),
  ('d-1023-e1', 'o1', 'd-1023', 'e1', 't2', 14),
  ('d-1023-e2', 'o1', 'd-1023', 'e2', 't1', 13),
  ('d-1023-e3', 'o1', 'd-1023', 'e2', 't2', 12),
  ('d-1023-e4', 'o1', 'd-1023', 'e3', 't1', 20),
  ('d-1023-e5', 'o1', 'd-1023', 'e4', 't1', 10),
  ('d-1026-e0', 'o1', 'd-1026', 'e1', 't1', 22),
  ('d-1026-e1', 'o1', 'd-1026', 'e1', 't2', 16),
  ('d-1026-e2', 'o1', 'd-1026', 'e2', 't1', 15),
  ('d-1026-e3', 'o1', 'd-1026', 'e2', 't2', 14),
  ('d-1026-e4', 'o1', 'd-1026', 'e3', 't1', 24),
  ('d-1026-e5', 'o1', 'd-1026', 'e4', 't1', 12),
  ('d-1027-e0', 'o1', 'd-1027', 'e1', 't1', 22),
  ('d-1027-e1', 'o1', 'd-1027', 'e1', 't2', 16),
  ('d-1027-e2', 'o1', 'd-1027', 'e2', 't1', 15),
  ('d-1027-e3', 'o1', 'd-1027', 'e2', 't2', 14),
  ('d-1027-e4', 'o1', 'd-1027', 'e3', 't1', 24),
  ('d-1027-e5', 'o1', 'd-1027', 'e4', 't1', 12),
  ('d-1028-e0', 'o1', 'd-1028', 'e1', 't1', 21),
  ('d-1028-e1', 'o1', 'd-1028', 'e1', 't2', 16),
  ('d-1028-e2', 'o1', 'd-1028', 'e2', 't1', 15),
  ('d-1028-e3', 'o1', 'd-1028', 'e2', 't2', 14),
  ('d-1028-e4', 'o1', 'd-1028', 'e3', 't1', 23),
  ('d-1028-e5', 'o1', 'd-1028', 'e4', 't1', 12),
  ('d-1029-e0', 'o1', 'd-1029', 'e1', 't1', 19),
  ('d-1029-e1', 'o1', 'd-1029', 'e1', 't2', 14),
  ('d-1029-e2', 'o1', 'd-1029', 'e2', 't1', 13),
  ('d-1029-e3', 'o1', 'd-1029', 'e2', 't2', 12),
  ('d-1029-e4', 'o1', 'd-1029', 'e3', 't1', 20),
  ('d-1029-e5', 'o1', 'd-1029', 'e4', 't1', 10),
  ('d-1030-e0', 'o1', 'd-1030', 'e1', 't1', 22),
  ('d-1030-e1', 'o1', 'd-1030', 'e1', 't2', 16),
  ('d-1030-e2', 'o1', 'd-1030', 'e2', 't1', 15),
  ('d-1030-e3', 'o1', 'd-1030', 'e2', 't2', 14),
  ('d-1030-e4', 'o1', 'd-1030', 'e3', 't1', 24),
  ('d-1030-e5', 'o1', 'd-1030', 'e4', 't1', 12),
  ('d-1113-e0', 'o1', 'd-1113', 'e1', 't1', 22),
  ('d-1113-e1', 'o1', 'd-1113', 'e1', 't2', 16),
  ('d-1113-e2', 'o1', 'd-1113', 'e2', 't1', 11),
  ('d-1113-e3', 'o1', 'd-1113', 'e2', 't2', 10),
  ('d-1113-e4', 'o1', 'd-1113', 'e3', 't1', 24),
  ('d-1113-e5', 'o1', 'd-1113', 'e4', 't1', 13),
  ('d-1112-e0', 'o1', 'd-1112', 'e1', 't1', 22),
  ('d-1112-e1', 'o1', 'd-1112', 'e1', 't2', 16),
  ('d-1112-e2', 'o1', 'd-1112', 'e2', 't1', 15),
  ('d-1112-e3', 'o1', 'd-1112', 'e2', 't2', 14),
  ('d-1112-e4', 'o1', 'd-1112', 'e3', 't1', 24),
  ('d-1112-e5', 'o1', 'd-1112', 'e4', 't1', 13),
  ('d-1111-e0', 'o1', 'd-1111', 'e1', 't1', 18),
  ('d-1111-e1', 'o1', 'd-1111', 'e1', 't2', 12),
  ('d-1111-e2', 'o1', 'd-1111', 'e2', 't1', 13),
  ('d-1111-e3', 'o1', 'd-1111', 'e2', 't2', 12),
  ('d-1111-e4', 'o1', 'd-1111', 'e3', 't1', 22),
  ('d-1111-e5', 'o1', 'd-1111', 'e4', 't1', 11),
  ('d-1110-e0', 'o1', 'd-1110', 'e1', 't1', 12),
  ('d-1110-e1', 'o1', 'd-1110', 'e1', 't2', 8),
  ('d-1110-e2', 'o1', 'd-1110', 'e2', 't1', 10),
  ('d-1110-e3', 'o1', 'd-1110', 'e2', 't2', 8),
  ('d-1110-e4', 'o1', 'd-1110', 'e3', 't1', 15),
  ('d-1110-e5', 'o1', 'd-1110', 'e4', 't1', 8),
  ('d-1102-e0', 'o1', 'd-1102', 'e1', 't1', 22),
  ('d-1102-e1', 'o1', 'd-1102', 'e1', 't2', 16),
  ('d-1102-e2', 'o1', 'd-1102', 'e2', 't1', 15),
  ('d-1102-e3', 'o1', 'd-1102', 'e2', 't2', 14),
  ('d-1102-e4', 'o1', 'd-1102', 'e3', 't1', 24),
  ('d-1102-e5', 'o1', 'd-1102', 'e4', 't1', 12),
  ('d-1103-e0', 'o1', 'd-1103', 'e1', 't1', 22),
  ('d-1103-e1', 'o1', 'd-1103', 'e1', 't2', 16),
  ('d-1103-e2', 'o1', 'd-1103', 'e2', 't1', 15),
  ('d-1103-e3', 'o1', 'd-1103', 'e2', 't2', 14),
  ('d-1103-e4', 'o1', 'd-1103', 'e3', 't1', 24),
  ('d-1103-e5', 'o1', 'd-1103', 'e4', 't1', 12),
  ('d-1104-e0', 'o1', 'd-1104', 'e1', 't1', 22),
  ('d-1104-e1', 'o1', 'd-1104', 'e1', 't2', 16),
  ('d-1104-e2', 'o1', 'd-1104', 'e2', 't1', 15),
  ('d-1104-e3', 'o1', 'd-1104', 'e2', 't2', 14),
  ('d-1104-e4', 'o1', 'd-1104', 'e3', 't1', 24),
  ('d-1104-e5', 'o1', 'd-1104', 'e4', 't1', 12),
  ('d-1105-e0', 'o1', 'd-1105', 'e1', 't1', 22),
  ('d-1105-e1', 'o1', 'd-1105', 'e1', 't2', 16),
  ('d-1105-e2', 'o1', 'd-1105', 'e2', 't1', 15),
  ('d-1105-e3', 'o1', 'd-1105', 'e2', 't2', 14),
  ('d-1105-e4', 'o1', 'd-1105', 'e3', 't1', 24),
  ('d-1105-e5', 'o1', 'd-1105', 'e4', 't1', 12),
  ('d-1106-e0', 'o1', 'd-1106', 'e1', 't1', 22),
  ('d-1106-e1', 'o1', 'd-1106', 'e1', 't2', 16),
  ('d-1106-e2', 'o1', 'd-1106', 'e2', 't1', 15),
  ('d-1106-e3', 'o1', 'd-1106', 'e2', 't2', 14),
  ('d-1106-e4', 'o1', 'd-1106', 'e3', 't1', 24),
  ('d-1106-e5', 'o1', 'd-1106', 'e4', 't1', 12),
  ('d2-1113-e0', 'o2', 'd2-1113', 'e5', 'ba', 16),
  ('d2-1113-e1', 'o2', 'd2-1113', 'e5', 'bb', 11),
  ('d2-1113-e2', 'o2', 'd2-1113', 'e6', 'ba', 14),
  ('d2-1112-e0', 'o2', 'd2-1112', 'e5', 'ba', 16),
  ('d2-1112-e1', 'o2', 'd2-1112', 'e5', 'bb', 11),
  ('d2-1112-e2', 'o2', 'd2-1112', 'e6', 'ba', 14),
  ('d2-1103-e0', 'o2', 'd2-1103', 'e5', 'ba', 15),
  ('d2-1103-e1', 'o2', 'd2-1103', 'e5', 'bb', 10),
  ('d2-1103-e2', 'o2', 'd2-1103', 'e6', 'ba', 14),
  ('d2-1104-e0', 'o2', 'd2-1104', 'e5', 'ba', 15),
  ('d2-1104-e1', 'o2', 'd2-1104', 'e5', 'bb', 10),
  ('d2-1104-e2', 'o2', 'd2-1104', 'e6', 'ba', 14),
  ('d2-1105-e0', 'o2', 'd2-1105', 'e5', 'ba', 15),
  ('d2-1105-e1', 'o2', 'd2-1105', 'e5', 'bb', 10),
  ('d2-1105-e2', 'o2', 'd2-1105', 'e6', 'ba', 14),
  ('d2-1106-e0', 'o2', 'd2-1106', 'e5', 'ba', 15),
  ('d2-1106-e1', 'o2', 'd2-1106', 'e5', 'bb', 10),
  ('d2-1106-e2', 'o2', 'd2-1106', 'e6', 'ba', 14)
) as v(id, obra_id, diario_id, empreiteiro_id, torre_id, quantidade)
on conflict do nothing;

insert into public.diario_servicos (id, obra_id, diario_id, torre_id, pavimento_id, servico_id, empreiteiro_id, descricao)
select pg_temp.u(v.id), pg_temp.u(v.obra_id), pg_temp.u(v.diario_id), pg_temp.u(v.torre_id), pg_temp.u(v.pavimento_id), pg_temp.u(v.servico_id), pg_temp.u(v.empreiteiro_id), v.descricao from (values
  ('ds1', 'o1', 'd-1113', 't1', 't1-p14', 's1', 'e2', 'Fechamento da forma da laje.'),
  ('ds2', 'o1', 'd-1113', 't2', 't2-p12', 's2', 'e1', 'Armação de pilares, parada à tarde por falta de aço.'),
  ('ds3', 'o1', 'd-1113', 't1', 't1-p6', 's4', 'e3', null),
  ('ds4', 'o1', 'd-1112', 't1', 't1-p14', 's2', 'e1', 'Armação positiva da laje.'),
  ('ds5', 'o1', 'd-1112', 't2', 't2-p12', 's1', 'e2', 'Forma de pilares.'),
  ('ds6', 'o2', 'd2-1113', 'ba', 'ba-p3', 's7', 'e5', 'Elevação de alvenaria estrutural.')
) as v(id, obra_id, diario_id, torre_id, pavimento_id, servico_id, empreiteiro_id, descricao)
on conflict do nothing;

insert into public.fotos (id, obra_id, diario_id, torre_id, pavimento_id, servico_id, url, legenda, publicada)
select pg_temp.u(v.id), pg_temp.u(v.obra_id), pg_temp.u(v.diario_id), pg_temp.u(v.torre_id), pg_temp.u(v.pavimento_id), pg_temp.u(v.servico_id), v.url, v.legenda, v.publicada::boolean from (values
  ('d-1113-f0', 'o1', 'd-1113', 't1', 't1-p14', 's1', '', 'Forma da laje fechada', true),
  ('d-1113-f1', 'o1', 'd-1113', 't1', 't1-p14', 's2', '', 'Armação positiva', false),
  ('d-1113-f2', 'o1', 'd-1113', 't2', 't2-p12', 's2', '', 'Pilares aguardando aço', false),
  ('d-1113-f3', 'o1', 'd-1113', 't1', 't1-p6', 's4', '', 'Alvenaria do 6º', false),
  ('d-1113-f4', 'o1', 'd-1113', 't1', null, null, '', 'Vista geral da Torre 1', true),
  ('d-1113-f5', 'o1', 'd-1113', 't2', 't2-p12', 's1', '', 'Forma de pilares', false),
  ('d-1113-f6', 'o1', 'd-1113', 't1', 't1-p14', 's1', '', 'Escoramento', false),
  ('d-1112-f0', 'o1', 'd-1112', 't1', 't1-p14', 's2', '', 'Armação da laje', false),
  ('d-1112-f1', 'o1', 'd-1112', 't1', 't1-p14', 's2', '', 'Detalhe da armação negativa', false),
  ('d-1112-f2', 'o1', 'd-1112', 't2', 't2-p12', 's1', '', 'Gastalho dos pilares', false),
  ('d-1112-f3', 'o1', 'd-1112', 't2', 't2-p11', 's3', '', 'Laje do 11º concretada', true),
  ('d-1112-f4', 'o1', 'd-1112', 't1', 't1-p6', 's4', '', 'Marcação de alvenaria', false),
  ('d-1112-f5', 'o1', 'd-1112', 't1', 't1-p13', 's3', '', 'Cura da laje do 13º', false),
  ('d-1112-f6', 'o1', 'd-1112', 't2', null, null, '', 'Vista geral da Torre 2', true),
  ('d-1112-f7', 'o1', 'd-1112', 't1', null, null, '', 'Grua em manutenção', false),
  ('d-1112-f8', 'o1', 'd-1112', 't1', 't1-p14', 's1', '', 'Forma de borda', false),
  ('d-1111-f0', 'o1', 'd-1111', 't1', 't1-p14', 's1', '', 'Início da forma', false),
  ('d-1111-f1', 'o1', 'd-1111', 't1', 't1-p14', 's1', '', 'Cimbramento', false),
  ('d-1111-f2', 'o1', 'd-1111', 't2', 't2-p11', 's3', '', 'Lançamento do concreto', false),
  ('d-1111-f3', 'o1', 'd-1111', 't1', 't1-p6', 's4', '', 'Alvenaria', false),
  ('d-1111-f4', 'o1', 'd-1111', 't2', 't2-p12', 's2', '', 'Arranque de pilares', false),
  ('d-1110-f0', 'o1', 'd-1110', 't2', 't2-p11', 's3', '', 'Concretagem sob chuva', false),
  ('d-1110-f1', 'o1', 'd-1110', 't1', 't1-p14', 's2', '', 'Aço estocado', false),
  ('d-1110-f2', 'o1', 'd-1110', 't1', 't1-p13', 's3', '', 'Desforma', false),
  ('d2-1113-f0', 'o2', 'd2-1113', 'ba', 'ba-p3', 's7', '', 'Alvenaria do 3º', true),
  ('d2-1113-f1', 'o2', 'd2-1113', 'bb', 'bb-p2', 's7', '', 'Estoque de bloco baixo', false)
) as v(id, obra_id, diario_id, torre_id, pavimento_id, servico_id, url, legenda, publicada)
on conflict do nothing;
