// Qualidade, aba Pendências: filtros, indicadores, fluxo e camada de dados (dados de exemplo, sem banco).
// Roda com `node tests/qualidade.mjs` e junto no `npm run check`.
import * as dados from '../src/lib/dados.js'
import {
  acrescentarObservacao, carimbo, descreverFiltrosDoRelatorio, estaVencida, filtrarPendencias, pendentesPorResponsavel, proximoNumeroDePendencia,
  resumoDasPendencias, transicaoDaPendencia, validarPendencia,
} from '../src/lib/qualidade.js'
import { mockPendencias } from '../src/lib/mockData.js'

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

const HOJE = '2026-11-13' // sexta-feira, como nos dados de exemplo
const o1 = mockPendencias.filter((p) => p.obra_id === 'o1')
const o2 = mockPendencias.filter((p) => p.obra_id === 'o2')

// ---------- Indicadores ----------
conferir('resumo da RM-01', resumoDasPendencias(o1), { total: 6, pendentes: 4, emAndamento: 1, resolvidos: 1 })
conferir('resumo da CM-02', resumoDasPendencias(o2), { total: 2, pendentes: 1, emAndamento: 1, resolvidos: 0 })
conferir('pendentes por responsável: maior primeiro, resolvida não conta', pendentesPorResponsavel(o1), [
  { responsavel_id: 'p3', quantidade: 3 }, { responsavel_id: 'p2', quantidade: 2 },
])

// ---------- Vencimento ----------
conferir('vencida: prazo passou e não foi resolvida', estaVencida(o1[0], HOJE), true)
conferir('resolvida nunca vence, mesmo com prazo antigo', estaVencida(o1[4], HOJE), false)
conferir('prazo de hoje ainda não venceu', estaVencida(o1[2], HOJE), false)
conferir('só uma vencida na RM-01', o1.filter((p) => estaVencida(p, HOJE)).length, 1)

// ---------- Filtros ----------
const ids = (lista) => lista.map((p) => p.id)
conferir('filtro de status', ids(filtrarPendencias(o1, { status: 'Em andamento' }, HOJE)), ['pd2'])
conferir('filtro de responsável', ids(filtrarPendencias(o1, { responsavel: 'p3' }, HOJE)), ['pd1', 'pd4', 'pd6'])
conferir('prazo: atrasados', ids(filtrarPendencias(o1, { prazo: 'atrasados' }, HOJE)), ['pd1'])
conferir('prazo: hoje', ids(filtrarPendencias(o1, { prazo: 'hoje' }, HOJE)), ['pd3'])
conferir('prazo: esta semana (segunda a domingo)', ids(filtrarPendencias(o1, { prazo: 'semana' }, HOJE)), ['pd1', 'pd3', 'pd5'])
conferir('busca ignora acento e maiúscula', ids(filtrarPendencias(o1, { busca: 'TUBULACAO' }, HOJE)), ['pd3'])
conferir('busca acha pelo local', ids(filtrarPendencias(o1, { busca: 'shaft' }, HOJE)), ['pd6'])
conferir('filtros se combinam', ids(filtrarPendencias(o1, { responsavel: 'p3', prazo: 'atrasados' }, HOJE)), ['pd1'])

// ---------- Numeração e validação ----------
conferir('próximo número cresce a partir do maior', proximoNumeroDePendencia(o1), 7)
conferir('lista vazia começa em 1', proximoNumeroDePendencia([]), 1)
const valida = { descricao: 'Trinca', local: 'Hall', empreiteiro_id: 'e1', responsavel_id: 'p2', prazo: '2026-11-20', data_vistoria: '2026-11-13' }
conferir('pendência completa passa', validarPendencia(valida), null)
conferir('sem descrição é recusada', validarPendencia({ ...valida, descricao: ' ' }), 'Descreva o problema.')
conferir('sem empresa é recusada', validarPendencia({ ...valida, empreiteiro_id: '' }), 'Escolha a empresa que vai corrigir.')
conferir('prazo antes da vistoria é recusado', validarPendencia({ ...valida, prazo: '2026-11-01' }), 'O prazo não pode ser antes da data da vistoria.')

