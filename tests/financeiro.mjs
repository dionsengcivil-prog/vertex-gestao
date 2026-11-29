// Orçamento e Financeiro: validação, leitura da planilha, as contas por fase e torre,
// quem vê o quê e a separação entre obras.
import * as dados from '../src/lib/dados.js'
import { lerCsvDoOrcamento, numeroBR, previstoDasLinhas, previstoDeInsumos, resumoDeNotas, resumoFinanceiro, temNumeros, tomDoUso, usoDoCusto, validarLinhaDoOrcamento } from '../src/lib/financeiro.js'
import { apropriacao } from '../src/lib/estoque.js'
import { menuDoPerfil } from '../src/lib/perfis.js'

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

const gerente = { id: 'p1', role: 'gerente' }
const planejador = { id: 'p2', role: 'planejador' }
const assistente = { id: 'p3', role: 'assistente' }
const administrativo = { id: 'p4', role: 'administrativo' }
const almoxarife = { id: 'p5', role: 'almoxarife' }
const entrar = (pessoa, obra = 'o1') => { dados.definirUsuarioAtual(pessoa); dados.definirObraAtual(obra) }
const SEM_PERMISSAO = 'Seu perfil não pode fazer isso.'
const campos = (r, lista) => lista.map((c) => r[c])

// ---------- Regras puras: linha e planilha ----------
const linha = { fase_id: 'f1', categoria: 'Mão de obra', valor_previsto: 100 }
conferir('linha válida passa', validarLinhaDoOrcamento(linha), null)
conferir('sem fase é recusada', Boolean(validarLinhaDoOrcamento({ ...linha, fase_id: '' })), true)
conferir('categoria fora da lista é recusada', Boolean(validarLinhaDoOrcamento({ ...linha, categoria: 'Imposto' })), true)
conferir('Material sem insumo é recusado', Boolean(validarLinhaDoOrcamento({ ...linha, categoria: 'Material' })), true)
conferir('insumo fora de Material é recusado', Boolean(validarLinhaDoOrcamento({ ...linha, insumo_id: 'in1' })), true)
conferir('valor zero é recusado', Boolean(validarLinhaDoOrcamento({ ...linha, valor_previsto: 0 })), true)
conferir('quantidade negativa é recusada', Boolean(validarLinhaDoOrcamento({ ...linha, quantidade_prevista: -1 })), true)
conferir('número brasileiro com milhar e vírgula', [numeroBR('1.234.567,89'), numeroBR('R$ 33,5'), numeroBR('1234.5'), numeroBR('2.800.000'), Number.isNaN(numeroBR('abc'))], [1234567.89, 33.5, 1234.5, 2800000, true])

const cadastro = {
  fases: [{ id: 'f1', nome: 'Fase 1' }, { id: 'f2', nome: 'Fase 2' }],
  torres: [{ id: 't1', nome: 'Torre 1', fase_id: 'f1' }, { id: 't3', nome: 'Torre 3', fase_id: 'f2' }],
  insumos: [{ id: 'in2', nome: 'Cimento CP-II' }],
}
const csv = [
  'Fase;Torre;Categoria;Insumo;Quantidade_prevista;Valor_previsto',
  'Fase 1;;Receita;;;42.000.000,00',
  'fase 1;torre 1;material;cimento cp-ii;200;6.600,00',
  'Fase 1;Torre 3;Mão de obra;;;100',
  'Fase 9;;Outros;;;1',
  'Fase 2;;Mao de obra;;;2.800.000',
].join('\r\n')
const lido = lerCsvDoOrcamento(csv, cadastro)
conferir('planilha: lê as linhas boas, sem ligar para acento e maiúscula', lido.linhas, [
  { fase_id: 'f1', torre_id: null, categoria: 'Receita', insumo_id: null, quantidade_prevista: null, valor_previsto: 42000000 },
  { fase_id: 'f1', torre_id: 't1', categoria: 'Material', insumo_id: 'in2', quantidade_prevista: 200, valor_previsto: 6600 },
  { fase_id: 'f2', torre_id: null, categoria: 'Mão de obra', insumo_id: null, quantidade_prevista: null, valor_previsto: 2800000 },
])
conferir('planilha: diz a linha e o motivo de cada erro', lido.erros, ['Linha 4: torre "Torre 3" não existe na Fase 1', 'Linha 5: fase "Fase 9" não existe nesta obra'])
conferir('planilha com vírgula como separador também serve',
  lerCsvDoOrcamento('fase,torre,categoria,insumo,quantidade_prevista,valor_previsto\nFase 2,,Outros,,,10.5', cadastro).linhas[0].valor_previsto, 10.5)
