// Regras de medição de empreiteiro. Sem React e sem banco: é o que o teste alcança.
import { moeda } from './formato.js'

const arredondar = (v) => Math.round(v * 100) / 100

// ---------- Fluxo do contrato ----------

// Etapas do Kanban de contratos, na ordem. Só anda uma etapa por vez.
export const ETAPAS_DO_CONTRATO = ['Em Elaboração', 'Enviado p/ Aprovação', 'Aprovado / Ativo', 'Concluído']
// Só o contrato nesta etapa recebe avanço e medição.
export const STATUS_ATIVO = 'Aprovado / Ativo'
export const UNIDADES_DO_ITEM = ['m2', 'm', 'un', 'vb']

export function proximaEtapa(status) {
  const i = ETAPAS_DO_CONTRATO.indexOf(status)
  return i >= 0 && i < ETAPAS_DO_CONTRATO.length - 1 ? ETAPAS_DO_CONTRATO[i + 1] : null
}

export function etapaAnterior(status) {
  const i = ETAPAS_DO_CONTRATO.indexOf(status)
  return i > 0 ? ETAPAS_DO_CONTRATO[i - 1] : null
}

// A unidade do cadastro do serviço ("m²", "kg") vira uma das unidades do item.
// Sem correspondência, cai em "un": é o que o usuário confere e troca se for outra.
export function unidadeDoServico(unidadeDoCadastro) {
  const limpa = String(unidadeDoCadastro || '').replace('²', '2').trim().toLowerCase()
  return UNIDADES_DO_ITEM.includes(limpa) ? limpa : 'un'
}

// Valor total do contrato: o valor fechado (global) ou a soma dos itens (por escopo).
export function valorTotalDoContrato(contrato, itens) {
  if (contrato.tipo === 'Global') return arredondar(contrato.valor_global || 0)
  return arredondar(itens
    .filter((i) => i.contrato_id === contrato.id)
    .reduce((s, i) => s + i.quantidade_contratada * i.preco_unitario, 0))
}

// Só conclui com tudo medido. Tolerância de um centavo para arredondamento.
export function podeConcluirContrato(resumo) {
  return resumo.contratado > 0 && resumo.medido >= resumo.contratado - 0.005
}

export function validarContratoGlobal(valor) {
  if (valor === '' || valor === null || valor === undefined) return 'Informe o valor total do contrato.'
  const n = Number(valor)
  if (!Number.isFinite(n)) return 'O valor total precisa ser um número.'
  if (n <= 0) return 'O valor total precisa ser maior que zero.'
  return null
}

// Cada linha do escopo: serviço, torre, unidade, quantidade e preço. Um item por serviço por torre.
export function validarItensDoEscopo(linhas) {
  if (!linhas.length) return 'Inclua pelo menos um item no contrato.'
  const vistos = new Set()
  for (const l of linhas) {
    if (!l.servico_id) return 'Escolha o serviço de cada item.'
    if (!l.torre_id) return 'Escolha a torre de cada item.'
    if (!UNIDADES_DO_ITEM.includes(l.unidade)) return 'Escolha a unidade de cada item (m2, m, un ou vb).'
    if (!(Number(l.quantidade) > 0)) return 'A quantidade de cada item precisa ser maior que zero.'
    if (!(Number(l.preco_unitario) > 0)) return 'O preço de cada item precisa ser maior que zero.'
    const chave = `${l.servico_id}|${l.torre_id}`
    if (vistos.has(chave)) return 'Este serviço já está nesta torre. Um item por serviço por torre.'
    vistos.add(chave)
  }
  return null
}

export const faltaParaConcluir = (resumo) => arredondar(resumo.contratado - resumo.medido)
export const textoDoFaltante = (resumo) => moeda(faltaParaConcluir(resumo))

// ---------- Avanço e medição ----------

