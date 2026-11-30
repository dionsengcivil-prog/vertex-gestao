// Relatórios, painel Executivo: filtros, evolução, prazo, custo medido, curva S e PPC geral.
// Roda com `node tests/relatorios.mjs` e junto no `npm run check`.
import {
  BLOQUEIO, SEM_CAUSA, climaDoDia, conformidadePorModelo, curvaS, custoMedido, dentroDoIntervalo, descreverFiltros, desperdiciosDoGemba, efetivoEClima,
  empresasComDados, evolucaoDaObra, pendenciasPorEmpresa, pendenciasPorLocal, tomDaConformidade,
  fluxoDosContratos, intervaloDoPeriodo, matrizDeEmpreiteiros, movimentoDoEstoque, paretoDeCausas, pedidosPorEtapa, ppcGeral, ppcSemanal, prazoDaObra,
  prazoDeEntrega, saldoPorContrato, suprimentosAtrasados,
} from '../src/lib/relatorios.js'
import { menuDoPerfil, pode } from '../src/lib/perfis.js'
import { classeDoDesperdicio } from '../src/lib/qualidade.js'
import * as mock from '../src/lib/mockData.js'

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

const HOJE = '2026-11-13' // sexta-feira
const SEM_SABADO = { sabado: false, feriados: [] }

// ---------- Período ----------
conferir('tudo não limita nada', intervaloDoPeriodo('tudo', HOJE), { de: null, ate: null })
conferir('este mês vai do dia 1 até hoje', intervaloDoPeriodo('mes', HOJE), { de: '2026-11-01', ate: HOJE })
conferir('últimas 4 semanas: 28 dias contando hoje', intervaloDoPeriodo('4semanas', HOJE), { de: '2026-10-17', ate: HOJE })
conferir('data dentro do intervalo', dentroDoIntervalo('2026-11-05', { de: '2026-11-01', ate: HOJE }), true)
conferir('data fora do intervalo', dentroDoIntervalo('2026-10-31', { de: '2026-11-01', ate: HOJE }), false)
conferir('sem data fica de fora quando há limite', dentroDoIntervalo(null, { de: '2026-11-01', ate: HOJE }), false)
conferir('sem limite, tudo entra (até sem data)', dentroDoIntervalo(null, { de: null, ate: null }), true)

// ---------- Empresas do filtro ----------
const empresas = [{ id: 'e1', nome: 'Zeta' }, { id: 'e2', nome: 'Alfa' }, { id: 'e3', nome: 'Beta' }]
conferir('só aparece empresa que tem movimento, em ordem alfabética', empresasComDados(empresas, ['e1', 'e2', null], ['e2']).map((e) => e.nome), ['Alfa', 'Zeta'])
conferir('sem movimento nenhum, lista vazia', empresasComDados(empresas, [], []), [])
conferir('filtros descritos para o cabeçalho', descreverFiltros({ empresa: 'e2', periodo: 'mes' }, (id) => empresas.find((e) => e.id === id).nome), ['Empresa: Alfa', 'Período: Este mês'])
conferir('sem filtro, nada a descrever', descreverFiltros({ empresa: '', periodo: 'tudo' }, () => ''), [])

// ---------- Evolução ----------
const ativ = (id, inicio, fim, progresso, extra = {}) => ({ id, inicio, fim, progresso, pai_id: null, arquivada: false, ...extra })
conferir('sem atividade, sem evolução (painel bloqueado)', evolucaoDaObra([], SEM_SABADO, HOJE), null)
// Uma atividade de 2026-11-09 a 2026-11-13 (5 dias úteis); hoje é o último dia: planejado 100%.
conferir('no ritmo: real igual ao planejado', evolucaoDaObra([ativ('a', '2026-11-09', '2026-11-13', 100)], SEM_SABADO, HOJE),
  { real: 100, planejado: 100, diferenca: 0, situacao: 'ok' })
conferir('atrasada: real abaixo do planejado, atraso grande', evolucaoDaObra([ativ('a', '2026-11-09', '2026-11-13', 40)], SEM_SABADO, HOJE),
  { real: 40, planejado: 100, diferenca: -60, situacao: 'atraso' })
conferir('atraso pequeno é só atenção', evolucaoDaObra([ativ('a', '2026-11-09', '2026-11-13', 97)], SEM_SABADO, HOJE).situacao, 'atencao')
conferir('adiantada: real acima do planejado', evolucaoDaObra([ativ('a', '2026-11-09', '2026-11-20', 80)], SEM_SABADO, HOJE).situacao, 'ok')
conferir('a média pesa pela duração (10 dias úteis a 100% e 5 a 0% = 67%)',
  evolucaoDaObra([ativ('a', '2026-11-02', '2026-11-13', 100), ativ('b', '2026-11-16', '2026-11-20', 0)], SEM_SABADO, HOJE).real, 67)
conferir('pai com filha ativa não conta duas vezes (só a folha)',
  evolucaoDaObra([ativ('pai', '2026-11-09', '2026-11-13', 0), ativ('filha', '2026-11-09', '2026-11-13', 100, { pai_id: 'pai' })], SEM_SABADO, HOJE).real, 100)
conferir('atividade arquivada não conta', evolucaoDaObra([ativ('a', '2026-11-09', '2026-11-13', 100), ativ('b', '2026-11-09', '2026-11-13', 0, { arquivada: true })], SEM_SABADO, HOJE).real, 100)

