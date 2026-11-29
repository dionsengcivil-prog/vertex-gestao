import { useEffect, useState } from 'react'
import { atualizarProgressoPlanejado } from '../lib/dados.js'
import { arvoreDaEap, colunasDaJanela, janelaDoCronograma, posicaoNaJanela, progressoPrevisto } from '../lib/planejamento.js'
import { pode } from '../lib/perfis.js'
import { dataBR, diasEntre } from '../lib/datas.js'
import { Cartao, Chips, Formulario, Vazio, useAviso } from '../components/index.jsx'

const ESCALAS = [{ id: 'semana', nome: 'Por semana' }, { id: 'mes', nome: 'Por mês' }]
// Com mais linhas que isso, a tela mostra o começo e um botão para ver todas. Desenhar
// milhares de barras de uma vez deixa a aba travada, e ninguém lê uma linha dessas.
const LIMITE_DE_LINHAS = 200
const CELULAR = '(max-width: 640px)'

// Uma atividade está atrasada quando o real fica mais de 10 pontos abaixo do previsto.
const tomDoProgresso = (real, previsto) => (real + 10 < previsto ? 'bad' : 'ok')

// Só um dos dois layouts é montado (gráfico ou lista), não os dois com CSS.
function useEhCelular() {
  const [celular, setCelular] = useState(() => window.matchMedia(CELULAR).matches)
  useEffect(() => {
    const midia = window.matchMedia(CELULAR)
    const mudou = () => setCelular(midia.matches)
    midia.addEventListener('change', mudou)
    return () => midia.removeEventListener('change', mudou)
  }, [])
  return celular
}

// Aba 2, longo prazo: linha do tempo em barras (CSS, sem biblioteca). No celular
// as mesmas linhas viram uma lista.
export function PlanejamentoLongo({ atividades, calendario, role, recarregar, hoje }) {
  const [escala, setEscala] = useState('semana')
  const [folha, setFolha] = useState(null)
  const [mostrarTodas, setMostrarTodas] = useState(false)
  const celular = useEhCelular()
  const avisar = useAviso()
  const pode_ = pode.planejarLongo(role)
  const linhas = arvoreDaEap(atividades).filter((a) => !a.arquivada)
  const janela = janelaDoCronograma(linhas, escala)

  if (!janela) {
    return (
      <Vazio icone="planejamento" titulo="Nenhuma atividade com datas"
        texto="O cronograma aparece assim que a EAP tiver atividades com início e fim. Crie-as na aba EAP." />
    )
  }

  const colunas = colunasDaJanela(janela, escala)
  // Onde fica "hoje" na linha do tempo, em %; fora da janela não aparece.
  const marcaHoje = hoje >= janela.inicio && hoje <= janela.fim ? (diasEntre(janela.inicio, hoje) / janela.dias) * 100 : null
  const mostradas = mostrarTodas ? linhas : linhas.slice(0, LIMITE_DE_LINHAS)

  const salvarProgresso = async ({ progresso }) => {
    const resposta = await atualizarProgressoPlanejado(folha.atividade.id, progresso)
    if (!resposta.erro) avisar('Progresso atualizado.')
    return resposta
  }

  const linhaDoCronograma = (a) => {
    const previsto = progressoPrevisto(a, hoje, calendario)
    const { esquerda, largura } = posicaoNaJanela(a, janela)
    return (
      <div key={a.id} className="gantt-linha">
        <div className="gantt-nome">
          <span className="t1"><b className="pl-cod">{a.codigo}</b> {a.titulo}</span>
          <span className="t2">
            Previsto {previsto}% · Real {a.progresso}%
            {pode_ && <> · <button className="link" onClick={() => setFolha({ atividade: a })}>Atualizar</button></>}
          </span>
        </div>
        <div className="gantt-trilha">
          {marcaHoje !== null && <div className="gantt-hoje" style={{ left: `${marcaHoje}%` }} title="Hoje" />}
          <div className="gantt-barra" style={{ left: `${esquerda}%`, width: `${largura}%` }}>
            <i className={tomDoProgresso(a.progresso, previsto)} style={{ width: `${a.progresso}%` }} />
            <em style={{ left: `${previsto}%` }} title={`Previsto: ${previsto}%`} />
          </div>
        </div>
      </div>
    )
  }

  const itemDaLista = (a) => {
    const previsto = progressoPrevisto(a, hoje, calendario)
    return (
      <div key={a.id} className="lin pl-lista-item">
        <span className="tx">
          <span className="t1"><b className="pl-cod">{a.codigo}</b> {a.titulo}</span>
          <span className="t2">{dataBR(a.inicio)} a {dataBR(a.fim)} · Previsto {previsto}% · Real {a.progresso}%</span>
        </span>
        {pode_ && <span className="botoes"><button className="mini" onClick={() => setFolha({ atividade: a })}>Atualizar</button></span>}
      </div>
    )
  }

  const rodape = linhas.length > LIMITE_DE_LINHAS && (
    <div className="linha-vazia">
      {mostrarTodas
        ? `Mostrando todas as ${linhas.length} atividades.`
        : `Mostrando ${LIMITE_DE_LINHAS} de ${linhas.length} atividades.`}{' '}
      <button className="link" onClick={() => setMostrarTodas(!mostrarTodas)}>
        {mostrarTodas ? 'Mostrar menos' : 'Mostrar todas'}
      </button>
    </div>
  )

  return (
    <>
      <div className="acoes">
        <Chips opcoes={ESCALAS} valor={escala} aoMudar={setEscala} />
      </div>

      <Cartao rotulo={`Cronograma · ${dataBR(janela.inicio, true)} a ${dataBR(janela.fim, true)}`}>
        {celular ? (
          <div>
            {mostradas.map(itemDaLista)}
          </div>
        ) : (
          <>
            <div className="gantt">
              <div className="gantt-cabecalho">
                <div className="gantt-nome" />
                <div className="gantt-escala" style={{ '--dias': janela.dias }}>
                  {colunas.map((c) => <span key={c.inicio} style={{ flex: c.dias }}>{c.rotulo}</span>)}
                </div>
              </div>
              {mostradas.map(linhaDoCronograma)}
            </div>
            <p className="pl-legenda">Barra azul: real. Traço escuro: previsto (dias úteis até hoje). Vermelho: real mais de 10 pontos atrás.</p>
          </>
        )}
        {rodape}
      </Cartao>

      {folha && (
        <Formulario titulo={`Progresso de ${folha.atividade.titulo}`}
          campos={[{ nome: 'progresso', rotulo: 'Quanto está pronto (0 a 100)', tipo: 'numero', obrigatorio: true, ajuda: 'Use só números inteiros ou com vírgula.' }]}
          inicial={{ progresso: folha.atividade.progresso }}
          aoSalvar={salvarProgresso} aoFechar={() => { setFolha(null); recarregar() }}
          rotuloSalvar="Salvar progresso" />
      )}
    </>
  )
}