// O preço não mora no avanço: vem do item de contrato com o mesmo empreiteiro,
// serviço e torre. Sem item correspondente, o avanço vale zero (e não aparece
// como dinheiro inventado).
export function precoDoAvanco(avanco, contratos, itens) {
  const contratosDoEmpreiteiro = contratos
    .filter((c) => c.empreiteiro_id === avanco.empreiteiro_id)
    .map((c) => c.id)
  const item = itens.find(
    (i) =>
      contratosDoEmpreiteiro.includes(i.contrato_id) &&
      i.servico_id === avanco.servico_id &&
      i.torre_id === avanco.torre_id,
  )
  return item ? item.preco_unitario : 0
}

export function valorDoAvanco(avanco, contratos, itens) {
  return arredondar(avanco.quantidade * precoDoAvanco(avanco, contratos, itens))
}

// Pronto para medir = avanço Conferido que ainda não entrou em nenhuma medição.
export function estaProntoParaMedir(avanco) {
  return avanco.status === 'Conferido' && !avanco.medicao_id
}

// Uma linha por empreiteiro, com o total e o valor por torre. Maior valor primeiro.
export function prontoParaMedir(avancos, contratos, itens) {
  const porEmpreiteiro = new Map()
  for (const avanco of avancos.filter(estaProntoParaMedir)) {
    const valor = valorDoAvanco(avanco, contratos, itens)
    const linha = porEmpreiteiro.get(avanco.empreiteiro_id) || {
      empreiteiro_id: avanco.empreiteiro_id, total: 0, porTorre: {}, avancos: [],
    }
    linha.total = arredondar(linha.total + valor)
    linha.porTorre[avanco.torre_id] = arredondar((linha.porTorre[avanco.torre_id] || 0) + valor)
    linha.avancos.push(avanco)
    porEmpreiteiro.set(avanco.empreiteiro_id, linha)
  }
  return [...porEmpreiteiro.values()].sort((a, b) => b.total - a.total)
}

// Medição aprovada tem o valor gravado; as outras são calculadas dos avanços incluídos.
export function valorDaMedicao(medicao, avancos, contratos, itens) {
  if (medicao.status === 'Aprovada' && medicao.valor_total != null) return medicao.valor_total
  // Contrato global: o boletim tem um valor digitado, sem avanço.
  const contrato = contratos.find((c) => c.id === medicao.contrato_id)
  if (contrato && contrato.tipo === 'Global') return arredondar((medicao.valor_periodo || 0) - (medicao.desconto || 0))
  // Boletim digitado por item: soma quantidade x preço de cada linha (a quantidade é a fonte da verdade).
  if (medicao.itens_digitados && medicao.itens_digitados.length) {
    const digitado = medicao.itens_digitados.reduce(
      (soma, l) => soma + l.quantidade * (itens.find((i) => i.id === l.item_id)?.preco_unitario || 0), 0)
    return arredondar(digitado - (medicao.desconto || 0))
  }
  const subtotal = avancos
    .filter((a) => a.medicao_id === medicao.id)
    .reduce((soma, a) => soma + valorDoAvanco(a, contratos, itens), 0)
  return arredondar(subtotal - (medicao.desconto || 0))
}

export function resumoDoContrato(contrato, itens, medicoes, avancos, contratos) {
  const contratado = valorTotalDoContrato(contrato, itens)
  const medido = medicoes
    .filter((m) => m.contrato_id === contrato.id && m.status === 'Aprovada')
    .reduce((s, m) => s + (m.valor_total || 0), 0)
  const pronto = avancos
    .filter((a) => a.empreiteiro_id === contrato.empreiteiro_id && estaProntoParaMedir(a))
    .reduce((s, a) => s + valorDoAvanco(a, contratos, itens), 0)
  return {
    contratado: arredondar(contratado),
    medido: arredondar(medido),
    saldo: arredondar(contratado - medido),
    pronto: arredondar(pronto),
    percentual: contratado ? Math.round((100 * medido) / contratado) : 0,
  }
}

export function tomDaMedicao(status) {
  return { 'Aprovada': 'ok', 'Aguardando aprovação': 'warn', 'Devolvida': 'bad' }[status] || ''
}

