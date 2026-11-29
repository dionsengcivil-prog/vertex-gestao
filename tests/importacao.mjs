// Importação de cronograma por planilha: código ITEM como texto, árvore, datas,
// erros e ida e volta do modelo .xlsx. Roda com `node tests/importacao.mjs`.
import * as XLSX from 'xlsx'
import { analisarRegistros, analisarTabela, dataDeSerial, lerCsv, lerData, normalizarCodigo, paraImportar, registrosDaTabela } from '../src/lib/planilha.js'
import { lerPlanilha, montarModeloXlsx } from '../src/lib/planilhaXlsx.js'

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

const CAB = ['ITEM', 'Atividade', 'Início', 'Término', 'Duração (Dias)']
const linha = (item, atividade, inicio, termino, duracao = '') => [item, atividade, inicio, termino, duracao]
const analisar = (...linhas) => analisarTabela([CAB, ...linhas])

// ---------- Código ----------
conferir('código 1.10 fica 1.10 (texto)', normalizarCodigo('1.10').codigo, '1.10')
conferir('"1.0" vira "1"', normalizarCodigo('1.0').codigo, '1')
conferir('código com espaço é limpo', normalizarCodigo(' 2.1 ').codigo, '2.1')
conferir('código vazio é recusado', normalizarCodigo('').erro !== undefined, true)
conferir('código com letra é recusado', normalizarCodigo('A1').erro !== undefined, true)

// ---------- Datas ----------
conferir('DD/MM/AAAA vira ISO', lerData('01/12/2026'), '2026-12-01')
conferir('DD/MM/AA também entra', lerData('01/12/26'), '2026-12-01')
conferir('data impossível é recusada', lerData('31/02/2026'), null)
conferir('texto não é data', lerData('amanhã'), null)
conferir('AAAA-MM-DD também entra', lerData('2026-12-01'), '2026-12-01')

// ---------- Árvore e ordem ----------
const arvore = analisar(
  linha('2', 'Hidráulica', '11/12/2026', '30/12/2026'),
  linha('1.10', 'Acabamento', '01/01/2027', '10/01/2027'),
  linha('1.9', 'Reboco', '01/12/2026', '10/12/2026'),
  linha('1', 'Demolição', '01/12/2026', '10/12/2026'),
  linha('2.1', 'Prumadas', '11/12/2026', '18/12/2026'),
  linha('1.9.1', 'Chapisco', '02/12/2026', '03/12/2026'),
)
conferir('ordem da EAP: 1.9 antes de 1.10', arvore.itens.map((i) => i.codigo), ['1', '1.9', '1.9.1', '1.10', '2', '2.1'])
conferir('nível do 1.9.1 é 2', arvore.itens.find((i) => i.codigo === '1.9.1').nivel, 2)
conferir('pai do 1.9.1 é o 1.9', arvore.itens.find((i) => i.codigo === '1.9.1').paiCodigo, '1.9')
conferir('sem erro na árvore válida', arvore.erros, 0)
conferir('duração calculada pelas datas (inclusive)', arvore.itens.find((i) => i.codigo === '1').duracao, 10)

// ---------- Erros ----------
const orfao = analisar(linha('2.1', 'Prumadas', '11/12/2026', '18/12/2026'))
conferir('código órfão é erro', orfao.itens[0].erros.some((e) => e.includes('órfão')), true)
conferir('órfão bloqueia a importação', orfao.temErros, true)

const ruins = analisar(
  linha('1', '', '01/12/2026', '10/12/2026'),
  linha('2', 'Fim antes', '10/12/2026', '01/12/2026'),
  linha('3', 'Data ruim', '31/02/2026', '10/03/2026'),
  linha('3', 'Repetido', '01/03/2026', '02/03/2026'),
)
conferir('atividade sem nome é erro', ruins.itens[0].erros.includes('Sem nome da atividade.'), true)
conferir('término antes do início é erro', ruins.itens[1].erros.includes('O término é antes do início.'), true)
conferir('data inválida é erro', ruins.itens[2].erros.some((e) => e.includes('inválida')), true)
conferir('código repetido é erro', ruins.itens[3].erros.some((e) => e.includes('repetido')), true)

const duracaoDiferente = analisar(linha('1', 'Demolição', '01/12/2026', '10/12/2026', '7'))
conferir('duração diferente das datas vira aviso, não erro', [duracaoDiferente.erros, duracaoDiferente.itens[0].avisos.length], [0, 1])
conferir('vale a duração informada', duracaoDiferente.itens[0].duracao, 7)

const linhaVazia = analisar(linha('', '', '', ''), linha('1', 'Só isso', '01/12/2026', '01/12/2026'))
conferir('linha totalmente vazia é ignorada', linhaVazia.itens.length, 1)

// ---------- Importação para o banco ----------
conferir('saída para gravar traz código, pai e datas',
  paraImportar(analisar(linha('1', 'Demolição', '01/12/2026', '10/12/2026'), linha('1.1', 'Forro', '01/12/2026', '03/12/2026')))[1],
  { codigo: '1.1', paiCodigo: '1', titulo: 'Forro', inicio: '2026-12-01', fim: '2026-12-03' })

