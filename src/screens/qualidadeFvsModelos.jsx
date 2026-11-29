import { useRef, useState } from 'react'
import { salvarModeloFvs } from '../lib/dados.js'
import { CATEGORIAS_FVS, todosOsItens } from '../lib/qualidade.js'
import { Tag, useAviso } from '../components/index.jsx'

// Lista dos modelos de ficha da obra.
export function ListaDeModelos({ modelos, podeEditar, aoEditar }) {
  return (
    <div className="fvs-ncs">
      {modelos.map((m) => (
        <div key={m.id} className="fvs-nc">
          <div className="qd-card-topo">
            <b>{m.codigo}</b>
            <Tag>versão {m.versao}</Tag>
          </div>
          <p className="qd-desc">{m.nome}</p>
          <span className="t2">{m.categoria} · {m.grupos.length} {m.grupos.length === 1 ? 'grupo' : 'grupos'} · {todosOsItens(m.grupos).length} itens</span>
          {podeEditar && <button className="mini" onClick={() => aoEditar(m)}>Editar</button>}
        </div>
      ))}
    </div>
  )
}

// Cria ou edita um modelo: nome, categoria e os grupos com os itens de cada um.
// Editar sobe a versão; as vistorias que já começaram guardam a cópia antiga.
export function EditorDeModelo({ modelo, aoFechar }) {
  const avisar = useAviso()
  const proxima = useRef(1000)
  const chave = () => { proxima.current += 1; return proxima.current }
  const [nome, setNome] = useState(modelo ? modelo.nome : '')
  const [categoria, setCategoria] = useState(modelo ? modelo.categoria : '')
  const [grupos, setGrupos] = useState(() => (modelo
    ? modelo.grupos.map((g, gi) => ({ chave: gi, nome: g.nome, itens: g.itens.map((i, ii) => ({ chave: ii, id: i.id, titulo: i.titulo })) }))
    : [{ chave: 0, nome: '', itens: [{ chave: 1, titulo: '' }] }]))
  const [erro, setErro] = useState(null)
  const [salvando, setSalvando] = useState(false)

  const mudarGrupo = (gc, mudancas) => setGrupos((gs) => gs.map((g) => (g.chave === gc ? { ...g, ...mudancas } : g)))
  const mudarItem = (gc, ic, titulo) => setGrupos((gs) => gs.map((g) => (g.chave === gc
    ? { ...g, itens: g.itens.map((i) => (i.chave === ic ? { ...i, titulo } : i)) } : g)))
  const novoItem = (gc) => setGrupos((gs) => gs.map((g) => (g.chave === gc ? { ...g, itens: [...g.itens, { chave: chave(), titulo: '' }] } : g)))
  const novoGrupo = () => setGrupos((gs) => [...gs, { chave: chave(), nome: '', itens: [{ chave: chave(), titulo: '' }] }])
  const tirarItem = (gc, ic) => {
    if (!window.confirm('Tirar este item do modelo?')) return
    setGrupos((gs) => gs.map((g) => (g.chave === gc ? { ...g, itens: g.itens.filter((i) => i.chave !== ic) } : g)))
  }
  const tirarGrupo = (gc) => {
    if (!window.confirm('Tirar este grupo e todos os itens dele?')) return
    setGrupos((gs) => gs.filter((g) => g.chave !== gc))
  }

  const enviar = async (evento) => {
    evento.preventDefault()
    if (salvando) return
    setSalvando(true)
    setErro(null)
    const resposta = await salvarModeloFvs({
      id: modelo ? modelo.id : undefined, nome, categoria,
      grupos: grupos.map((g) => ({ nome: g.nome, itens: g.itens.map((i) => ({ id: i.id, titulo: i.titulo })) })),
    })
    setSalvando(false)
    if (resposta.erro) { setErro(resposta.erro); return }
    avisar(modelo ? `Modelo salvo: versão ${resposta.data.versao}.` : 'Modelo criado.')
    aoFechar()
  }

  return (
    <div className="fundo-folha" onClick={(e) => { if (e.target === e.currentTarget && !salvando) aoFechar() }}>
      <form className="folha" onSubmit={enviar} noValidate>
        <h2>{modelo ? `Editar ${modelo.codigo}` : 'Novo modelo de ficha'}</h2>
        <div className="campo">
          <label htmlFor="mf-nome">Nome do modelo</label>
          <input id="mf-nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="mf-categoria">Categoria</label>
          <select id="mf-categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Escolha…</option>
            {CATEGORIAS_FVS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {grupos.map((g, gi) => (
          <div key={g.chave} className="ct-item">
            <div className="ct-item-topo">
              <b>Grupo {gi + 1}</b>
              {grupos.length > 1 && <button type="button" className="mini bad" onClick={() => tirarGrupo(g.chave)}>Tirar grupo</button>}
            </div>
            <div className="campo">
              <label htmlFor={`mf-g-${g.chave}`}>Nome do grupo</label>
              <input id={`mf-g-${g.chave}`} type="text" value={g.nome} placeholder="Ex.: Pré-execução"
                onChange={(e) => mudarGrupo(g.chave, { nome: e.target.value })} />
            </div>
            {g.itens.map((i, ii) => (
              <div key={i.chave} className="fvs-edita-item">
                <div className="campo">
                  <label htmlFor={`mf-i-${i.chave}`}>Item {gi + 1}.{ii + 1}</label>
                  <input id={`mf-i-${i.chave}`} type="text" value={i.titulo} onChange={(e) => mudarItem(g.chave, i.chave, e.target.value)} />
                </div>
                {g.itens.length > 1 && <button type="button" className="mini bad" onClick={() => tirarItem(g.chave, i.chave)}>Tirar</button>}
              </div>
            ))}
            <button type="button" className="btn sec" onClick={() => novoItem(g.chave)}>+ Item</button>
          </div>
        ))}
        <button type="button" className="btn sec" onClick={novoGrupo}>+ Grupo</button>

        {erro && <div className="estado erro" role="alert">{erro}</div>}
        <div className="acoes">
          <button type="button" className="btn sec" onClick={aoFechar} disabled={salvando}>Cancelar</button>
          <button type="submit" className="btn pri" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar modelo'}</button>
        </div>
      </form>
    </div>
  )
}
