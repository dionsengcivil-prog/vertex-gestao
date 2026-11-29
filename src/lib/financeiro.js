// Orçamento e Financeiro: regra pura. Os textos de categoria são os do CHECK
// de `orcamentos` no PRD-BACKEND; as contas seguem "Números calculados" de lá.

import { STATUS_ATIVO } from './medicao.js'

export const CATEGORIAS = ['Receita', 'Mão de obra', 'Material', 'Equipamento', 'Outros']

const centavos = (v) => Math.round(v * 100) / 100
const vazio = (v) => v === '' || v === undefined || v === null

// ---------- Linha de orçamento ----------

// Devolve o texto do erro, ou nulo. `quantidade_prevista` é opcional.
export function validarLinhaDoOrcamento(l) {
  if (!l.fase_id) return 'Escolha a fase.'
  if (!CATEGORIAS.includes(l.categoria)) return 'Escolha a categoria.'
  if (l.categoria === 'Material' && !l.insumo_id) return 'Em Material, escolha o insumo.'
  if (l.categoria !== 'Material' && l.insumo_id) return 'Insumo só entra em linha de Material.'
  if (!(Number(l.valor_previsto) > 0)) return 'O valor previsto precisa ser maior que zero.'
  if (!vazio(l.quantidade_prevista) && !(Number(l.quantidade_prevista) >= 0)) return 'A quantidade prevista não pode ser negativa.'
  return null
}

// "1.234,56", "2.800.000" ou "1234.56" → número; texto que não é número → NaN.
export function numeroBR(texto) {
  const t = String(texto ?? '').trim().replace(/^R\$\s*/, '')
  if (!t) return NaN
  if (t.includes(',')) return Number(t.replace(/\./g, '').replace(',', '.'))
  return Number(/^-?\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t)   // só ponto de milhar
}

const COLUNAS = ['fase', 'torre', 'categoria', 'insumo', 'quantidade_prevista', 'valor_previsto']
const semAcento = (s) => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

// Lê a planilha exportada do orçamento (CSV com cabeçalho). Fase, torre e insumo
// vêm pelo nome e são trocados pelo id desta obra.
// shortcut: não entende campo entre aspas com separador dentro; trocar por um leitor de CSV completo se a planilha do UAU vier assim.
export function lerCsvDoOrcamento(texto, { fases, torres, insumos }) {
  // trimStart também tira a marca invisível (BOM) que o Excel põe no começo do CSV.
  const linhasDoArquivo = String(texto || '').trimStart().split(/\r?\n/).filter((l) => l.trim())
  if (linhasDoArquivo.length < 2) return { linhas: [], erros: ['A planilha precisa do cabeçalho e de pelo menos uma linha.'] }
  const sep = linhasDoArquivo[0].includes(';') ? ';' : ','
  const cabecalho = linhasDoArquivo[0].split(sep).map(semAcento)
  const faltando = COLUNAS.filter((c) => !cabecalho.includes(c))
  if (faltando.length) return { linhas: [], erros: [`Faltam as colunas: ${faltando.join(', ')}.`] }

  const porNome = (lista, nome) => lista.find((x) => semAcento(x.nome) === semAcento(nome))
  const linhas = []
  const erros = []
  linhasDoArquivo.slice(1).forEach((bruta, n) => {
    const celulas = bruta.split(sep)
    const v = Object.fromEntries(COLUNAS.map((c) => [c, (celulas[cabecalho.indexOf(c)] || '').trim()]))
    const numeroDaLinha = n + 2
    const fase = porNome(fases, v.fase)
    const torre = v.torre ? porNome(torres.filter((t) => !fase || t.fase_id === fase.id), v.torre) : null
    const insumo = v.insumo ? porNome(insumos, v.insumo) : null
    const categoria = CATEGORIAS.find((c) => semAcento(c) === semAcento(v.categoria))
    let erro = null
    if (!fase) erro = `fase "${v.fase}" não existe nesta obra`
    else if (v.torre && !torre) erro = `torre "${v.torre}" não existe na ${fase.nome}`
    else if (v.insumo && !insumo) erro = `insumo "${v.insumo}" não está cadastrado nesta obra`
    else if (!categoria) erro = `categoria "${v.categoria}" não é uma de: ${CATEGORIAS.join(', ')}`
    const linha = {
      fase_id: fase?.id || null, torre_id: torre?.id || null, categoria: categoria || null, insumo_id: insumo?.id || null,
      quantidade_prevista: v.quantidade_prevista ? numeroBR(v.quantidade_prevista) : null,
      valor_previsto: numeroBR(v.valor_previsto),
    }
    if (!erro && Number.isNaN(linha.quantidade_prevista)) erro = `quantidade "${v.quantidade_prevista}" não é número`
    if (!erro) erro = validarLinhaDoOrcamento(linha)
    if (erro) erros.push(`Linha ${numeroDaLinha}: ${erro.charAt(0).toLowerCase()}${erro.slice(1)}`)
    else linhas.push(linha)
  })
  return { linhas, erros }
}