// ---------- CSV ----------
conferir('CSV com ponto e vírgula', lerCsv('ITEM;Atividade\n1;"Demolição, parte 1"')[1], ['1', 'Demolição, parte 1'])
conferir('CSV com vírgula', lerCsv('ITEM,Atividade\n1.10,Forro')[1], ['1.10', 'Forro'])
conferir('CSV com BOM do Excel não quebra o cabeçalho',
  registrosDaTabela(lerCsv('﻿ITEM;Atividade;Início;Término\n1;A;01/12/2026;02/12/2026')).registros.length, 1)

// ---------- Cabeçalho ----------
conferir('planilha sem as colunas avisa quais faltam',
  analisarTabela([['Nome', 'Data'], ['x', 'y']]).erro.includes('Faltam colunas') || analisarTabela([['Nome', 'Data'], ['x', 'y']]).erro.includes('cabeçalho'), true)
conferir('cabeçalho depois de linhas de título', analisarTabela([['Projeto X'], [''], CAB, linha('1', 'A', '01/12/2026', '02/12/2026')]).erros, 0)

// ---------- Ida e volta do .xlsx ----------
const modelo = montarModeloXlsx()
const lido = lerPlanilha('modelo.xlsx', modelo)
conferir('modelo lê sem erro de arquivo', lido.erro, undefined)
const doModelo = analisarRegistros(lido.registros)
conferir('modelo traz 4 itens na ordem certa', doModelo.itens.map((i) => i.codigo), ['1', '2', '2.1', '2.2'])
conferir('modelo não tem erro', doModelo.erros, 0)
conferir('modelo: datas de DD/MM/AAAA viram as certas', doModelo.itens[2].inicio, '2026-12-11')
conferir('modelo: duração dos exemplos bate com as datas', doModelo.itens.map((i) => i.avisos.length), [0, 0, 0, 0])

const celulaItem = XLSX.read(modelo, { type: 'array' }).Sheets.Cronograma.A3
conferir('coluna ITEM sai como texto no modelo', celulaItem.t, 's')

// Um .xlsx feito à mão com 1.10 digitado como texto: a árvore não quebra.
const livro = XLSX.utils.book_new()
const ws = XLSX.utils.aoa_to_sheet([CAB, ['1', 'Demolição', '01/12/2026', '10/12/2026', 10], ['1.10', 'Forro', '11/12/2026', '12/12/2026', 2]])
XLSX.utils.book_append_sheet(livro, ws, 'Cronograma')
const bytes = XLSX.write(livro, { type: 'array', bookType: 'xlsx' })
const manual = analisarRegistros(lerPlanilha('manual.xlsx', bytes).registros)
conferir('1.10 digitado como texto continua 1.10', manual.itens.map((i) => i.codigo), ['1', '1.10'])

// Exportação do MS Project: sem ITEM, datas como número de série, Duração (dias úteis).
conferir('número de série vira DD/MM/AAAA', [dataDeSerial(45719), dataDeSerial(46265)], ['03/03/2025', '31/08/2026'])
const CAB_EXPORT = ['ID', 'Pacote de trabalho/tarefas', 'Data de Início', 'Data de Término', 'Duração na Linha de Base Ativa', 'Duração']
const serie = (ddmmaaaa) => (Date.UTC(Number(ddmmaaaa.slice(6)), Number(ddmmaaaa.slice(3, 5)) - 1, Number(ddmmaaaa.slice(0, 2))) - Date.UTC(1899, 11, 30)) / 86400000
const expo = XLSX.utils.aoa_to_sheet([['Projeto X'], [], CAB_EXPORT,
  ['49028178', 'Terraplenagem', serie('03/03/2025'), serie('31/08/2026'), 500, 372],
  ['31961115', 'Gabarito T1', serie('01/09/2026'), serie('05/09/2026'), 9, 5],
  ['', '', '', '', '', '']])
const livroExpo = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(livroExpo, expo, 'Activities')
const exportado = lerPlanilha('exportado.xlsx', XLSX.write(livroExpo, { type: 'array', bookType: 'xlsx' }))
conferir('exportação é reconhecida', exportado.modo, 'exportacao')
const aExpo = analisarRegistros(exportado.registros)
conferir('exportação vira lista plana numerada', aExpo.itens.map((i) => [i.codigo, i.titulo, i.nivel]), [['1', 'Terraplenagem', 0], ['2', 'Gabarito T1', 0]])
conferir('datas da exportação estão certas', [aExpo.itens[0].inicio, aExpo.itens[0].fim], ['2025-03-03', '2026-08-31'])
conferir('duração da exportação vem da coluna Duração, não da linha de base', aExpo.itens[0].duracao, 372)
conferir('duração em dias úteis não gera aviso', aExpo.itens.map((i) => i.avisos.length), [0, 0])
conferir('modelo continua reconhecido como modelo', lerPlanilha('modelo.xlsx', modelo).modo, 'modelo')

const arquivoRuim = lerPlanilha('x.xlsx', new Uint8Array([1, 2, 3]))
conferir('arquivo que não é planilha dá mensagem, não quebra', typeof arquivoRuim.erro === 'string', true)

console.log(`${ok}/${tot} — importação de planilha`)
process.exit(ok === tot ? 0 : 1)
