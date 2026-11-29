// Fluxo dos contratos de empreiteiro (Kanban) e cadastro do valor: regras e camada de dados.
// Roda com `node tests/contratos.mjs` e junto no `npm run check`.
import * as dados from '../src/lib/dados.js'
import {
  ocupadoNoContratoGlobal,
  ETAPAS_DO_CONTRATO, STATUS_ATIVO, derivarLinhaDoBoletim, etapaAnterior, itemQuePassaDeCem, podeConcluirContrato, proximaEtapa,
  unidadeDoServico, valorDaMedicao, valorTotalDoContrato, validarContratoGlobal, validarItensDoEscopo,
} from '../src/lib/medicao.js'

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

// ---------- Etapas ----------
conferir('ordem das etapas', ETAPAS_DO_CONTRATO, ['Em Elaboração', 'Enviado p/ Aprovação', 'Aprovado / Ativo', 'Concluído'])
conferir('próxima de Enviado é Ativo', proximaEtapa('Enviado p/ Aprovação'), 'Aprovado / Ativo')
conferir('anterior de Ativo é Enviado', etapaAnterior('Aprovado / Ativo'), 'Enviado p/ Aprovação')
conferir('Concluído não tem próxima', proximaEtapa('Concluído'), null)
conferir('Em Elaboração não tem anterior', etapaAnterior('Em Elaboração'), null)

// ---------- Unidade do serviço ----------
conferir('m² vira m2', unidadeDoServico('m²'), 'm2')
conferir('kg sem correspondência cai em un', unidadeDoServico('kg'), 'un')
conferir('m continua m', unidadeDoServico('m'), 'm')

// ---------- Valor do contrato ----------
conferir('global usa o valor fechado', valorTotalDoContrato({ id: 'x', tipo: 'Global', valor_global: 30000 }, []), 30000)
conferir('escopo soma os itens', valorTotalDoContrato({ id: 'x', tipo: 'Escopo' }, [
  { contrato_id: 'x', quantidade_contratada: 200, preco_unitario: 80 },
  { contrato_id: 'x', quantidade_contratada: 50, preco_unitario: 120 },
]), 22000)
conferir('item de outro contrato não entra', valorTotalDoContrato({ id: 'x', tipo: 'Escopo' }, [
  { contrato_id: 'y', quantidade_contratada: 10, preco_unitario: 10 },
]), 0)

// ---------- Validações do cadastro do valor ----------
conferir('valor global vazio é recusado', validarContratoGlobal(''), 'Informe o valor total do contrato.')
conferir('valor global zero é recusado', validarContratoGlobal(0), 'O valor total precisa ser maior que zero.')
conferir('valor global aceito', validarContratoGlobal('30000'), null)
const linhaOk = { servico_id: 's9', torre_id: 't1', unidade: 'm2', quantidade: 200, preco_unitario: 80 }
conferir('escopo sem item é recusado', validarItensDoEscopo([]) !== null, true)
conferir('escopo com item bom passa', validarItensDoEscopo([linhaOk]), null)
conferir('escopo repete serviço na mesma torre', validarItensDoEscopo([linhaOk, { ...linhaOk }]) !== null, true)
conferir('escopo sem quantidade é recusado', validarItensDoEscopo([{ ...linhaOk, quantidade: 0 }]) !== null, true)
conferir('escopo com unidade inválida é recusado', validarItensDoEscopo([{ ...linhaOk, unidade: 'kg' }]) !== null, true)

// ---------- Concluir só com 100% medido ----------
conferir('100% medido pode concluir', podeConcluirContrato({ contratado: 30000, medido: 30000 }), true)
conferir('faltando pode não concluir', podeConcluirContrato({ contratado: 30000, medido: 29000 }), false)
conferir('sem valor não conclui', podeConcluirContrato({ contratado: 0, medido: 0 }), false)

// ---------- Conta por item: quantidade, % ou R$ (a quantidade é a fonte da verdade) ----------
const placas = { id: 'i', quantidade_contratada: 200, preco_unitario: 80 }
conferir('digitar quantidade calcula % e R$', derivarLinhaDoBoletim(placas, 'quantidade', '50'), { quantidade: '50', percentual: '25', valor: '4000' })
conferir('digitar % calcula quantidade e R$', derivarLinhaDoBoletim(placas, 'percentual', '10'), { quantidade: '20', percentual: '10', valor: '1600' })
conferir('digitar R$ calcula quantidade e %', derivarLinhaDoBoletim(placas, 'valor', '8000'), { quantidade: '100', percentual: '50', valor: '8000' })
conferir('% e R$ saem da quantidade já arredondada (sem acumular erro)',
  derivarLinhaDoBoletim({ id: 'j', quantidade_contratada: 300, preco_unitario: 3 }, 'valor', '100'), { quantidade: '33.333', percentual: '11.11', valor: '100' })
