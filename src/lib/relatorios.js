// Regras do módulo Relatórios (o BI da obra). Regra pura: sem React, sem banco, sem `window`.
// Cada função lê os dados de UM módulo e devolve a série pronta para o gráfico. Quando o módulo
// não tem dado nesta obra, devolve `null`: a tela mostra "Painel bloqueado" em vez de um gráfico
// vazio ou de um NaN. Os filtros (empresa e período) valem para tudo o que tem empresa e data.
import { dataBR, diasEntre, segundaDaSemana, somarDias } from './datas.js'
import { diasUteis, folhas, progressoPrevisto } from './planejamento.js'
import { ppc } from './ciclo.js'
import { progressoDaVistoria, rankingDeDesperdicios } from './qualidade.js'
import { ETAPAS_DO_CONTRATO, STATUS_ATIVO, resumoDoContrato, valorDaMedicao, valorTotalDoContrato } from './medicao.js'
import { ETAPAS_DO_SUPRIMENTO, ehInsumo, etapaDoSuprimento, leadTime, limiteParaPedir, situacaoDoSuprimento } from './suprimentos.js'

// ---------- Filtros ----------

export const PERIODOS = [
  { id: 'tudo', nome: 'Tudo' },
  { id: 'mes', nome: 'Este mês' },
  { id: '4semanas', nome: 'Últimas 4 semanas' },
]

export const SEM_FILTRO = { empresa: '', periodo: 'tudo' }

// Do primeiro dia do período até hoje. "Tudo" não limita nada.
export function intervaloDoPeriodo(periodo, hoje) {
  if (periodo === 'mes') return { de: `${hoje.slice(0, 7)}-01`, ate: hoje }
  if (periodo === '4semanas') return { de: somarDias(hoje, -27), ate: hoje }
  return { de: null, ate: null }
}

export function dentroDoIntervalo(data, { de, ate }) {
  if (!de && !ate) return true
  if (!data) return false
  return (!de || data >= de) && (!ate || data <= ate)
}

// Uma semana (pela segunda-feira) entra se algum dia dela cai no período.
function semanaNoIntervalo(semanaInicio, { de, ate }) {
  if (!de && !ate) return true
  return (!ate || semanaInicio <= ate) && (!de || somarDias(semanaInicio, 6) >= de)
}

// As empresas que aparecem em algum dado, para o filtro: o cadastro, só com quem tem movimento.
export function empresasComDados(empresas, ...idsPorFonte) {
  const presentes = new Set(idsPorFonte.flat().filter(Boolean))
  return empresas.filter((e) => presentes.has(e.id)).sort((a, b) => a.nome.localeCompare(b.nome))
}

// Descreve os filtros ligados, para o cabeçalho da impressão.
export function descreverFiltros({ empresa, periodo }, nomeDaEmpresa) {
  const partes = []
  if (empresa) partes.push(`Empresa: ${nomeDaEmpresa(empresa)}`)
  if (periodo && periodo !== 'tudo') partes.push(`Período: ${PERIODOS.find((p) => p.id === periodo)?.nome ?? periodo}`)
  return partes
}

// O texto do painel bloqueado: diz de qual módulo faltam dados.
export const BLOQUEIO = {
  planejamento: 'Lance as atividades no módulo Planejamento desta obra para liberar este painel.',
  programacao: 'Programe atividades da semana no módulo Programação desta obra para liberar este painel.',
  diario: 'Lance o diário de obra no módulo Diário desta obra para liberar este painel.',
  qualidade: 'Registre pendências, vistorias FVS ou observações do Gemba no módulo Qualidade desta obra para liberar este painel.',
  medicao: 'Cadastre contratos e medições no módulo Medição desta obra para liberar este painel.',
}

// ---------- Painel Executivo ----------

// Diferença (em pontos) a partir da qual o atraso deixa de ser só "atenção".
export const LIMITE_DE_ATENCAO = 5

// Peso de cada atividade na média: a duração em dias úteis (mínimo 1).
const pesoDaAtividade = (atividade, calendario) => Math.max(1, diasUteis(atividade.inicio, atividade.fim, calendario))

function mediaPonderada(itens, calendario, valorDe) {
  const soma = itens.reduce((s, a) => s + pesoDaAtividade(a, calendario), 0)
  if (!soma) return 0
  return itens.reduce((s, a) => s + pesoDaAtividade(a, calendario) * valorDe(a), 0) / soma
}

