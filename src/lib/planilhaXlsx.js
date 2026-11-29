// Leitura e geração de planilha .xlsx com SheetJS (xlsx). É a única biblioteca
// de planilha do app, e roda 100% no navegador. Carregada só quando o usuário
// escolhe importar ou baixar o modelo (a tela importa este arquivo sob demanda).
import * as XLSX from 'xlsx'
import { COLUNAS_DA_PLANILHA, EXEMPLOS_DO_MODELO, dataDeSerial, lerCsv, localizarColunas, registrosDaTabela } from './planilha.js'

// Lê a primeira aba como texto, como a célula aparece (o formatado). Assim a coluna
// ITEM chega como "1.10", não como 1.1. Devolve { registros } ou { erro }.
export function lerPlanilha(nome, bytes) {
  const ehCsv = /\.csv$/i.test(nome)
  if (ehCsv) {
    const conteudo = new TextDecoder('utf-8').decode(bytes)
    return registrosDaTabela(lerCsv(conteudo))
  }
  let livro
  try {
    livro = XLSX.read(new Uint8Array(bytes), { type: 'array' })
  } catch {
    return { erro: 'Não consegui abrir este arquivo. Confira se é um .xlsx ou .csv válido.' }
  }
  const primeira = livro.Sheets[livro.SheetNames[0]]
  if (!primeira) return { erro: 'A planilha está vazia.' }
  const texto = XLSX.utils.sheet_to_json(primeira, { header: 1, raw: false, defval: '', blankrows: false })
  const bruta = XLSX.utils.sheet_to_json(primeira, { header: 1, raw: true, defval: '', blankrows: false })
  // Datas da exportação chegam como número de série: convertidas aqui para DD/MM/AAAA,
  // sem depender do formato que o Excel mostrou na célula (que pode ser mm/dd/aa).
  const cab = localizarColunas(texto)
  if (!cab.erro) {
    for (const campo of ['inicio', 'termino']) {
      const c = cab.mapa[campo]
      for (let r = cab.inicio + 1; r < texto.length; r++) {
        if (typeof bruta[r]?.[c] === 'number') texto[r][c] = dataDeSerial(bruta[r][c])
      }
    }
  }
  return registrosDaTabela(texto)
}

// Número de série do Excel para uma data 'AAAA-MM-DD' (conta em UTC, sem fuso).
const serialDe = (iso) => {
  const [a, m, d] = iso.split('-').map(Number)
  return (Date.UTC(a, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000
}
const serialDoTexto = (ddmmaaaa) => {
  const [d, m, a] = ddmmaaaa.split('/').map(Number)
  return serialDe(`${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
}

// A planilha modelo: mesmas colunas do cronograma. ITEM sai em texto (formato @),
// e as datas em DD/MM/AAAA. 200 linhas já com a coluna ITEM em texto, para quem
// preencher embaixo do exemplo não perder o formato.
export function montarModeloXlsx() {
  const ws = XLSX.utils.aoa_to_sheet([COLUNAS_DA_PLANILHA])
  EXEMPLOS_DO_MODELO.forEach((ex, i) => {
    const r = i + 2
    XLSX.utils.sheet_add_aoa(ws, [[ex.item, ex.atividade]], { origin: `A${r}` })
    ws[`C${r}`] = { t: 'n', v: serialDoTexto(ex.inicio), z: 'dd/mm/yyyy' }
    ws[`D${r}`] = { t: 'n', v: serialDoTexto(ex.termino), z: 'dd/mm/yyyy' }
    ws[`E${r}`] = { t: 'n', v: ex.duracao }
  })
  for (let r = 2; r <= 200; r++) {
    if (!ws[`A${r}`]) ws[`A${r}`] = { t: 's', v: '', z: '@' }
    else ws[`A${r}`].z = '@'
    ws[`A${r}`].t = 's'
  }
  ws['!ref'] = 'A1:E200'
  ws['!cols'] = [{ wch: 10 }, { wch: 44 }, { wch: 13 }, { wch: 13 }, { wch: 16 }]
  const livro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(livro, ws, 'Cronograma')
  return XLSX.write(livro, { type: 'array', bookType: 'xlsx' })
}