conferir('campo vazio limpa os outros', derivarLinhaDoBoletim(placas, 'quantidade', ''), { quantidade: '', percentual: '', valor: '' })
conferir('valor com vírgula é aceito no percentual', derivarLinhaDoBoletim(placas, 'percentual', '12,5').quantidade, '25')
conferir('item que passa de 100% é achado',
  itemQuePassaDeCem([{ item_id: 'i', quantidade: 250 }], { id: 'c', empreiteiro_id: 'e' }, [{ ...placas, contrato_id: 'c', servico_id: 's', torre_id: 't' }], [], [], 'm')?.cabe, 200)

// ---------- Camada de dados (mock, sem banco) ----------
dados.definirObraAtual('o1')
dados.definirUsuarioAtual({ id: 'p1', role: 'gerente' })

// Contratos do exemplo: c8 Enviado, c7 Em Elaboração, c5 global ativo, c6 escopo ativo, c1 ativo com medição aprovada.
const novo = await dados.salvarContrato({ empreiteiro_id: 'e10', descricao: 'Teste de cadastro' })
conferir('contrato novo nasce em elaboração', [novo.data.status, novo.data.tipo, novo.data.valor_global], ['Em Elaboração', null, null])
conferir('contrato novo recebe o próximo número', novo.data.numero, 'CT-010')
conferir('contrato sem descrição é recusado', (await dados.salvarContrato({ empreiteiro_id: 'e10', descricao: ' ' })).erro !== undefined, true)

conferir('não pula etapa: de elaboração não vai direto para ativo', (await dados.moverContrato('c7', STATUS_ATIVO, { tipo: 'Global', valor_global: 1000 })).erro, 'O contrato só anda uma etapa por vez.')
conferir('mover em elaboração para enviado', (await dados.moverContrato('c7', 'Enviado p/ Aprovação')).erro, null)

conferir('ativar sem valor é recusado', (await dados.moverContrato('c8', STATUS_ATIVO)).erro, 'Cadastre o valor do contrato antes de ativar.')
conferir('ativar com valor zero é recusado', (await dados.moverContrato('c8', STATUS_ATIVO, { tipo: 'Global', valor_global: 0 })).erro, 'O valor total precisa ser maior que zero.')
const ativado = await dados.moverContrato('c8', STATUS_ATIVO, { tipo: 'Global', valor_global: 15000 })
conferir('ativar global grava valor e status', [ativado.data?.status, ativado.data?.tipo, ativado.data?.valor_global], [STATUS_ATIVO, 'Global', 15000])

const escopo = await dados.moverContrato('c9-fake', STATUS_ATIVO, { tipo: 'Escopo', itens: [] })
conferir('contrato inexistente é recusado', escopo.erro, 'Contrato não encontrado nesta obra.')

conferir('global não recebe item', (await dados.salvarItemDoContrato('c5', { servico_id: 's9', torre_id: 't1', preco_unitario: 10, quantidade_contratada: 5 })).erro,
  'Contrato global não tem itens: o valor é um só.')

conferir('concluir com falta é recusado', (await dados.moverContrato('c5', 'Concluído')).erro?.startsWith('Só dá para concluir com tudo medido.'), true)
conferir('contrato com medição aprovada não volta de ativo', (await dados.moverContrato('c1', 'Enviado p/ Aprovação')).erro?.startsWith('Este contrato tem medição aprovada'), true)

conferir('medição em contrato que não está ativo é recusada',
  (await dados.criarMedicao('c7', { periodo_inicio: '2026-11-01', periodo_fim: '2026-11-13' })).erro, 'Só contrato Aprovado / Ativo recebe medição.')
conferir('medição em contrato ativo é aceita',
  (await dados.criarMedicao('c5', { periodo_inicio: '2026-11-01', periodo_fim: '2026-11-13' })).erro, null)

// ---------- Boletim: global digitado e limite de 100% ----------
conferir('global: ocupado soma o valor bruto dos outros boletins, desconto não abre espaço',
  ocupadoNoContratoGlobal('cx', [
    { id: 'm1', contrato_id: 'cx', status: 'Aprovada', valor_periodo: 10000, desconto: 1000 },
    { id: 'm2', contrato_id: 'cx', status: 'Em preparo', valor_periodo: 5000 },
    { id: 'm3', contrato_id: 'cx', status: 'Devolvida', valor_periodo: null },
    { id: 'm4', contrato_id: 'outro', status: 'Aprovada', valor_periodo: 9000 },
  ], 'm2'), 10000)
const bolGlobal = await dados.criarMedicao('c5', { periodo_inicio: '2026-11-14', periodo_fim: '2026-11-20' })
const idGlobal = bolGlobal.data.id
conferir('global: valor que passa de 100% é recusado (10.000 já medidos + 25.000)',
  (await dados.salvarValorDoBoletim(idGlobal, 25000)).erro?.startsWith('Passa de 100% do contrato'), true)