// % real (progresso lançado) × % planejado (pelas datas, em dias úteis) de hoje, na obra inteira.
// Só as atividades-folha contam, para não somar a mesma coisa duas vezes (pai e filhas).
export function evolucaoDaObra(atividades, calendario, hoje) {
  const itens = folhas(atividades)
  if (!itens.length) return null
  const real = Math.round(mediaPonderada(itens, calendario, (a) => Number(a.progresso) || 0))
  const planejado = Math.round(mediaPonderada(itens, calendario, (a) => progressoPrevisto(a, hoje, calendario)))
  const diferenca = real - planejado
  const situacao = diferenca >= 0 ? 'ok' : diferenca >= -LIMITE_DE_ATENCAO ? 'atencao' : 'atraso'
  return { real, planejado, diferenca, situacao }
}

// Dias de hoje até a data-meta de entrega. Negativo = a meta já passou.
export function prazoDaObra(obra, hoje) {
  if (!obra || !obra.data_meta_entrega) return null
  const dias = diasEntre(hoje, obra.data_meta_entrega)
  return { dias, meta: obra.data_meta_entrega, situacao: dias < 0 ? 'vencido' : 'ok' }
}

// Valor das medições aprovadas (o que já foi medido e vai sair do caixa), no recorte dos filtros.
// Devolve nulo se a obra não tem nenhuma medição (painel bloqueado).
export function custoMedido({ contratos, itens, medicoes, avancos }, { empresa, periodo }, hoje) {
  if (!medicoes.length) return null
  const intervalo = intervaloDoPeriodo(periodo, hoje)
  const daEmpresa = (m) => !empresa || contratos.find((c) => c.id === m.contrato_id)?.empreiteiro_id === empresa
  const aprovadas = medicoes
    .filter((m) => m.status === 'Aprovada' && daEmpresa(m) && dentroDoIntervalo(m.aprovado_em && m.aprovado_em.slice(0, 10), intervalo))
  const total = aprovadas.reduce((s, m) => s + valorDaMedicao(m, avancos, contratos, itens), 0)
  return { total: Math.round(total * 100) / 100, quantidade: aprovadas.length }
}

// Curva S: o planejado acumulado semana a semana (pelas datas das atividades) e o ponto de hoje.
// O app guarda só o progresso de HOJE, não o de cada semana: por isso o real é um ponto, não uma
// linha inventada. A distância entre o ponto e a curva é o atraso (ou a folga).
export function curvaS(atividades, calendario, hoje) {
  const itens = folhas(atividades)
  if (!itens.length) return null
  const primeiro = itens.reduce((m, a) => (a.inicio < m ? a.inicio : m), itens[0].inicio)
  const ultimo = itens.reduce((m, a) => (a.fim > m ? a.fim : m), itens[0].fim)
  const inicio = segundaDaSemana(primeiro)
  const pontos = [{ semana: inicio, dia: inicio, planejado: 0 }]
  const LIMITE_DE_SEMANAS = 150
  for (let semana = inicio, n = 0; semana <= ultimo && n < LIMITE_DE_SEMANAS; semana = somarDias(semana, 7), n++) {
    const dia = somarDias(semana, 6)
    pontos.push({ semana, dia, planejado: Math.round(mediaPonderada(itens, calendario, (a) => progressoPrevisto(a, dia, calendario))) })
  }
  const fim = pontos[pontos.length - 1].dia
  const evolucao = evolucaoDaObra(atividades, calendario, hoje)
  return {
    pontos,
    inicio,
    fim,
    totalDeDias: Math.max(1, diasEntre(inicio, fim)),
    hoje: hoje < inicio ? inicio : hoje > fim ? fim : hoje,
    hojeDentro: hoje >= inicio && hoje <= fim,
    real: evolucao.real,
    planejadoHoje: evolucao.planejado,
  }
}

// As atividades da Programação que passam nos filtros: da empresa e das semanas do período.
function recorteDaProgramacao(atividadesDaSemana, { empresa, periodo }, hoje) {
  const intervalo = intervaloDoPeriodo(periodo, hoje)
  return atividadesDaSemana
    .filter((a) => !empresa || a.empreiteiro_id === empresa)
    .filter((a) => semanaNoIntervalo(a.semana_inicio, intervalo))
}