export function tomDoAvanco(status) {
  return { 'Conferido': 'ok', 'Medido': 'info' }[status] || ''
}

export function tomDaEtapaDoContrato(status) {
  return { 'Aprovado / Ativo': 'ok', 'Concluído': 'info', 'Enviado p/ Aprovação': 'warn' }[status] || ''
}

// ---------- Boletim: global digitado e limite de 100% ----------

// Valor de um boletim que já conta no acumulado: aprovado ou aguardando aprovação.
export const CONTA_NO_ACUMULADO = ['Aprovada', 'Aguardando aprovação']

// Contrato global: quanto do valor fechado os OUTROS boletins já ocupam, para travar em 100%.
// Conta todo boletim do contrato, em qualquer status (como no escopo, onde a quantidade
// digitada em qualquer boletim ocupa o item), e pelo valor bruto: desconto não abre espaço
// para medir além do contratado.
export function ocupadoNoContratoGlobal(contratoId, medicoes, medicaoId) {
  return arredondar(medicoes
    .filter((m) => m.contrato_id === contratoId && m.id !== medicaoId)
    .reduce((soma, m) => soma + (m.valor_periodo || 0), 0))
}

// Confere o valor digitado no boletim global: positivo e sem passar do valor total.
export function validarValorDoBoletim(valor, { valorTotal, acumuladoOutros }) {
  if (valor === '' || valor === null || valor === undefined) return 'Informe o valor deste boletim (R$) ou o percentual.'
  const n = Number(valor)
  if (!Number.isFinite(n)) return 'O valor do boletim precisa ser um número.'
  if (n <= 0) return 'O valor do boletim precisa ser maior que zero.'
  const falta = arredondar(valorTotal - acumuladoOutros)
  if (n > falta + 0.005) return `Passa de 100% do contrato. Ainda cabem ${moeda(Math.max(0, falta))}.`
  return null
}

// Quanto um item já tem medido e quanto ainda cabe. Um item por serviço por torre: a conta
// é por empreiteiro, serviço e torre. Soma as duas formas de medir: avanços conferidos e
// quantidades digitadas no boletim (itens_digitados).
const digitadoNoItem = (medicao, item) => (medicao.itens_digitados || []).find((l) => l.item_id === item.id)?.quantidade || 0

export function resumoDosItens(contrato, itens, avancos, medicao, medicoes = []) {
  const outras = medicoes.filter((m) => m.contrato_id === contrato.id && m.id !== medicao.id)
  return itens
    .filter((i) => i.contrato_id === contrato.id)
    .map((item) => {
      const doItem = (a) => a.empreiteiro_id === contrato.empreiteiro_id && a.servico_id === item.servico_id && a.torre_id === item.torre_id
      // Aprovado em outro boletim: se este boletim já está aprovado, o avanço dele conta em "neste".
      const medidoAprovado = avancos.filter((a) => doItem(a) && a.status === 'Medido' && a.medicao_id !== medicao.id)
        .reduce((s, a) => s + a.quantidade, 0)
        + outras.filter((m) => m.status === 'Aprovada').reduce((s, m) => s + digitadoNoItem(m, item), 0)
      const medidoPendente = avancos.filter((a) => doItem(a) && a.status !== 'Medido' && a.medicao_id && a.medicao_id !== medicao.id)
        .reduce((s, a) => s + a.quantidade, 0)
        + outras.filter((m) => m.status !== 'Aprovada').reduce((s, m) => s + digitadoNoItem(m, item), 0)
      const neste = avancos.filter((a) => doItem(a) && a.medicao_id === medicao.id).reduce((s, a) => s + a.quantidade, 0)
        + digitadoNoItem(medicao, item)
      const contratado = item.quantidade_contratada
      return {
        item,
        contratado,
        medidoAprovado: arredondar(medidoAprovado),
        neste: arredondar(neste),
        percentual: contratado ? Math.round((100 * (medidoAprovado + medidoPendente)) / contratado) : 0,
        // Quanto cabe neste boletim (sem contar o que ele já tem) e quanto sobra depois dele.
        cabe: arredondar(Math.max(0, contratado - medidoAprovado - medidoPendente)),
        saldo: arredondar(Math.max(0, contratado - medidoAprovado - medidoPendente - neste)),
        valorNeste: arredondar(neste * (item.preco_unitario || 0)),
      }
    })
}

