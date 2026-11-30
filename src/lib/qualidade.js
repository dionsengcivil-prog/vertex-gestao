// Regras do módulo Qualidade: pendências de vistoria (aba 1). Regra pura: sem React, sem banco.
// Datas são texto 'AAAA-MM-DD', como no resto do app (nada de toISOString, que vira UTC).
import { dataBR, diasEntre, segundaDaSemana, somarDias } from './datas.js'

export const STATUS_DA_PENDENCIA = ['Pendente', 'Em andamento', 'Resolvido']

export const FILTROS_DE_PRAZO = [
  { id: 'todos', nome: 'Todos os prazos' },
  { id: 'atrasados', nome: 'Atrasados' },
  { id: 'hoje', nome: 'Hoje' },
  { id: 'semana', nome: 'Esta semana' },
]

const semAcento = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const ISO = /^\d{4}-\d{2}-\d{2}$/

// Vencida = prazo passou e ainda não foi resolvida. Resolvida nunca vence.
export function estaVencida(pendencia, hoje) {
  return pendencia.status !== 'Resolvido' && pendencia.prazo < hoje
}

function noFiltroDePrazo(pendencia, filtro, hoje) {
  if (filtro === 'atrasados') return estaVencida(pendencia, hoje)
  if (filtro === 'hoje') return pendencia.prazo === hoje
  if (filtro === 'semana') {
    const segunda = segundaDaSemana(hoje)
    return pendencia.prazo >= segunda && pendencia.prazo <= somarDias(segunda, 6)
  }
  return true
}

// Filtros da aba: status, responsável, prazo e busca por texto ou local.
export function filtrarPendencias(lista, { status = '', responsavel = '', prazo = 'todos', busca = '' } = {}, hoje) {
  const termo = semAcento(busca).trim()
  return lista.filter((p) => {
    if (status && p.status !== status) return false
    if (responsavel && p.responsavel_id !== responsavel) return false
    if (!noFiltroDePrazo(p, prazo, hoje)) return false
    if (termo && !semAcento(`${p.descricao} ${p.local} ${p.pavimento || ''}`).includes(termo)) return false
    return true
  })
}

// Os quatro números do topo.
export function resumoDasPendencias(lista) {
  const conta = (s) => lista.filter((p) => p.status === s).length
  return { total: lista.length, pendentes: conta('Pendente'), emAndamento: conta('Em andamento'), resolvidos: conta('Resolvido') }
}