// PPC geral da Programação, no recorte dos filtros: a definição é a mesma da tela Programação
// (concluídas ÷ total), e a semana que ainda corre entra como "a concluir", não como falha.
// Nulo se a obra nunca programou nada (painel bloqueado).
export function ppcGeral(atividadesDaSemana, filtros, hoje) {
  if (!atividadesDaSemana.length) return null
  const recorte = recorteDaProgramacao(atividadesDaSemana, filtros, hoje)
  const concluidas = recorte.filter((a) => a.status === 'Concluída').length
  const naoConcluidas = recorte.filter((a) => a.status === 'Não concluída').length
  return {
    total: recorte.length,
    concluidas,
    naoConcluidas,
    aConcluir: recorte.length - concluidas - naoConcluidas,
    ppc: ppc(recorte),
  }
}

// ---------- Painel Ritmo & Produção ----------

const contarStatus = (atividades) => {
  const concluidas = atividades.filter((a) => a.status === 'Concluída').length
  const naoConcluidas = atividades.filter((a) => a.status === 'Não concluída').length
  return { total: atividades.length, concluidas, naoConcluidas, aConcluir: atividades.length - concluidas - naoConcluidas, ppc: ppc(atividades) }
}

// PPC semana a semana (da mais antiga para a mais nova), no recorte dos filtros.
// Nulo se a obra nunca programou nada; lista vazia se o filtro não deixou nenhuma semana.
export function ppcSemanal(atividadesDaSemana, filtros, hoje) {
  if (!atividadesDaSemana.length) return null
  const recorte = recorteDaProgramacao(atividadesDaSemana, filtros, hoje)
  return [...new Set(recorte.map((a) => a.semana_inicio))].sort()
    .map((semana) => ({ semana, ...contarStatus(recorte.filter((a) => a.semana_inicio === semana)) }))
}

export const SEM_CAUSA = 'Sem causa informada'

// Pareto: as causas das atividades "não concluídas", da maior para a menor, com o acumulado em %.
// Empate: ordem alfabética. Nulo se a obra nunca programou nada; total 0 se nada deixou de ser feito.
export function paretoDeCausas(atividadesDaSemana, filtros, hoje) {
  if (!atividadesDaSemana.length) return null
  const naoFeitas = recorteDaProgramacao(atividadesDaSemana, filtros, hoje).filter((a) => a.status === 'Não concluída')
  const contagem = new Map()
  for (const a of naoFeitas) contagem.set(a.causa || SEM_CAUSA, (contagem.get(a.causa || SEM_CAUSA) || 0) + 1)
  const ordenadas = [...contagem].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
  const total = naoFeitas.length
  let soma = 0
  return {
    total,
    itens: ordenadas.map(([causa, quantidade]) => {
      soma += quantidade
      return { causa, quantidade, percentual: Math.round((100 * quantidade) / total), acumulado: Math.round((100 * soma) / total) }
    }),
  }
}

// O clima do dia: chuva se choveu em qualquer turno; senão nublado se nublou; senão sol.
export function climaDoDia(manha, tarde) {
  const turnos = [manha, tarde].filter(Boolean)
  if (turnos.some((c) => c.startsWith('Chuva'))) return 'chuva'
  if (turnos.some((c) => c === 'Nublado')) return 'nublado'
  return 'sol'
}

const mediaArredondada = (valores) => (valores.length ? Math.round(valores.reduce((s, v) => s + v, 0) / valores.length) : null)

// Efetivo (gente na obra) e clima, dia a dia, do diário de obra. Com empresa filtrada, é o efetivo
// só dela. Traz a média em dia de chuva e fora dele: é a paralisação, em números.
// Nulo se a obra não tem diário.
export function efetivoEClima(diarios, efetivos, { empresa, periodo }, hoje) {
  if (!diarios.length) return null
  const intervalo = intervaloDoPeriodo(periodo, hoje)
  const dias = diarios
    .filter((d) => dentroDoIntervalo(d.data, intervalo))
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((d) => ({
      data: d.data,
      manha: d.clima_manha,
      tarde: d.clima_tarde,
      clima: climaDoDia(d.clima_manha, d.clima_tarde),
      efetivo: efetivos.filter((e) => e.diario_id === d.id && (!empresa || e.empreiteiro_id === empresa)).reduce((soma, e) => soma + e.quantidade, 0),
    }))
  // As médias contam só os dias em que houve gente: com uma empresa filtrada, o dia em que ela não esteve na obra
  // não pode puxar a média para zero. Os dias de chuva contam todos (é o clima da obra, não da empresa).
  const comGente = dias.filter((d) => d.efetivo > 0)
  return {
    dias,
    mediaDoEfetivo: mediaArredondada(comGente.map((d) => d.efetivo)),
    diasDeChuva: dias.filter((d) => d.clima === 'chuva').length,
    mediaNaChuva: mediaArredondada(comGente.filter((d) => d.clima === 'chuva').map((d) => d.efetivo)),
    mediaSemChuva: mediaArredondada(comGente.filter((d) => d.clima !== 'chuva').map((d) => d.efetivo)),
  }
}