// ---------- Fluxo e observações ----------
conferir('pendente vai para em andamento', transicaoDaPendencia({ status: 'Pendente' }, 'iniciar'), { status: 'Em andamento' })
conferir('não resolve direto da pendente', transicaoDaPendencia({ status: 'Pendente' }, 'resolver', { fotoEvidencia: 'x' }).erro, 'Coloque a pendência em andamento antes de resolver.')
conferir('resolver pede a foto da correção', transicaoDaPendencia({ status: 'Em andamento' }, 'resolver').erro, 'Tire ou escolha a foto da correção para resolver.')
conferir('resolver com foto passa', transicaoDaPendencia({ status: 'Em andamento' }, 'resolver', { fotoEvidencia: 'x' }), { status: 'Resolvido' })
conferir('carimbo em DD/MM/AAAA HH:MM', carimbo('2026-11-13', '14:30'), '13/11/2026 14:30')
conferir('observação nova entra em cima', acrescentarObservacao('[1] antiga', '  nova ', '2'), '[2] nova\n[1] antiga')
conferir('primeira observação não deixa linha em branco', acrescentarObservacao('', 'nova', '2'), '[2] nova')

// ---------- Camada de dados ----------
dados.definirObraAtual('o1')
dados.definirUsuarioAtual({ id: 'p3', role: 'assistente' })
const carga = await dados.carregarQualidade()
conferir('carrega só as pendências da obra em uso', carga.data.pendencias.map((p) => p.obra_id).filter((o) => o !== 'o1'), [])
dados.definirObraAtual('o2')
conferir('obra com poucos registros tem os seus', (await dados.carregarQualidade()).data.pendencias.length, 2)
dados.definirObraAtual('o1')

const criada = await dados.salvarPendencia({ ...valida })
conferir('cria pendência com o próximo número, Pendente e vistoriada por quem lançou',
  [criada.data.numero_registro, criada.data.status, criada.data.vistoriado_por_id, criada.data.obra_id], [7, 'Pendente', 'p3', 'o1'])
dados.definirObraAtual('o2')
conferir('a pendência nova não aparece na outra obra', (await dados.carregarQualidade()).data.pendencias.some((p) => p.id === criada.data.id), false)
dados.definirObraAtual('o1')
conferir('empresa de outra obra é recusada', (await dados.salvarPendencia({ ...valida, empreiteiro_id: 'e5' })).erro, 'Empresa não encontrada nesta obra.')
conferir('responsável que não é da obra é recusado', (await dados.salvarPendencia({ ...valida, responsavel_id: 'p9' })).erro, 'Este responsável não participa desta obra.')

conferir('colocar em andamento', (await dados.mudarStatusDaPendencia(criada.data.id, 'iniciar')).data.status, 'Em andamento')
conferir('resolver sem foto é recusado', (await dados.mudarStatusDaPendencia(criada.data.id, 'resolver')).erro, 'Tire ou escolha a foto da correção para resolver.')
const resolvida = await dados.mudarStatusDaPendencia(criada.data.id, 'resolver', { fotoEvidencia: 'blob:foto' })
conferir('resolver grava a foto, a data e o status', [resolvida.data.status, resolvida.data.foto_evidencia, resolvida.data.data_resolucao], ['Resolvido', 'blob:foto', '2026-11-13'])
conferir('cada mudança entra no registro de observações', resolvida.data.observacoes.split('\n').length, 2)
const comNota = await dados.adicionarObservacaoNaPendencia(criada.data.id, 'Conferido em campo.')
conferir('observação nova fica no topo, com data e hora', /^\[13\/11\/2026 \d{2}:\d{2}\] Conferido em campo\.\n/.test(comNota.data.observacoes), true)
conferir('observação vazia é recusada', (await dados.adicionarObservacaoNaPendencia(criada.data.id, '  ')).erro, 'Escreva a observação.')

dados.definirUsuarioAtual({ id: 'p6', role: 'mestre' })
conferir('mestre não carrega a Qualidade', (await dados.carregarQualidade()).erro, 'Seu perfil não pode fazer isso.')
conferir('mestre não lança pendência', (await dados.salvarPendencia({ ...valida })).erro, 'Seu perfil não pode fazer isso.')

// ---------- Relatório: filtros em texto ----------
const nomeDe = (id) => ({ p2: 'Planejador de Exemplo' }[id] || '—')
conferir('sem filtro, nada a descrever', descreverFiltrosDoRelatorio({ status: '', responsavel: '', prazo: 'todos', busca: '' }, { desperdicio: '', prazo: 'todos', busca: '' }, nomeDe),
  { pendencias: [], gemba: [] })
conferir('filtros descritos com os nomes da tela',
  descreverFiltrosDoRelatorio({ status: 'Pendente', responsavel: 'p2', prazo: 'atrasados', busca: ' laje ' }, { desperdicio: 'Espera', prazo: 'sem_prazo', busca: '' }, nomeDe),
  { pendencias: ['Status: Pendente', 'Responsável: Planejador de Exemplo', 'Prazo: Atrasados', 'Busca: "laje"'], gemba: ['Desperdício: Espera', 'Prazo: Sem prazo'] })

console.log(`${ok}/${tot} — qualidade (pendências)`)
process.exit(ok === tot ? 0 : 1)
