import { useRef, useState } from 'react'
import { arquivarAtividadePlanejada, salvarAtividadePlanejada, salvarCalendarioPlanejamento } from '../lib/dados.js'
import { arvoreDaEap, descendentes, diasUteis } from '../lib/planejamento.js'
import { pode } from '../lib/perfis.js'
import { dataBR } from '../lib/datas.js'
import { Cartao, Formulario, Tag, Vazio, useAcao, useAviso } from '../components/index.jsx'
import { ConferenciaDaImportacao } from './planejamentoImportar.jsx'

const LIMITE_DE_LINHAS = 200

// Aba 1, EAP: a base. Árvore das atividades com código automático (1, 1.1, 1.2.1).
export function PlanejamentoEap({ atividades, calendario, role, recarregar, hoje }) {
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false)
  const [mostrarTodas, setMostrarTodas] = useState(false)
  const [folha, setFolha] = useState(null)
  const [importacao, setImportacao] = useState(null)
  const entradaDeArquivo = useRef(null)
  const agir = useAcao(recarregar)
  const avisar = useAviso()
  const pode_ = pode.planejarLongo(role)
  const arvore = arvoreDaEap(atividades, { incluirArquivadas: mostrarArquivadas })
  // Com muitas linhas, a tela mostra o começo; o restante aparece com 'Mostrar todas'.
  const mostradas = mostrarTodas ? arvore : arvore.slice(0, LIMITE_DE_LINHAS)
  const fecharERecarregar = () => { setFolha(null); recarregar() }

  // Uma atividade não pode ficar dentro dela mesma nem de uma subatividade dela.
  const opcoesDePai = (idAtual) => {
    const proibidos = idAtual ? [idAtual, ...descendentes(atividades, idAtual)] : []
    return arvoreDaEap(atividades)
      .filter((a) => !proibidos.includes(a.id))
      .map((a) => ({ id: a.id, nome: `${a.codigo} ${a.titulo}` }))
  }
  const camposDaAtividade = (idAtual) => [
    { nome: 'titulo', rotulo: 'Nome da atividade', tipo: 'texto', obrigatorio: true },
    { nome: 'pai_id', rotulo: 'Fica dentro de', tipo: 'lista', opcoes: opcoesDePai(idAtual), ajuda: 'Deixe em branco para uma atividade de primeiro nível.' },
    { nome: 'inicio', rotulo: 'Início', tipo: 'data', obrigatorio: true },
    { nome: 'fim', rotulo: 'Fim', tipo: 'data', obrigatorio: true },
  ]

  const iniciaisDaAtividade = () => {
    const a = folha?.atividade
    if (a) return { titulo: a.titulo, pai_id: a.pai_id || '', inicio: a.inicio, fim: a.fim }
    return { titulo: '', pai_id: folha?.paiId || '', inicio: hoje, fim: hoje }
  }

  const tituloDaFolha = () => {
    if (folha?.atividade) return 'Editar atividade'
    if (folha?.paiId) return `Nova subatividade de ${arvore.find((a) => a.id === folha.paiId)?.codigo ?? ''}`.trim()
    return 'Nova atividade'
  }

  const salvarAtividade = async (valores) => {
    const resposta = await salvarAtividadePlanejada({ id: folha?.atividade?.id, ...valores })
    if (!resposta.erro) avisar('Atividade salva.')
    return resposta
  }

  const removerFeriado = (dia) => {
    if (!window.confirm(`Tirar ${dataBR(dia, true)} da lista de feriados?`)) return
    agir(() => salvarCalendarioPlanejamento({ ...calendario, feriados: calendario.feriados.filter((f) => f !== dia) }), 'Feriado removido.')
  }

  const salvarFeriado = async ({ data }) => {
    if (calendario.feriados.includes(data)) return { erro: 'Esta data já está na lista de feriados.' }
    const resposta = await salvarCalendarioPlanejamento({ ...calendario, feriados: [...calendario.feriados, data] })
    if (!resposta.erro) avisar('Feriado adicionado.')
    return resposta
  }

  // Planilha: baixar o modelo e importar um cronograma. Tudo local, no navegador.
  const baixarModelo = async () => {
    const { montarModeloXlsx } = await import('../lib/planilhaXlsx.js')
    const bytes = montarModeloXlsx()
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'modelo-cronograma.xlsx'
    link.click()
    URL.revokeObjectURL(url)
  }

  const escolherArquivo = async (evento) => {
    const arquivo = evento.target.files[0]
    evento.target.value = ''
    if (!arquivo) return
    const { lerPlanilha } = await import('../lib/planilhaXlsx.js')
    const lido = lerPlanilha(arquivo.name, await arquivo.arrayBuffer())
    setImportacao(lido.erro
      ? { nome: arquivo.name, erroArquivo: lido.erro }
      : { nome: arquivo.name, registros: lido.registros, formato: lido.modo, modo: null, editando: null })
  }

  const blocoImportacao = (
    <>
      {pode_ && (
        <div className="acoes pl-importar">
          <button className="btn sec" onClick={baixarModelo}>BAIXAR PLANILHA MODELO</button>
          <button className="btn pri" onClick={() => entradaDeArquivo.current?.click()}>IMPORTAR PLANILHA</button>
          <input ref={entradaDeArquivo} type="file" accept=".xlsx,.csv" hidden onChange={escolherArquivo} />
        </div>
      )}
      {importacao && (
        <ConferenciaDaImportacao importacao={importacao} setImportacao={setImportacao} atividades={atividades} recarregar={recarregar} />
      )}
    </>
  )

  if (atividades.length === 0) {
    return (
      <>
        {blocoImportacao}
        <Vazio icone="planejamento" titulo="A EAP ainda está vazia"
          texto="Comece pelas grandes etapas da reforma (Demolição, Hidráulica, Elétrica...). Depois, dentro de cada uma, crie as subatividades."
          acao={pode_ ? '+ Criar a primeira atividade' : null} aoAgir={() => setFolha({ tipo: 'atividade' })} />
        {folha?.tipo === 'atividade' && (
          <Formulario titulo={tituloDaFolha()} campos={camposDaAtividade(null)} inicial={iniciaisDaAtividade()}
            aoSalvar={salvarAtividade} aoFechar={fecharERecarregar} />
        )}
      </>
    )
  }

  return (
    <>
      {blocoImportacao}
      <div className="acoes">
        {pode_ && <button className="btn pri" onClick={() => setFolha({ tipo: 'atividade' })}>+ Nova atividade</button>}
        <button className="btn sec" onClick={() => setMostrarArquivadas(!mostrarArquivadas)}>
          {mostrarArquivadas ? 'Esconder arquivadas' : 'Mostrar arquivadas'}
        </button>
      </div>

      <Cartao rotulo={`EAP · ${arvore.length} linhas`}>
        {arvore.length === 0 && <div className="linha-vazia">Todas as atividades estão arquivadas.</div>}
        {mostradas.map((a) => (
          <div key={a.id} className={`lin pl-eap ${a.arquivada ? 'arquivada' : ''}`} style={{ paddingLeft: 14 + a.nivel * 22 }}>
            <span className="tx">
              <span className="t1"><b className="pl-cod">{a.codigo}</b> {a.titulo}</span>
              <span className="t2">
                {dataBR(a.inicio)} a {dataBR(a.fim)} · {diasUteis(a.inicio, a.fim, calendario)} dias úteis
                {a.arquivada && <> · <Tag>arquivada</Tag></>}
              </span>
            </span>
            {pode_ && (
              <span className="botoes">
                <button className="mini" onClick={() => setFolha({ tipo: 'atividade', atividade: a })}>Editar</button>
                {!a.arquivada && <button className="mini" onClick={() => setFolha({ tipo: 'atividade', paiId: a.id })}>+ Sub</button>}
                <button className="mini" onClick={() => agir(() => arquivarAtividadePlanejada(a.id, !a.arquivada),
                  a.arquivada ? 'Atividade desarquivada.' : 'Atividade arquivada.')}>
                  {a.arquivada ? 'Desarquivar' : 'Arquivar'}
                </button>
              </span>
            )}
          </div>
        ))}
      </Cartao>

      {arvore.length > LIMITE_DE_LINHAS && (
        <div className="linha-vazia">
          {mostrarTodas ? `Mostrando todas as ${arvore.length} linhas.` : `Mostrando ${LIMITE_DE_LINHAS} de ${arvore.length} linhas.`}{' '}
          <button className="link" onClick={() => setMostrarTodas(!mostrarTodas)}>{mostrarTodas ? 'Mostrar menos' : 'Mostrar todas'}</button>
        </div>
      )}

      <Cartao rotulo="Calendário de trabalho"
        lado={pode_ && <button className="link" onClick={() => setFolha({ tipo: 'feriado' })}>+ Feriado</button>}>
        <div className="lin">
          <span className="tx">
            <span className="t1">Trabalha aos sábados?</span>
            <span className="t2">Os dias úteis, que contam nas durações, mudam com isso.</span>
          </span>
          <span className="botoes">
            {pode_
              ? <button className="mini" onClick={() => agir(() => salvarCalendarioPlanejamento({ ...calendario, sabado: !calendario.sabado }), 'Calendário salvo.')}>
                {calendario.sabado ? 'Sim' : 'Não'}
              </button>
              : <Tag>{calendario.sabado ? 'Sim' : 'Não'}</Tag>}
          </span>
        </div>
        {calendario.feriados.length === 0 && <div className="linha-vazia">Nenhum feriado cadastrado.</div>}
        {calendario.feriados.map((dia) => (
          <div key={dia} className="lin">
            <span className="tx"><span className="t1">{dataBR(dia, true)}</span><span className="t2">Não conta como dia útil.</span></span>
            {pode_ && <span className="botoes"><button className="mini bad" onClick={() => removerFeriado(dia)}>Tirar</button></span>}
          </div>
        ))}
      </Cartao>

      {folha?.tipo === 'atividade' && (
        <Formulario titulo={tituloDaFolha()} campos={camposDaAtividade(folha.atividade?.id)} inicial={iniciaisDaAtividade()}
          aoSalvar={salvarAtividade} aoFechar={fecharERecarregar} />
      )}
      {folha?.tipo === 'feriado' && (
        <Formulario titulo="Novo feriado" campos={[{ nome: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true }]}
          inicial={{ data: hoje }} aoSalvar={salvarFeriado} aoFechar={fecharERecarregar} />
      )}
    </>
  )
}