// ---------- Painel Contratos e Medições ----------
// Posição de hoje: o período não se aplica aqui (um contrato não nasce nem acaba "neste mês" para
// quem olha o saldo). A empresa filtra: só os contratos dela.

const arredondar = (v) => Math.round(v * 100) / 100
const contratosDaEmpresa = (contratos, { empresa }) => contratos.filter((c) => !empresa || c.empreiteiro_id === empresa)

// Quantos contratos e quanto dinheiro em cada etapa do fluxo. Contrato ainda sem valor (em
// elaboração ou enviado) conta na quantidade e entra em `semValor`. Nulo se a obra não tem contrato.
export function fluxoDosContratos(contratos, itens, filtros) {
  if (!contratos.length) return null
  const doRecorte = contratosDaEmpresa(contratos, filtros)
  return ETAPAS_DO_CONTRATO.map((etapa) => {
    const lista = doRecorte.filter((c) => c.status === etapa)
    return {
      etapa,
      quantidade: lista.length,
      valor: arredondar(lista.reduce((soma, c) => soma + valorTotalDoContrato(c, itens), 0)),
      semValor: lista.filter((c) => !c.tipo).length,
    }
  })
}

// Os contratos que já valem dinheiro (ativos e concluídos), cada um com o resumo da tela Medição.
function contratosComResumo({ contratos, itens, medicoes, avancos }, filtros) {
  return contratosDaEmpresa(contratos, filtros)
    .filter((c) => c.status === STATUS_ATIVO || c.status === 'Concluído')
    .map((contrato) => ({ contrato, resumo: resumoDoContrato(contrato, itens, medicoes, avancos, contratos) }))
}

// Uma linha por empreiteiro: valor contratado, quanto já foi medido (aprovado) e o saldo a medir.
// O maior contrato primeiro. Nulo se a obra não tem contrato; lista vazia se nenhum vale dinheiro ainda.
export function matrizDeEmpreiteiros(dados, filtros) {
  if (!dados.contratos.length) return null
  const porEmpresa = new Map()
  for (const { contrato, resumo } of contratosComResumo(dados, filtros)) {
    const atual = porEmpresa.get(contrato.empreiteiro_id) || { empreiteiro_id: contrato.empreiteiro_id, contratos: 0, valorTotal: 0, medido: 0 }
    atual.contratos += 1
    atual.valorTotal += resumo.contratado
    atual.medido += resumo.medido
    porEmpresa.set(contrato.empreiteiro_id, atual)
  }
  return [...porEmpresa.values()]
    .map((l) => ({
      ...l,
      valorTotal: arredondar(l.valorTotal),
      medido: arredondar(l.medido),
      saldo: arredondar(l.valorTotal - l.medido),
      percentual: l.valorTotal ? Math.min(100, Math.round((100 * l.medido) / l.valorTotal)) : 0,
    }))
    .sort((a, b) => b.valorTotal - a.valorTotal)
}

// O que ainda vai sair do caixa, contrato a contrato (só os ativos, com saldo), do maior para o menor.
export function saldoPorContrato(dados, filtros) {
  if (!dados.contratos.length) return null
  return contratosComResumo(dados, filtros)
    .filter(({ contrato, resumo }) => contrato.status === STATUS_ATIVO && resumo.saldo > 0)
    .map(({ contrato, resumo }) => ({
      contrato_id: contrato.id,
      numero: contrato.numero,
      descricao: contrato.descricao,
      empreiteiro_id: contrato.empreiteiro_id,
      contratado: resumo.contratado,
      medido: resumo.medido,
      saldo: resumo.saldo,
      percentual: Math.min(100, resumo.percentual),
    }))
    .sort((a, b) => b.saldo - a.saldo)
}

// ---------- Painel Materiais ----------
// Suprimentos não têm empresa (têm fornecedor): o filtro de empresa não se aplica. O período vale
// só para o que tem data de acontecimento (a chegada e a movimentação do estoque). A contagem por
// etapa e os atrasados são a posição de hoje.

