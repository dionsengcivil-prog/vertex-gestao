// Qualidade, aba FVS: numeração dos itens, conformidade, fluxo da não conformidade, modelos e camada de dados.
// Roda com `node tests/fvs.mjs` e junto no `npm run check`.
import * as dados from '../src/lib/dados.js'
import {
  acoesDaNc, diasEmAberto, itensNumerados, ordenarVistorias, podeFinalizarVistoria, progressoDaVistoria, proximoCodigo, resumoDoFvs, transicaoDaNc, validarModeloFvs, validarNc,
} from '../src/lib/qualidade.js'
import { mockFvsModelos, mockFvsNcs, mockFvsVistorias } from '../src/lib/mockData.js'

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

const HOJE = '2026-11-13'
const o1 = { vistorias: mockFvsVistorias.filter((v) => v.obra_id === 'o1'), ncs: mockFvsNcs.filter((n) => n.obra_id === 'o1') }

// ---------- Numeração e conformidade ----------
conferir('itens numerados por grupo: 1.1, 1.2, 1.3, 2.1...',
  itensNumerados(mockFvsModelos[0].grupos).flatMap((g) => g.itens.map((i) => i.numero)),
  ['1.1', '1.2', '1.3', '2.1', '2.2', '2.3', '2.4', '3.1', '3.2', '3.3'])
const p1 = progressoDaVistoria(o1.vistorias[0])
conferir('vistoria concluída: 7 OK, 2 NC, 1 N.A., conformidade 78%', [p1.total, p1.ok, p1.nc, p1.na, p1.pendentes, p1.verificados, p1.conformidade], [10, 7, 2, 1, 0, 10, 78])
const p2 = progressoDaVistoria(o1.vistorias[1])
conferir('vistoria em andamento: 6 de 7 verificados, conformidade 67%', [p2.total, p2.verificados, p2.pendentes, p2.conformidade], [7, 6, 1, 67])
conferir('N.A. e pendente não entram na conta da conformidade', progressoDaVistoria({ grupos: [{ nome: 'g', itens: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }], respostas: { a: 'OK', b: 'N.A.' } }).conformidade, 100)
conferir('sem OK nem NC não há conformidade', progressoDaVistoria({ grupos: [{ nome: 'g', itens: [{ id: 'a' }] }], respostas: {} }).conformidade, null)
conferir('não finaliza com item pendente', podeFinalizarVistoria(o1.vistorias[1]), false)
conferir('vistoria já concluída não finaliza de novo', podeFinalizarVistoria(o1.vistorias[0]), false)
conferir('finaliza quando nada está pendente', podeFinalizarVistoria({ status: 'Em andamento', grupos: [{ nome: 'g', itens: [{ id: 'a' }] }], respostas: { a: 'OK' } }), true)

const resumo = resumoDoFvs(o1.vistorias, o1.ncs)
conferir('aba: conformidade geral, NCs abertas e vistorias concluídas', resumo, { conformidadeGeral: 73, ncsAbertas: 3, vistoriasConcluidas: 1 })
conferir('dias em aberto: NC corrigida há 8 dias', diasEmAberto(o1.ncs[1], HOJE), 8)
conferir('dias em aberto: NC fechada conta até o fechamento', diasEmAberto(o1.ncs[0], HOJE), 5)

// ---------- Fluxo da NC ----------
conferir('encaminhar: Aberta vai para Encaminhada', transicaoDaNc({ status: 'Aberta' }, 'encaminhar').status, 'Encaminhada')
conferir('corrigir: Encaminhada vai para Corrigida', transicaoDaNc({ status: 'Encaminhada' }, 'corrigir').status, 'Corrigida')
conferir('aprovar: Corrigida vai para Fechada', transicaoDaNc({ status: 'Corrigida' }, 'aprovar').status, 'Fechada')
conferir('reprovar volta para Encaminhada, com motivo', transicaoDaNc({ status: 'Corrigida' }, 'reprovar', { nota: 'Ainda vaza.' }).status, 'Encaminhada')
conferir('reprovar sem motivo é recusado', transicaoDaNc({ status: 'Corrigida' }, 'reprovar').erro, 'Escreva o motivo da reprovação.')
conferir('não pula etapa: aberta não vai direto para corrigida', transicaoDaNc({ status: 'Aberta' }, 'corrigir').erro !== undefined, true)
conferir('não aprova o que não foi corrigido', transicaoDaNc({ status: 'Encaminhada' }, 'aprovar').erro !== undefined, true)