// A quantidade que ainda cabe num item, sem contar este avanço. Usado para travar em 100%.
export function quantidadeQueCabe(avanco, contrato, itens, avancos, medicoes = []) {
  const item = itens.find((i) => i.contrato_id === contrato.id && i.servico_id === avanco.servico_id && i.torre_id === avanco.torre_id)
  if (!item) return null
  const ocupado = avancos
    .filter((a) => a.id !== avanco.id && a.empreiteiro_id === avanco.empreiteiro_id && a.servico_id === avanco.servico_id && a.torre_id === avanco.torre_id
      && (a.status === 'Medido' || a.medicao_id))
    .reduce((s, a) => s + a.quantidade, 0)
    + medicoes.filter((m) => m.contrato_id === contrato.id).reduce((s, m) => s + digitadoNoItem(m, item), 0)
  return arredondar(Math.max(0, item.quantidade_contratada - ocupado))
}

// ---------- Boletim por escopo digitado: quantidade, % ou R$ por item ----------

const arredondarA = (v, casas) => Math.round(v * 10 ** casas) / 10 ** casas

// O usuário digita um dos três campos de uma linha; devolve os três. A QUANTIDADE é a fonte
// da verdade: % e R$ saem dela, para o arredondamento não se acumular. O % é do contratado
// do item, neste boletim. Campo vazio ou que não é número deixa os outros dois vazios.
export function derivarLinhaDoBoletim(item, campo, texto) {
  const n = Number(String(texto).replace(',', '.'))
  if (texto === '' || !Number.isFinite(n)) {
    return { quantidade: campo === 'quantidade' ? texto : '', percentual: campo === 'percentual' ? texto : '', valor: campo === 'valor' ? texto : '' }
  }
  let quantidadeDaLinha
  if (campo === 'quantidade') quantidadeDaLinha = n
  else if (campo === 'percentual') quantidadeDaLinha = (item.quantidade_contratada * n) / 100
  else quantidadeDaLinha = item.preco_unitario ? n / item.preco_unitario : 0
  quantidadeDaLinha = arredondarA(quantidadeDaLinha, 3)
  return {
    quantidade: campo === 'quantidade' ? texto : String(quantidadeDaLinha),
    percentual: campo === 'percentual' ? texto : String(arredondarA(item.quantidade_contratada ? (quantidadeDaLinha / item.quantidade_contratada) * 100 : 0, 2)),
    valor: campo === 'valor' ? texto : String(arredondarA(quantidadeDaLinha * item.preco_unitario, 2)),
  }
}

// Acha o primeiro item do boletim que passa de 100% do contratado, somando o que os outros
// boletins e os avanços já ocuparam. Devolve { item_id, cabe } ou null se está tudo certo.
export function itemQuePassaDeCem(linhas, contrato, itens, avancos, medicoes, medicaoId) {
  for (const l of linhas) {
    const item = itens.find((i) => i.id === l.item_id && i.contrato_id === contrato.id)
    if (!item) return { item_id: l.item_id, cabe: 0, semItem: true }
    const ocupado = avancos
      .filter((a) => a.empreiteiro_id === contrato.empreiteiro_id && a.servico_id === item.servico_id && a.torre_id === item.torre_id
        && (a.status === 'Medido' || a.medicao_id) && a.medicao_id !== medicaoId)
      .reduce((s, a) => s + a.quantidade, 0)
      + medicoes.filter((m) => m.contrato_id === contrato.id && m.id !== medicaoId).reduce((s, m) => s + digitadoNoItem(m, item), 0)
    const cabe = arredondar(Math.max(0, item.quantidade_contratada - ocupado))
    if (l.quantidade > cabe + 1e-9) return { item_id: item.id, cabe }
  }
  return null
}
