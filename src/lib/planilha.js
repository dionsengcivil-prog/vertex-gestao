// Importação de cronograma por planilha: regra pura, sem biblioteca e sem rede.
// Lê o CSV aqui; o .xlsx é lido em lib/planilhaXlsx.js (SheetJS, carregado só quando
// o usuário escolhe a importação). Tudo roda no navegador: nenhum dado sai daqui.
import { diasEntre } from './datas.js'

export const COLUNAS_DA_PLANILHA = ['ITEM', 'Atividade', 'Início', 'Término', 'Duração (Dias)']

const semAcento = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

// Código do ITEM no padrão 1, 1.1, 1.1.1. Texto, não número: 1.10 não vira 1.1.
// "1.0" (planilha antiga) é o mesmo que "1".
export function normalizarCodigo(valor) {
  const texto = String(valor ?? '').trim().replace(/\.$/, '')
  if (!texto) return { erro: 'Sem código na coluna ITEM.' }
  if (!/^\d+(\.\d+)*$/.test(texto)) return { erro: `O código "${texto}" não segue o padrão 1, 1.1, 1.1.1.` }
  const partes = texto.split('.').map((p) => String(Number(p)))
  while (partes.length > 1 && partes[partes.length - 1] === '0') partes.pop()
  return { codigo: partes.join('.'), segmentos: partes.map(Number) }
}

// Data em DD/MM/AAAA (ou DD/MM/AA, ou AAAA-MM-DD). Devolve 'AAAA-MM-DD' ou null.
// Sem toISOString e sem Date local: a conta é só com números, então o fuso não mexe.
export function lerData(valor) {
  const texto = String(valor ?? '').trim()
  let ano, mes, dia
  let m = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})$/)
  if (m) {
    dia = Number(m[1]); mes = Number(m[2]); ano = Number(m[3])
    if (m[3].length === 2) ano += 2000
  } else if ((m = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/))) {
    ano = Number(m[1]); mes = Number(m[2]); dia = Number(m[3])
  } else {
    return null
  }
  const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate()
  if (mes < 1 || mes > 12 || dia < 1 || dia > diasNoMes) return null
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

const vazia = (v) => String(v ?? '').trim() === ''

// Quebra uma linha de CSV respeitando aspas. O separador é ';' ou ',' (o que aparecer mais).
export function lerCsv(texto) {
  const linhas = String(texto).replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim() !== '')
  if (!linhas.length) return []
  const sep = linhas[0].split(';').length > linhas[0].split(',').length ? ';' : ','
  return linhas.map((linha) => {
    const campos = []
    let atual = ''
    let aspas = false
    for (let i = 0; i < linha.length; i++) {
      const c = linha[i]
      if (aspas) {
        if (c === '"' && linha[i + 1] === '"') { atual += '"'; i++ }
        else if (c === '"') aspas = false
        else atual += c
      } else if (c === '"') aspas = true
      else if (c === sep) { campos.push(atual); atual = '' }
      else atual += c
    }
    campos.push(atual)
    return campos
  })
}

// Dois formatos de planilha. "modelo": tem a coluna ITEM (código 1, 1.1...). "exportacao":
// cronograma exportado do MS Project (sem ITEM, cada linha é uma atividade, o nome está em
// "Pacote de trabalho/tarefas" e as datas em "Data de Início" e "Data de Término").
const SINONIMOS = {
  atividade: ['atividade', 'pacote de trabalho/tarefas'],
  inicio: ['inicio', 'data de inicio'],
  termino: ['termino', 'data de termino'],
  duracao: ['duracao (dias)', 'duracao'],
}