conferir('planilha salva pelo Excel (com BOM no começo) é lida', lerCsvDoOrcamento(String.fromCharCode(0xFEFF) + 'fase;torre;categoria;insumo;quantidade_prevista;valor_previsto\nFase 2;;Outros;;;10', cadastro).linhas.length, 1)
conferir('planilha sem coluna obrigatória é recusada inteira',
  lerCsvDoOrcamento('fase;categoria;valor_previsto\nFase 1;Receita;10', cadastro).erros, ['Faltam as colunas: torre, insumo, quantidade_prevista.'])

// ---------- Regras puras: as contas ----------
const conta = resumoFinanceiro({
  fases: [{ id: 'f1' }], torres: [{ id: 'ta', fase_id: 'f1' }, { id: 'tb', fase_id: 'f1' }],
  orcamentos: [{ fase_id: 'f1', torre_id: null, categoria: 'Receita', valor_previsto: 1000 }, { fase_id: 'f1', torre_id: 'ta', categoria: 'Mão de obra', valor_previsto: 500 }],
  contratos: [{ id: 'c', status: 'Aprovado / Ativo' }],
  // contratado 300 em ta e 100 em tb; medido 200 → 150 em ta e 50 em tb
  itens: [{ contrato_id: 'c', torre_id: 'ta', quantidade_contratada: 3, preco_unitario: 100 }, { contrato_id: 'c', torre_id: 'tb', quantidade_contratada: 1, preco_unitario: 100 }],
  medicoes: [{ contrato_id: 'c', status: 'Aprovada', valor_total: 120, aprovado_em: '2026-10-30T10:00:00Z' }, { contrato_id: 'c', status: 'Aprovada', valor_total: 80, aprovado_em: '2026-11-02' }, { contrato_id: 'c', status: 'Em preparo', valor_total: null }],
  notas: [{ fase_id: 'f1', status: 'Validada', valor_total: 30, validada_em: '2026-11-05' }, { fase_id: 'f1', status: 'Lançada', valor_total: 20 }],
  desde: '2026-11-01',
})[0]
const COLS = ['receita', 'custo', 'comprometido', 'incorrido', 'incorridoNoPeriodo', 'estimado', 'saldo']
conferir('fase: comprometido = contrato a medir + nota não validada; incorrido = medido + nota validada',
  campos(conta, COLS), [1000, 500, 220, 230, 110, 450, 50])
conferir('torre A leva 3/4 do contrato', campos(conta.torres[0], ['torre_id', 'comprometido', 'incorrido', 'incorridoNoPeriodo']), ['ta', 150, 150, 60])
conferir('torre B leva 1/4 do contrato', campos(conta.torres[1], ['torre_id', 'comprometido', 'incorrido']), ['tb', 50, 50])
conferir('nota e orçamento da fase inteira ficam em "sem torre"', campos(conta.semTorre, ['receita', 'comprometido', 'incorrido']), [1000, 20, 30])
conferir('contrato encerrado não compromete mais nada',
  resumoFinanceiro({ fases: [{ id: 'f1' }], torres: [{ id: 'ta', fase_id: 'f1' }], orcamentos: [], contratos: [{ id: 'c', status: 'Encerrado' }],
    itens: [{ contrato_id: 'c', torre_id: 'ta', quantidade_contratada: 1, preco_unitario: 100 }], medicoes: [], notas: [] })[0].comprometido, 0)
conferir('resumo de notas por fase', resumoDeNotas({ fases: [{ id: 'f1' }], notas: [{ fase_id: 'f1', status: 'Validada', valor_total: 30, validada_em: '2026-10-01' }, { fase_id: 'f1', status: 'Divergente', valor_total: 20 }], desde: '2026-11-01' }),
  [{ fase_id: 'f1', comprometido: 20, incorrido: 30, incorridoNoPeriodo: 0 }])