// ---------- Validações ----------
const ncValida = { descricao: 'Trinca', severidade: 'Média', responsavel_id: 'p2' }
conferir('NC completa passa', validarNc(ncValida), null)
conferir('NC sem descrição é recusada', validarNc({ ...ncValida, descricao: ' ' }), 'Descreva o problema encontrado.')
conferir('NC sem severidade válida é recusada', validarNc({ ...ncValida, severidade: 'Gravíssima' }), 'Escolha a severidade.')
conferir('NC sem responsável é recusada', validarNc({ ...ncValida, responsavel_id: '' }), 'Escolha o responsável pela correção.')
const modeloOk = { nome: 'Modelo', categoria: 'Estrutura', grupos: [{ nome: 'Execução', itens: [{ titulo: 'Item' }] }] }
conferir('modelo completo passa', validarModeloFvs(modeloOk), null)
conferir('modelo sem grupo é recusado', validarModeloFvs({ ...modeloOk, grupos: [] }), 'Inclua pelo menos um grupo.')
conferir('grupo sem item é recusado', validarModeloFvs({ ...modeloOk, grupos: [{ nome: 'Execução', itens: [] }] }), 'O grupo "Execução" precisa de pelo menos um item.')
conferir('item sem título é recusado', validarModeloFvs({ ...modeloOk, grupos: [{ nome: 'Execução', itens: [{ titulo: ' ' }] }] }).startsWith('Escreva o título'), true)
conferir('categoria fora da lista é recusada', validarModeloFvs({ ...modeloOk, categoria: 'Outra' }), 'Escolha a categoria.')
conferir('próximo código de modelo', proximoCodigo('FVS-', ['FVS-01', 'FVS-02'], 2), 'FVS-03')
conferir('próximo código de NC', proximoCodigo('NC-', ['NC-001', 'NC-004'], 3), 'NC-005')
conferir('primeiro código', proximoCodigo('NC-', [], 3), 'NC-001')

// ---------- Camada de dados ----------
dados.definirObraAtual('o1')
dados.definirUsuarioAtual({ id: 'p1', role: 'gerente' })
const carga = (await dados.carregarQualidade()).data
conferir('RM-01: 2 modelos, 2 vistorias, 4 NCs', [carga.modelos.length, carga.vistorias.length, carga.ncs.length], [2, 2, 4])
dados.definirObraAtual('o2')
const cargaO2 = (await dados.carregarQualidade()).data
conferir('CM-02 (obra com poucos registros): 1 modelo, 1 vistoria, 0 NC', [cargaO2.modelos.length, cargaO2.vistorias.length, cargaO2.ncs.length], [1, 1, 0])
dados.definirObraAtual('o1')

conferir('vistoria sem ambiente é recusada', (await dados.criarVistoria({ modelo_id: 'fm1', ambiente: ' ' })).erro, 'Informe o ambiente. Ex.: Banheiro Social · Térreo.')
conferir('modelo de outra obra é recusado', (await dados.criarVistoria({ modelo_id: 'fm3', ambiente: 'Banheiro' })).erro, 'Modelo não encontrado nesta obra.')
const nova = (await dados.criarVistoria({ modelo_id: 'fm2', ambiente: 'Banheiro Suíte · 1º' })).data
conferir('vistoria nova nasce em andamento, sem respostas, com a cópia dos grupos', [nova.status, Object.keys(nova.respostas).length, nova.grupos.length, nova.modelo_codigo], ['Em andamento', 0, 2, 'FVS-02'])

