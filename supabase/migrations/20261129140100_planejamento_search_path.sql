-- Correção de segurança do passo do Planejamento: as duas funções de "mesma obra"
-- não fixavam o search_path (aviso do get_advisors). Com o caminho fixo, a função
-- só enxerga o que está no próprio schema public, e ninguém consegue trocá-la por outra.
alter function public.planejamento_pai_da_mesma_obra() set search_path = '';
alter function public.planejamento_restricao_da_mesma_obra() set search_path = '';