// Acha a linha de cabeçalho e as colunas que importam (nos dois formatos).
export function localizarColunas(tabela) {
  const inicio = tabela.findIndex((linha) => {
    const nomes = linha.map(semAcento)
    return (nomes.includes('item') && nomes.includes('atividade')) || (nomes.includes('pacote de trabalho/tarefas') && nomes.includes('data de inicio'))
  })
  if (inicio < 0) return { erro: 'Não encontrei o cabeçalho da planilha (ITEM e Atividade, ou Pacote de trabalho/tarefas e Data de Início). Use a planilha modelo.' }
  const nomes = tabela[inicio].map(semAcento)
  // Procura o nome exato primeiro: "Duração" da exportação não pode pegar "Duração na linha de base".
  const coluna = (candidatos) => {
    for (const nome of candidatos) {
      const i = nomes.indexOf(nome)
      if (i >= 0) return i
    }
    return -1
  }
  const mapa = {
    item: coluna(['item']),
    atividade: coluna(SINONIMOS.atividade),
    inicio: coluna(SINONIMOS.inicio),
    termino: coluna(SINONIMOS.termino),
    duracao: coluna(SINONIMOS.duracao),
  }
  const exportacao = mapa.item < 0 && mapa.atividade >= 0 && nomes[mapa.atividade] === 'pacote de trabalho/tarefas'
  const faltam = [['Atividade', mapa.atividade], ['Início', mapa.inicio], ['Término', mapa.termino]]
    .filter(([, i]) => i < 0).map(([n]) => n)
  if (mapa.item < 0 && !exportacao) faltam.unshift('ITEM')
  if (faltam.length) return { erro: `Faltam colunas na planilha: ${faltam.join(', ')}. Use a planilha modelo.` }
  return { inicio, mapa, modo: exportacao ? 'exportacao' : 'modelo' }
}

// As linhas da planilha como registros. `linha` é o número da linha na planilha, para o usuário achar o erro.
// Na exportação não há ITEM: cada linha preenchida recebe o código 1, 2, 3... na ordem da planilha.
export function registrosDaTabela(tabela) {
  const cab = localizarColunas(tabela)
  if (cab.erro) return { erro: cab.erro }
  const { mapa } = cab
  const pegar = (linha, i) => (i >= 0 ? String(linha[i] ?? '') : '')
  let registros = tabela.slice(cab.inicio + 1).map((linha, i) => ({
    linha: cab.inicio + 2 + i,
    item: pegar(linha, mapa.item),
    atividade: pegar(linha, mapa.atividade),
    inicio: pegar(linha, mapa.inicio),
    termino: pegar(linha, mapa.termino),
    duracao: pegar(linha, mapa.duracao),
  }))
  if (cab.modo === 'exportacao') {
    registros = registros.filter((r) => [r.atividade, r.inicio, r.termino, r.duracao].some((v) => !vazia(v)))
    registros = registros.map((r, i) => ({ ...r, item: String(i + 1), duracaoEmUteis: true }))
  }
  return { registros, modo: cab.modo }
}