const itensDaNova = itensNumerados(nova.grupos).flatMap((g) => g.itens)
conferir('marcar OK grava a resposta', (await dados.responderItemDaVistoria(nova.id, itensDaNova[0].id, 'OK')).data.vistoria.respostas[itensDaNova[0].id], 'OK')
conferir('NC sem dados é recusada', (await dados.responderItemDaVistoria(nova.id, itensDaNova[1].id, 'NC')).erro, 'Descreva o problema encontrado.')
conferir('NC com responsável de outra obra é recusada',
  (await dados.responderItemDaVistoria(nova.id, itensDaNova[1].id, 'NC', { ...ncValida, responsavel_id: 'p9' })).erro, 'Este responsável não participa desta obra.')
const comNc = (await dados.responderItemDaVistoria(nova.id, itensDaNova[1].id, 'NC', { ...ncValida, solucao: 'Refazer', fotos: ['blob:a'] })).data
conferir('marcar NC cria a não conformidade ligada ao item, com código e linha do tempo',
  [comNc.nc.codigo, comNc.nc.status, comNc.nc.item_numero, comNc.nc.timeline.length, comNc.nc.titulo === itensDaNova[1].titulo], ['NC-005', 'Aberta', '1.2', 1, true])
conferir('trocar o NC aberto por OK apaga a NC', (await dados.responderItemDaVistoria(nova.id, itensDaNova[1].id, 'OK')).erro, null)
conferir('a NC apagada sumiu da lista', (await dados.carregarQualidade()).data.ncs.some((n) => n.codigo === 'NC-005'), false)
conferir('NC já encaminhada trava a resposta do item', (await dados.responderItemDaVistoria('fv2', 'fm2-2-3', 'OK')).erro?.startsWith('A NC-003 já foi encaminhada'), true)
conferir('item que não é da vistoria é recusado', (await dados.responderItemDaVistoria(nova.id, 'nao-existe', 'OK')).erro, 'Item não encontrado nesta vistoria.')
conferir('resposta fora da lista é recusada', (await dados.responderItemDaVistoria(nova.id, itensDaNova[2].id, 'TALVEZ')).erro, 'Escolha OK, NC ou N.A.')

conferir('finalizar com item pendente é recusado', (await dados.finalizarVistoria(nova.id)).erro, 'Ainda há item pendente. Marque OK, NC ou N.A. em todos.')
for (const item of itensDaNova) await dados.responderItemDaVistoria(nova.id, item.id, 'OK')
const final = await dados.finalizarVistoria(nova.id)
conferir('finalizar sem pendência conclui, com a data', [final.data.status, final.data.concluida_em], ['Concluída', '2026-11-13'])
conferir('vistoria concluída não aceita resposta', (await dados.responderItemDaVistoria(nova.id, itensDaNova[0].id, 'NC', ncValida)).erro, 'Vistoria concluída não muda mais.')
conferir('vistoria concluída não finaliza de novo', (await dados.finalizarVistoria(nova.id)).erro, 'Esta vistoria já foi concluída.')

