// Qualidade, aba Gemba Walk: ranking de desperdícios, filtros, validação, quadro e camada de dados.
// Roda com `node tests/gemba.mjs` e junto no `npm run check`.
import * as dados from '../src/lib/dados.js'
import {
  TIPOS_DE_DESPERDICIO, filtrarObservacoes, observacaoVencida, rankingDeDesperdicios, statusVizinho, validarObservacao,
} from '../src/lib/qualidade.js'
import { mockGembaObservacoes } from '../src/lib/mockData.js'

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

const HOJE = '2026-11-13' // sexta-feira
const o1 = mockGembaObservacoes.filter((o) => o.obra_id === 'o1')
const ids = (lista) => lista.map((o) => o.id)

// ---------- Os 7 tipos ----------
conferir('os 7 tipos de desperdício, com os nomes exatos', TIPOS_DE_DESPERDICIO,
  ['Retrabalho', 'Espera', 'Transporte', 'Movimentação', 'Estoque', 'Superprodução', 'Processo desnecessário'])
conferir('os dados de exemplo cobrem os 7 tipos', [...new Set(mockGembaObservacoes.flatMap((o) => o.desperdicios))].sort(), [...TIPOS_DE_DESPERDICIO].sort())

// ---------- Ranking ----------
conferir('ranking: maior primeiro; empate na ordem dos tipos; observação com dois tipos conta nos dois', rankingDeDesperdicios(o1), [
  { tipo: 'Espera', quantidade: 3 }, { tipo: 'Retrabalho', quantidade: 2 }, { tipo: 'Transporte', quantidade: 1 },
  { tipo: 'Movimentação', quantidade: 1 }, { tipo: 'Estoque', quantidade: 1 }, { tipo: 'Superprodução', quantidade: 1 },
  { tipo: 'Processo desnecessário', quantidade: 1 },
])
conferir('ranking sem observações é vazio', rankingDeDesperdicios([]), [])

// ---------- Vencimento ----------
conferir('vencida: prazo passou e ainda não foi resolvida', observacaoVencida(o1[1], HOJE), true)
conferir('resolvida não vence', observacaoVencida(o1[3], HOJE), false)
conferir('sem prazo nunca vence', observacaoVencida(o1[2], HOJE), false)
conferir('prazo de hoje não venceu', observacaoVencida(o1[4], HOJE), false)

// ---------- Filtros ----------
conferir('filtro por tipo de desperdício', ids(filtrarObservacoes(o1, { desperdicio: 'Espera' }, HOJE)), ['gb1', 'gb4', 'gb7'])
conferir('prazo: vencidos', ids(filtrarObservacoes(o1, { prazo: 'vencidos' }, HOJE)), ['gb2'])
conferir('prazo: hoje', ids(filtrarObservacoes(o1, { prazo: 'hoje' }, HOJE)), ['gb5'])
conferir('prazo: esta semana (segunda a domingo)', ids(filtrarObservacoes(o1, { prazo: 'semana' }, HOJE)), ['gb2', 'gb5'])
conferir('prazo: sem prazo', ids(filtrarObservacoes(o1, { prazo: 'sem_prazo' }, HOJE)), ['gb3'])
conferir('busca acha pela causa, ignorando acento e maiúscula', ids(filtrarObservacoes(o1, { busca: 'BOMBA' }, HOJE)), ['gb5'])
conferir('busca acha pelo local', ids(filtrarObservacoes(o1, { busca: 'almoxarifado' }, HOJE)), ['gb1'])
conferir('filtros se combinam', ids(filtrarObservacoes(o1, { desperdicio: 'Retrabalho', prazo: 'vencidos' }, HOJE)), ['gb2'])

// ---------- Quadro ----------
conferir('Pendente avança para Em andamento', statusVizinho('Pendente', 'frente'), 'Em andamento')
conferir('Em andamento volta para Pendente', statusVizinho('Em andamento', 'tras'), 'Pendente')
conferir('Pendente não tem anterior', statusVizinho('Pendente', 'tras'), null)
conferir('Resolvido não tem próximo', statusVizinho('Resolvido', 'frente'), null)

