// Regras do Planejamento (Last Planner): EAP, longo prazo, médio prazo (restrições)
// e curto prazo (Kanban + PPC). Regra pura: sem React, sem banco, sem `window`.
// Datas são texto 'AAAA-MM-DD'; tudo em UTC, como em lib/datas.js.
import { diasEntre, segundaDaSemana, somarDias } from './datas.js'

export const STATUS_KANBAN = ['A Fazer', 'Em Andamento', 'Concluído']
export const CAUSAS_NAO_REALIZADO = ['Material', 'Projeto', 'Mão de obra', 'Clima', 'Equipamento', 'Outro']
export const TIPOS_DE_RESTRICAO = ['Material', 'Mão de obra', 'Método', 'Equipamento', 'Projeto', 'Segurança', 'Logística']
export const SEMANAS_VISIVEIS = [3, 4, 5, 6]

const ISO = /^\d{4}-\d{2}-\d{2}$/
const pad = (n) => String(n).padStart(2, '0')

// ---------- Calendário: dias úteis ----------

// Domingo nunca é dia útil. Sábado só se a obra trabalha aos sábados. Feriado da obra não conta.
export function ehDiaUtil(iso, calendario) {
  const diaDaSemana = new Date(`${iso}T00:00:00Z`).getUTCDay()
  if (diaDaSemana === 0) return false
  if (diaDaSemana === 6 && !calendario.sabado) return false
  return !calendario.feriados.includes(iso)
}

// Dias úteis de `inicio` até `fim`, contando os dois.
// Dias úteis de `inicio` até `fim`, contando os dois. Conta por semana inteira e
// corrige o resto e os feriados: sem percorrer dia por dia (a tela calcula isso
// para cada atividade a cada desenho).
export function diasUteis(inicio, fim, calendario) {
  if (fim < inicio) return 0
  const dias = diasEntre(inicio, fim) + 1
  const diaInicial = new Date(`${inicio}T00:00:00Z`).getUTCDay()
  const porSemana = calendario.sabado ? 6 : 5
  let total = Math.floor(dias / 7) * porSemana
  for (let k = 0; k < dias % 7; k++) if (contaDiaDaSemana((diaInicial + k) % 7, calendario)) total++
  for (const feriado of new Set(calendario.feriados)) {
    if (feriado >= inicio && feriado <= fim && contaDiaDaSemana(new Date(`${feriado}T00:00:00Z`).getUTCDay(), calendario)) total--
  }
  return total
}

// Domingo nunca conta; sábado só quando a obra trabalha aos sábados.
function contaDiaDaSemana(diaDaSemana, calendario) {
  return diaDaSemana !== 0 && (diaDaSemana !== 6 || calendario.sabado)
}

// Quanto da atividade deveria estar pronto em `hoje`, em dias úteis (0 a 100).
export function progressoPrevisto(atividade, hoje, calendario) {
  const total = diasUteis(atividade.inicio, atividade.fim, calendario)
  if (total === 0) return hoje >= atividade.fim ? 100 : 0
  if (hoje < atividade.inicio) return 0
  const passados = diasUteis(atividade.inicio, hoje > atividade.fim ? atividade.fim : hoje, calendario)
  return Math.min(100, Math.round((100 * passados) / total))
}

// ---------- EAP: árvore e códigos ----------

const filhas = (atividades, paiId) =>
  atividades.filter((a) => (a.pai_id ?? null) === paiId).sort((x, y) => x.ordem - y.ordem)

// Todas as subatividades (em qualquer nível) de uma atividade.
export function descendentes(atividades, id) {
  const achadas = []
  const pilha = [id]
  while (pilha.length) {
    const atual = pilha.pop()
    for (const f of atividades.filter((a) => a.pai_id === atual)) {
      achadas.push(f.id)
      pilha.push(f.id)
    }
  }
  return achadas
}

