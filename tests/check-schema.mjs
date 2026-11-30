// Régua do esquema: as colunas que o código usa × a foto das colunas do banco.
// A FOTO abaixo foi tirada do Supabase (list_tables) depois das migrations em
// supabase/migrations/. Mudou o banco? Tire a foto de novo e atualize aqui, no
// mesmo lote da migration. Mudou o código? Esta régua acusa a diferença.
import { COLUNAS_NO_BANCO } from '../src/lib/esquema.js'
import {
  mockAtividadesSemana, mockDiarioEfetivos, mockDiarios, mockDiarioServicos, mockFotos, mockFvsModelos, mockFvsNcs, mockFvsVistorias,
  mockGembaObservacoes, mockObras, mockPendencias, mockPlanejamentoAtividades, mockPlanejamentoCalendario, mockPlanejamentoRestricoes,
  mockRestricoes, mockSuprimentos,
} from '../src/lib/mockData.js'
import { doBanco, linhaDoBanco, linhaParaBanco, paraBanco } from '../src/lib/idsDoBanco.js'

let ok = 0
let tot = 0

function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) {
    ok++
  } else {
    console.log(`  ✗ ${descricao}`)
    console.log(`     esperado: ${JSON.stringify(esperado)}`)
    console.log(`     veio:     ${JSON.stringify(real)}`)
  }
}

// Foto de 29/11/2026, projeto vertex-gestao.
const FOTO_DO_BANCO = {
  obras: ['id', 'grupo_contrato_id', 'nome', 'codigo', 'endereco', 'cliente', 'data_inicio', 'data_meta_entrega', 'situacao', 'created_at', 'updated_at'],
  suprimentos: [
    'id', 'obra_id', 'tipo', 'insumo_id', 'quantidade', 'descricao', 'fase_id', 'torre_id', 'pavimento_id', 'data_necessidade',
    'prazo_entrega_dias', 'fornecedor_id', 'data_pedido', 'data_prometida', 'data_chegada', 'observacao', 'observacao_chegada',
    'criado_por_id', 'criado_em', 'pedido_por_id', 'chegada_por_id', 'created_at', 'updated_at',
  ],
  planejamento_atividades: [
    'id', 'obra_id', 'pai_id', 'ordem', 'titulo', 'inicio', 'fim', 'progresso', 'arquivada', 'kanban', 'causa', 'subtarefas',
    'created_at', 'updated_at',
  ],
  planejamento_restricoes: [
    'id', 'obra_id', 'atividade_id', 'tipo', 'descricao', 'semana_inicio', 'prazo', 'responsavel_id', 'resolvida',
    'created_at', 'updated_at',
  ],
  planejamento_calendario: ['id', 'obra_id', 'sabado', 'feriados', 'created_at', 'updated_at'],
  qualidade_pendencias: [
    'id', 'obra_id', 'numero_registro', 'descricao', 'local', 'pavimento', 'empreiteiro_id', 'responsavel_id', 'prazo', 'data_vistoria',
    'vistoriado_por_id', 'status', 'foto', 'foto_evidencia', 'data_resolucao', 'observacoes', 'created_at', 'updated_at',
  ],
  qualidade_fvs_modelos: ['id', 'obra_id', 'codigo', 'nome', 'categoria', 'versao', 'grupos', 'created_at', 'updated_at'],
  qualidade_fvs_vistorias: [
    'id', 'obra_id', 'modelo_id', 'modelo_codigo', 'modelo_nome', 'ambiente', 'grupos', 'status', 'criada_em', 'criada_por_id',
    'concluida_em', 'respostas', 'created_at', 'updated_at',
  ],
  qualidade_fvs_ncs: [
    'id', 'obra_id', 'codigo', 'vistoria_id', 'item_id', 'item_numero', 'titulo', 'ambiente', 'descricao', 'solucao', 'severidade',
    'responsavel_id', 'fotos', 'status', 'aberta_em', 'fechada_em', 'timeline', 'created_at', 'updated_at',
  ],
  qualidade_gemba: [
    'id', 'obra_id', 'local', 'descricao', 'causa_raiz', 'acao', 'desperdicios', 'responsavel_id', 'prazo', 'status', 'foto',
    'created_at', 'updated_at',
  ],
  atividades_semana: ['id', 'obra_id', 'semana_inicio', 'torre_id', 'pavimento_id', 'servico_id', 'empreiteiro_id', 'status', 'causa', 'created_at', 'updated_at'],
  restricoes: [
    'id', 'obra_id', 'torre_id', 'pavimento_id', 'servico_id', 'tipo', 'descricao', 'data_abertura', 'responsavel_id', 'data_prometida',
    'data_remocao', 'status', 'criado_por_id', 'created_at', 'updated_at',
  ],
  diarios: ['id', 'obra_id', 'data', 'clima_manha', 'clima_tarde', 'ocorrencias', 'status', 'autor_id', 'revisado_por_id', 'created_at', 'updated_at'],
  diario_efetivos: ['id', 'obra_id', 'diario_id', 'empreiteiro_id', 'torre_id', 'quantidade', 'created_at', 'updated_at'],
  diario_servicos: ['id', 'obra_id', 'diario_id', 'torre_id', 'pavimento_id', 'servico_id', 'empreiteiro_id', 'descricao', 'created_at', 'updated_at'],
  fotos: ['id', 'obra_id', 'diario_id', 'torre_id', 'pavimento_id', 'servico_id', 'url', 'legenda', 'publicada', 'created_at', 'updated_at'],
}
const AUTOMATICAS = ['created_at', 'updated_at']
const ordenar = (lista) => [...lista].sort()