// Quantas pendências em aberto (não resolvidas) cada responsável tem, da maior para a menor.
export function pendentesPorResponsavel(lista) {
  const contagem = new Map()
  for (const p of lista.filter((x) => x.status !== 'Resolvido')) {
    contagem.set(p.responsavel_id, (contagem.get(p.responsavel_id) || 0) + 1)
  }
  return [...contagem.entries()]
    .map(([responsavel_id, quantidade]) => ({ responsavel_id, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade || String(a.responsavel_id).localeCompare(String(b.responsavel_id)))
}

// Número do registro: #1, #2... cresce sempre, mesmo se alguém sair da lista.
export function proximoNumeroDePendencia(lista) {
  return Math.max(0, ...lista.map((p) => p.numero_registro || 0)) + 1
}

export function validarPendencia(v) {
  if (!v.descricao || !v.descricao.trim()) return 'Descreva o problema.'
  if (!v.local || !v.local.trim()) return 'Informe o local.'
  if (!v.empreiteiro_id) return 'Escolha a empresa que vai corrigir.'
  if (!v.responsavel_id) return 'Escolha quem acompanha.'
  if (!v.prazo || !ISO.test(v.prazo)) return 'Informe o prazo.'
  if (!v.data_vistoria || !ISO.test(v.data_vistoria)) return 'Informe a data da vistoria.'
  if (v.prazo < v.data_vistoria) return 'O prazo não pode ser antes da data da vistoria.'
  return null
}

// Fluxo: Pendente -> (iniciar) Em andamento -> (resolver) Resolvido. Resolver pede a foto da correção.
export function transicaoDaPendencia(pendencia, acao, { fotoEvidencia = '' } = {}) {
  if (acao === 'iniciar') {
    return pendencia.status === 'Pendente' ? { status: 'Em andamento' } : { erro: 'Só pendência Pendente pode ir para Em andamento.' }
  }
  if (acao === 'resolver') {
    if (pendencia.status !== 'Em andamento') return { erro: 'Coloque a pendência em andamento antes de resolver.' }
    if (!fotoEvidencia) return { erro: 'Tire ou escolha a foto da correção para resolver.' }
    return { status: 'Resolvido' }
  }
  return { erro: 'Ação desconhecida.' }
}

// "[13/11/2026 14:30] texto" na frente do que já estava escrito: o mais novo fica em cima.
export function carimbo(dataIso, hora) {
  return `${dataBR(dataIso, true)} ${hora}`
}

export function acrescentarObservacao(historico, texto, selo) {
  const nova = `[${selo}] ${texto.trim()}`
  return historico ? `${nova}\n${historico}` : nova
}

// Cor do status, sempre acompanhada de ícone e texto (Tag).
export function tomDaPendencia(status) {
  return { 'Pendente': 'bad', 'Em andamento': 'warn', 'Resolvido': 'ok' }[status] || ''
}

// ======================= FVS (Ficha de Verificação de Serviço) =======================

export const RESPOSTAS_FVS = ['OK', 'NC', 'N.A.']
export const SEVERIDADES = ['Baixa', 'Média', 'Alta']
export const CATEGORIAS_FVS = ['Impermeabilização', 'Estrutura', 'Instalações', 'Acabamento']
export const STATUS_DA_NC = ['Aberta', 'Encaminhada', 'Corrigida', 'Fechada']

// Itens de uma ficha com a numeração por grupo: 1.1, 1.2, 2.1...
export function itensNumerados(grupos) {
  return grupos.map((g, gi) => ({
    nome: g.nome,
    itens: g.itens.map((item, ii) => ({ ...item, numero: `${gi + 1}.${ii + 1}` })),
  }))
}

export const todosOsItens = (grupos) => itensNumerados(grupos).flatMap((g) => g.itens)

// Andamento da vistoria. Conformidade = OK ÷ (OK + NC): N.A. e pendente ficam de fora da conta.
export function progressoDaVistoria(vistoria) {
  const itens = todosOsItens(vistoria.grupos)
  const conta = (r) => itens.filter((i) => vistoria.respostas[i.id] === r).length
  const ok = conta('OK')
  const nc = conta('NC')
  const na = conta('N.A.')
  return {
    total: itens.length,
    ok,
    nc,
    na,
    pendentes: itens.length - ok - nc - na,
    verificados: ok + nc + na,
    conformidade: ok + nc ? Math.round((100 * ok) / (ok + nc)) : null,
  }
}

// Só finaliza sem item pendente. Vistoria concluída não muda mais.
export function podeFinalizarVistoria(vistoria) {
  return vistoria.status !== 'Concluída' && progressoDaVistoria(vistoria).pendentes === 0
}

// Os três números da aba: conformidade geral (todas as vistorias), NCs abertas e vistorias concluídas.
export function resumoDoFvs(vistorias, ncs) {
  const somas = vistorias.map(progressoDaVistoria).reduce((s, p) => ({ ok: s.ok + p.ok, nc: s.nc + p.nc }), { ok: 0, nc: 0 })
  return {
    conformidadeGeral: somas.ok + somas.nc ? Math.round((100 * somas.ok) / (somas.ok + somas.nc)) : null,
    ncsAbertas: ncs.filter((n) => n.status !== 'Fechada').length,
    vistoriasConcluidas: vistorias.filter((v) => v.status === 'Concluída').length,
  }
}

// Dias que a NC está (ou ficou) aberta: até hoje, ou até o dia em que foi fechada.
export function diasEmAberto(nc, hoje) {
  return Math.max(0, diasEntre(nc.aberta_em, nc.fechada_em || hoje))
}

// Aberta → (encaminhar) Encaminhada → (corrigir) Corrigida → (aprovar) Fechada, ou (reprovar) volta a Encaminhada.
const TRANSICOES_DA_NC = {
  encaminhar: { de: 'Aberta', para: 'Encaminhada', registro: 'Encaminhada para correção' },
  corrigir: { de: 'Encaminhada', para: 'Corrigida', registro: 'Marcada como corrigida' },
  aprovar: { de: 'Corrigida', para: 'Fechada', registro: 'Aprovada e fechada' },
  reprovar: { de: 'Corrigida', para: 'Encaminhada', registro: 'Reprovada, volta para correção' },
}

export function transicaoDaNc(nc, acao, { nota = '' } = {}) {
  const t = TRANSICOES_DA_NC[acao]
  if (!t) return { erro: 'Ação desconhecida.' }
  if (nc.status !== t.de) return { erro: `Só NC ${t.de} pode ser assim: ${t.registro.toLowerCase()}.` }
  if (acao === 'reprovar' && !nota.trim()) return { erro: 'Escreva o motivo da reprovação.' }
  return { status: t.para, registro: t.registro }
}

export function validarNc(v) {
  if (!v.descricao || !v.descricao.trim()) return 'Descreva o problema encontrado.'
  if (!SEVERIDADES.includes(v.severidade)) return 'Escolha a severidade.'
  if (!v.responsavel_id) return 'Escolha o responsável pela correção.'
  return null
}

// Modelo de ficha: nome, categoria e pelo menos um grupo, cada grupo com nome e pelo menos um item.
export function validarModeloFvs(m) {
  if (!m.nome || !m.nome.trim()) return 'Dê um nome ao modelo.'
  if (!CATEGORIAS_FVS.includes(m.categoria)) return 'Escolha a categoria.'
  if (!m.grupos.length) return 'Inclua pelo menos um grupo.'
  for (const g of m.grupos) {
    if (!g.nome || !g.nome.trim()) return 'Dê um nome a cada grupo.'
    if (!g.itens.length) return `O grupo "${g.nome}" precisa de pelo menos um item.`
    if (g.itens.some((i) => !i.titulo || !i.titulo.trim())) return `Escreva o título de cada item do grupo "${g.nome}".`
  }
  return null
}

// FVS-01, FVS-02... / NC-001, NC-002...: o maior número que já existe + 1.
export function proximoCodigo(prefixo, codigos, casas) {
  const numeros = codigos.map((c) => Number(String(c).replace(/\D/g, '')) || 0)
  return `${prefixo}${String(Math.max(0, ...numeros) + 1).padStart(casas, '0')}`
}

export function tomDaSeveridade(severidade) {
  return { 'Alta': 'bad', 'Média': 'warn', 'Baixa': 'info' }[severidade] || ''
}

export function tomDaNc(status) {
  return { 'Aberta': 'bad', 'Encaminhada': 'warn', 'Corrigida': 'info', 'Fechada': 'ok' }[status] || ''
}

// ======================= Gemba Walk (caça aos desperdícios) =======================

// Os 7 tipos de desperdício, com estes nomes exatos.
export const TIPOS_DE_DESPERDICIO = ['Retrabalho', 'Espera', 'Transporte', 'Movimentação', 'Estoque', 'Superprodução', 'Processo desnecessário']

export const STATUS_DA_OBSERVACAO = ['Pendente', 'Em andamento', 'Resolvido']

export const FILTROS_DE_PRAZO_GEMBA = [
  { id: 'todos', nome: 'Todos os prazos' },
  { id: 'vencidos', nome: 'Vencidos' },
  { id: 'hoje', nome: 'Hoje' },
  { id: 'semana', nome: 'Esta semana' },
  { id: 'sem_prazo', nome: 'Sem prazo' },
]

// O prazo é opcional: sem prazo, nunca vence.
export function observacaoVencida(observacao, hoje) {
  return Boolean(observacao.prazo) && observacao.status !== 'Resolvido' && observacao.prazo < hoje
}

function noPrazoDaObservacao(observacao, filtro, hoje) {
  if (filtro === 'sem_prazo') return !observacao.prazo
  if (filtro === 'vencidos') return observacaoVencida(observacao, hoje)
  if (filtro === 'hoje') return observacao.prazo === hoje
  if (filtro === 'semana') {
    const segunda = segundaDaSemana(hoje)
    return Boolean(observacao.prazo) && observacao.prazo >= segunda && observacao.prazo <= somarDias(segunda, 6)
  }
  return true
}

// Filtros: tipo de desperdício, prazo e busca por texto, local, causa ou ação.
export function filtrarObservacoes(lista, { desperdicio = '', prazo = 'todos', busca = '' } = {}, hoje) {
  const termo = semAcento(busca).trim()
  return lista.filter((o) => {
    if (desperdicio && !o.desperdicios.includes(desperdicio)) return false
    if (!noPrazoDaObservacao(o, prazo, hoje)) return false
    if (termo && !semAcento(`${o.local} ${o.descricao} ${o.causa_raiz} ${o.acao}`).includes(termo)) return false
    return true
  })
}

// 'Processo desnecessário' → 'gb-t-processo-desnecessario': a classe do CSS que dá a cor do tipo.
export const classeDoDesperdicio = (tipo) => 'gb-t-' + tipo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-')

// Quantas observações citam cada tipo, do maior para o menor (empate: a ordem dos 7 tipos).
// Uma observação com dois tipos conta nos dois. Tipo sem observação não entra.
export function rankingDeDesperdicios(lista) {
  return TIPOS_DE_DESPERDICIO
    .map((tipo) => ({ tipo, quantidade: lista.filter((o) => o.desperdicios.includes(tipo)).length }))
    .filter((r) => r.quantidade > 0)
    .sort((a, b) => b.quantidade - a.quantidade)
}

// Um passo por vez no quadro: Pendente ↔ Em andamento ↔ Resolvido. Devolve o status novo ou nulo.
export function statusVizinho(status, direcao) {
  const i = STATUS_DA_OBSERVACAO.indexOf(status) + (direcao === 'frente' ? 1 : -1)
  return i >= 0 && i < STATUS_DA_OBSERVACAO.length ? STATUS_DA_OBSERVACAO[i] : null
}

export function validarObservacao(v) {
  if (!v.local || !v.local.trim()) return 'Informe o local.'
  if (!v.descricao || !v.descricao.trim()) return 'Descreva o que foi observado.'
  if (!v.causa_raiz || !v.causa_raiz.trim()) return 'Escreva a causa raiz.'
  if (!v.acao || !v.acao.trim()) return 'Escreva a ação que será feita.'
  if (!Array.isArray(v.desperdicios) || v.desperdicios.length === 0) return 'Escolha pelo menos um tipo de desperdício.'
  if (v.desperdicios.some((d) => !TIPOS_DE_DESPERDICIO.includes(d))) return 'Há um tipo de desperdício que não existe.'
  if (!v.responsavel_id) return 'Escolha o responsável.'
  if (v.prazo && !ISO.test(v.prazo)) return 'O prazo está com a data inválida.'
  return null
}

// ======================= Relatório =======================

// Os filtros ativos em texto, para o cabeçalho do relatório. Lista vazia = sem filtro naquela parte.
export function descreverFiltrosDoRelatorio(pendencias, gemba, nomeDaPessoa) {
  const prazoDe = (lista, id) => lista.find((f) => f.id === id)?.nome
  const daPendencia = []
  if (pendencias.status) daPendencia.push(`Status: ${pendencias.status}`)
  if (pendencias.responsavel) daPendencia.push(`Responsável: ${nomeDaPessoa(pendencias.responsavel)}`)
  if (pendencias.prazo && pendencias.prazo !== 'todos') daPendencia.push(`Prazo: ${prazoDe(FILTROS_DE_PRAZO, pendencias.prazo)}`)
  if (pendencias.busca && pendencias.busca.trim()) daPendencia.push(`Busca: "${pendencias.busca.trim()}"`)
  const doGemba = []
  if (gemba.desperdicio) doGemba.push(`Desperdício: ${gemba.desperdicio}`)
  if (gemba.prazo && gemba.prazo !== 'todos') doGemba.push(`Prazo: ${prazoDe(FILTROS_DE_PRAZO_GEMBA, gemba.prazo)}`)
  if (gemba.busca && gemba.busca.trim()) doGemba.push(`Busca: "${gemba.busca.trim()}"`)
  return { pendencias: daPendencia, gemba: doGemba }
}

// Os botões que a NC permite agora: status e perfil decidem, não a tela.
// 'fechar' é de quem aprova (gerente e planejador); os outros passos, de quem lança.
export function acoesDaNc(nc, { podeLancar, podeFechar }) {
  if (nc.status === 'Aberta' && podeLancar) return [{ acao: 'encaminhar', rotulo: 'Encaminhar p/ correção', tom: 'pri', aviso: 'NC encaminhada para correção.' }]
  if (nc.status === 'Encaminhada' && podeLancar) return [{ acao: 'corrigir', rotulo: 'Marcar corrigida', tom: 'pri', aviso: 'NC marcada como corrigida.' }]
  if (nc.status === 'Corrigida' && podeFechar) {
    return [
      { acao: 'reprovar', rotulo: 'Reprovar', tom: 'bad', aviso: 'NC reprovada: volta para correção.' },
      { acao: 'aprovar', rotulo: 'Aprovar e fechar', tom: 'ok', aviso: 'NC aprovada e fechada.' },
    ]
  }
  return []
}

// Vistoria em andamento primeiro; dentro de cada grupo, a mais nova em cima.
export function ordenarVistorias(vistorias) {
  return [...vistorias].sort((a, b) => (a.status === b.status ? b.criada_em.localeCompare(a.criada_em) : a.status === 'Em andamento' ? -1 : 1))
}