// A EAP na ordem de leitura, com o código (1, 1.1, 1.2.1...). O código conta todos
// os irmãos, arquivados inclusive, para não mudar quando alguém arquiva um item.
// Arquivar um nó esconde também tudo abaixo dele (a não ser que `incluirArquivadas`).
// A EAP na ordem de leitura, com o código (1, 1.1, 1.2.1...). O código conta todos
// os irmãos, arquivados inclusive, para não mudar quando alguém arquiva um item.
// Arquivar um nó esconde também tudo abaixo dele (a não ser que `incluirArquivadas`).
export function arvoreDaEap(atividades, { incluirArquivadas = false } = {}) {
  // Filhos de cada pai, uma vez só (antes cada nó varria a lista inteira).
  const filhasDe = new Map()
  const comFilhas = new Set()
  for (const a of atividades) {
    const pai = a.pai_id ?? null
    if (!filhasDe.has(pai)) filhasDe.set(pai, [])
    filhasDe.get(pai).push(a)
    if (pai !== null) comFilhas.add(pai)
  }
  for (const lista of filhasDe.values()) lista.sort((x, y) => x.ordem - y.ordem)

  const linhas = []
  const percorrer = (paiId, prefixo, nivel, dentroDeArquivada) => {
    ;(filhasDe.get(paiId) || []).forEach((a, i) => {
      const codigo = prefixo ? `${prefixo}.${i + 1}` : `${i + 1}`
      const arquivada = dentroDeArquivada || a.arquivada
      if (!arquivada || incluirArquivadas) {
        linhas.push({ ...a, codigo, nivel, temFilhas: comFilhas.has(a.id), arquivada })
      }
      percorrer(a.id, codigo, nivel + 1, arquivada)
    })
  }
  percorrer(null, '', 0, false)
  return linhas
}

export function proximaOrdem(atividades, paiId) {
  const irmas = filhas(atividades, paiId)
  return irmas.length ? irmas[irmas.length - 1].ordem + 1 : 1
}

// Folhas são as atividades sem subatividade ativa. Só elas vão para o Kanban e para o PPC.
// Folhas são as atividades sem subatividade ativa. Só elas vão para o Kanban e para o PPC.
export function folhas(atividades) {
  const comFilhaAtiva = new Set(atividades.filter((a) => !a.arquivada && a.pai_id).map((a) => a.pai_id))
  return atividades.filter((a) => !a.arquivada && !comFilhaAtiva.has(a.id))
}

// ---------- Médio prazo e curto prazo: semanas e PPC ----------

// Uma atividade entra na semana se o período dela cruza a semana. Uma atividade
// atrasada (já devia ter terminado e não terminou) entra só na semana de hoje, como
// acumulada: é o que sobrou do planejamento e precisa aparecer.
export function atividadesDaSemana(atividades, semanaInicio, hoje) {
  const semanaFim = somarDias(semanaInicio, 6)
  const ehSemanaDeHoje = segundaDaSemana(hoje) === semanaInicio
  return atividades.filter((a) => {
    if (a.inicio <= semanaFim && a.fim >= semanaInicio) return true
    return ehSemanaDeHoje && a.fim < semanaInicio && a.kanban !== 'Concluído'
  })
}

// PPC = concluídas ÷ total planejado da semana, em %. Semana sem atividade não tem PPC.
export function ppcDaSemana(atividades, semanaInicio, hoje) {
  const naSemana = atividadesDaSemana(folhas(atividades), semanaInicio, hoje)
  const feitas = naSemana.filter((a) => a.kanban === 'Concluído').length
  return {
    total: naSemana.length,
    feitas,
    ppc: naSemana.length ? Math.round((100 * feitas) / naSemana.length) : null,
  }
}

// As semanas de `quantas` a partir da semana de hoje (a primeira é a atual).
export function semanasAPartirDeHoje(hoje, quantas) {
  const primeira = segundaDaSemana(hoje)
  return Array.from({ length: quantas }, (_, i) => somarDias(primeira, 7 * i))
}

export function restricoesDaSemana(restricoes, semanaInicio) {
  return restricoes.filter((r) => r.semana_inicio === semanaInicio)
}

// ---------- Longo prazo: janela da linha do tempo ----------

const primeiroDoMes = (iso) => `${iso.slice(0, 7)}-01`
function ultimoDoMes(iso) {
  const [ano, mes] = iso.slice(0, 7).split('-').map(Number)
  const proximo = mes === 12 ? `${ano + 1}-01-01` : `${ano}-${pad(mes + 1)}-01`
  return somarDias(proximo, -1)
}