for (const tabela of Object.keys(FOTO_DO_BANCO)) {
  const doBanco = FOTO_DO_BANCO[tabela].filter((c) => !AUTOMATICAS.includes(c))
  conferir(`${tabela}: o código usa exatamente as colunas do banco`, ordenar(COLUNAS_NO_BANCO[tabela]), ordenar(doBanco))
}
conferir('nenhuma tabela do código fora da foto', ordenar(Object.keys(COLUNAS_NO_BANCO)), ordenar(Object.keys(FOTO_DO_BANCO)))

// Os dados de exemplo (que viram o seed) só têm colunas que o banco conhece.
const sobra = (linhas, tabela) => [...new Set(linhas.flatMap((l) => Object.keys(l)))].filter((c) => !COLUNAS_NO_BANCO[tabela].includes(c))
conferir('obras de exemplo sem coluna estranha ao banco', sobra(mockObras, 'obras'), [])
conferir('suprimentos de exemplo sem coluna estranha ao banco', sobra(mockSuprimentos, 'suprimentos'), [])
conferir('atividades do planejamento de exemplo sem coluna estranha ao banco', sobra(mockPlanejamentoAtividades, 'planejamento_atividades'), [])
conferir('restrições do planejamento de exemplo sem coluna estranha ao banco', sobra(mockPlanejamentoRestricoes, 'planejamento_restricoes'), [])
conferir('calendário do planejamento de exemplo sem coluna estranha ao banco', sobra(mockPlanejamentoCalendario, 'planejamento_calendario'), [])
conferir('pendências de exemplo sem coluna estranha ao banco', sobra(mockPendencias, 'qualidade_pendencias'), [])
conferir('modelos FVS de exemplo sem coluna estranha ao banco', sobra(mockFvsModelos, 'qualidade_fvs_modelos'), [])
conferir('vistorias FVS de exemplo sem coluna estranha ao banco', sobra(mockFvsVistorias, 'qualidade_fvs_vistorias'), [])
conferir('NCs de exemplo sem coluna estranha ao banco', sobra(mockFvsNcs, 'qualidade_fvs_ncs'), [])
conferir('observações Gemba de exemplo sem coluna estranha ao banco', sobra(mockGembaObservacoes, 'qualidade_gemba'), [])
conferir('atividades da semana de exemplo sem coluna estranha ao banco', sobra(mockAtividadesSemana, 'atividades_semana'), [])
conferir('restrições de exemplo sem coluna estranha ao banco', sobra(mockRestricoes, 'restricoes'), [])
conferir('diários de exemplo sem coluna estranha ao banco', sobra(mockDiarios, 'diarios'), [])
conferir('efetivos de exemplo sem coluna estranha ao banco', sobra(mockDiarioEfetivos, 'diario_efetivos'), [])
conferir('serviços do dia de exemplo sem coluna estranha ao banco', sobra(mockDiarioServicos, 'diario_servicos'), [])
conferir('fotos de exemplo sem coluna estranha ao banco', sobra(mockFotos, 'fotos'), [])

// Todo código curto dos exemplos da Qualidade cabe num uuid e volta igual (o item da NC aponta para dentro do modelo).
const cabe = (linhas) => linhas.every((l) => Object.entries(l).every(([k, v]) => !(k === 'id' || k.endsWith('_id')) || v === null || doBanco(paraBanco(v)) === v))
conferir('todo código dos exemplos da Qualidade cabe num uuid', [mockPendencias, mockFvsModelos, mockFvsVistorias, mockFvsNcs, mockGembaObservacoes].every(cabe), true)
conferir('todo código dos exemplos da Programação e do Diário cabe num uuid',
  [mockAtividadesSemana, mockRestricoes, mockDiarios, mockDiarioEfetivos, mockDiarioServicos, mockFotos].every(cabe), true)

// Tradução de códigos (lib/idsDoBanco.js).
conferir('código curto vira uuid fixo', paraBanco('o1'), '00000000-0000-0000-0000-000000006f31')
conferir('e volta igual', doBanco(paraBanco('o1')), 'o1')
conferir('código com hífen vai e volta', doBanco(paraBanco('t1-p16')), 't1-p16')
conferir('código de 10 letras vai e volta', doBanco(paraBanco('in-novo123')), 'in-novo123')
const gerado = '0fc1f7c0-93da-4856-984b-c3381495ac7b'
conferir('uuid gerado pelo banco passa direto nos dois sentidos', [paraBanco(gerado), doBanco(gerado)], [gerado, gerado])
conferir('vazio vira nulo', [paraBanco(''), paraBanco(null), doBanco(null)], [null, null, null])
let recusou = false
try { paraBanco('codigo-longo-demais') } catch { recusou = true }
conferir('código que não cabe é recusado', recusou, true)
const linha = { id: 'su1', obra_id: 'o1', torre_id: null, quantidade: 12000, data_necessidade: '2026-11-20' }
conferir('linha inteira vai e volta, só as colunas de código mudam', linhaDoBanco(linhaParaBanco(linha)), linha)
conferir('data e número não são tocados', [linhaParaBanco(linha).quantidade, linhaParaBanco(linha).data_necessidade], [12000, '2026-11-20'])
conferir('todo código dos exemplos cabe num uuid', mockSuprimentos.every((s) => Object.entries(s).every(([k, v]) => !(k === 'id' || k.endsWith('_id')) || v === null || doBanco(paraBanco(v)) === v)), true)

console.log(`${ok}/${tot} — esquema do banco`)
process.exit(ok === tot ? 0 : 1)
