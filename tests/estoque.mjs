// Estoque e apropriação: saldo, saída, transferência, estorno, entrada da nota, quem pode e a separação entre obras.
import * as dados from '../src/lib/dados.js'
import { apropriacao, entradasDaNota, saldoDoInsumo, validarMovimento } from '../src/lib/estoque.js'
import { menuDoPerfil } from '../src/lib/perfis.js'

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

const gerente = { id: 'p1', role: 'gerente' }
const planejador = { id: 'p2', role: 'planejador' }
const assistente = { id: 'p3', role: 'assistente' }
const administrativo = { id: 'p4', role: 'administrativo' }
const almoxarife = { id: 'p5', role: 'almoxarife' }
const mestre = { id: 'p6', role: 'mestre' }
const entrar = (pessoa, obra = 'o1') => { dados.definirUsuarioAtual(pessoa); dados.definirObraAtual(obra) }
const SEM_PERMISSAO = 'Seu perfil não pode fazer isso.'

// ---------- Regras puras ----------
const movs = [
  { insumo_id: 'a', tipo: 'Entrada', quantidade: 100, fase_id: 'f1' },
  { insumo_id: 'a', tipo: 'Saída', quantidade: 30, fase_id: 'f1', torre_id: 't1' },
  { insumo_id: 'a', tipo: 'Estorno', quantidade: 5, fase_id: 'f1', torre_id: 't1' },
  { insumo_id: 'a', tipo: 'Transferência', quantidade: 20, fase_id: 'f2', fase_origem_id: 'f1' },
  { insumo_id: 'b', tipo: 'Entrada', quantidade: 0.1, fase_id: 'f1' },
  { insumo_id: 'b', tipo: 'Entrada', quantidade: 0.2, fase_id: 'f1' },
]
conferir('saldo = entradas − saídas + estornos; transferência não muda', saldoDoInsumo(movs, 'a'), 75)
conferir('saldo sem erro de casas decimais', saldoDoInsumo(movs, 'b'), 0.3)
conferir('insumo sem movimento tem saldo zero', saldoDoInsumo(movs, 'x'), 0)
const base = { tipo: 'Saída', insumo_id: 'a', quantidade: 10, fase_id: 'f1', torre_id: 't1', data: '2026-11-13' }
conferir('saída válida passa', validarMovimento(base, movs), null)
conferir('saída sem torre é recusada', Boolean(validarMovimento({ ...base, torre_id: null }, movs)), true)
conferir('saída que passa do saldo é recusada', Boolean(validarMovimento({ ...base, quantidade: 76 }, movs)), true)
conferir('saída igual ao saldo passa', validarMovimento({ ...base, quantidade: 75 }, movs), null)
conferir('quantidade zero é recusada', Boolean(validarMovimento({ ...base, quantidade: 0 }, movs)), true)
conferir('Entrada não se lança à mão', Boolean(validarMovimento({ ...base, tipo: 'Entrada' }, movs)), true)
conferir('transferência sem fase de origem é recusada', Boolean(validarMovimento({ ...base, tipo: 'Transferência', torre_id: null }, movs)), true)
conferir('transferência para a mesma fase é recusada', Boolean(validarMovimento({ ...base, tipo: 'Transferência', fase_origem_id: 'f1' }, movs)), true)
conferir('estorno sem observação é recusado', Boolean(validarMovimento({ ...base, tipo: 'Estorno' }, movs)), true)
conferir('estorno maior que o que saiu é recusado', Boolean(validarMovimento({ ...base, tipo: 'Estorno', quantidade: 26, observacao: 'x' }, movs)), true)
conferir('estorno até o que saiu passa', validarMovimento({ ...base, tipo: 'Estorno', quantidade: 25, observacao: 'x' }, movs), null)
conferir('estorno sem torre é recusado', validarMovimento({ ...base, tipo: 'Estorno', torre_id: null, quantidade: 5, observacao: 'x' }, movs), 'No estorno, escolha a torre de onde o material voltou.')
conferir('estorno numa torre que não recebeu é recusado', Boolean(validarMovimento({ ...base, tipo: 'Estorno', torre_id: 't2', quantidade: 5, observacao: 'x' }, movs)), true)
conferir('apropriação: saída − estorno por torre', apropriacao(movs), [{ insumo_id: 'a', torre_id: 't1', consumido: 25, previsto: null, desvio: null }])
conferir('apropriação filtra por torre', apropriacao(movs, { torreId: 't2' }), [])
conferir('entradas da nota: só o que chegou, na fase da nota',
  entradasDaNota({ fase_id: 'f2' }, [{ id: 'i1', insumo_id: 'a', quantidade_recebida: 40 }, { id: 'i2', insumo_id: 'b', quantidade_recebida: 0 }]),
  [{ insumo_id: 'a', tipo: 'Entrada', quantidade: 40, fase_id: 'f2', nota_item_id: 'i1' }])