const previstos = previstoDeInsumos([{ categoria: 'Material', insumo_id: 'a', torre_id: 't1', quantidade_prevista: 20 }, { categoria: 'Material', insumo_id: 'a', torre_id: null, quantidade_prevista: 99 }, { categoria: 'Receita', insumo_id: null, torre_id: 't1', quantidade_prevista: 5 }])
conferir('previsto de insumo: só Material com torre, só quantidade', previstos, { 'a|t1': 20 })
const movs = [{ insumo_id: 'a', tipo: 'Saída', quantidade: 25, torre_id: 't1' }, { insumo_id: 'b', tipo: 'Saída', quantidade: 90, torre_id: 't1' }]
conferir('apropriação: quem tem previsto vem primeiro, com o desvio', apropriacao(movs, { previstos }).map((l) => [l.insumo_id, l.previsto, l.desvio]), [['a', 20, 5], ['b', null, null]])

// ---------- Quem vê ----------
conferir('Orçamento só no menu do gerente', ['gerente', 'planejador', 'assistente', 'administrativo', 'almoxarife', 'mestre', 'diretoria', 'cliente'].filter((r) => menuDoPerfil(r).includes('orcamento')), ['gerente'])
conferir('Financeiro no menu de gerente, planejador e administrativo', ['gerente', 'planejador', 'assistente', 'administrativo', 'almoxarife', 'mestre', 'diretoria', 'cliente'].filter((r) => menuDoPerfil(r).includes('financeiro')), ['gerente', 'planejador', 'administrativo'])
entrar(planejador)
conferir('planejador não abre o orçamento', (await dados.carregarOrcamento()).erro, SEM_PERMISSAO)
entrar(assistente)
conferir('assistente não lê o financeiro', (await dados.carregarFinanceiro()).erro, SEM_PERMISSAO)
entrar(almoxarife)
conferir('almoxarife não lê o financeiro', (await dados.carregarFinanceiro()).erro, SEM_PERMISSAO)
const { data: doAlmox } = await dados.carregarEstoque()
conferir('o Estoque recebe a quantidade prevista e nenhum valor do orçamento', [doAlmox.previstos, JSON.stringify(doAlmox).includes('valor')], [{ 'in1|t1': 120000, 'in2|t1': 200, 'in2|t2': 300 }, false])
entrar(administrativo)
const { data: doAdm } = await dados.carregarFinanceiro()
conferir('administrativo recebe só notas por fase', doAdm, { completo: false, fases: [
  { fase_id: 'f1', comprometido: 198300, incorrido: 21450, incorridoNoPeriodo: 21450 },
  { fase_id: 'f2', comprometido: 9750, incorrido: 0, incorridoNoPeriodo: 0 },
] })
conferir('nada de receita, custo ou contrato chega ao administrativo', /receita|custo|contrato|empreiteiro/.test(JSON.stringify(doAdm)), false)

// ---------- Os números da obra de exemplo ----------
entrar(planejador)
const { data: fin } = await dados.carregarFinanceiro('2026-11-01')
const [f1, f2] = fin.fases
conferir('Fase 1: receita, custo, comprometido, incorrido, no mês, estimado e saldo',
  campos(f1, COLS), [42000000, 7832500, 3080400, 2157350, 1888450, 5237750, 2594750]) // Drywall (CT-006): +30.000 ao entrar ativo; 12.000 já medidos (boletim nº 1, em nov/26) saem do comprometido e vão para o incorrido
conferir('Fase 2: só a nota a validar e o orçamento', campos(f2, ['receita', 'custo', 'comprometido', 'incorrido']), [30000000, 2800000, 9750, 0])
const somaDasPartes = (c) => Math.round((f1.torres.reduce((s, t) => s + t[c], 0) + f1.semTorre[c]) * 100) / 100
conferir('a fase é a soma das torres com o "sem torre", sem sobrar centavo', ['custo', 'comprometido', 'incorrido'].map(somaDasPartes), [f1.custo, f1.comprometido, f1.incorrido])
conferir('por empreiteiro: contratado, medido e saldo do CT-001', campos(fin.porEmpreiteiro.find((c) => c.numero === 'CT-001'), ['contratado', 'medido', 'saldo']), [1710000, 842300, 867700])
conferir('planejador lê, mas não edita orçamento', (await dados.salvarLinhaDoOrcamento(linha)).erro, SEM_PERMISSAO)

