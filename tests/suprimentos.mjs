// Cronograma de suprimentos: etapa e situação pelas datas, ordem, números do topo,
// quem pode o quê e a separação entre obras.
import * as dados from '../src/lib/dados.js'
import {
  acoesDoSuprimento, atrasoDaChegada, dataQueImporta, diasNaEtapa, etapaDoSuprimento, leadTime, limiteParaPedir,
  ordenarSuprimentos, resumoDoCronograma, situacaoDoSuprimento, validarSuprimento,
} from '../src/lib/suprimentos.js'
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
const mestre = { id: 'p6', role: 'mestre' }
const entrar = (pessoa, obra = 'o1') => { dados.definirUsuarioAtual(pessoa); dados.definirObraAtual(obra) }
const SEM_PERMISSAO = 'Seu perfil não pode fazer isso.'
const HOJE = '2026-11-13'

// ---------- Regras puras ----------
const linha = (extra) => ({ tipo: 'Insumo por torre', data_necessidade: '2026-11-30', prazo_entrega_dias: 10, criado_em: '2026-11-01', data_pedido: null, data_prometida: null, data_chegada: null, ...extra })

conferir('limite = necessidade − prazo', limiteParaPedir(linha()), '2026-11-20')
conferir('sem pedido: A pedir', etapaDoSuprimento(linha()), 'A pedir')
conferir('com pedido: Pedido feito', etapaDoSuprimento(linha({ data_pedido: '2026-11-10', data_prometida: '2026-11-20' })), 'Pedido feito')
conferir('com chegada: Entregue', etapaDoSuprimento(linha({ data_pedido: '2026-11-10', data_prometida: '2026-11-20', data_chegada: '2026-11-12' })), 'Entregue')

conferir('a pedir com limite vencido: Atrasado', situacaoDoSuprimento(linha({ data_necessidade: '2026-11-20' }), HOJE), 'Atrasado')
conferir('a pedir com limite hoje: Atenção', situacaoDoSuprimento(linha({ data_necessidade: '2026-11-23' }), HOJE), 'Atenção')
conferir('a pedir com limite em 7 dias: Atenção', situacaoDoSuprimento(linha({ data_necessidade: '2026-11-30' }), HOJE), 'Atenção')
conferir('a pedir com limite em 8 dias: Em dia', situacaoDoSuprimento(linha({ data_necessidade: '2026-12-01' }), HOJE), 'Em dia')
conferir('pedido que passou da prometida: Atrasado',
  situacaoDoSuprimento(linha({ data_pedido: '2026-11-05', data_prometida: '2026-11-12' }), HOJE), 'Atrasado')
conferir('pedido prometido depois da necessidade: Atrasado',
  situacaoDoSuprimento(linha({ data_necessidade: '2026-11-16', data_pedido: '2026-11-05', data_prometida: '2026-11-18' }), HOJE), 'Atrasado')
conferir('pedido prometido para hoje: Em dia',
  situacaoDoSuprimento(linha({ data_pedido: '2026-11-05', data_prometida: '2026-11-13' }), HOJE), 'Em dia')
conferir('entregue não tem situação', situacaoDoSuprimento(linha({ data_pedido: '2026-11-05', data_prometida: '2026-11-12', data_chegada: '2026-11-12' }), HOJE), null)

conferir('chegou antes da necessidade: no prazo', atrasoDaChegada(linha({ data_chegada: '2026-11-30' })), 'no prazo')
conferir('chegou 2 dias depois', atrasoDaChegada(linha({ data_chegada: '2026-12-02' })), '2 dias depois da necessidade')
conferir('data que importa: pedir até', dataQueImporta(linha()), { rotulo: 'pedir até', data: '2026-11-20' })
conferir('dias na etapa A pedir contam da criação', diasNaEtapa(linha(), HOJE), 12)
conferir('dias na etapa Pedido feito contam do pedido', diasNaEtapa(linha({ data_pedido: '2026-11-10', data_prometida: '2026-11-20' }), HOJE), 3)
conferir('lead time do pedido à chegada', leadTime(linha({ data_pedido: '2026-11-01', data_chegada: '2026-11-07' })), 6)

conferir('insumo sem torre é recusado', validarSuprimento(linha({ insumo_id: 'in1', quantidade: 10, fase_id: 'f1' })), 'No insumo por torre, escolha a torre.')
conferir('quantidade zero é recusada', validarSuprimento(linha({ insumo_id: 'in1', quantidade: 0, fase_id: 'f1', torre_id: 't1' })), 'A quantidade precisa ser maior que zero.')
conferir('prazo com vírgula é recusado', validarSuprimento(linha({ insumo_id: 'in1', quantidade: 10, fase_id: 'f1', torre_id: 't1', prazo_entrega_dias: 2.5 })),
  'O prazo de entrega é um número inteiro de dias, zero ou mais.')
