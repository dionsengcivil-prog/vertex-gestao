// Regras do Planejamento (Last Planner): dias úteis, EAP, semanas, PPC, linha do
// tempo e validações. Roda com `node tests/planejamento.mjs` e junto no `npm run check`.
import {
  arvoreDaEap, atividadesDaSemana, colunasDaJanela, descendentes, diasUteis, folhas, janelaDoCronograma,
  posicaoNaJanela, ppcDaSemana, progressoPrevisto, proximaOrdem, semanasAPartirDeHoje, validarAtividadeDoPlano,
  validarCalendarioDoPlano, validarCausaDoPlano, validarProgressoDoPlano, validarRestricaoDoPlano,
} from '../src/lib/planejamento.js'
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

const HOJE = '2026-11-13' // sexta-feira, como nos dados de exemplo
const SEM_SABADO = { sabado: false, feriados: ['2026-11-20'] }
const COM_SABADO = { sabado: true, feriados: [] }
const daObra = (obra) => mock.mockPlanejamentoAtividades.filter((a) => a.obra_id === obra).map((a) => ({ ...a }))
const o1 = daObra('o1')
const o2 = daObra('o2')

// ---------- Dias úteis ----------
conferir('segunda a sexta somam 5 dias úteis', diasUteis('2026-11-09', '2026-11-13', SEM_SABADO), 5)
conferir('sábado não conta sem sábado de trabalho', diasUteis('2026-11-09', '2026-11-14', SEM_SABADO), 5)
conferir('sábado conta quando a obra trabalha aos sábados', diasUteis('2026-11-09', '2026-11-14', COM_SABADO), 6)
conferir('feriado da obra não conta', diasUteis('2026-11-18', '2026-11-24', SEM_SABADO), 4)
conferir('fim antes do início dá zero', diasUteis('2026-11-13', '2026-11-09', SEM_SABADO), 0)

// A conta por semanas tem que dar o mesmo que contar dia a dia (referência lenta).
{
  const { somarDias } = await import('../src/lib/datas.js')
  const { ehDiaUtil } = await import('../src/lib/planejamento.js')
  const lento = (a, b, cal) => { let n = 0; for (let d = a; d <= b; d = somarDias(d, 1)) if (ehDiaUtil(d, cal)) n++; return n }
  let semelhantes = 0
  let total = 0
  for (let i = 0; i < 400; i++) {
    const a = somarDias('2026-01-01', (i * 37) % 700)
    const b = somarDias(a, (i * 53) % 220)
    for (const cal of [{ sabado: false, feriados: ['2026-11-20', '2026-12-25', '2026-03-02'] }, { sabado: true, feriados: ['2026-06-06', '2027-01-01'] }]) {
      total++
      if (diasUteis(a, b, cal) === lento(a, b, cal)) semelhantes++
    }
  }
  conferir('conta por semanas bate com a conta dia a dia (' + total + ' casos)', semelhantes, total)
}

// ---------- Previsto ----------
const barra = { inicio: '2026-11-09', fim: '2026-11-13' }
conferir('previsto 0 antes de começar', progressoPrevisto(barra, '2026-11-08', SEM_SABADO), 0)
conferir('previsto 60 no 3º dia de 5', progressoPrevisto(barra, '2026-11-11', SEM_SABADO), 60)
conferir('previsto 100 depois do fim', progressoPrevisto(barra, '2026-11-20', SEM_SABADO), 100)

// ---------- EAP: códigos e arquivamento ----------
conferir('códigos da EAP de o1 na ordem de leitura',
  arvoreDaEap(o1).map((a) => a.codigo), ['1', '1.1', '1.2', '2', '2.1', '2.2', '3', '3.1', '3.2', '4', '5', '5.1'])
conferir('subatividade fica um nível abaixo', arvoreDaEap(o1).find((a) => a.id === 'pa2').nivel, 1)
conferir('arquivar um grupo esconde os filhos', arvoreDaEap(o1.map((a) => (a.id === 'pa4' ? { ...a, arquivada: true } : a)))
  .map((a) => a.id).includes('pa5'), false)
conferir('código não muda quando um irmão é arquivado',
  arvoreDaEap(o1.map((a) => (a.id === 'pa2' ? { ...a, arquivada: true } : a))).map((a) => a.codigo).slice(0, 3), ['1', '1.2', '2'])
conferir('incluir arquivadas mostra o item escondido',
  arvoreDaEap(o1.map((a) => (a.id === 'pa2' ? { ...a, arquivada: true } : a)), { incluirArquivadas: true }).length, 12)
conferir('próxima ordem vem depois do último irmão', proximaOrdem(o1, 'pa1'), 3)
conferir('primeira ordem de um grupo novo', proximaOrdem(o1, 'pa13'), 1)
conferir('descendentes de um grupo', descendentes(o1, 'pa1').sort(), ['pa2', 'pa3'])
conferir('folhas são só as atividades sem subatividade', folhas(o1).map((a) => a.id).sort(),
  ['pa10', 'pa11', 'pa13', 'pa2', 'pa3', 'pa5', 'pa6', 'pa9'])