// ---------- Gerente edita o orçamento ----------
entrar(gerente)
const { data: orc } = await dados.carregarOrcamento()
conferir('gerente vê as 9 linhas da obra 1', orc.linhas.length, 9)
const { data: nova } = await dados.salvarLinhaDoOrcamento({ fase_id: 'f2', torre_id: 't4', categoria: 'Material', insumo_id: 'in2', quantidade_prevista: '150', valor_previsto: '4950' })
conferir('nova linha nasce na obra em uso, com números', [nova.obra_id, nova.quantidade_prevista, nova.valor_previsto], ['o1', 150, 4950])
conferir('torre de outra fase é recusada', Boolean((await dados.salvarLinhaDoOrcamento({ ...linha, torre_id: 't3' })).erro), true)
conferir('editar troca o valor', (await dados.salvarLinhaDoOrcamento({ id: nova.id, fase_id: 'f2', torre_id: 't4', categoria: 'Material', insumo_id: 'in2', quantidade_prevista: 150, valor_previsto: 5000 })).data.valor_previsto, 5000)
conferir('trocar de Material para Outros apaga o insumo da linha', (await dados.salvarLinhaDoOrcamento({ id: nova.id, fase_id: 'f2', categoria: 'Outros', insumo_id: 'in2', valor_previsto: 10 })).data.insumo_id, null)
await dados.excluirLinhaDoOrcamento(nova.id)
conferir('excluir tira a linha', (await dados.carregarOrcamento()).data.linhas.length, 9)
conferir('importar com uma linha errada não grava nada', Boolean((await dados.importarOrcamento([linha, { ...linha, categoria: 'X' }])).erro), true)
conferir('e as 9 linhas continuam', (await dados.carregarOrcamento()).data.linhas.length, 9)
conferir('importar substitui o orçamento inteiro', (await dados.importarOrcamento([linha, { ...linha, fase_id: 'f2' }])).data.importadas, 2)
conferir('importar de novo não duplica', [(await dados.importarOrcamento([linha, { ...linha, fase_id: 'f2' }])).data.importadas, (await dados.carregarOrcamento()).data.linhas.length], [2, 2])

// ---------- Multi-obra ----------
entrar(gerente, 'o2')
const { data: fin2 } = await dados.carregarFinanceiro()
conferir('na obra 2 só há a fase de lá, com os números de lá', [fin2.fases.length, ...campos(fin2.fases[0], ['receita', 'custo', 'comprometido', 'incorrido'])],
  [1, 8500000, 600000, 342000 - 54000 + 30600, 54000])
conferir('a obra 2 continua com as 2 linhas dela depois da importação na obra 1', (await dados.carregarOrcamento()).data.linhas.length, 2)
conferir('na obra 2, linha da obra 1 não se exclui', (await dados.excluirLinhaDoOrcamento('or3')).erro, 'Linha não encontrada nesta obra.')
const { data: painel } = await dados.carregarPainel()
conferir('o bloco 4 do painel traz a fase da obra 2', painel.financeiro.map((f) => f.fase_id), ['f3'])

// Regras que as telas Painel, Financeiro e Orçamento pedem à lib.
conferir('uso do custo em %', usoDoCusto({ custo: 200, estimado: 50 }), 25)
conferir('sem custo previsto, uso zero e barra neutra', [usoDoCusto({ custo: 0, estimado: 10 }), tomDoUso({ custo: 0, estimado: 10 })], [0, ''])
conferir('cor da barra: até 90% verde, acima âmbar, passou vermelho',
  [tomDoUso({ custo: 100, estimado: 90 }), tomDoUso({ custo: 100, estimado: 91 }), tomDoUso({ custo: 100, estimado: 101 })], ['ok', 'warn', 'bad'])
conferir('fase sem nenhum número fica de fora', [temNumeros({ receita: 0, custo: 0, comprometido: 0, incorrido: 0 }), temNumeros({ incorrido: 5 })], [false, true])
conferir('receita e custo previstos de um conjunto de linhas',
  previstoDasLinhas([{ categoria: 'Receita', valor_previsto: 1000 }, { categoria: 'Material', valor_previsto: 0.1 }, { categoria: 'Outros', valor_previsto: 0.2 }]),
  { receita: 1000, custo: 0.3 })

console.log(`${ok}/${tot} — financeiro`)
process.exit(ok === tot ? 0 : 1)