// ---------- Prazo ----------
conferir('dias até a meta', prazoDaObra({ data_meta_entrega: '2026-11-23' }, HOJE), { dias: 10, meta: '2026-11-23', situacao: 'ok' })
conferir('meta que já passou', prazoDaObra({ data_meta_entrega: '2026-11-10' }, HOJE), { dias: -3, meta: '2026-11-10', situacao: 'vencido' })
conferir('obra sem meta não tem prazo', prazoDaObra({ data_meta_entrega: null }, HOJE), null)
conferir('sem obra não tem prazo', prazoDaObra(null, HOJE), null)

// ---------- Curva S ----------
const plano = [ativ('a', '2026-11-02', '2026-11-13', 50), ativ('b', '2026-11-16', '2026-11-27', 0)]
const curva = curvaS(plano, SEM_SABADO, HOJE)
conferir('sem atividade, sem curva', curvaS([], SEM_SABADO, HOJE), null)
conferir('a curva começa na segunda da primeira atividade, em 0%', [curva.inicio, curva.pontos[0].planejado], ['2026-11-02', 0])
conferir('as semanas vão de segunda em segunda', curva.pontos.slice(1).map((p) => p.semana), ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'])
conferir('o planejado só cresce e termina em 100%', [curva.pontos.every((p, i) => i === 0 || p.planejado >= curva.pontos[i - 1].planejado), curva.pontos.at(-1).planejado], [true, 100])
conferir('hoje cai dentro da curva', curva.hojeDentro, true)
conferir('o ponto de hoje traz o real e o planejado de hoje', [curva.real, curva.planejadoHoje], [25, 50])
conferir('antes do início, hoje é preso à borda', curvaS(plano, SEM_SABADO, '2026-10-01').hoje, '2026-11-02')
conferir('depois do fim, hoje é preso à borda', curvaS(plano, SEM_SABADO, '2027-03-01').hoje, curva.fim)

// ---------- Custo medido ----------
const contratos = [{ id: 'c1', empreiteiro_id: 'e1', tipo: 'Global' }, { id: 'c2', empreiteiro_id: 'e2', tipo: 'Global' }]
const medicoes = [
  { id: 'm1', contrato_id: 'c1', status: 'Aprovada', valor_periodo: 10000, valor_total: 10000, desconto: 0, aprovado_em: '2026-11-12T09:00:00Z' },
  { id: 'm2', contrato_id: 'c1', status: 'Aprovada', valor_periodo: 5000, valor_total: 5000, desconto: 0, aprovado_em: '2026-09-20T09:00:00Z' },
  { id: 'm3', contrato_id: 'c2', status: 'Aprovada', valor_periodo: 7000, valor_total: 7000, desconto: 0, aprovado_em: '2026-11-05T09:00:00Z' },
  { id: 'm4', contrato_id: 'c2', status: 'Aguardando aprovação', valor_periodo: 9000, desconto: 0, aprovado_em: null },
]
const base = { contratos, itens: [], medicoes, avancos: [] }
conferir('soma só as aprovadas', custoMedido(base, { empresa: '', periodo: 'tudo' }, HOJE), { total: 22000, quantidade: 3 })
conferir('filtro de empresa', custoMedido(base, { empresa: 'e1', periodo: 'tudo' }, HOJE), { total: 15000, quantidade: 2 })
conferir('filtro de período: este mês', custoMedido(base, { empresa: '', periodo: 'mes' }, HOJE), { total: 17000, quantidade: 2 })
conferir('empresa e período juntos', custoMedido(base, { empresa: 'e1', periodo: 'mes' }, HOJE), { total: 10000, quantidade: 1 })
conferir('filtro sem nenhuma medição dá zero, não nulo', custoMedido(base, { empresa: 'e9', periodo: 'tudo' }, HOJE), { total: 0, quantidade: 0 })
conferir('obra sem medição nenhuma: painel bloqueado', custoMedido({ ...base, medicoes: [] }, { empresa: '', periodo: 'tudo' }, HOJE), null)

// ---------- PPC geral ----------
const semana = (id, semana_inicio, empreiteiro_id, status) => ({ id, semana_inicio, empreiteiro_id, status })
const programacao = [
  semana('1', '2026-11-09', 'e1', 'Concluída'), semana('2', '2026-11-09', 'e1', 'Não concluída'),
  semana('3', '2026-11-09', 'e2', 'Programada'), semana('4', '2026-10-05', 'e2', 'Concluída'),
]
conferir('PPC geral: a semana que corre é "a concluir"', ppcGeral(programacao, { empresa: '', periodo: 'tudo' }, HOJE),
  { total: 4, concluidas: 2, naoConcluidas: 1, aConcluir: 1, ppc: 50 })
conferir('PPC de uma empresa', ppcGeral(programacao, { empresa: 'e1', periodo: 'tudo' }, HOJE), { total: 2, concluidas: 1, naoConcluidas: 1, aConcluir: 0, ppc: 50 })
conferir('PPC do mês deixa a semana de outubro de fora', ppcGeral(programacao, { empresa: '', periodo: 'mes' }, HOJE).total, 3)
conferir('recorte sem atividade: PPC vazio, não NaN', ppcGeral(programacao, { empresa: 'e9', periodo: 'tudo' }, HOJE), { total: 0, concluidas: 0, naoConcluidas: 0, aConcluir: 0, ppc: null })
conferir('obra que nunca programou: painel bloqueado', ppcGeral([], { empresa: '', periodo: 'tudo' }, HOJE), null)

// ---------- PPC semanal ----------
const prog = [
  semana('1', '2026-10-26', 'e1', 'Concluída'), semana('2', '2026-10-26', 'e2', 'Não concluída'),
  semana('3', '2026-11-02', 'e1', 'Concluída'), semana('4', '2026-11-02', 'e1', 'Concluída'), semana('5', '2026-11-02', 'e2', 'Não concluída'),
  semana('6', '2026-11-09', 'e1', 'Programada'),
]
const ppcDasSemanas = ppcSemanal(prog, { empresa: '', periodo: 'tudo' }, HOJE)
conferir('uma barra por semana, da mais antiga para a mais nova', ppcDasSemanas.map((x) => x.semana), ['2026-10-26', '2026-11-02', '2026-11-09'])
conferir('cada semana traz concluídas, não concluídas e a concluir', ppcDasSemanas.map((x) => [x.concluidas, x.naoConcluidas, x.aConcluir]), [[1, 1, 0], [2, 1, 0], [0, 0, 1]])
conferir('PPC de cada semana', ppcDasSemanas.map((x) => x.ppc), [50, 67, 0])
conferir('PPC semanal respeita a empresa', ppcSemanal(prog, { empresa: 'e2', periodo: 'tudo' }, HOJE).map((x) => [x.semana, x.ppc]), [['2026-10-26', 0], ['2026-11-02', 0]])
// A semana de 26/10 termina no domingo 01/11: cruza o mês, então entra em "Este mês".
conferir('PPC semanal no mês inclui a semana que cruza o dia 1º', ppcSemanal(prog, { empresa: '', periodo: 'mes' }, HOJE).map((x) => x.semana), ['2026-10-26', '2026-11-02', '2026-11-09'])
conferir('PPC semanal nas últimas 4 semanas deixa de fora o que é mais antigo', ppcSemanal([...prog, semana('0', '2026-09-21', 'e1', 'Concluída')], { empresa: '', periodo: '4semanas' }, HOJE).map((x) => x.semana), ['2026-10-26', '2026-11-02', '2026-11-09'])
conferir('filtro sem nenhuma semana: lista vazia, não nulo', ppcSemanal(prog, { empresa: 'e9', periodo: 'tudo' }, HOJE), [])
conferir('obra que nunca programou: painel bloqueado', ppcSemanal([], { empresa: '', periodo: 'tudo' }, HOJE), null)

// ---------- Pareto de causas ----------
const causas = [
  { ...semana('a', '2026-11-02', 'e1', 'Não concluída'), causa: 'Clima' }, { ...semana('b', '2026-11-02', 'e1', 'Não concluída'), causa: 'Material' },
  { ...semana('c', '2026-11-02', 'e2', 'Não concluída'), causa: 'Material' }, { ...semana('d', '2026-11-09', 'e1', 'Não concluída'), causa: 'Material' },
  { ...semana('e', '2026-11-09', 'e1', 'Não concluída'), causa: null }, { ...semana('f', '2026-11-09', 'e1', 'Concluída'), causa: null },
]
const pareto = paretoDeCausas(causas, { empresa: '', periodo: 'tudo' }, HOJE)
conferir('Pareto: conta só o que não foi concluído', pareto.total, 5)
conferir('Pareto: maior causa primeiro; empate em ordem alfabética', pareto.itens.map((i) => [i.causa, i.quantidade]), [['Material', 3], ['Clima', 1], [SEM_CAUSA, 1]])
conferir('Pareto: percentual e acumulado fecham em 100%', pareto.itens.map((i) => [i.percentual, i.acumulado]), [[60, 60], [20, 80], [20, 100]])
conferir('Pareto respeita a empresa', paretoDeCausas(causas, { empresa: 'e2', periodo: 'tudo' }, HOJE).itens.map((i) => i.causa), ['Material'])
conferir('Pareto sem nenhuma falha: total 0 e lista vazia', paretoDeCausas([semana('z', '2026-11-09', 'e1', 'Concluída')], { empresa: '', periodo: 'tudo' }, HOJE), { total: 0, itens: [] })
conferir('Pareto: obra que nunca programou, painel bloqueado', paretoDeCausas([], { empresa: '', periodo: 'tudo' }, HOJE), null)

// ---------- Clima e efetivo ----------
conferir('chuva em qualquer turno é dia de chuva', [climaDoDia('Sol', 'Chuva fraca'), climaDoDia('Chuva forte', 'Sol')], ['chuva', 'chuva'])
conferir('nublado em qualquer turno, sem chuva', climaDoDia('Sol', 'Nublado'), 'nublado')
conferir('só sol é sol', climaDoDia('Sol', 'Sol'), 'sol')
conferir('clima que não foi preenchido não quebra', climaDoDia(null, null), 'sol')
const diarios = [
  { id: 'd3', data: '2026-11-12', clima_manha: 'Sol', clima_tarde: 'Sol' },
  { id: 'd1', data: '2026-10-20', clima_manha: 'Chuva forte', clima_tarde: 'Nublado' },
  { id: 'd2', data: '2026-11-10', clima_manha: 'Chuva fraca', clima_tarde: 'Sol' },
]
const efetivos = [
  { diario_id: 'd1', empreiteiro_id: 'e1', quantidade: 10 }, { diario_id: 'd1', empreiteiro_id: 'e2', quantidade: 5 },
  { diario_id: 'd2', empreiteiro_id: 'e1', quantidade: 20 }, { diario_id: 'd2', empreiteiro_id: 'e2', quantidade: 10 },
  { diario_id: 'd3', empreiteiro_id: 'e1', quantidade: 40 }, { diario_id: 'd3', empreiteiro_id: 'e2', quantidade: 20 },
]
const clima = efetivoEClima(diarios, efetivos, { empresa: '', periodo: 'tudo' }, HOJE)
conferir('dias em ordem de data, com o efetivo somado', clima.dias.map((d) => [d.data, d.efetivo, d.clima]), [['2026-10-20', 15, 'chuva'], ['2026-11-10', 30, 'chuva'], ['2026-11-12', 60, 'sol']])
conferir('média do efetivo, dias de chuva e médias com e sem chuva', [clima.mediaDoEfetivo, clima.diasDeChuva, clima.mediaNaChuva, clima.mediaSemChuva], [35, 2, 23, 60])
conferir('efetivo só da empresa filtrada', efetivoEClima(diarios, efetivos, { empresa: 'e1', periodo: 'tudo' }, HOJE).dias.map((d) => d.efetivo), [10, 20, 40])
// Uma empresa que não foi à obra num dia não puxa a média para zero.
const diarioSemEla = { id: 'd4', data: '2026-11-13', clima_manha: 'Sol', clima_tarde: 'Sol' }
const efetivoDaOutra = [...efetivos, { diario_id: 'd4', empreiteiro_id: 'e2', quantidade: 8 }]
const soE1 = efetivoEClima([...diarios, diarioSemEla], efetivoDaOutra, { empresa: 'e1', periodo: 'tudo' }, HOJE)
conferir('empresa filtrada: o dia sem ela aparece com zero no gráfico', soE1.dias.map((d) => d.efetivo), [10, 20, 40, 0])
conferir('empresa filtrada: a média não conta o dia em que ela não esteve', [soE1.mediaDoEfetivo, soE1.mediaSemChuva, soE1.mediaNaChuva], [23, 40, 15])
conferir('empresa filtrada: os dias de chuva contam todos (é o clima da obra)', soE1.diasDeChuva, 2)
conferir('período: este mês deixa o diário de outubro de fora', efetivoEClima(diarios, efetivos, { empresa: '', periodo: 'mes' }, HOJE).dias.length, 2)
conferir('sem dia de chuva, a média na chuva é vazia (não NaN)', efetivoEClima([diarios[0]], efetivos, { empresa: '', periodo: 'tudo' }, HOJE).mediaNaChuva, null)
conferir('obra sem diário: painel bloqueado', efetivoEClima([], [], { empresa: '', periodo: 'tudo' }, HOJE), null)

// ---------- Contratos ----------
const ct = (id, empreiteiro_id, status, tipo, valor_global = null) => ({ id, numero: id.toUpperCase(), descricao: 'Serviço ' + id, empreiteiro_id, status, tipo, valor_global })
const contratosB = [
  ct('c1', 'e1', 'Aprovado / Ativo', 'Global', 10000), ct('c2', 'e1', 'Aprovado / Ativo', 'Global', 20000), ct('c3', 'e2', 'Aprovado / Ativo', 'Global', 8000),
  ct('c4', 'e2', 'Concluído', 'Global', 4000), ct('c5', 'e3', 'Em Elaboração', null), ct('c6', 'e3', 'Enviado p/ Aprovação', null),
]
const aprov = (id, contrato_id, valor_total) => ({ id, contrato_id, status: 'Aprovada', valor_total, valor_periodo: valor_total, desconto: 0, aprovado_em: '2026-11-05T09:00:00Z' })
const dadosB = {
  contratos: contratosB, itens: [], avancos: [],
  medicoes: [aprov('m1', 'c1', 5000), aprov('m2', 'c2', 5000), aprov('m3', 'c2', 5000), aprov('m4', 'c4', 4000), { ...aprov('m5', 'c3', 3000), status: 'Aguardando aprovação' }],
}
const semFiltroB = { empresa: '', periodo: 'tudo' }
const fluxo = fluxoDosContratos(contratosB, [], semFiltroB)
conferir('fluxo: as 4 etapas, na ordem do Kanban', fluxo.map((f) => f.etapa), ['Em Elaboração', 'Enviado p/ Aprovação', 'Aprovado / Ativo', 'Concluído'])
conferir('fluxo: quantidade e valor de cada etapa', fluxo.map((f) => [f.quantidade, f.valor]), [[1, 0], [1, 0], [3, 38000], [1, 4000]])
conferir('fluxo: contrato sem valor ainda é contado à parte', fluxo.map((f) => f.semValor), [1, 1, 0, 0])
conferir('fluxo respeita a empresa', fluxoDosContratos(contratosB, [], { empresa: 'e2', periodo: 'tudo' }).map((f) => [f.quantidade, f.valor]), [[0, 0], [0, 0], [1, 8000], [1, 4000]])
conferir('fluxo: obra sem contrato, painel bloqueado', fluxoDosContratos([], [], semFiltroB), null)
const matriz = matrizDeEmpreiteiros(dadosB, semFiltroB)
conferir('matriz: só contratos que valem dinheiro, maior valor primeiro', matriz.map((l) => [l.empreiteiro_id, l.contratos, l.valorTotal]), [['e1', 2, 30000], ['e2', 2, 12000]])
conferir('matriz: medido aprovado, saldo e percentual', matriz.map((l) => [l.medido, l.saldo, l.percentual]), [[15000, 15000, 50], [4000, 8000, 33]])
conferir('matriz respeita a empresa', matrizDeEmpreiteiros(dadosB, { empresa: 'e2', periodo: 'tudo' }).map((l) => l.empreiteiro_id), ['e2'])
conferir('matriz: empresa só com contrato em elaboração fica sem linha (lista vazia, não nulo)', matrizDeEmpreiteiros(dadosB, { empresa: 'e3', periodo: 'tudo' }), [])
conferir('matriz: obra sem contrato, painel bloqueado', matrizDeEmpreiteiros({ ...dadosB, contratos: [] }, semFiltroB), null)
const saldo = saldoPorContrato(dadosB, semFiltroB)
conferir('saldo por contrato: só os ativos com saldo, maior primeiro', saldo.map((l) => [l.numero, l.saldo]), [['C2', 10000], ['C3', 8000], ['C1', 5000]])
conferir('saldo: contrato concluído não aparece', saldo.some((l) => l.contrato_id === 'c4'), false)
conferir('saldo: medição que ainda não foi aprovada não abate o saldo', saldo.find((l) => l.contrato_id === 'c3').saldo, 8000)
conferir('saldo: obra sem contrato, painel bloqueado', saldoPorContrato({ ...dadosB, contratos: [] }, semFiltroB), null)

// ---------- Materiais: pedidos ----------
const sup = (id, extra) => ({ id, tipo: 'Insumo por torre', insumo_id: 'in1', descricao: null, fase_id: 'f1', torre_id: 't1', data_necessidade: '2026-12-20', prazo_entrega_dias: 10, criado_em: '2026-11-01', data_pedido: null, data_prometida: null, data_chegada: null, ...extra })
const supr = [
  sup('s1', { data_necessidade: '2026-11-20', prazo_entrega_dias: 10 }), // a pedir, o limite (10/11) já passou: atrasado há 3 dias
  sup('s2', { data_necessidade: '2026-12-20' }), // a pedir, em dia
  sup('s3', { data_necessidade: '2026-11-18', prazo_entrega_dias: 5, data_pedido: '2026-11-06', data_prometida: '2026-11-12' }), // prometeu 12/11, hoje é 13/11: 1 dia
  sup('s4', { data_necessidade: '2026-11-16', prazo_entrega_dias: 5, data_pedido: '2026-11-09', data_prometida: '2026-11-18' }), // promessa 2 dias depois da necessidade
  sup('s5', { data_necessidade: '2026-11-25', data_pedido: '2026-11-10', data_prometida: '2026-11-22' }), // pedido em dia
  sup('s6', { data_necessidade: '2026-11-10', data_pedido: '2026-11-01', data_prometida: '2026-11-08', data_chegada: '2026-11-07' }), // entregue, 6 dias
  sup('s7', { data_necessidade: '2026-11-05', data_pedido: '2026-10-28', data_prometida: '2026-11-04', data_chegada: '2026-11-07' }), // entregue, 10 dias
  sup('s8', { tipo: 'Pacote de compra', insumo_id: null, descricao: 'Esquadrias', data_necessidade: '2027-03-01', prazo_entrega_dias: 90 }),
]
conferir('pedidos por etapa: as 3 etapas, na ordem', pedidosPorEtapa(supr, HOJE).map((p) => p.etapa), ['A pedir', 'Pedido feito', 'Entregue'])
conferir('pedidos por etapa: quantidade e atrasados', pedidosPorEtapa(supr, HOJE).map((p) => [p.quantidade, p.atrasados]), [[3, 1], [3, 2], [2, 0]])
conferir('pedidos: obra sem suprimento, painel bloqueado', pedidosPorEtapa([], HOJE), null)
const atras = suprimentosAtrasados(supr, [{ id: 'in1', nome: 'Cimento CP-II' }], HOJE)
conferir('atrasados: do mais atrasado para o menos', atras.map((a) => [a.id, a.dias]), [['s1', 3], ['s4', 2], ['s3', 1]])
conferir('atrasados: o motivo diz o porquê', atras.map((a) => a.motivo), [
  'devia ter sido pedido até 10/11',
  'promessa de 18/11, depois do dia que faz falta (16/11)',
  'o fornecedor prometeu para 12/11',
])
conferir('atrasados: nome do material pelo insumo', atras[0].material, 'Cimento CP-II')
conferir('atrasados: pacote de compra usa a descrição', suprimentosAtrasados([sup('p', { tipo: 'Pacote de compra', insumo_id: null, descricao: 'Esquadrias', data_necessidade: '2026-11-14', prazo_entrega_dias: 5 })], [], HOJE)[0].material, 'Esquadrias')
conferir('atrasados: nada atrasado, lista vazia (não nulo)', suprimentosAtrasados([supr[1]], [], HOJE), [])
conferir('atrasados: obra sem suprimento, painel bloqueado', suprimentosAtrasados([], [], HOJE), null)

// ---------- Materiais: prazo de entrega ----------
const prazo = prazoDeEntrega(supr, { periodo: 'tudo' }, HOJE)
conferir('prazo de entrega: média dos dias do pedido à chegada', [prazo.media, prazo.entregas], [8, 2])
conferir('tendência: 4 semanas, terminando na semana de hoje', prazo.tendencia.map((t) => t.semana), ['2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09'])
conferir('tendência: média de cada semana (sem entrega fica vazia, não NaN)', prazo.tendencia.map((t) => [t.entregas, t.dias]), [[0, null], [0, null], [2, 8], [0, null]])
const comEntregaAntiga = [...supr, sup('s9', { data_pedido: '2026-09-01', data_prometida: '2026-09-10', data_chegada: '2026-09-12' })]
conferir('o período tira da média a entrega mais antiga', [prazoDeEntrega(comEntregaAntiga, { periodo: 'tudo' }, HOJE).entregas, prazoDeEntrega(comEntregaAntiga, { periodo: 'mes' }, HOJE).entregas, prazoDeEntrega(comEntregaAntiga, { periodo: 'mes' }, HOJE).media], [3, 2, 8])
conferir('sem entrega nenhuma, a média é vazia (não NaN)', prazoDeEntrega([supr[0]], { periodo: 'tudo' }, HOJE).media, null)
conferir('prazo de entrega: obra sem suprimento, painel bloqueado', prazoDeEntrega([], { periodo: 'tudo' }, HOJE), null)

// ---------- Materiais: estoque ----------
const mov = (id, tipo, data) => ({ id, tipo, data })
const movimentos = [mov('1', 'Entrada', '2026-11-10'), mov('2', 'Saída', '2026-11-11'), mov('3', 'Saída', '2026-11-12'), mov('4', 'Estorno', '2026-11-12'), mov('5', 'Entrada', '2026-10-27'), mov('6', 'Transferência', '2026-10-05')]
conferir('estoque: lançamentos por semana, da mais antiga para a mais nova', movimentoDoEstoque(movimentos, { periodo: 'tudo' }, HOJE).map((m) => [m.semana, m.entradas, m.saidas, m.outros]),
  [['2026-10-05', 0, 0, 1], ['2026-10-26', 1, 0, 0], ['2026-11-09', 1, 2, 1]])
conferir('estoque respeita o período', movimentoDoEstoque(movimentos, { periodo: '4semanas' }, HOJE).map((m) => m.semana), ['2026-10-26', '2026-11-09'])
conferir('estoque: filtro sem nenhuma semana, lista vazia (não nulo)', movimentoDoEstoque([mov('1', 'Entrada', '2026-01-05')], { periodo: 'mes' }, HOJE), [])
conferir('estoque sem nenhum lançamento: nada a mostrar', movimentoDoEstoque([], { periodo: 'tudo' }, HOJE), null)

// ---------- Qualidade: conformidade por modelo ----------
const vist = (id, modelo_id, codigo, criada_em, respostas) => ({
  id, modelo_id, modelo_codigo: codigo, modelo_nome: 'Ficha ' + codigo, criada_em,
  grupos: [{ nome: 'G', itens: Object.keys(respostas).map((k) => ({ id: k, titulo: k })) }], respostas,
})
const vistorias = [
  vist('v1', 'm1', 'FVS-01', '2026-11-05', { a: 'OK', b: 'OK', c: 'NC', d: 'N.A.' }), // 2 OK, 1 NC
  vist('v2', 'm1', 'FVS-01', '2026-09-01', { a: 'OK', b: 'OK', c: 'OK' }), // 3 OK (mais antiga)
  vist('v3', 'm2', 'FVS-02', '2026-11-12', { a: 'OK', b: 'NC', c: 'NC' }), // 1 OK, 2 NC
  vist('v4', 'm3', 'FVS-03', '2026-11-12', { a: 'N.A.' }), // nada verificado
]
const conf = conformidadePorModelo(vistorias, { periodo: 'tudo' }, HOJE)
conferir('conformidade: OK ÷ (OK + NC), somando as vistorias do modelo', conf.map((m) => [m.codigo, m.ok, m.nc, m.conformidade, m.vistorias]),
  [['FVS-02', 1, 2, 33, 1], ['FVS-01', 5, 1, 83, 2], ['FVS-03', 0, 0, null, 1]])
conferir('conformidade: a pior ficha primeiro, a sem verificação por último', conf.map((m) => m.codigo), ['FVS-02', 'FVS-01', 'FVS-03'])
conferir('conformidade respeita o período (vistoria mais antiga fica de fora)', conformidadePorModelo(vistorias, { periodo: 'mes' }, HOJE).find((m) => m.codigo === 'FVS-01').conformidade, 67)
conferir('conformidade: filtro que tira tudo, lista vazia (não nulo)', conformidadePorModelo([vistorias[1]], { periodo: 'mes' }, HOJE), [])
conferir('conformidade: obra sem vistoria, painel bloqueado', conformidadePorModelo([], { periodo: 'tudo' }, HOJE), null)

conferir('faixas da conformidade: bom, atenção e ruim', [tomDaConformidade(100), tomDaConformidade(90), tomDaConformidade(89), tomDaConformidade(70), tomDaConformidade(69), tomDaConformidade(0)], ['ok', 'ok', 'atencao', 'atencao', 'ruim', 'ruim'])
conferir('conformidade sem item verificado não tem faixa', tomDaConformidade(null), '')

// ---------- Qualidade: pendências ----------
const pend = (id, empreiteiro_id, local, status, data_vistoria) => ({ id, empreiteiro_id, local, status, data_vistoria })
const pendencias = [
  pend('p1', 'e1', 'Torre 1 · Hall', 'Pendente', '2026-11-04'), pend('p2', 'e1', 'Torre 1 · Hall', 'Em andamento', '2026-11-06'),
  pend('p3', 'e3', 'Torre 2 · Laje', 'Pendente', '2026-11-11'), pend('p4', 'e4', 'Torre 1 · Hall', 'Pendente', '2026-10-01'),
  pend('p5', 'e3', 'Torre 1 · Periferia', 'Resolvido', '2026-11-05'),
]
const porEmpresa = pendenciasPorEmpresa(pendencias, { empresa: '', periodo: 'tudo' }, HOJE)
conferir('por empresa: só o que falta resolver, maior primeiro', [porEmpresa.total, porEmpresa.itens.map((i) => [i.empreiteiro_id, i.quantidade, i.percentual])], [4, [['e1', 2, 50], ['e3', 1, 25], ['e4', 1, 25]]])
conferir('por empresa: pendência resolvida não conta', porEmpresa.itens.some((i) => i.quantidade === 2 && i.empreiteiro_id === 'e3'), false)
conferir('por empresa respeita o filtro de empresa', pendenciasPorEmpresa(pendencias, { empresa: 'e1', periodo: 'tudo' }, HOJE).itens.map((i) => [i.empreiteiro_id, i.percentual]), [['e1', 100]])
conferir('por empresa respeita o período', pendenciasPorEmpresa(pendencias, { empresa: '', periodo: 'mes' }, HOJE).total, 3)
conferir('por empresa: nada em aberto, total 0 e lista vazia', pendenciasPorEmpresa([pendencias[4]], { empresa: '', periodo: 'tudo' }, HOJE), { total: 0, itens: [] })
conferir('por empresa: obra sem pendência, painel bloqueado', pendenciasPorEmpresa([], { empresa: '', periodo: 'tudo' }, HOJE), null)
const porLocal = pendenciasPorLocal(pendencias, { empresa: '', periodo: 'tudo' }, HOJE)
conferir('por local: o local com mais pendência primeiro', porLocal.itens.map((i) => [i.local, i.quantidade]), [['Torre 1 · Hall', 3], ['Torre 2 · Laje', 1]])
conferir('por local: só o local que se sobressai leva destaque', porLocal.itens.map((i) => [i.local, i.destaque]), [['Torre 1 · Hall', true], ['Torre 2 · Laje', false]])
conferir('por local: tudo empatado em 1, nenhum destaque', pendenciasPorLocal([pend('a', 'e1', 'X', 'Pendente', '2026-11-04'), pend('b', 'e1', 'Y', 'Pendente', '2026-11-04')], { empresa: '', periodo: 'tudo' }, HOJE).itens.map((i) => i.destaque), [false, false])
conferir('por local: empate no topo destaca os dois', pendenciasPorLocal([pend('a', 'e1', 'X', 'Pendente', '2026-11-04'), pend('b', 'e1', 'X', 'Pendente', '2026-11-04'), pend('c', 'e1', 'Y', 'Pendente', '2026-11-04'), pend('d', 'e1', 'Y', 'Pendente', '2026-11-04'), pend('e', 'e1', 'Z', 'Pendente', '2026-11-04')], { empresa: '', periodo: 'tudo' }, HOJE).itens.map((i) => [i.local, i.destaque]), [['X', true], ['Y', true], ['Z', false]])
conferir('por local respeita a empresa e o período', pendenciasPorLocal(pendencias, { empresa: 'e1', periodo: 'mes' }, HOJE).itens.map((i) => [i.local, i.quantidade]), [['Torre 1 · Hall', 2]])
conferir('por local: obra sem pendência, painel bloqueado', pendenciasPorLocal([], { empresa: '', periodo: 'tudo' }, HOJE), null)

// ---------- Qualidade: desperdícios do Gemba ----------
const obs = (desperdicios) => ({ desperdicios })
const gemba = desperdiciosDoGemba([obs(['Espera', 'Movimentação']), obs(['Espera']), obs(['Retrabalho'])])
conferir('Gemba: do tipo mais citado para o menos, uma observação conta em cada tipo', gemba.itens.map((i) => [i.tipo, i.quantidade]), [['Espera', 2], ['Retrabalho', 1], ['Movimentação', 1]])
conferir('Gemba: o total é de observações, não de citações', gemba.total, 3)
conferir('Gemba: obra sem observação, painel bloqueado', desperdiciosDoGemba([]), null)
conferir('a classe de cor do desperdício tira acento e espaço', [classeDoDesperdicio('Processo desnecessário'), classeDoDesperdicio('Movimentação'), classeDoDesperdicio('Espera')],
  ['gb-t-processo-desnecessario', 'gb-t-movimentacao', 'gb-t-espera'])

// ---------- Texto do bloqueio ----------
conferir('todo bloqueio diz de qual módulo faltam dados', Object.values(BLOQUEIO).every((t) => /módulo [A-ZÇ]/.test(t)), true)

// ---------- Quem vê ----------
const todos = ['gerente', 'planejador', 'assistente', 'administrativo', 'almoxarife', 'mestre', 'diretoria', 'cliente']
conferir('Relatórios no menu de gerente, planejador e diretoria', todos.filter((r) => menuDoPerfil(r).includes('relatorios')), ['gerente', 'planejador', 'diretoria'])
conferir('a permissão de ver bate com o menu', todos.filter(pode.verRelatorios), ['gerente', 'planejador', 'diretoria'])
conferir('quem vê Relatórios também pode ver valores (o painel de custo é dele)', todos.filter(pode.verRelatorios).every(pode.verValores), true)

// ---------- Com os dados de exemplo ----------
const da = (lista, obra) => lista.filter((l) => l.obra_id === obra)
const rm = evolucaoDaObra(da(mock.mockPlanejamentoAtividades, 'o1'), { sabado: false, feriados: [] }, HOJE)
conferir('RM-01: evolução em % válidos, sem NaN', [rm.real, rm.planejado].every((n) => Number.isInteger(n) && n >= 0 && n <= 100), true)
conferir('CM-02 tem planejamento próprio', evolucaoDaObra(da(mock.mockPlanejamentoAtividades, 'o2'), { sabado: false, feriados: [] }, HOJE) !== null, true)
conferir('RM-01: PPC geral da Programação existe', ppcGeral(da(mock.mockAtividadesSemana, 'o1'), { empresa: '', periodo: 'tudo' }, HOJE).total, 33)

const semanasRm = ppcSemanal(da(mock.mockAtividadesSemana, 'o1'), { empresa: '', periodo: 'tudo' }, HOJE)
conferir('RM-01 tem 8 semanas de programação, e o PPC fica entre 0 e 100', [semanasRm.length, semanasRm.every((x) => x.ppc >= 0 && x.ppc <= 100)], [8, true])
conferir('RM-01: o Pareto tem causas variadas, Material em primeiro', paretoDeCausas(da(mock.mockAtividadesSemana, 'o1'), { empresa: '', periodo: 'tudo' }, HOJE).itens.map((i) => i.causa),
  ['Material', 'Clima', 'Mão de obra', 'Equipamento', 'Projeto'])
const climaRm = efetivoEClima(da(mock.mockDiarios, 'o1'), da(mock.mockDiarioEfetivos, 'o1'), { empresa: '', periodo: 'tudo' }, HOJE)
conferir('RM-01 tem 10+ diários, com sol, nublado e chuva', [climaRm.dias.length >= 10, new Set(climaRm.dias.map((d) => d.clima)).size], [true, 3])
conferir('RM-01: o efetivo cai nos dias de chuva', climaRm.mediaNaChuva < climaRm.mediaSemChuva, true)
conferir('CM-02 também tem diário, com efetivo próprio', efetivoEClima(da(mock.mockDiarios, 'o2'), da(mock.mockDiarioEfetivos, 'o2'), { empresa: '', periodo: 'tudo' }, HOJE).dias.length > 0, true)

// ---- com os dados de exemplo
const rmContratos = { contratos: da(mock.mockContratos, 'o1'), itens: da(mock.mockContratoItens, 'o1'), medicoes: da(mock.mockMedicoes, 'o1'), avancos: da(mock.mockAvancos, 'o1') }
conferir('RM-01: o fluxo tem contrato em cada etapa', fluxoDosContratos(rmContratos.contratos, rmContratos.itens, { empresa: '', periodo: 'tudo' }).map((f) => f.quantidade > 0), [true, true, true, true])
const matrizRm = matrizDeEmpreiteiros(rmContratos, { empresa: '', periodo: 'tudo' })
conferir('RM-01: a matriz tem percentuais e saldos válidos, sem NaN', matrizRm.every((l) => Number.isFinite(l.percentual) && Number.isFinite(l.saldo) && l.percentual >= 0 && l.percentual <= 100), true)
conferir('RM-01: o saldo por contrato fecha com a matriz (só ativos)', saldoPorContrato(rmContratos, { empresa: '', periodo: 'tudo' }).every((l) => l.saldo > 0), true)
const supRm = da(mock.mockSuprimentos, 'o1')
conferir('RM-01: pedidos por etapa somam todos os suprimentos', pedidosPorEtapa(supRm, HOJE).reduce((t, p) => t + p.quantidade, 0), supRm.length)
conferir('RM-01: tem suprimento atrasado', suprimentosAtrasados(supRm, da(mock.mockInsumos, 'o1'), HOJE).length > 0, true)
conferir('RM-01: o prazo médio de entrega é um número', Number.isInteger(prazoDeEntrega(supRm, { periodo: 'tudo' }, HOJE).media), true)
conferir('RM-01 tem lançamento de estoque; CM-02 não', [movimentoDoEstoque(da(mock.mockMovimentosEstoque, 'o1'), { periodo: 'tudo' }, HOJE) !== null, movimentoDoEstoque(da(mock.mockMovimentosEstoque, 'o2'), { periodo: 'tudo' }, HOJE)], [true, null])

// ---- Qualidade com os dados de exemplo
const confRm = conformidadePorModelo(da(mock.mockFvsVistorias, 'o1'), { periodo: 'tudo' }, HOJE)
conferir('RM-01: as duas fichas FVS aparecem, com % válidos', [confRm.length, confRm.every((m) => m.conformidade === null || (m.conformidade >= 0 && m.conformidade <= 100))], [2, true])
conferir('RM-01: pendências em 3 empresas', pendenciasPorEmpresa(da(mock.mockPendencias, 'o1'), { empresa: '', periodo: 'tudo' }, HOJE).itens.length, 3)
conferir('RM-01: o Gemba cobre os 7 tipos de desperdício', desperdiciosDoGemba(da(mock.mockGembaObservacoes, 'o1')).itens.length, 7)
conferir('CM-02 tem pendência, ficha e Gemba próprios',
  [pendenciasPorLocal(da(mock.mockPendencias, 'o2'), { empresa: '', periodo: 'tudo' }, HOJE).total, conformidadePorModelo(da(mock.mockFvsVistorias, 'o2'), { periodo: 'tudo' }, HOJE).length, desperdiciosDoGemba(da(mock.mockGembaObservacoes, 'o2')).total],
  [2, 1, 2])

console.log(`${ok}/${tot} — relatórios (executivo, ritmo, contratos, materiais e qualidade)`)
process.exit(ok === tot ? 0 : 1)
