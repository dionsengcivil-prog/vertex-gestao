import { useState } from 'react'
import { importarAtividadesPlanejadas } from '../lib/dados.js'
import { analisarRegistros, paraImportar } from '../lib/planilha.js'
import { dataBR } from '../lib/datas.js'
import { Cartao, Tag, useAviso } from '../components/index.jsx'

const LIMITE_DA_LISTA = 200

// Tela de conferência da planilha: mostra a árvore interpretada e os erros. Nada é
// gravado antes do clique em "Confirmar importação". A pessoa pode corrigir cada
// linha aqui (código, nome, datas, duração) ou remover uma linha.
export function ConferenciaDaImportacao({ importacao, setImportacao, atividades, recarregar }) {
  const avisar = useAviso()
  const [salvando, setSalvando] = useState(false)

  const cancelar = () => setImportacao(null)

  if (importacao.erroArquivo) {
    return (
      <Cartao rotulo={`Importação · ${importacao.nome}`}>
        <div className="estado erro" role="alert">{importacao.erroArquivo}</div>
        <div className="acoes">
          <button className="btn sec" onClick={cancelar}>Fechar</button>
        </div>
      </Cartao>
    )
  }

  const analise = analisarRegistros(importacao.registros)
  // Planilha grande: a tela mostra só o começo da lista. Os erros aparecem todos acima.
  const visiveis = analise.itens.slice(0, LIMITE_DA_LISTA)
  const existentes = atividades.length
  const alterarLinha = (linha, mudancas) => setImportacao({
    ...importacao,
    registros: importacao.registros.map((r) => (r.linha === linha ? { ...r, ...mudancas } : r)),
  })
  const removerLinha = (linha) => setImportacao({
    ...importacao,
    editando: null,
    registros: importacao.registros.filter((r) => r.linha !== linha),
  })
  const escolherModo = (modo) => setImportacao({ ...importacao, modo })

  const podeConfirmar = analise.itens.length > 0 && !analise.temErros && !salvando && (existentes === 0 || importacao.modo)

  const confirmar = async () => {
    setSalvando(true)
    const { data, erro } = await importarAtividadesPlanejadas(paraImportar(analise), importacao.modo ?? 'adicionar')
    setSalvando(false)
    if (erro) { avisar(erro); return }
    avisar(`${data.total} atividades importadas.`)
    setImportacao(null)
    recarregar()
  }

  const registroDaLinha = (linha) => importacao.registros.find((r) => r.linha === linha)

  return (
    <Cartao rotulo={`Conferência · ${importacao.nome}`}>
      <div className="pl-resumo-importacao">
        {analise.itens.length} {analise.itens.length === 1 ? 'linha' : 'linhas'} lidas · {analise.erros} {analise.erros === 1 ? 'erro' : 'erros'}
      </div>

      {analise.temErros && (
        <div className="pl-erros" role="alert">
          <b>Corrija antes de importar:</b>
          <ul>
            {analise.itens.filter((it) => it.erros.length).flatMap((it) => it.erros.map((msg, i) => (
              <li key={`${it.linha}-${i}`}>Linha {it.linha}: {msg}</li>
            )))}
          </ul>
        </div>
      )}

      {analise.itens.length === 0 && <div className="linha-vazia">A planilha não tem nenhuma atividade preenchida.</div>}

      {importacao.formato === 'exportacao' && (
        <p className="pl-nota">Planilha exportada do cronograma, sem coluna ITEM: cada linha vira uma atividade, numerada na ordem da planilha. A duração conta dias úteis e não é conferida com as datas.</p>
      )}
      {analise.itens.length > visiveis.length && (
        <p className="pl-nota">Mostrando as primeiras {visiveis.length} de {analise.itens.length} linhas. Todas serão importadas.</p>
      )}
      {visiveis.map((it) => {
        const reg = registroDaLinha(it.linha)
        if (importacao.editando === it.linha && reg) {
          return (
            <div key={it.linha} className="pl-edicao-linha">
              <div className="campo"><label htmlFor={`item-${it.linha}`}>ITEM</label>
                <input id={`item-${it.linha}`} inputMode="decimal" value={reg.item} onChange={(e) => alterarLinha(it.linha, { item: e.target.value })} /></div>
              <div className="campo"><label htmlFor={`nome-${it.linha}`}>Atividade</label>
                <input id={`nome-${it.linha}`} value={reg.atividade} onChange={(e) => alterarLinha(it.linha, { atividade: e.target.value })} /></div>
              <div className="campo"><label htmlFor={`ini-${it.linha}`}>Início (DD/MM/AAAA)</label>
                <input id={`ini-${it.linha}`} inputMode="numeric" value={reg.inicio} onChange={(e) => alterarLinha(it.linha, { inicio: e.target.value })} /></div>
              <div className="campo"><label htmlFor={`fim-${it.linha}`}>Término (DD/MM/AAAA)</label>
                <input id={`fim-${it.linha}`} inputMode="numeric" value={reg.termino} onChange={(e) => alterarLinha(it.linha, { termino: e.target.value })} /></div>
              <div className="campo"><label htmlFor={`dur-${it.linha}`}>Duração (dias, opcional)</label>
                <input id={`dur-${it.linha}`} inputMode="numeric" value={reg.duracao} onChange={(e) => alterarLinha(it.linha, { duracao: e.target.value })} /></div>
              <div className="acoes">
                <button className="btn sec" onClick={() => removerLinha(it.linha)}>Remover linha</button>
                <button className="btn pri" onClick={() => setImportacao({ ...importacao, editando: null })}>Pronto</button>
              </div>
            </div>
          )
        }
        return (
          <div key={it.linha} className={`lin pl-eap ${it.erros.length ? 'alerta' : ''}`} style={{ paddingLeft: 14 + it.nivel * 22 }}>
            <span className="tx">
              <span className="t1"><b className="pl-cod">{it.codigo ?? '—'}</b> {it.titulo || '(sem nome)'}</span>
              <span className="t2">
                {it.inicio ? dataBR(it.inicio, true) : (reg?.inicio || '—')} a {it.fim ? dataBR(it.fim, true) : (reg?.termino || '—')}
                {it.duracao != null && <> · {it.duracao} dias</>}
              </span>
              {it.avisos.map((a) => <span key={a} className="t2">⚠ Linha {it.linha}: {a}</span>)}
            </span>
            <span className="botoes">
              {it.erros.length > 0 && <Tag tom="bad">{it.erros.length} erro(s)</Tag>}
              <button className="mini" onClick={() => setImportacao({ ...importacao, editando: it.linha })}>Corrigir</button>
            </span>
          </div>
        )
      })}

      {existentes > 0 && (
        <div className="pl-escolha">
          <p>Esta obra já tem {existentes} atividades na EAP. O que fazer com elas?</p>
          <div className="acoes">
            <button className="btn sec" aria-pressed={importacao.modo === 'adicionar'} onClick={() => escolherModo('adicionar')}>
              Adicionar às atuais
            </button>
            <button className="btn sec" aria-pressed={importacao.modo === 'substituir'} onClick={() => escolherModo('substituir')}>
              Substituir as atuais
            </button>
          </div>
          {importacao.modo === 'substituir' && (
            <div className="estado erro" role="alert">
              As {existentes} atividades atuais saem, junto com as restrições ligadas a elas. Não dá para desfazer.
            </div>
          )}
        </div>
      )}

      <div className="acoes">
        <button className="btn sec" onClick={cancelar} disabled={salvando}>Cancelar</button>
        <button className="btn pri" onClick={confirmar} disabled={!podeConfirmar}>
          {salvando ? 'Importando…' : 'Confirmar importação'}
        </button>
      </div>
    </Cartao>
  )
}
