import { useState } from 'react'
import { carregarOrcamento, excluirLinhaDoOrcamento, importarOrcamento, salvarLinhaDoOrcamento } from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import { useDados } from '../lib/useDados.js'
import { CATEGORIAS, lerCsvDoOrcamento, previstoDasLinhas } from '../lib/financeiro.js'
import { moeda, quantidade } from '../lib/formato.js'
import { CONFIRMAR_EXCLUSAO, Cartao, Estado, Formulario, Vazio, useAcao, useAviso } from '../components/index.jsx'

const MODELO_CSV = 'fase;torre;categoria;insumo;quantidade_prevista;valor_previsto'

// O previsto da obra, por fase. Só o gerente chega aqui.
export function Orcamento() {
  const { base, nome } = useObra()
  const avisar = useAviso()
  const [folha, setFolha] = useState(null)          // null | { linha } | 'importar'
  const [previa, setPrevia] = useState(null)        // { linhas, erros, arquivo }
  const [importando, setImportando] = useState(false)
  const { data, erro, carregando, recarregar } = useDados(carregarOrcamento)
  const agir = useAcao(recarregar)

  if (carregando || erro) return <div className="corpo"><Estado carregando={carregando} erro={erro} /></div>

  const insumo = (id) => data.insumos.find((i) => i.id === id)
  const fechar = () => { setFolha(null); recarregar() }

  const lerArquivo = async (evento) => {
    const arquivo = evento.target.files[0]
    evento.target.value = ''   // escolher o mesmo arquivo de novo também dispara
    if (!arquivo) return
    const texto = await arquivo.text()
    setPrevia({ ...lerCsvDoOrcamento(texto, { fases: base.fases, torres: base.torres, insumos: data.insumos }), arquivo: arquivo.name })
  }
  const confirmarImportacao = async () => {
    setImportando(true)
    const { data: feito, erro: falhou } = await importarOrcamento(previa.linhas)
    setImportando(false)
    if (falhou) { avisar(falhou); return }
    avisar(`${feito.importadas} linhas importadas.`)
    setPrevia(null)
    recarregar()
  }

  const botoes = (
    <div className="acoes">
      <button className="btn pri" onClick={() => setFolha({ linha: {} })}>+ Nova linha</button>
      <label className="btn sec">
        Importar planilha
        <input type="file" accept=".csv,text/csv" onChange={lerArquivo} style={{ display: 'none' }} />
      </label>
    </div>
  )

  const formulario = folha?.linha && (
    <Formulario titulo={folha.linha.id ? 'Editar linha do orçamento' : 'Nova linha do orçamento'} rotuloSalvar="Salvar" inicial={folha.linha}
      campos={[
        { nome: 'fase_id', rotulo: 'Fase', tipo: 'lista', obrigatorio: true, opcoes: base.fases },
        { nome: 'torre_id', rotulo: 'Torre', tipo: 'lista', opcoes: (v) => base.torres.filter((t) => t.fase_id === v.fase_id),
          se: (v) => Boolean(v.fase_id), ajuda: 'Em branco, vale para a fase inteira.' },
        { nome: 'categoria', rotulo: 'Categoria', tipo: 'lista', obrigatorio: true, opcoes: CATEGORIAS.map((c) => ({ id: c, nome: c })) },
        { nome: 'insumo_id', rotulo: 'Insumo', tipo: 'lista', obrigatorio: true, opcoes: data.insumos, se: (v) => v.categoria === 'Material' },
        { nome: 'quantidade_prevista', rotulo: 'Quantidade prevista', tipo: 'numero', ajuda: 'Em Material, é o que a Apropriação do Estoque compara com o consumo.' },
        { nome: 'valor_previsto', rotulo: 'Valor previsto (R$)', tipo: 'numero', obrigatorio: true },
      ]}
      aoSalvar={(v) => salvarLinhaDoOrcamento({ ...v, id: folha.linha.id })} aoFechar={fechar} />
  )

  const folhaDaPrevia = previa && (
    <div className="fundo-folha" onClick={(e) => { if (e.target === e.currentTarget && !importando) setPrevia(null) }}>
      <div className="folha" role="dialog" aria-label="Prévia da importação">
        <h2>Importar {previa.arquivo}</h2>
        <p><b>{previa.linhas.length}</b> {previa.linhas.length === 1 ? 'linha pronta' : 'linhas prontas'} para importar.</p>
        {previa.erros.length > 0 && (
          <div className="estado erro" role="alert">
            <b>{previa.erros.length === 1 ? '1 linha com problema' : `${previa.erros.length} linhas com problema`}. Corrija a planilha e escolha o arquivo de novo:</b>
            <ul>{previa.erros.slice(0, 10).map((e) => <li key={e}>{e}</li>)}</ul>
            {previa.erros.length > 10 && <p>… e mais {previa.erros.length - 10}.</p>}
          </div>
        )}
        {previa.erros.length === 0 && previa.linhas.length > 0 && (
          <p>A importação <b>substitui</b> as {data.linhas.length} linhas de orçamento que esta obra tem hoje.</p>
        )}
        <small>As colunas da planilha, nesta ordem ou não: <code>{MODELO_CSV}</code></small>
        <div className="acoes">
          <button className="btn sec" onClick={() => setPrevia(null)} disabled={importando}>Cancelar</button>
          <button className="btn pri" onClick={confirmarImportacao} disabled={importando || previa.erros.length > 0 || previa.linhas.length === 0}>
            {importando ? 'Importando…' : 'Importar'}
          </button>
        </div>
      </div>
    </div>
  )

  if (data.linhas.length === 0) {
    return (
      <div className="corpo">
        <Vazio icone="orcamento" titulo="Sem orçamento cadastrado para esta obra." texto="Importe a planilha do orçamento ou digite as linhas uma a uma." />
        {botoes}
        {formulario}
        {folhaDaPrevia}
      </div>
    )
  }

  const editar = (l) => setFolha({ linha: { ...l, torre_id: l.torre_id || '', insumo_id: l.insumo_id || '', quantidade_prevista: l.quantidade_prevista ?? '' } })
  const excluir = (l) => { if (window.confirm(CONFIRMAR_EXCLUSAO)) agir(() => excluirLinhaDoOrcamento(l.id), 'Linha excluída.') }

  return (
    <div className="corpo">
      {botoes}
      {base.fases.map((f) => {
        const linhas = data.linhas.filter((l) => l.fase_id === f.id)
        const { receita, custo } = previstoDasLinhas(linhas)
        return (
          <Cartao key={f.id} rotulo={`${f.nome} · ${f.centro_custo} · ${linhas.length} ${linhas.length === 1 ? 'linha' : 'linhas'}`}>
            <div className="nums" style={{ padding: '0 14px' }}>
              <div><span className="rot">Receita prevista</span><b>{moeda(receita)}</b></div>
              <div><span className="rot">Custo previsto</span><b>{moeda(custo)}</b></div>
            </div>
            {linhas.length === 0 && <div className="linha-vazia">Nenhuma linha nesta fase.</div>}
            {linhas.map((l) => {
              const ins = l.insumo_id && insumo(l.insumo_id)
              return (
                <div key={l.id} className="lin">
                  <span className="tx">
                    <span className="t1">{l.categoria}{ins ? ` · ${ins.nome}` : ''}</span>
                    <span className="t2">
                      {l.torre_id ? nome('torre', l.torre_id) : 'Fase inteira'}
                      {l.quantidade_prevista != null && ` · ${quantidade(l.quantidade_prevista, ins?.unidade)}`}
                    </span>
                  </span>
                  <span className="botoes">
                    <span className="val">{moeda(l.valor_previsto)}</span>
                    <button className="mini" onClick={() => editar(l)} aria-label={`Editar ${l.categoria}`}>Editar</button>
                    <button className="mini bad" onClick={() => excluir(l)} aria-label={`Excluir ${l.categoria}`}>Excluir</button>
                  </span>
                </div>
              )
            })}
          </Cartao>
        )
      })}
      {formulario}
      {folhaDaPrevia}
    </div>
  )
}