conferir('global: valor zero é recusado', (await dados.salvarValorDoBoletim(idGlobal, 0)).erro, 'O valor do boletim precisa ser maior que zero.')
conferir('global: valor que cabe é gravado', (await dados.salvarValorDoBoletim(idGlobal, 20000)).erro, null)
const bolGlobal2 = await dados.criarMedicao('c5', { periodo_inicio: '2026-11-14', periodo_fim: '2026-11-20' })
conferir('global: boletim em preparo também ocupa o contrato (10.000 + 20.000 em preparo; cabem 0)',
  (await dados.salvarValorDoBoletim(bolGlobal2.data.id, 1)).erro?.startsWith('Passa de 100% do contrato'), true)
conferir('global: enviar com valor gravado passa', (await dados.mudarStatusDaMedicao(idGlobal, 'enviar')).erro, null)

// Drywall (escopo): a tabica tem 50 m. Já há 20 m em aprovação; cabem 30.
const bolEscopo = await dados.criarMedicao('c6', { periodo_inicio: '2026-11-14', periodo_fim: '2026-11-20' })
const idEscopo = bolEscopo.data.id
conferir('escopo: valor digitado não é aceito, o boletim vem dos avanços',
  (await dados.salvarValorDoBoletim(idEscopo, 100)).erro?.startsWith('Este contrato é por escopo'), true)
conferir('escopo: avanço que passa de 100% do item é recusado (40 m com 30 m livres)',
  (await dados.alternarAvancoNaMedicao(idEscopo, 'a93')).erro?.startsWith('Passa de 100% deste item'), true)
conferir('escopo: avanço que cabe é incluído (30 m)', (await dados.alternarAvancoNaMedicao(idEscopo, 'a94')).erro, null)

// ---------- Boletim por escopo digitado por item ----------
// Drywall: placas 200 (100 já aprovadas, cabem 100); juntas 200 (100 aprovadas); tabica 50 (20 em aprovação + 30 no boletim dos avanços).
const itemPlacas = 'i8'
const itemTabica = 'i10'
const bolDigitado = await dados.criarMedicao('c6', { periodo_inicio: '2026-11-21', periodo_fim: '2026-11-27' })
const idDigitado = bolDigitado.data.id
conferir('digitado: quantidade que passa de 100% do item é recusada (150 com 100 livres)',
  (await dados.salvarQuantidadesDoBoletim(idDigitado, [{ item_id: itemPlacas, quantidade: 150 }])).erro?.startsWith('Placas de gesso: passa de 100% do contratado'), true)
conferir('digitado: a tabica já está cheia (20 em aprovação + 30 em outro boletim)',
  (await dados.salvarQuantidadesDoBoletim(idDigitado, [{ item_id: itemTabica, quantidade: 5 }])).erro?.startsWith('Tabica: passa de 100%'), true)
conferir('digitado: quantidade que cabe é gravada', (await dados.salvarQuantidadesDoBoletim(idDigitado, [{ item_id: itemPlacas, quantidade: 100 }])).erro, null)
conferir('digitado: linha vazia ou zero não entra',
  (await dados.salvarQuantidadesDoBoletim(idDigitado, [{ item_id: itemPlacas, quantidade: 100 }, { item_id: 'i9', quantidade: '' }, { item_id: itemTabica, quantidade: 0 }])).erro, null)
const lido = (await dados.carregarMedicoes()).data
const medicaoDigitada = lido.medicoes.find((m) => m.id === idDigitado)
conferir('digitado: o boletim guarda só a linha com quantidade', medicaoDigitada.itens_digitados, [{ item_id: itemPlacas, quantidade: 100 }])
conferir('digitado: o valor do boletim é quantidade x preço (100 x R$ 80)', valorDaMedicao(medicaoDigitada, lido.avancos, lido.contratos, lido.itens), 8000)
conferir('digitado: não aceita avanço no mesmo boletim',
  (await dados.alternarAvancoNaMedicao(idDigitado, 'a93')).erro?.startsWith('Este boletim foi digitado por item'), true)
conferir('digitado: boletim que já tem avanços não aceita digitação',
  (await dados.salvarQuantidadesDoBoletim(idEscopo, [{ item_id: itemPlacas, quantidade: 10 }])).erro, 'Este boletim já tem avanços incluídos. Tire-os para digitar por item.')
conferir('digitado: boletim digitado pode ser enviado', (await dados.mudarStatusDaMedicao(idDigitado, 'enviar')).erro, null)
const bolVazio = await dados.criarMedicao('c6', { periodo_inicio: '2026-11-28', periodo_fim: '2026-12-04' })
conferir('escopo vazio não é enviado', (await dados.mudarStatusDaMedicao(bolVazio.data.id, 'enviar')).erro,
  'Inclua pelo menos um avanço conferido, ou o valor do boletim, antes de enviar.')
const bolGlobalNovo = await dados.criarMedicao('c5', { periodo_inicio: '2026-11-28', periodo_fim: '2026-12-04' })
conferir('global não aceita digitação por item', (await dados.salvarQuantidadesDoBoletim(bolGlobalNovo.data.id, [{ item_id: itemPlacas, quantidade: 1 }])).erro,
  'Contrato global não tem itens: digite o valor do boletim.')

console.log(`${ok}/${tot} — contratos de empreiteiro`)
process.exit(ok === tot ? 0 : 1)