conferir('pacote sem descrição é recusado', validarSuprimento({ ...linha(), tipo: 'Pacote de compra', fase_id: 'f1' }),
  'Descreva o pacote de compra (ex.: Esquadrias de alumínio · Fase 1).')
conferir('pacote sem torre passa', validarSuprimento({ ...linha(), tipo: 'Pacote de compra', descricao: 'Elevadores', fase_id: 'f1' }), null)

const ordem = ordenarSuprimentos([
  { id: 'emdia', ...linha({ data_necessidade: '2026-12-20' }) },
  { id: 'atrasado', ...linha({ data_pedido: '2026-11-05', data_prometida: '2026-11-12', data_necessidade: '2027-01-30' }) },
  { id: 'atencao', ...linha({ data_necessidade: '2026-11-25' }) },
], HOJE).map((s) => s.id)
conferir('atrasado primeiro, depois menor limite', ordem, ['atrasado', 'atencao', 'emdia'])

conferir('quem faz o quê numa linha A pedir', {
  planejador: acoesDoSuprimento(linha(), 'planejador'),
  administrativo: acoesDoSuprimento(linha(), 'administrativo'),
  almoxarife: acoesDoSuprimento(linha(), 'almoxarife'),
  mestre: acoesDoSuprimento(linha(), 'mestre'),
}, {
  planejador: { editar: true, excluir: false, registrarPedido: true, desfazerPedido: false, registrarChegada: false, desfazerChegada: false },
  administrativo: { editar: false, excluir: false, registrarPedido: true, desfazerPedido: false, registrarChegada: false, desfazerChegada: false },
  almoxarife: { editar: false, excluir: false, registrarPedido: false, desfazerPedido: false, registrarChegada: false, desfazerChegada: false },
  mestre: { editar: false, excluir: false, registrarPedido: false, desfazerPedido: false, registrarChegada: false, desfazerChegada: false },
})

// ---------- Menu ----------
conferir('Suprimentos no menu de quem vê', ['gerente', 'planejador', 'assistente', 'administrativo', 'almoxarife', 'mestre'].map((r) => menuDoPerfil(r).includes('suprimentos')), [true, true, true, true, true, true])
conferir('Suprimentos fora do menu da diretoria e do cliente', ['diretoria', 'cliente'].map((r) => menuDoPerfil(r).includes('suprimentos')), [false, false])

// ---------- Camada de dados, com os exemplos ----------
entrar(gerente)
let r = await dados.carregarSuprimentos()
conferir('RM-01 tem 10 linhas', r.data.suprimentos.length, 10)
conferir('números do topo na RM-01', resumoDoCronograma(r.data.suprimentos, HOJE), { atrasados: 3, paraPedirEm7Dias: 1, aguardandoChegada: 3 })
conferir('nenhum fornecedor carrega CNPJ nem valor', Object.keys(r.data.fornecedores[0]), ['id', 'nome'])

entrar(gerente, 'o2')
r = await dados.carregarSuprimentos()
conferir('CM-02 tem só as suas 2 linhas', r.data.suprimentos.map((s) => s.id), ['su10', 'su11'])

// Criar na CM-02 não aparece na RM-01.
r = await dados.salvarSuprimento({ tipo: 'Insumo por torre', insumo_id: 'in5', quantidade: '500', fase_id: 'f3', torre_id: 'ba', data_necessidade: '2026-12-15', prazo_entrega_dias: '5' })
conferir('linha nova nasce A pedir, na obra em uso', [r.erro, r.data.obra_id, etapaDoSuprimento(r.data), r.data.criado_por_id], [null, 'o2', 'A pedir', 'p1'])
const novaO2 = r.data.id
entrar(gerente)
r = await dados.carregarSuprimentos()
conferir('a linha da CM-02 não aparece na RM-01', r.data.suprimentos.some((s) => s.id === novaO2), false)
conferir('editar linha de outra obra é recusado', (await dados.salvarSuprimento({ id: novaO2, tipo: 'Insumo por torre' })).erro, 'Suprimento não encontrado nesta obra.')
conferir('torre de outra obra é recusada', (await dados.salvarSuprimento({ tipo: 'Insumo por torre', insumo_id: 'in1', quantidade: 1, fase_id: 'f1', torre_id: 'ba', data_necessidade: '2026-12-01', prazo_entrega_dias: 1 })).erro,
  'Esta torre não é da fase escolhida.')
conferir('insumo de outra obra é recusado', (await dados.salvarSuprimento({ tipo: 'Insumo por torre', insumo_id: 'in5', quantidade: 1, fase_id: 'f1', torre_id: 't1', data_necessidade: '2026-12-01', prazo_entrega_dias: 1 })).erro,
  'Insumo não encontrado nesta obra.')

