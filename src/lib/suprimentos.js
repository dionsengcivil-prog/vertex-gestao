// Cronograma de suprimentos: regra pura, sem valor em reais. A etapa e a
// situação saem das datas da linha; ninguém digita (PRD-FRONTEND, tela Suprimentos).
import { diasEntre, somarDias } from './datas.js'
import { pode } from './perfis.js'

export const TIPOS_DE_SUPRIMENTO = ['Insumo por torre', 'Pacote de compra']
export const ETAPAS_DO_SUPRIMENTO = ['A pedir', 'Pedido feito', 'Entregue']
export const DIAS_DE_ATENCAO = 7

export const ehInsumo = (s) => s.tipo === 'Insumo por torre'

export function etapaDoSuprimento(s) {
  if (s.data_chegada) return 'Entregue'
  if (s.data_pedido) return 'Pedido feito'
  return 'A pedir'
}

// Limite para pedir = necessidade na obra − prazo de entrega.
export function limiteParaPedir(s) {
  return somarDias(s.data_necessidade, -Number(s.prazo_entrega_dias || 0))
}

// 'Atrasado' | 'Atenção' | 'Em dia'; nulo para linha Entregue.
export function situacaoDoSuprimento(s, hoje) {
  const etapa = etapaDoSuprimento(s)
  if (etapa === 'Entregue') return null
  if (etapa === 'A pedir') {
    const faltam = diasEntre(hoje, limiteParaPedir(s))
    if (faltam < 0) return 'Atrasado'
    return faltam <= DIAS_DE_ATENCAO ? 'Atenção' : 'Em dia'
  }
  if (s.data_prometida > s.data_necessidade || hoje > s.data_prometida) return 'Atrasado'
  return 'Em dia'
}

// Linha Entregue: "no prazo" ou "N dias depois da necessidade".
export function atrasoDaChegada(s) {
  const dias = diasEntre(s.data_necessidade, s.data_chegada)
  if (dias <= 0) return 'no prazo'
  return dias === 1 ? '1 dia depois da necessidade' : `${dias} dias depois da necessidade`
}

// A data que importa agora, do jeito que aparece na linha.
export function dataQueImporta(s) {
  const etapa = etapaDoSuprimento(s)
  if (etapa === 'Entregue') return { rotulo: 'chegou em', data: s.data_chegada }
  if (etapa === 'Pedido feito') return { rotulo: 'prometido para', data: s.data_prometida }
  return { rotulo: 'pedir até', data: limiteParaPedir(s) }
}

// Há quantos dias a linha está na etapa em que está (a pedir desde que foi
// criada; pedido feito desde a data do pedido). Entregue não conta.
export function diasNaEtapa(s, hoje) {
  const etapa = etapaDoSuprimento(s)
  if (etapa === 'Entregue') return null
  const desde = etapa === 'Pedido feito' ? s.data_pedido : s.criado_em
  return desde ? Math.max(0, diasEntre(desde, hoje)) : null
}

// Dias entre o pedido e a chegada.
export function leadTime(s) {
  return s.data_pedido && s.data_chegada ? diasEntre(s.data_pedido, s.data_chegada) : null
}

// Atrasados primeiro; entre os demais, a menor data limite para pedir no topo.
export function ordenarSuprimentos(lista, hoje) {
  const atrasado = (s) => (situacaoDoSuprimento(s, hoje) === 'Atrasado' ? 0 : 1)
  return [...lista].sort((a, b) => atrasado(a) - atrasado(b) || (limiteParaPedir(a) < limiteParaPedir(b) ? -1 : limiteParaPedir(a) > limiteParaPedir(b) ? 1 : 0))
}

// Os três números do topo.
export function resumoDoCronograma(lista, hoje) {
  const abertos = lista.filter((s) => etapaDoSuprimento(s) !== 'Entregue')
  return {
    atrasados: abertos.filter((s) => situacaoDoSuprimento(s, hoje) === 'Atrasado').length,
    paraPedirEm7Dias: abertos.filter((s) => {
      if (etapaDoSuprimento(s) !== 'A pedir') return false
      const faltam = diasEntre(hoje, limiteParaPedir(s))
      return faltam >= 0 && faltam <= DIAS_DE_ATENCAO
    }).length,
    aguardandoChegada: abertos.filter((s) => etapaDoSuprimento(s) === 'Pedido feito').length,
  }
}