// De onde a linha do tempo começa e termina, arredondando para a semana ou o mês.
export function janelaDoCronograma(atividades, escala) {
  const datas = atividades.filter((a) => !a.arquivada && a.inicio && a.fim)
  if (!datas.length) return null
  const inicio = datas.map((a) => a.inicio).sort()[0]
  const fim = datas.map((a) => a.fim).sort().at(-1)
  const de = escala === 'semana' ? segundaDaSemana(inicio) : primeiroDoMes(inicio)
  const ate = escala === 'semana' ? somarDias(segundaDaSemana(fim), 6) : ultimoDoMes(fim)
  return { inicio: de, fim: ate, dias: diasEntre(de, ate) + 1 }
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

// As colunas da linha do tempo: cada semana ou cada mês da janela.
export function colunasDaJanela(janela, escala) {
  const colunas = []
  let cursor = janela.inicio
  while (cursor <= janela.fim) {
    const [ano, mes] = cursor.slice(0, 7).split('-').map(Number)
    const proximo = escala === 'semana' ? somarDias(cursor, 7) : mes === 12 ? `${ano + 1}-01-01` : `${ano}-${pad(mes + 1)}-01`
    const rotulo = escala === 'semana' ? cursor.slice(8) + '/' + cursor.slice(5, 7) : `${MESES[mes - 1]}/${String(ano).slice(2)}`
    // `dias` deixa a coluna do mês com o tamanho certo (fevereiro não é igual a março).
    colunas.push({ inicio: cursor, rotulo, dias: diasEntre(cursor, proximo) })
    cursor = proximo
  }
  return colunas
}

// Onde a barra começa e quanto ela ocupa, em % da janela.
export function posicaoNaJanela(atividade, janela) {
  return {
    esquerda: (diasEntre(janela.inicio, atividade.inicio) / janela.dias) * 100,
    largura: ((diasEntre(atividade.inicio, atividade.fim) + 1) / janela.dias) * 100,
  }
}

// ---------- Validação ----------

// Devolve o texto do primeiro problema, ou nulo se a atividade está certa.
export function validarAtividadeDoPlano(valores, atividades) {
  if (!valores.titulo || !valores.titulo.trim()) return 'Escreva o nome da atividade.'
  if (!valores.inicio || !valores.fim) return 'Informe a data de início e a de fim.'
  if (valores.fim < valores.inicio) return 'A data de fim é antes da de início.'
  if (valores.pai_id && !atividades.some((a) => a.id === valores.pai_id)) return 'A atividade de cima não existe mais.'
  if (valores.id && valores.pai_id) {
    if (valores.pai_id === valores.id || descendentes(atividades, valores.id).includes(valores.pai_id)) {
      return 'Uma atividade não pode ficar dentro dela mesma ou de uma subatividade dela.'
    }
  }
  return null
}

export function validarProgressoDoPlano(valor) {
  const n = Number(valor)
  if (valor === '' || valor === null || valor === undefined || !Number.isFinite(n)) return 'Informe o progresso em número, de 0 a 100.'
  if (n < 0 || n > 100) return 'O progresso vai de 0 a 100.'
  return null
}

export function validarRestricaoDoPlano(valores, atividades) {
  if (!valores.descricao || !valores.descricao.trim()) return 'Descreva o que está travando.'
  if (!TIPOS_DE_RESTRICAO.includes(valores.tipo)) return 'Escolha o tipo da restrição.'
  if (!atividades.some((a) => a.id === valores.atividade_id)) return 'Escolha a atividade que está travada.'
  if (!valores.semana_inicio) return 'Escolha a semana em que ela trava.'
  if (!valores.responsavel_id) return 'Escolha quem vai destravar.'
  if (!valores.prazo || !ISO.test(valores.prazo)) return 'Informe o prazo para resolver.'
  return null
}

export function validarSubtarefaDoPlano(valores) {
  return valores.titulo && valores.titulo.trim() ? null : 'Escreva o que precisa ser feito.'
}

export function validarCausaDoPlano(causa) {
  return CAUSAS_NAO_REALIZADO.includes(causa) ? null : 'Escolha a causa raiz.'
}

export function validarCalendarioDoPlano(calendario) {
  if (calendario.feriados.some((d) => !ISO.test(d))) return 'Um dos feriados tem data inválida.'
  if (new Set(calendario.feriados).size !== calendario.feriados.length) return 'Há um feriado repetido.'
  return null
}