// Número de série do Excel para texto DD/MM/AAAA. Conta em UTC, sem fuso.
export function dataDeSerial(serial) {
  const d = new Date(Date.UTC(1899, 11, 30) + Math.round(serial) * 86400000)
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`
}

// Confere cada linha e monta a árvore pelo código. Devolve os itens na ordem da EAP
// (1, 1.1, 1.2, 2...), com erros e avisos de cada um. Linha totalmente vazia é ignorada.
export function analisarRegistros(registros) {
  const usados = registros.filter((r) => [r.item, r.atividade, r.inicio, r.termino, r.duracao].some((v) => !vazia(v)))
  const itens = usados.map((r) => {
    const erros = []
    const avisos = []
    const cod = normalizarCodigo(r.item)
    if (cod.erro) erros.push(cod.erro)
    const titulo = String(r.atividade ?? '').trim()
    if (!titulo) erros.push('Sem nome da atividade.')

    let inicio = null
    if (vazia(r.inicio)) erros.push('Início em branco.')
    else if (!(inicio = lerData(r.inicio))) erros.push(`Data de início "${r.inicio}" inválida. Use DD/MM/AAAA.`)

    let fim = null
    if (vazia(r.termino)) erros.push('Término em branco.')
    else if (!(fim = lerData(r.termino))) erros.push(`Data de término "${r.termino}" inválida. Use DD/MM/AAAA.`)

    if (inicio && fim && fim < inicio) erros.push('O término é antes do início.')

    const diasDasDatas = inicio && fim && fim >= inicio ? diasEntre(inicio, fim) + 1 : null
    let duracao = diasDasDatas
    if (!vazia(r.duracao)) {
      const informada = Number(String(r.duracao).trim().replace(',', '.'))
      if (!Number.isFinite(informada) || informada < 0) erros.push(`Duração "${r.duracao}" não é um número de dias.`)
      else {
        duracao = informada
        if (diasDasDatas !== null && informada !== diasDasDatas && !r.duracaoEmUteis) {
          avisos.push(`Duração informada (${informada} dias) é diferente das datas (${diasDasDatas} dias). Vale a informada.`)
        }
      }
    }

    return {
      linha: r.linha,
      codigo: cod.codigo ?? null,
      segmentos: cod.segmentos ?? null,
      titulo,
      inicio,
      fim,
      duracao,
      nivel: cod.segmentos ? cod.segmentos.length - 1 : 0,
      paiCodigo: cod.segmentos && cod.segmentos.length > 1 ? cod.segmentos.slice(0, -1).join('.') : null,
      erros,
      avisos,
    }
  })

  // Código repetido: o segundo a aparecer é o erro.
  const vistos = new Set()
  for (const it of itens) {
    if (!it.codigo) continue
    if (vistos.has(it.codigo)) it.erros.push(`Código ${it.codigo} repetido.`)
    vistos.add(it.codigo)
  }

  // Código órfão: 2.1 precisa de um 2 na planilha.
  for (const it of itens) {
    if (it.codigo && it.paiCodigo && !vistos.has(it.paiCodigo)) {
      it.erros.push(`Código órfão: ${it.codigo} está sem o item ${it.paiCodigo} acima dele.`)
    }
  }

  const comCodigo = itens.filter((it) => it.segmentos)
    .sort((a, b) => comparar(a.segmentos, b.segmentos))
  const semCodigo = itens.filter((it) => !it.segmentos)
  const ordenados = [...comCodigo, ...semCodigo]

  const erros = ordenados.reduce((n, it) => n + it.erros.length, 0)
  return { itens: ordenados, erros, temErros: erros > 0 }
}

// Ordem de EAP: compara número a número (1.9 vem antes de 1.10).
function comparar(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] === undefined) return -1
    if (b[i] === undefined) return 1
    if (a[i] !== b[i]) return a[i] - b[i]
  }
  return 0
}

// Atalho para a tela: da tabela (matriz de textos) direto à análise.
export function analisarTabela(tabela) {
  const lidos = registrosDaTabela(tabela)
  if (lidos.erro) return { erro: lidos.erro }
  return analisarRegistros(lidos.registros)
}

// Só o que o banco precisa, com o código de cada item, já sem erros.
export function paraImportar(analise) {
  return analise.itens.map((it) => ({
    codigo: it.codigo, paiCodigo: it.paiCodigo, titulo: it.titulo, inicio: it.inicio, fim: it.fim,
  }))
}

// Linha de exemplo da planilha modelo. Os dados são fictícios.
export const EXEMPLOS_DO_MODELO = [
  { item: '1', atividade: 'Demolição', inicio: '01/12/2026', termino: '10/12/2026', duracao: 10 },
  { item: '2', atividade: 'Hidráulica', inicio: '11/12/2026', termino: '30/12/2026', duracao: 20 },
  { item: '2.1', atividade: 'Prumadas', inicio: '11/12/2026', termino: '18/12/2026', duracao: 8 },
  { item: '2.2', atividade: 'Ramais e pontos', inicio: '19/12/2026', termino: '30/12/2026', duracao: 12 },
]