// Quantos suprimentos em cada etapa, e quantos deles estão atrasados. Nulo se não há nenhum.
export function pedidosPorEtapa(suprimentos, hoje) {
  if (!suprimentos.length) return null
  return ETAPAS_DO_SUPRIMENTO.map((etapa) => {
    const lista = suprimentos.filter((s) => etapaDoSuprimento(s) === etapa)
    return { etapa, quantidade: lista.length, atrasados: lista.filter((s) => situacaoDoSuprimento(s, hoje) === 'Atrasado').length }
  })
}

// Os atrasados, do que está mais atrasado para o menos. Em "a pedir", o atraso é o tempo que passou do
// último dia para pedir. Em "pedido feito", é o tempo que passou da promessa do fornecedor, ou
// quanto a promessa cai depois do dia em que o material faz falta na obra.
export function suprimentosAtrasados(suprimentos, insumos, hoje) {
  if (!suprimentos.length) return null
  const nomeDoInsumo = new Map(insumos.map((i) => [i.id, i.nome]))
  return suprimentos
    .filter((s) => situacaoDoSuprimento(s, hoje) === 'Atrasado')
    .map((s) => {
      const etapa = etapaDoSuprimento(s)
      const limite = limiteParaPedir(s)
      let dias
      let motivo
      if (etapa === 'A pedir') {
        dias = diasEntre(limite, hoje)
        motivo = `devia ter sido pedido até ${dataBR(limite)}`
      } else if (hoje > s.data_prometida) {
        dias = diasEntre(s.data_prometida, hoje)
        motivo = `o fornecedor prometeu para ${dataBR(s.data_prometida)}`
      } else {
        dias = diasEntre(s.data_necessidade, s.data_prometida)
        motivo = `promessa de ${dataBR(s.data_prometida)}, depois do dia que faz falta (${dataBR(s.data_necessidade)})`
      }
      return {
        id: s.id, etapa, dias, motivo, fase_id: s.fase_id, torre_id: s.torre_id,
        material: ehInsumo(s) ? nomeDoInsumo.get(s.insumo_id) || '—' : s.descricao || '—',
      }
    })
    .sort((a, b) => b.dias - a.dias)
}

// Prazo de entrega real: dias do pedido até a chegada. A média vale para as entregas do período; a
// tendência são as últimas 4 semanas (a da semana de hoje por último), sempre, com a média de cada uma.
// Nulo se a obra não tem nenhum suprimento.
export function prazoDeEntrega(suprimentos, { periodo }, hoje) {
  if (!suprimentos.length) return null
  const intervalo = intervaloDoPeriodo(periodo, hoje)
  const entregues = suprimentos.filter((s) => leadTime(s) !== null)
  const noPeriodo = entregues.filter((s) => dentroDoIntervalo(s.data_chegada, intervalo))
  const segunda = segundaDaSemana(hoje)
  return {
    media: mediaArredondada(noPeriodo.map(leadTime)),
    entregas: noPeriodo.length,
    tendencia: [3, 2, 1, 0].map((n) => {
      const semana = somarDias(segunda, -7 * n)
      const daSemana = entregues.filter((s) => s.data_chegada >= semana && s.data_chegada <= somarDias(semana, 6))
      return { semana, entregas: daSemana.length, dias: mediaArredondada(daSemana.map(leadTime)) }
    }),
  }
}

// Lançamentos do estoque por semana: quantas entradas, quantas saídas, e o resto (estorno e transferência).
// Conta lançamentos, e não quantidade, porque cada insumo tem a sua unidade (saco, kg, m³).
// Nulo se a obra não tem estoque lançado: aí a tela não mostra nada.
export function movimentoDoEstoque(movimentos, { periodo }, hoje) {
  if (!movimentos.length) return null
  const intervalo = intervaloDoPeriodo(periodo, hoje)
  const recorte = movimentos.filter((m) => dentroDoIntervalo(m.data, intervalo))
  return [...new Set(recorte.map((m) => segundaDaSemana(m.data)))].sort().map((semana) => {
    const daSemana = recorte.filter((m) => segundaDaSemana(m.data) === semana)
    const entradas = daSemana.filter((m) => m.tipo === 'Entrada').length
    const saidas = daSemana.filter((m) => m.tipo === 'Saída').length
    return { semana, entradas, saidas, outros: daSemana.length - entradas - saidas }
  })
}