// ---------- Financeiro ----------

const zerado = () => ({ receita: 0, custo: 0, comprometido: 0, incorrido: 0, incorridoNoPeriodo: 0 })
const somar = (alvo, campo, valor) => { alvo[campo] += valor }
// Arredonda só no fim: arredondar cada parcela de um rateio faz o total errar por centavos.
const fechar = (r) => {
  const v = Object.fromEntries(['receita', 'custo', 'comprometido', 'incorrido', 'incorridoNoPeriodo'].map((c) => [c, centavos(r[c])]))
  return { ...r, ...v, estimado: centavos(r.incorrido + r.comprometido), saldo: centavos(r.custo - r.incorrido - r.comprometido) }
}
const dataDe = (v) => (v ? String(v).slice(0, 10) : null)   // timestamptz ou date → AAAA-MM-DD

// Uma linha por fase, que abre por torre. Comprometido é a foto de hoje;
// incorrido é tudo, e `incorridoNoPeriodo` é o que caiu a partir de `desde`.
// Nota fiscal não tem torre: fica em `semTorre` da fase, com o orçamento da fase inteira.
export function resumoFinanceiro({ fases, torres, orcamentos, contratos, itens, medicoes, notas, desde = null }) {
  const porFase = new Map(fases.map((f) => [f.id, { fase_id: f.id, ...zerado(), torres: new Map(), semTorre: zerado() }]))
  const faseDaTorre = new Map(torres.map((t) => [t.id, t.fase_id]))
  const destino = (faseId, torreId) => {
    const fase = porFase.get(faseId)
    if (!fase) return null
    if (!torreId) return [fase, fase.semTorre]
    if (!fase.torres.has(torreId)) fase.torres.set(torreId, { torre_id: torreId, ...zerado() })
    return [fase, fase.torres.get(torreId)]
  }
  const lancar = (faseId, torreId, campo, valor) => {
    const alvos = destino(faseId, torreId)
    if (!alvos || !valor) return
    for (const a of alvos) somar(a, campo, valor)
  }
  const noPeriodo = (data) => !desde || (data && data >= desde)

  for (const o of orcamentos) lancar(o.fase_id, o.torre_id, o.categoria === 'Receita' ? 'receita' : 'custo', o.valor_previsto)

  // Contrato: o medido é um valor do contrato inteiro; por torre, divide-se na
  // proporção do contratado de cada torre naquele contrato.
  for (const c of contratos) {
    const doContrato = itens.filter((i) => i.contrato_id === c.id)
    const contratado = doContrato.reduce((s, i) => s + i.quantidade_contratada * i.preco_unitario, 0)
    if (!contratado) continue
    const aprovadas = medicoes.filter((m) => m.contrato_id === c.id && m.status === 'Aprovada')
    const medido = aprovadas.reduce((s, m) => s + (m.valor_total || 0), 0)
    const medidoNoPeriodo = aprovadas.filter((m) => noPeriodo(dataDe(m.aprovado_em))).reduce((s, m) => s + (m.valor_total || 0), 0)
    const aMedir = c.status === STATUS_ATIVO ? Math.max(0, contratado - medido) : 0
    for (const i of doContrato) {
      const parte = (i.quantidade_contratada * i.preco_unitario) / contratado
      const faseId = faseDaTorre.get(i.torre_id)
      lancar(faseId, i.torre_id, 'comprometido', aMedir * parte)
      lancar(faseId, i.torre_id, 'incorrido', medido * parte)
      lancar(faseId, i.torre_id, 'incorridoNoPeriodo', medidoNoPeriodo * parte)
    }
  }

  for (const n of notas) {
    if (n.status === 'Validada') {
      lancar(n.fase_id, null, 'incorrido', n.valor_total)
      if (noPeriodo(dataDe(n.validada_em))) lancar(n.fase_id, null, 'incorridoNoPeriodo', n.valor_total)
    } else {
      lancar(n.fase_id, null, 'comprometido', n.valor_total)
    }
  }

  return fases.map((f) => {
    const fase = porFase.get(f.id)
    const ordem = torres.map((t) => t.id)
    return {
      ...fechar(fase),
      torres: [...fase.torres.values()].sort((a, b) => ordem.indexOf(a.torre_id) - ordem.indexOf(b.torre_id)).map(fechar),
      semTorre: fechar(fase.semTorre),
    }
  })
}