// Insumo novo pelo formulário.
r = await dados.salvarSuprimento({ tipo: 'Insumo por torre', novo_insumo: 'Telha cerâmica', unidade: 'un', quantidade: 800, fase_id: 'f1', torre_id: 't1', data_necessidade: '2026-12-10', prazo_entrega_dias: 15 })
conferir('insumo novo é criado junto', r.erro, null)
r = await dados.carregarSuprimentos()
conferir('insumo novo entra na lista da obra', r.data.insumos.some((i) => i.nome === 'Telha cerâmica'), true)

// Pedido, chegada e desfazer.
entrar(administrativo)
conferir('administrativo não cria linha', (await dados.salvarSuprimento({ tipo: 'Pacote de compra', descricao: 'X', fase_id: 'f1', data_necessidade: '2026-12-01', prazo_entrega_dias: 1 })).erro, SEM_PERMISSAO)
conferir('pedido no futuro é recusado', (await dados.registrarPedido('su2', { fornecedor_id: 'fo2', data_pedido: '2026-11-14', data_prometida: '2026-11-20' })).erro, 'A data do pedido não pode ser no futuro.')
conferir('prometida antes do pedido é recusada', (await dados.registrarPedido('su2', { fornecedor_id: 'fo2', data_pedido: '2026-11-13', data_prometida: '2026-11-12' })).erro, 'A data prometida não pode ser antes da data do pedido.')
r = await dados.registrarPedido('su2', { novo_fornecedor: 'Cimentos Leste', data_pedido: '2026-11-13', data_prometida: '2026-11-25' })
conferir('administrativo registra o pedido', [r.erro, etapaDoSuprimento(r.data), r.data.pedido_por_id], [null, 'Pedido feito', 'p4'])
conferir('pedido não se registra duas vezes', (await dados.registrarPedido('su2', { fornecedor_id: 'fo2', data_pedido: '2026-11-13', data_prometida: '2026-11-25' })).erro, 'O pedido desta linha já foi registrado.')
conferir('administrativo não registra chegada', (await dados.registrarChegada('su2', { data_chegada: '2026-11-13' })).erro, SEM_PERMISSAO)

entrar(almoxarife)
conferir('almoxarife não registra pedido', (await dados.registrarPedido('su3', { fornecedor_id: 'fo3', data_pedido: '2026-11-13', data_prometida: '2026-11-25' })).erro, SEM_PERMISSAO)
conferir('chegada antes do pedido é recusada', (await dados.registrarChegada('su2', { data_chegada: '2026-11-12' })).erro, 'A chegada não pode ser antes da data do pedido.')
r = await dados.registrarChegada('su2', { data_chegada: '2026-11-13', observacao: 'Chegou parcial.' })
conferir('almoxarife registra a chegada', [r.erro, etapaDoSuprimento(r.data), r.data.chegada_por_id, r.data.observacao_chegada], [null, 'Entregue', 'p5', 'Chegou parcial.'])
r = await dados.desfazerChegada('su2')
conferir('desfazer chegada volta para Pedido feito', etapaDoSuprimento(r.data), 'Pedido feito')

entrar(planejador)
r = await dados.salvarSuprimento({ id: 'su2', tipo: 'Pacote de compra', descricao: 'Trocado', data_necessidade: '2026-12-05', prazo_entrega_dias: 20, observacao: 'Adiado' })
conferir('depois do pedido, a edição só muda necessidade, prazo e observação',
  [r.erro, r.data.tipo, r.data.descricao, r.data.data_necessidade, r.data.prazo_entrega_dias, r.data.observacao],
  [null, 'Insumo por torre', null, '2026-12-05', 20, 'Adiado'])
entrar(gerente)
conferir('não exclui linha com pedido feito', (await dados.excluirSuprimento('su2')).erro, 'Só se exclui suprimento ainda a pedir. Desfaça o pedido antes.')
entrar(planejador)
r = await dados.desfazerPedido('su2')
conferir('desfazer pedido volta para A pedir', [etapaDoSuprimento(r.data), r.data.fornecedor_id], ['A pedir', null])
conferir('planejador não exclui', (await dados.excluirSuprimento('su2')).erro, SEM_PERMISSAO)
entrar(gerente)
conferir('gerente exclui linha A pedir', (await dados.excluirSuprimento('su2')).erro, null)

for (const pessoa of [assistente, mestre]) {
  entrar(pessoa)
  conferir(`${pessoa.role} lê o cronograma`, (await dados.carregarSuprimentos()).erro, null)
  conferir(`${pessoa.role} não registra pedido`, (await dados.registrarPedido('su3', { fornecedor_id: 'fo3', data_pedido: '2026-11-13', data_prometida: '2026-11-25' })).erro, SEM_PERMISSAO)
  conferir(`${pessoa.role} não exclui`, (await dados.excluirSuprimento('su3')).erro, SEM_PERMISSAO)
}
entrar({ id: 'p7', role: 'diretoria' })
conferir('diretoria não lê o cronograma', (await dados.carregarSuprimentos()).erro, SEM_PERMISSAO)

console.log(`suprimentos: ${ok}/${tot}`)
process.exit(ok === tot ? 0 : 1)