// ---------- Painel Qualidade e entrega ----------
// A empresa filtra as pendências (cada uma tem a empresa que corrige). O FVS e o Gemba não têm empresa
// (o responsável é uma pessoa): o filtro não se aplica a eles. O período vale para o que tem data:
// a vistoria (FVS) e a vistoria da pendência; o Gemba não guarda data, então não entra.

// Quanto cada ficha FVS está em conformidade: OK ÷ (OK + NC) de todas as vistorias dela, no período.
// A pior primeiro (é onde se cobra), a que ainda não tem item verificado por último.
// Nulo se a obra nunca fez uma vistoria FVS.
export function conformidadePorModelo(vistorias, { periodo }, hoje) {
  if (!vistorias.length) return null
  const intervalo = intervaloDoPeriodo(periodo, hoje)
  const porModelo = new Map()
  for (const v of vistorias.filter((x) => dentroDoIntervalo(x.criada_em, intervalo))) {
    const { ok, nc } = progressoDaVistoria(v)
    const atual = porModelo.get(v.modelo_id) || { modelo_id: v.modelo_id, codigo: v.modelo_codigo, nome: v.modelo_nome, ok: 0, nc: 0, vistorias: 0 }
    atual.ok += ok
    atual.nc += nc
    atual.vistorias += 1
    porModelo.set(v.modelo_id, atual)
  }
  return [...porModelo.values()]
    .map((m) => ({ ...m, conformidade: m.ok + m.nc ? Math.round((100 * m.ok) / (m.ok + m.nc)) : null }))
    .sort((a, b) => (a.conformidade ?? 101) - (b.conformidade ?? 101) || a.codigo.localeCompare(b.codigo))
}

// A faixa da conformidade: de 90% para cima é bom, de 70% a 89% pede atenção, abaixo de 70% é ruim.
export const LIMITE_BOM = 90
export const LIMITE_DE_ATENCAO_DA_CONFORMIDADE = 70
export function tomDaConformidade(percentual) {
  if (percentual === null || percentual === undefined) return ''
  if (percentual >= LIMITE_BOM) return 'ok'
  return percentual >= LIMITE_DE_ATENCAO_DA_CONFORMIDADE ? 'atencao' : 'ruim'
}

// As pendências que ainda faltam resolver (pendentes e em andamento), no recorte dos filtros.
function pendenciasEmAberto(pendencias, { empresa, periodo }, hoje) {
  const intervalo = intervaloDoPeriodo(periodo, hoje)
  return pendencias
    .filter((p) => p.status !== 'Resolvido')
    .filter((p) => !empresa || p.empreiteiro_id === empresa)
    .filter((p) => dentroDoIntervalo(p.data_vistoria, intervalo))
}

// Conta por uma chave e devolve do maior para o menor (empate: pela chave), com o % do total.
function contarPor(lista, chaveDe, nomeDaChave) {
  const contagem = new Map()
  for (const item of lista) contagem.set(chaveDe(item), (contagem.get(chaveDe(item)) || 0) + 1)
  return [...contagem]
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
    .map(([chave, quantidade]) => ({ [nomeDaChave]: chave, quantidade, percentual: Math.round((100 * quantidade) / lista.length) }))
}

// Pendências em aberto por empresa: quem cobrar antes de liberar o pagamento do mês.
// Nulo se a obra nunca registrou pendência.
export function pendenciasPorEmpresa(pendencias, filtros, hoje) {
  if (!pendencias.length) return null
  const abertas = pendenciasEmAberto(pendencias, filtros, hoje)
  return { total: abertas.length, itens: contarPor(abertas, (p) => p.empreiteiro_id, 'empreiteiro_id') }
}

// Pendências em aberto por local. O(s) local(is) que concentra(m) mais pendência levam `destaque`,
// mas só quando há mesmo um que se sobressai: com todos empatados em 1, destacar não diz nada.
export function pendenciasPorLocal(pendencias, filtros, hoje) {
  if (!pendencias.length) return null
  const abertas = pendenciasEmAberto(pendencias, filtros, hoje)
  const itens = contarPor(abertas, (p) => p.local, 'local')
  const maior = itens.length ? itens[0].quantidade : 0
  return { total: abertas.length, itens: itens.map((i) => ({ ...i, destaque: maior > 1 && i.quantidade === maior })) }
}

// Ranking dos desperdícios do Gemba Walk. Uma observação com dois tipos conta nos dois.
// Nulo se a obra nunca fez uma observação.
export function desperdiciosDoGemba(observacoes) {
  if (!observacoes.length) return null
  return { total: observacoes.length, itens: rankingDeDesperdicios(observacoes) }
}