// O que o administrativo vê: só comprometido e incorrido de notas, por fase.
export function resumoDeNotas({ fases, notas, desde = null }) {
  return fases.map((f) => {
    const daFase = notas.filter((n) => n.fase_id === f.id)
    const soma = (lista) => centavos(lista.reduce((s, n) => s + n.valor_total, 0))
    const validadas = daFase.filter((n) => n.status === 'Validada')
    return {
      fase_id: f.id,
      comprometido: soma(daFase.filter((n) => n.status !== 'Validada')),
      incorrido: soma(validadas),
      incorridoNoPeriodo: soma(validadas.filter((n) => !desde || dataDe(n.validada_em) >= desde)),
    }
  })
}

// Para a Apropriação do Estoque: só a quantidade prevista de Material por
// insumo e torre, nunca o valor. Linha sem torre (fase inteira) não entra.
export function previstoDeInsumos(orcamentos) {
  const previsto = {}
  for (const o of orcamentos) {
    if (o.categoria !== 'Material' || !o.insumo_id || !o.torre_id || vazio(o.quantidade_prevista)) continue
    const chave = `${o.insumo_id}|${o.torre_id}`
    previsto[chave] = Math.round(((previsto[chave] || 0) + Number(o.quantidade_prevista)) * 1000) / 1000
  }
  return previsto
}

// Primeiro dia do mês de `hoje` (AAAA-MM-DD), para o filtro "Este mês".
export const inicioDoMes = (hoje) => `${hoje.slice(0, 7)}-01`

// Quanto do custo previsto já está tomado (comprometido + incorrido), em %.
export const usoDoCusto = (r) => (r.custo ? (100 * r.estimado) / r.custo : 0)

// Cor da barra do uso: vermelho quando passou do custo previsto, âmbar acima de 90%.
export const LIMITE_DE_ATENCAO_DO_CUSTO = 0.9
export const tomDoUso = (r) => (!r.custo ? '' : r.estimado > r.custo ? 'bad' : r.estimado > LIMITE_DE_ATENCAO_DO_CUSTO * r.custo ? 'warn' : 'ok')

// A fase tem algum número para mostrar (orçamento, contrato ou nota)?
export const temNumeros = (r) => Boolean(r.receita || r.custo || r.comprometido || r.incorrido)

// Receita e custo previstos de um conjunto de linhas do orçamento.
export function previstoDasLinhas(linhas) {
  const soma = (filtro) => centavos(linhas.filter(filtro).reduce((s, l) => s + l.valor_previsto, 0))
  return { receita: soma((l) => l.categoria === 'Receita'), custo: soma((l) => l.categoria !== 'Receita') }
}