// ---------- Semanas, acumulada e PPC ----------
conferir('médio prazo: 3 semanas a partir de hoje', semanasAPartirDeHoje(HOJE, 3), ['2026-11-09', '2026-11-16', '2026-11-23'])
const semanaAtual = ppcDaSemana(o1, '2026-11-09', HOJE)
conferir('PPC da semana atual: 1 concluída de 4', [semanaAtual.feitas, semanaAtual.total, semanaAtual.ppc], [1, 4, 25])
conferir('atrasada entra na semana de hoje como acumulada',
  atividadesDaSemana(folhas(o1), '2026-11-09', HOJE).map((a) => a.id).includes('pa3'), true)
const semanaPassada = ppcDaSemana(o1, '2026-11-02', HOJE)
conferir('semana passada não recebe a acumulada', [semanaPassada.total, semanaPassada.ppc], [2, 50])
conferir('semana sem atividade não tem PPC', ppcDaSemana([], '2026-11-09', HOJE).ppc, null)
conferir('atividade concluída que terminou antes não entra', atividadesDaSemana(folhas(o1), '2026-11-09', HOJE).map((a) => a.id).includes('pa2'), false)

// ---------- Linha do tempo ----------
const janelaSemana = janelaDoCronograma(o1, 'semana')
conferir('janela da semana começa numa segunda', janelaSemana.inicio, '2026-10-19')
conferir('janela da semana termina num domingo', janelaSemana.fim, '2027-01-17')
const janelaMes = janelaDoCronograma(o1, 'mes')
conferir('janela do mês começa no dia 1', janelaMes.inicio, '2026-10-01')
conferir('janela do mês termina no último dia', janelaMes.fim, '2027-01-31')
conferir('colunas por mês têm o nome do mês', colunasDaJanela({ inicio: '2026-11-01', fim: '2026-12-31', dias: 61 }, 'mes').map((c) => c.rotulo), ['nov/26', 'dez/26'])
conferir('colunas por mês somam os dias da janela',
  colunasDaJanela({ inicio: '2026-11-01', fim: '2026-12-31', dias: 61 }, 'mes').reduce((s, c) => s + c.dias, 0), 61)
conferir('barra no primeiro dia da janela começa em 0%', posicaoNaJanela({ inicio: '2026-10-19', fim: '2026-10-23' }, janelaSemana).esquerda, 0)
conferir('janela vazia quando não há datas', janelaDoCronograma([], 'semana'), null)
conferir('o2 tem janela própria', janelaDoCronograma(o2, 'semana').inicio, '2026-08-31')

// ---------- Validações ----------
conferir('título é obrigatório', validarAtividadeDoPlano({ titulo: ' ', inicio: '2026-11-09', fim: '2026-11-10' }, o1), 'Escreva o nome da atividade.')
conferir('fim antes do início é recusado', validarAtividadeDoPlano({ titulo: 'X', inicio: '2026-11-10', fim: '2026-11-09' }, o1), 'A data de fim é antes da de início.')
conferir('atividade não pode ficar dentro dela mesma', validarAtividadeDoPlano({ id: 'pa1', titulo: 'X', pai_id: 'pa1', inicio: '2026-11-09', fim: '2026-11-10' }, o1) !== null, true)
conferir('não pode ficar dentro de uma subatividade dela', validarAtividadeDoPlano({ id: 'pa1', titulo: 'X', pai_id: 'pa2', inicio: '2026-11-09', fim: '2026-11-10' }, o1) !== null, true)
conferir('atividade válida passa', validarAtividadeDoPlano({ titulo: 'X', inicio: '2026-11-09', fim: '2026-11-10' }, o1), null)
conferir('progresso aceita 0 a 100', [validarProgressoDoPlano('0'), validarProgressoDoPlano(100), validarProgressoDoPlano('42,5')], [null, null, 'Informe o progresso em número, de 0 a 100.'])
conferir('progresso acima de 100 é recusado', validarProgressoDoPlano('101'), 'O progresso vai de 0 a 100.')
conferir('progresso que não é número é recusado', validarProgressoDoPlano('abc') !== null, true)
conferir('restrição sem tipo válido é recusada',
  validarRestricaoDoPlano({ descricao: 'x', tipo: 'Outro', atividade_id: 'pa6', semana_inicio: '2026-11-09', prazo: '2026-11-16', responsavel_id: 'p2' }, o1) !== null, true)
conferir('restrição completa passa',
  validarRestricaoDoPlano({ descricao: 'x', tipo: 'Método', atividade_id: 'pa6', semana_inicio: '2026-11-09', prazo: '2026-11-16', responsavel_id: 'p2' }, o1), null)
conferir('causa precisa estar na lista', [validarCausaDoPlano('Clima'), validarCausaDoPlano('Sei lá') !== null], [null, true])
conferir('calendário recusa feriado repetido', validarCalendarioDoPlano({ sabado: false, feriados: ['2026-12-25', '2026-12-25'] }), 'Há um feriado repetido.')
conferir('calendário recusa data inválida', validarCalendarioDoPlano({ sabado: false, feriados: ['25/12'] }), 'Um dos feriados tem data inválida.')

console.log(`${ok}/${tot} — planejamento`)
process.exit(ok === tot ? 0 : 1)