// ---------- Quem vê e quem lança ----------
conferir('Estoque no menu de quem vê quantidade',
  ['gerente', 'planejador', 'assistente', 'administrativo', 'almoxarife', 'mestre', 'diretoria', 'cliente'].filter((r) => menuDoPerfil(r).includes('estoque')),
  ['gerente', 'planejador', 'assistente', 'administrativo', 'almoxarife'])
entrar(mestre)
conferir('mestre não lê o estoque', (await dados.carregarEstoque()).erro, SEM_PERMISSAO)
entrar(assistente)
const { data: inicio } = await dados.carregarEstoque()
conferir('assistente lê o estoque, sem nenhum campo de valor',
  JSON.stringify(inicio).match(/valor|preco/) === null, true)
conferir('saldo do cimento de exemplo: 650 − 200 − 150 + 10', saldoDoInsumo(inicio.movimentos, 'in2'), 310)
const saida = { tipo: 'Saída', insumo_id: 'in2', quantidade: '40', fase_id: 'f1', torre_id: 't1', pavimento_id: 't1-p15', data: '2026-11-13' }
const { data: lancada } = await dados.salvarMovimento(saida)
conferir('assistente lança saída, na obra em uso, com quem lançou', [lancada.tipo, lancada.obra_id, lancada.lancado_por_id, lancada.quantidade], ['Saída', 'o1', 'p3', 40])
conferir('assistente não cria insumo', (await dados.salvarInsumo({ nome: 'Prego', unidade: 'kg' })).erro, SEM_PERMISSAO)
conferir('torre de outra fase é recusada', Boolean((await dados.salvarMovimento({ ...saida, torre_id: 't3', pavimento_id: '' })).erro), true)
conferir('pavimento de outra torre é recusado', Boolean((await dados.salvarMovimento({ ...saida, pavimento_id: 't2-p5' })).erro), true)
conferir('data no futuro é recusada', Boolean((await dados.salvarMovimento({ ...saida, data: '2026-12-01' })).erro), true)
conferir('saída maior que o saldo é recusada', Boolean((await dados.salvarMovimento({ ...saida, quantidade: 271 })).erro), true)
entrar(planejador)
conferir('planejador lê', Boolean((await dados.carregarEstoque()).data), true)
conferir('planejador não lança saída', (await dados.salvarMovimento(saida)).erro, SEM_PERMISSAO)
entrar(administrativo)
conferir('administrativo lê', Boolean((await dados.carregarEstoque()).data), true)
conferir('administrativo não lança saída', (await dados.salvarMovimento(saida)).erro, SEM_PERMISSAO)

