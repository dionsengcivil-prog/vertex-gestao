// Estoque e apropriação: regra pura, sem valor em reais. Os tipos são os do
// CHECK de `movimentos_estoque` no PRD-BACKEND.

export const TIPOS_DE_LANCAMENTO = ['Saída', 'Transferência', 'Estorno']   // Entrada só nasce de nota validada

const arredondar = (n) => Math.round(n * 1000) / 1000   // numeric(14,3)

// Saldo = Entradas − Saídas + Estornos. Transferência só muda a fase, não o saldo.
const SINAL = { 'Entrada': 1, 'Saída': -1, 'Transferência': 0, 'Estorno': 1 }

export function saldoDoInsumo(movimentos, insumoId) {
  return arredondar(movimentos.filter((m) => m.insumo_id === insumoId).reduce((s, m) => s + SINAL[m.tipo] * m.quantidade, 0))
}

// O que já saiu para a torre e ainda não voltou: o teto de um Estorno.
// É por torre porque o estorno devolve material de uma torre: sem isso, o
// consumo daquela torre na apropriação ficaria maior do que o real.
function saidoLiquido(movimentos, insumoId, torreId) {
  const doInsumo = movimentos.filter((m) => m.insumo_id === insumoId && m.torre_id === torreId)
  const soma = (tipo) => doInsumo.filter((m) => m.tipo === tipo).reduce((s, m) => s + m.quantidade, 0)
  return arredondar(soma('Saída') - soma('Estorno'))
}

// Devolve o texto do erro, ou nulo se o movimento pode ser gravado.
export function validarMovimento(mov, movimentos) {
  if (!TIPOS_DE_LANCAMENTO.includes(mov.tipo)) return 'Escolha o tipo: Saída, Transferência ou Estorno.'
  if (!mov.insumo_id) return 'Escolha o insumo.'
  if (!(Number(mov.quantidade) > 0)) return 'A quantidade precisa ser maior que zero.'
  if (!mov.fase_id) return 'Escolha a fase de destino.'
  if (!mov.data) return 'Informe a data.'
  const quantidade = Number(mov.quantidade)
  if (mov.tipo === 'Saída') {
    if (!mov.torre_id) return 'Na saída, escolha a torre de destino.'
    const saldo = saldoDoInsumo(movimentos, mov.insumo_id)
    if (quantidade > saldo) return `A saída passa do saldo em estoque (${saldo}).`
  }
  if (mov.tipo === 'Transferência') {
    if (!mov.fase_origem_id) return 'Na transferência, escolha a fase de origem.'
    if (mov.fase_origem_id === mov.fase_id) return 'A fase de origem e a de destino precisam ser diferentes.'
    const saldo = saldoDoInsumo(movimentos, mov.insumo_id)
    if (quantidade > saldo) return `A transferência passa do saldo em estoque (${saldo}).`
  }
  if (mov.tipo === 'Estorno') {
    if (!(mov.observacao || '').trim()) return 'No estorno, escreva na observação o que está sendo corrigido.'
    if (!mov.torre_id) return 'No estorno, escolha a torre de onde o material voltou.'
    const saido = saidoLiquido(movimentos, mov.insumo_id, mov.torre_id)
    if (quantidade > saido) return `O estorno passa do que já saiu deste insumo (${saido}).`
  }
  return null
}

// Cada item recebido de uma nota validada vira uma Entrada na fase da nota.
export function entradasDaNota(nota, itens) {
  return itens
    .filter((i) => i.quantidade_recebida > 0)
    .map((i) => ({ insumo_id: i.insumo_id, tipo: 'Entrada', quantidade: i.quantidade_recebida, fase_id: nota.fase_id, nota_item_id: i.id }))
}

// Consumo por insumo e por torre: Saídas − Estornos com aquela torre, contra o
// previsto no orçamento (`previstos`: { 'insumo|torre': quantidade }).
// Maior desvio primeiro; o que não tem previsto vem depois, pelo consumo.
export function apropriacao(movimentos, { faseId = null, torreId = null, previstos = {} } = {}) {
  const linhas = new Map()
  for (const m of movimentos) {
    if (!m.torre_id || (m.tipo !== 'Saída' && m.tipo !== 'Estorno')) continue
    if ((faseId && m.fase_id !== faseId) || (torreId && m.torre_id !== torreId)) continue
    const chave = `${m.insumo_id}|${m.torre_id}`
    const linha = linhas.get(chave) || { insumo_id: m.insumo_id, torre_id: m.torre_id, consumido: 0, previsto: previstos[chave] ?? null }
    linha.consumido = arredondar(linha.consumido + (m.tipo === 'Saída' ? m.quantidade : -m.quantidade))
    linhas.set(chave, linha)
  }
  return [...linhas.values()]
    .map((l) => ({ ...l, desvio: l.previsto == null ? null : arredondar(l.consumido - l.previsto) }))
    .sort((a, b) => (a.desvio == null) - (b.desvio == null) || (b.desvio ?? 0) - (a.desvio ?? 0) || b.consumido - a.consumido)
}

// Mais recente primeiro; no mesmo dia, o lançado por último em cima.
export function ordenarMovimentos(movimentos) {
  return movimentos.map((m, i) => ({ m, i })).sort((a, b) => (a.m.data < b.m.data ? 1 : a.m.data > b.m.data ? -1 : b.i - a.i)).map((x) => x.m)
}