// ---------- Validação ----------
const valida = { local: 'Pátio', descricao: 'Material parado', causa_raiz: 'Compra grande', acao: 'Entregas semanais', desperdicios: ['Estoque'], responsavel_id: 'p2', prazo: '' }
conferir('observação completa passa (prazo é opcional)', validarObservacao(valida), null)
conferir('com prazo válido passa', validarObservacao({ ...valida, prazo: '2026-11-20' }), null)
conferir('sem local é recusada', validarObservacao({ ...valida, local: ' ' }), 'Informe o local.')
conferir('sem causa raiz é recusada', validarObservacao({ ...valida, causa_raiz: '' }), 'Escreva a causa raiz.')
conferir('sem ação é recusada', validarObservacao({ ...valida, acao: '' }), 'Escreva a ação que será feita.')
conferir('sem nenhum tipo é recusada', validarObservacao({ ...valida, desperdicios: [] }), 'Escolha pelo menos um tipo de desperdício.')
conferir('tipo inventado é recusado', validarObservacao({ ...valida, desperdicios: ['Atraso'] }), 'Há um tipo de desperdício que não existe.')
conferir('sem responsável é recusada', validarObservacao({ ...valida, responsavel_id: '' }), 'Escolha o responsável.')
conferir('prazo inválido é recusado', validarObservacao({ ...valida, prazo: '20/11' }), 'O prazo está com a data inválida.')

// ---------- Camada de dados ----------
dados.definirObraAtual('o1')
dados.definirUsuarioAtual({ id: 'p3', role: 'assistente' })
conferir('RM-01 carrega 7 observações', (await dados.carregarQualidade()).data.gemba.length, 7)
dados.definirObraAtual('o2')
conferir('CM-02 (obra com poucos registros) carrega 2', (await dados.carregarQualidade()).data.gemba.length, 2)
dados.definirObraAtual('o1')

const criada = (await dados.salvarObservacaoGemba({ ...valida, desperdicios: ['Estoque', 'Estoque', 'Espera'], prazo: '' })).data
conferir('cria como Pendente, sem repetir tipo, prazo vazio vira nulo, na obra em uso',
  [criada.status, criada.desperdicios, criada.prazo, criada.obra_id, criada.foto], ['Pendente', ['Estoque', 'Espera'], null, 'o1', null])
dados.definirObraAtual('o2')
conferir('a observação nova não aparece na outra obra', (await dados.carregarQualidade()).data.gemba.some((o) => o.id === criada.id), false)
dados.definirObraAtual('o1')
conferir('sem tipo, o salvamento é recusado', (await dados.salvarObservacaoGemba({ ...valida, desperdicios: [] })).erro, 'Escolha pelo menos um tipo de desperdício.')
conferir('responsável que não é da obra é recusado', (await dados.salvarObservacaoGemba({ ...valida, responsavel_id: 'p9' })).erro, 'Este responsável não participa desta obra.')

conferir('não pula coluna: Pendente direto para Resolvido', (await dados.moverObservacaoGemba(criada.id, 'Resolvido')).erro, 'Mova a observação um passo por vez.')
conferir('Pendente vai para Em andamento', (await dados.moverObservacaoGemba(criada.id, 'Em andamento')).data.status, 'Em andamento')
conferir('Em andamento vai para Resolvido', (await dados.moverObservacaoGemba(criada.id, 'Resolvido')).data.status, 'Resolvido')
conferir('Resolvido pode voltar para Em andamento', (await dados.moverObservacaoGemba(criada.id, 'Em andamento')).data.status, 'Em andamento')
conferir('status que não existe é recusado', (await dados.moverObservacaoGemba(criada.id, 'Feito')).erro, 'Mova a observação um passo por vez.')
conferir('observação de outra obra não é achada', (await dados.moverObservacaoGemba('gb8', 'Em andamento')).erro, 'Observação não encontrada nesta obra.')

dados.definirUsuarioAtual({ id: 'p6', role: 'mestre' })
conferir('mestre não cria observação', (await dados.salvarObservacaoGemba({ ...valida })).erro, 'Seu perfil não pode fazer isso.')
conferir('mestre não move observação', (await dados.moverObservacaoGemba(criada.id, 'Pendente')).erro, 'Seu perfil não pode fazer isso.')

console.log(`${ok}/${tot} — qualidade (Gemba Walk)`)
process.exit(ok === tot ? 0 : 1)