// Filtros da lista. `etapas` vazio = todas.
export function filtrarSuprimentos(lista, { etapas = [], tipo = null, faseId = null, torreId = null } = {}) {
  return lista.filter((s) => (!etapas.length || etapas.includes(etapaDoSuprimento(s)))
    && (!tipo || s.tipo === tipo) && (!faseId || s.fase_id === faseId) && (!torreId || s.torre_id === torreId))
}

const inteiroNaoNegativo = (v) => v !== '' && v !== null && v !== undefined && Number.isInteger(Number(v)) && Number(v) >= 0

// A linha do cronograma. Devolve o texto do erro, ou nulo.
export function validarSuprimento(s) {
  if (!TIPOS_DE_SUPRIMENTO.includes(s.tipo)) return 'Escolha o tipo: Insumo por torre ou Pacote de compra.'
  if (ehInsumo(s)) {
    if (!s.insumo_id) return 'Escolha o insumo.'
    if (!(Number(s.quantidade) > 0)) return 'A quantidade precisa ser maior que zero.'
    if (!s.torre_id) return 'No insumo por torre, escolha a torre.'
  } else if (!(s.descricao || '').trim()) {
    return 'Descreva o pacote de compra (ex.: Esquadrias de alumínio · Fase 1).'
  }
  if (!s.fase_id) return 'Escolha a fase.'
  if (!s.data_necessidade) return 'Informe a data de necessidade na obra.'
  if (!inteiroNaoNegativo(s.prazo_entrega_dias)) return 'O prazo de entrega é um número inteiro de dias, zero ou mais.'
  return null
}

export function validarPedido(s, { data_pedido, data_prometida }, hoje) {
  if (etapaDoSuprimento(s) !== 'A pedir') return 'O pedido desta linha já foi registrado.'
  if (!data_pedido) return 'Informe a data do pedido.'
  if (data_pedido > hoje) return 'A data do pedido não pode ser no futuro.'
  if (!data_prometida) return 'Informe a data prometida pelo fornecedor.'
  if (data_prometida < data_pedido) return 'A data prometida não pode ser antes da data do pedido.'
  return null
}

export function validarChegada(s, { data_chegada }, hoje) {
  if (etapaDoSuprimento(s) !== 'Pedido feito') return 'Só se registra a chegada de linha com pedido feito.'
  if (!data_chegada) return 'Informe a data da chegada.'
  if (data_chegada > hoje) return 'A data da chegada não pode ser no futuro.'
  if (data_chegada < s.data_pedido) return 'A chegada não pode ser antes da data do pedido.'
  return null
}

// Depois de Pedido feito, a edição só mexe em necessidade, prazo e observação.
export const CAMPOS_SEMPRE_EDITAVEIS = ['data_necessidade', 'prazo_entrega_dias', 'observacao']

// O que cada perfil pode fazer nesta linha, para a tela mostrar os botões.
export function acoesDoSuprimento(s, role) {
  const etapa = etapaDoSuprimento(s)
  return {
    editar: pode.planejarSuprimento(role) && etapa !== 'Entregue',
    excluir: pode.planejarSuprimento(role) && etapa === 'A pedir',
    registrarPedido: pode.registrarPedido(role) && etapa === 'A pedir',
    desfazerPedido: pode.registrarPedido(role) && etapa === 'Pedido feito',
    registrarChegada: pode.registrarChegada(role) && etapa === 'Pedido feito',
    desfazerChegada: pode.registrarChegada(role) && etapa === 'Entregue',
  }
}

export function tomDaEtapa(etapa) {
  return { 'A pedir': '', 'Pedido feito': 'info', 'Entregue': 'ok' }[etapa] || ''
}

export function tomDaSituacaoDoSuprimento(situacao) {
  return { 'Atrasado': 'bad', 'Atenção': 'warn', 'Em dia': 'ok' }[situacao] || ''
}