// Fluxo da NC pela camada de dados. NC-004 está Aberta; NC-003 Encaminhada; NC-002 Corrigida.
dados.definirUsuarioAtual({ id: 'p3', role: 'assistente' })
const encaminhada = (await dados.mudarStatusDaNc('nc4', 'encaminhar')).data
conferir('assistente encaminha: status e mais um passo na linha do tempo', [encaminhada.status, encaminhada.timeline.length], ['Encaminhada', 2])
conferir('assistente não aprova', (await dados.mudarStatusDaNc('nc2', 'aprovar')).erro, 'Seu perfil não pode fazer isso.')
conferir('assistente não edita modelo', (await dados.salvarModeloFvs({ nome: 'X', categoria: 'Estrutura', grupos: [{ nome: 'g', itens: [{ titulo: 'i' }] }] })).erro, 'Seu perfil não pode fazer isso.')
dados.definirUsuarioAtual({ id: 'p2', role: 'planejador' })
conferir('reprovar sem motivo é recusado', (await dados.mudarStatusDaNc('nc2', 'reprovar')).erro, 'Escreva o motivo da reprovação.')
const reprovada = (await dados.mudarStatusDaNc('nc2', 'reprovar', { nota: 'Trinca voltou.' })).data
conferir('reprovar volta para Encaminhada e registra o motivo', [reprovada.status, reprovada.timeline.at(-1).nota], ['Encaminhada', 'Trinca voltou.'])
await dados.mudarStatusDaNc('nc3', 'corrigir')
const fechada = (await dados.mudarStatusDaNc('nc3', 'aprovar')).data
conferir('aprovar fecha a NC e grava a data', [fechada.status, fechada.fechada_em, fechada.timeline.length], ['Fechada', '2026-11-13', 4])
conferir('NC fechada não anda mais', (await dados.mudarStatusDaNc('nc3', 'encaminhar')).erro !== null, true)

// Modelos
const modelo = (await dados.salvarModeloFvs({ nome: 'Pintura', categoria: 'Acabamento', grupos: [{ nome: 'Execução', itens: [{ titulo: 'Massa corrida lixada' }, { titulo: 'Duas demãos' }] }] })).data
conferir('modelo novo recebe o próximo código e a versão 1', [modelo.codigo, modelo.versao, modelo.grupos[0].itens.length], ['FVS-03', 1, 2])
const comVistoria = (await dados.criarVistoria({ modelo_id: modelo.id, ambiente: 'Sala' })).data
const editado = (await dados.salvarModeloFvs({ id: modelo.id, nome: 'Pintura interna', categoria: 'Acabamento', grupos: [{ nome: 'Execução', itens: [{ id: modelo.grupos[0].itens[0].id, titulo: 'Massa corrida lixada' }] }] })).data
conferir('editar o modelo sobe a versão', [editado.nome, editado.versao], ['Pintura interna', 2])
conferir('vistoria antiga guarda a cópia do modelo (não muda)',
  (await dados.carregarQualidade()).data.vistorias.find((v) => v.id === comVistoria.id).grupos[0].itens.length, 2)
conferir('modelo inválido é recusado', (await dados.salvarModeloFvs({ nome: '', categoria: 'Acabamento', grupos: [] })).erro, 'Dê um nome ao modelo.')

// ---------- Botões da NC e ordem das vistorias (regra que saiu das telas) ----------
const todas = { podeLancar: true, podeFechar: true }
const rotulos = (nc, quem) => acoesDaNc(nc, quem).map((a) => a.acao)
conferir('NC aberta: só encaminhar', rotulos({ status: 'Aberta' }, todas), ['encaminhar'])
conferir('NC encaminhada: só marcar corrigida', rotulos({ status: 'Encaminhada' }, todas), ['corrigir'])
conferir('NC corrigida: reprovar e aprovar, nesta ordem', rotulos({ status: 'Corrigida' }, todas), ['reprovar', 'aprovar'])
conferir('quem só lança não aprova nem reprova', rotulos({ status: 'Corrigida' }, { podeLancar: true, podeFechar: false }), [])
conferir('quem só fecha não encaminha', rotulos({ status: 'Aberta' }, { podeLancar: false, podeFechar: true }), [])
conferir('NC fechada não tem mais botão', rotulos({ status: 'Fechada' }, todas), [])
conferir('vistoria em andamento vem antes, e a mais nova em cima',
  ordenarVistorias([
    { id: 'a', status: 'Concluída', criada_em: '2026-11-10' },
    { id: 'b', status: 'Em andamento', criada_em: '2026-11-01' },
    { id: 'c', status: 'Em andamento', criada_em: '2026-11-12' },
    { id: 'd', status: 'Concluída', criada_em: '2026-11-11' },
  ]).map((v) => v.id), ['c', 'b', 'd', 'a'])

console.log(`${ok}/${tot} — qualidade (FVS)`)
process.exit(ok === tot ? 0 : 1)
