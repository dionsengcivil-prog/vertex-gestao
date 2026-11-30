// Gera o supabase-seed.sql (na raiz) a partir dos dados de exemplo das tabelas
// que já estão no banco. Rodar: node supabase/gerar-seed.mjs
// Os códigos de exemplo viram uuid fixos (lib/idsDoBanco.js), então o seed sai
// sempre igual e pode ser rodado de novo: linha que já existe é pulada.
import { writeFileSync } from 'node:fs'
import {
  mockAtividadesSemana, mockDiarioEfetivos, mockDiarios, mockDiarioServicos, mockFotos, mockFvsModelos, mockFvsNcs, mockFvsVistorias,
  mockGembaObservacoes, mockObras, mockPendencias, mockPlanejamentoAtividades, mockPlanejamentoCalendario, mockPlanejamentoRestricoes,
  mockRestricoes, mockSuprimentos,
} from '../src/lib/mockData.js'
import { linhaParaBanco } from '../src/lib/idsDoBanco.js'

// Colunas que são array do Postgres (o resto que for lista ou objeto vira jsonb).
const ARRAY_DE_DATAS = ['feriados']
const ARRAY_DE_TEXTO = ['desperdicios']

// Um valor para o SQL. Lista de datas ou de textos vira array do Postgres; o resto (subtarefas, grupos, respostas) vira jsonb.
function texto(v, coluna) {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (typeof v === 'number') return String(v)
  if (Array.isArray(v) && ARRAY_DE_DATAS.includes(coluna)) return `'{${v.join(',')}}'::date[]`
  if (Array.isArray(v) && ARRAY_DE_TEXTO.includes(coluna)) return `array[${v.map((x) => `'${String(x).replace(/'/g, "''")}'`).join(', ')}]::text[]`
  if (typeof v === 'object') return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`
  return `'${String(v).replace(/'/g, "''")}'`
}

// `alvo` é a coluna de conflito: o id, ou a obra no calendário (uma linha por obra).
function inserir(tabela, linhas, alvo = 'id') {
  const colunas = Object.keys(linhas[0])
  const valores = linhas.map((l) => `  (${colunas.map((c) => texto(l[c], c)).join(', ')})`).join(',\n')
  return `insert into public.${tabela} (${colunas.join(', ')}) values\n${valores}\non conflict (${alvo}) do nothing;\n`
}

// Forma compacta, para tabelas com muitas linhas: os dados vão como texto curto (os códigos do app) e
// a própria carga os converte em uuid, do mesmo jeito que lib/idsDoBanco.js (o código vira os bytes dele,
// com zeros na frente). Colunas de data, número e verdadeiro/falso levam o tipo escrito.
const TIPO_DA_COLUNA = {
  semana_inicio: 'date', data: 'date', data_abertura: 'date', data_prometida: 'date', data_remocao: 'date', quantidade: 'integer', publicada: 'boolean',
}
const ehCodigo = (coluna) => coluna === 'id' || coluna.endsWith('_id')

function inserirCompacto(tabela, linhas) {
  const colunas = Object.keys(linhas[0])
  const valor = (v) => (v === null || v === undefined ? 'null' : typeof v === 'boolean' || typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)
  const expressao = (c) => (ehCodigo(c) ? `pg_temp.u(v.${c})` : TIPO_DA_COLUNA[c] ? `v.${c}::${TIPO_DA_COLUNA[c]}` : `v.${c}`)
  const valores = linhas.map((l) => `  (${colunas.map((c) => valor(l[c])).join(', ')})`).join(',\n')
  return `insert into public.${tabela} (${colunas.join(', ')})
select ${colunas.map(expressao).join(', ')} from (values
${valores}
) as v(${colunas.join(', ')})
on conflict do nothing;
`
}

const FUNCAO_DE_CODIGOS = `create or replace function pg_temp.u(codigo text) returns uuid language sql immutable as
$$ select lpad(encode(convert_to(codigo, 'UTF8'), 'hex'), 32, '0')::uuid $$;
`

const obras = mockObras.map(linhaParaBanco)
const suprimentos = mockSuprimentos.map(linhaParaBanco)
// Atividades antes dos filhos: o pai precisa existir na hora em que o filho entra.
const atividades = mockPlanejamentoAtividades.map(linhaParaBanco)
const restricoes = mockPlanejamentoRestricoes.map(linhaParaBanco)
const calendario = mockPlanejamentoCalendario.map(linhaParaBanco)
// Qualidade: o modelo antes da vistoria, e a vistoria antes da NC (chave estrangeira).
const modelos = mockFvsModelos.map(linhaParaBanco)
const vistorias = mockFvsVistorias.map(linhaParaBanco)
const ncs = mockFvsNcs.map(linhaParaBanco)
const pendencias = mockPendencias.map(linhaParaBanco)
const gemba = mockGembaObservacoes.map(linhaParaBanco)

const sql = `-- Carga inicial do banco com os dados de exemplo (gerado por supabase/gerar-seed.mjs).
-- Pode rodar de novo: linha que já existe é pulada (on conflict do nothing).
-- Datas relativas a "hoje" = 13/11/2026, o mesmo dia fixo dos dados de exemplo.

${inserir('obras', obras)}
${inserir('suprimentos', suprimentos)}
${inserir('planejamento_atividades', atividades)}
${inserir('planejamento_restricoes', restricoes)}
${inserir('planejamento_calendario', calendario, 'obra_id')}
${inserir('qualidade_fvs_modelos', modelos)}
${inserir('qualidade_fvs_vistorias', vistorias)}
${inserir('qualidade_fvs_ncs', ncs)}
${inserir('qualidade_pendencias', pendencias)}
${inserir('qualidade_gemba', gemba)}
-- Programação e Diário (forma compacta). O diário vem antes dos filhos, por causa da chave estrangeira.
${FUNCAO_DE_CODIGOS}
${inserirCompacto('atividades_semana', mockAtividadesSemana)}
${inserirCompacto('restricoes', mockRestricoes)}
${inserirCompacto('diarios', mockDiarios)}
${inserirCompacto('diario_efetivos', mockDiarioEfetivos)}
${inserirCompacto('diario_servicos', mockDiarioServicos)}
${inserirCompacto('fotos', mockFotos)}`

writeFileSync(new URL('../supabase-seed.sql', import.meta.url), sql)
console.log(`supabase-seed.sql: ${obras.length} obras, ${suprimentos.length} suprimentos, ${atividades.length} atividades, ${restricoes.length} restrições, ${calendario.length} calendários, ${pendencias.length} pendências, ${modelos.length} modelos FVS, ${vistorias.length} vistorias, ${ncs.length} NCs, ${gemba.length} observações Gemba, ${mockAtividadesSemana.length} atividades da semana, ${mockRestricoes.length} restrições, ${mockDiarios.length} diários, ${mockDiarioEfetivos.length} efetivos, ${mockDiarioServicos.length} serviços do dia, ${mockFotos.length} fotos`)