entrar(almoxarife)
const { data: prego } = await dados.salvarInsumo({ nome: ' Prego 17x21 ', unidade: 'kg' })
conferir('almoxarife cria insumo, com o nome limpo', [prego.nome, prego.unidade, prego.obra_id], ['Prego 17x21', 'kg', 'o1'])
conferir('insumo com o mesmo nome não entra duas vezes', Boolean((await dados.salvarInsumo({ nome: 'prego 17x21', unidade: 'kg' })).erro), true)
conferir('insumo novo começa com saldo zero e não sai', Boolean((await dados.salvarMovimento({ ...saida, insumo_id: prego.id, quantidade: 1 })).erro), true)
const { data: estorno } = await dados.salvarMovimento({ tipo: 'Estorno', insumo_id: 'in2', quantidade: 40, fase_id: 'f1', torre_id: 't1', data: '2026-11-13', observacao: 'Lançado em dobro.' })
conferir('estorno corrige a saída', estorno.tipo, 'Estorno')
const { data: depois } = await dados.carregarEstoque()
conferir('depois do estorno o saldo volta a 310', saldoDoInsumo(depois.movimentos, 'in2'), 310)
conferir('transferência entre fases não muda o saldo',
  [Boolean((await dados.salvarMovimento({ tipo: 'Transferência', insumo_id: 'in2', quantidade: 10, fase_origem_id: 'f1', fase_id: 'f2', data: '2026-11-13' })).data),
    saldoDoInsumo((await dados.carregarEstoque()).data.movimentos, 'in2')], [true, 310])

// ---------- Nota validada entra no estoque ----------
entrar(administrativo)
const { data: validada } = await dados.mudarStatusDaNota('n4', 'validar')   // NF 5520: 300 sacos de cimento, Fase 2
conferir('a nota de exemplo foi validada', validada.status, 'Validada')
entrar(almoxarife)
const { data: comNota } = await dados.carregarEstoque()
const entrada = comNota.movimentos.find((m) => m.nota_item_id === 'ni4')
conferir('a validação criou a entrada do item, na fase da nota, com a quantidade recebida',
  [entrada.tipo, entrada.insumo_id, entrada.quantidade, entrada.fase_id, entrada.lancado_por_id], ['Entrada', 'in2', 300, 'f2', 'p4'])
conferir('o saldo do cimento subiu 300', saldoDoInsumo(comNota.movimentos, 'in2'), 610)
entrar(administrativo)
conferir('validar de novo não duplica a entrada', Boolean((await dados.mudarStatusDaNota('n4', 'validar')).erro), true)
entrar(almoxarife)
conferir('continua uma entrada só para o item', (await dados.carregarEstoque()).data.movimentos.filter((m) => m.nota_item_id === 'ni4').length, 1)

// ---------- Multi-obra ----------
entrar(almoxarife, 'o2')
const { data: daObra2 } = await dados.carregarEstoque()
conferir('na obra 2 só aparecem os insumos da obra 2', daObra2.insumos.map((i) => i.nome), ['Bloco estrutural 14'])
conferir('na obra 2 não há movimento da obra 1', daObra2.movimentos.length, 0)
conferir('na obra 2, insumo da obra 1 não sai', (await dados.salvarMovimento({ ...saida, fase_id: 'f3', torre_id: 'ba', pavimento_id: '' })).erro !== null, true)
await dados.conferirNota('n6', { ni6: 9000 })
entrar(gerente, 'o2')
await dados.mudarStatusDaNota('n6', 'validar')
conferir('na obra 2 a nota validada entra no estoque de lá', saldoDoInsumo((await dados.carregarEstoque()).data.movimentos, 'in5'), 9000)
const { data: saidaO2 } = await dados.salvarMovimento({ tipo: 'Saída', insumo_id: 'in5', quantidade: 1000, fase_id: 'f3', torre_id: 'ba', data: '2026-11-13' })
conferir('gerente lança saída na obra 2', saidaO2.obra_id, 'o2')
entrar(gerente, 'o1')
conferir('de volta na obra 1, nada da obra 2 aparece',
  (await dados.carregarEstoque()).data.movimentos.some((m) => m.insumo_id === 'in5'), false)

console.log(`${ok}/${tot} — estoque`)
process.exit(ok === tot ? 0 : 1)
