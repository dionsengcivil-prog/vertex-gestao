// Gera o supabase-seed.sql (na raiz) a partir dos dados de exemplo das tabelas
// que já estão no banco. Rodar: node supabase/gerar-seed.mjs
// Os códigos de exemplo viram uuid fixos (lib/idsDoBanco.js), então o seed sai
// sempre igual e pode ser rodado de novo: linha que já existe é pulada.
import { writeFileSync } from 'node:fs'
import { mockPlanejamentoCalendario, mockObras, mockPlanejamentoAtividades, mockPlanejamentoRestricoes, mockSuprimentos } from '../src/lib/mockData.js'
import { linhaParaBanco } from '../src/lib/idsDoBanco.js'

// Um valor para o SQL. Lista de datas vira array do Postgres; objeto (subtarefas) vira jsonb.
function texto(v, coluna) {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (typeof v === 'number') return String(v)
  if (Array.isArray(v)) return coluna === 'feriados' ? `'{${v.join(',')}}'::date[]` : `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`
  return `'${String(v).replace(/'/g, "''")}'`
}

// `alvo` é a coluna de conflito: o id, ou a obra no calendário (uma linha por obra).
function inserir(tabela, linhas, alvo = 'id') {
  const colunas = Object.keys(linhas[0])
  const valores = linhas.map((l) => `  (${colunas.map((c) => texto(l[c], c)).join(', ')})`).join(',\n')
  return `insert into public.${tabela} (${colunas.join(', ')}) values\n${valores}\non conflict (${alvo}) do nothing;\n`
}

const obras = mockObras.map(linhaParaBanco)
const suprimentos = mockSuprimentos.map(linhaParaBanco)
// Atividades antes dos filhos: o pai precisa existir na hora em que o filho entra.
const atividades = mockPlanejamentoAtividades.map(linhaParaBanco)
const restricoes = mockPlanejamentoRestricoes.map(linhaParaBanco)
const calendario = mockPlanejamentoCalendario.map(linhaParaBanco)

const sql = `-- Carga inicial do banco com os dados de exemplo (gerado por supabase/gerar-seed.mjs).
-- Pode rodar de novo: linha que já existe é pulada (on conflict do nothing).
-- Datas relativas a "hoje" = 13/11/2026, o mesmo dia fixo dos dados de exemplo.

${inserir('obras', obras)}
${inserir('suprimentos', suprimentos)}
${inserir('planejamento_atividades', atividades)}
${inserir('planejamento_restricoes', restricoes)}
${inserir('planejamento_calendario', calendario, 'obra_id')}`

writeFileSync(new URL('../supabase-seed.sql', import.meta.url), sql)
console.log(`supabase-seed.sql: ${obras.length} obras, ${suprimentos.length} suprimentos, ${atividades.length} atividades, ${restricoes.length} restrições, ${calendario.length} calendários`)
