import { useState } from 'react'
import { criarVistoria, finalizarVistoria, responderItemDaVistoria } from '../lib/dados.js'
import { RESPOSTAS_FVS, SEVERIDADES, itensNumerados, podeFinalizarVistoria, progressoDaVistoria } from '../lib/qualidade.js'
import { dataBR } from '../lib/datas.js'
import { Tag, useAviso } from '../components/index.jsx'

// Barra do andamento da vistoria: verde OK, vermelho NC, cinza escuro N.A. e cinza claro pendente.
export function BarraDeConformidade({ progresso }) {
  const { total, ok, nc, na, pendentes } = progresso
  const parte = (n) => (total ? `${(100 * n) / total}%` : '0%')
  return (
    <div className="fvs-barra" role="img" aria-label={`${ok} OK, ${nc} NC, ${na} não se aplica, ${pendentes} pendentes`}>
      <i className="ok" style={{ width: parte(ok) }} />
      <i className="nc" style={{ width: parte(nc) }} />
      <i className="na" style={{ width: parte(na) }} />
      <i className="pend" style={{ width: parte(pendentes) }} />
    </div>
  )
}

// Várias fotos com pré-visualização. A foto fica só no aparelho (URL local), sem envio por enquanto.
function CampoDeFotos({ fotos, aoMudar }) {
  const adicionar = (evento) => {
    const novas = [...evento.target.files].map((arquivo) => URL.createObjectURL(arquivo))
    aoMudar([...fotos, ...novas])
    evento.target.value = ''
  }
  return (
    <div className="campo">
      <label htmlFor="nc-fotos">Fotos (opcional)</label>
      <input id="nc-fotos" type="file" accept="image/*" capture="environment" multiple onChange={adicionar} />
      {fotos.length > 0 && (
        <div className="fvs-fotos">
          {fotos.map((url, i) => (
            <span key={url} className="fvs-foto">
              <img src={url} alt={`Foto ${i + 1}`} />
              <button type="button" className="mini bad" aria-label={`Tirar a foto ${i + 1}`} onClick={() => aoMudar(fotos.filter((f) => f !== url))}>Tirar</button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// Painel que abre ao marcar NC: o problema, a solução, a severidade e quem corrige.
function PainelDaNc({ item, pessoas, inicial, aoSalvar, aoFechar }) {
  const [v, setV] = useState(inicial || { descricao: '', solucao: '', severidade: '', responsavel_id: '', fotos: [] })
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const mudar = (campo, valor) => {
    setV((atual) => ({ ...atual, [campo]: valor }))
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: undefined }))
  }
  const aviso = (campo) => erros[campo] && <small className="erro">{erros[campo]}</small>

  const enviar = async (evento) => {
    evento.preventDefault()
    if (salvando) return
    const faltando = Object.fromEntries(['descricao', 'severidade', 'responsavel_id'].filter((c) => !String(v[c] || '').trim()).map((c) => [c, 'Preencha este campo.']))
    setErros(faltando)
    if (Object.keys(faltando).length) return
    setSalvando(true)
    setErroGeral(null)
    const { erro } = await aoSalvar(v)
    setSalvando(false)
    if (erro) setErroGeral(erro)
  }

  return (
    <div className="fundo-folha" onClick={(e) => { if (e.target === e.currentTarget && !salvando) aoFechar() }}>
      <form className="folha" onSubmit={enviar} noValidate>
        <h2>Não conformidade · item {item.numero}</h2>
        <p className="pl-nota">{item.titulo}</p>
        <CampoDeFotos fotos={v.fotos} aoMudar={(fotos) => mudar('fotos', fotos)} />
        <div className={`campo ${erros.descricao ? 'com-erro' : ''}`}>
          <label htmlFor="nc-descricao">O que está errado</label>
          <textarea id="nc-descricao" rows={3} value={v.descricao} onChange={(e) => mudar('descricao', e.target.value)} />
          {aviso('descricao')}
        </div>
        <div className="campo">
          <label htmlFor="nc-solucao">Solução proposta (opcional)</label>
          <textarea id="nc-solucao" rows={2} value={v.solucao} onChange={(e) => mudar('solucao', e.target.value)} />
        </div>
        <div className={`campo ${erros.severidade ? 'com-erro' : ''}`}>
          <label htmlFor="nc-severidade">Severidade</label>
          <select id="nc-severidade" value={v.severidade} onChange={(e) => mudar('severidade', e.target.value)}>
            <option value="">Escolha…</option>
            {SEVERIDADES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {aviso('severidade')}
        </div>
        <div className={`campo ${erros.responsavel_id ? 'com-erro' : ''}`}>
          <label htmlFor="nc-responsavel">Quem corrige</label>
          <select id="nc-responsavel" value={v.responsavel_id} onChange={(e) => mudar('responsavel_id', e.target.value)}>
            <option value="">Escolha…</option>
            {pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
          {aviso('responsavel_id')}
        </div>
        {erroGeral && <div className="estado erro" role="alert">{erroGeral}</div>}
        <div className="acoes">
          <button type="button" className="btn sec" onClick={aoFechar} disabled={salvando}>Cancelar</button>
          <button type="submit" className="btn pri" disabled={salvando}>{salvando ? 'Salvando…' : 'Registrar NC'}</button>
        </div>
      </form>
    </div>
  )
}

// Nova vistoria: escolhe o modelo da ficha e o ambiente (texto livre).
export function NovaVistoria({ modelos, aoCriar, aoFechar }) {
  const [modeloId, setModeloId] = useState('')
  const [ambiente, setAmbiente] = useState('')
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState(null)
  const [salvando, setSalvando] = useState(false)

  const enviar = async (evento) => {
    evento.preventDefault()
    if (salvando) return
    const faltando = {}
    if (!modeloId) faltando.modelo = 'Escolha o modelo da ficha.'
    if (!ambiente.trim()) faltando.ambiente = 'Preencha este campo.'
    setErros(faltando)
    if (Object.keys(faltando).length) return
    setSalvando(true)
    setErroGeral(null)
    const { data, erro } = await criarVistoria({ modelo_id: modeloId, ambiente })
    setSalvando(false)
    if (erro) { setErroGeral(erro); return }
    aoCriar(data.id)
  }

  return (
    <div className="fundo-folha" onClick={(e) => { if (e.target === e.currentTarget && !salvando) aoFechar() }}>
      <form className="folha" onSubmit={enviar} noValidate>
        <h2>Nova vistoria</h2>
        <div className={`campo ${erros.modelo ? 'com-erro' : ''}`}>
          <label htmlFor="nv-modelo">Modelo da ficha</label>
          <select id="nv-modelo" value={modeloId} onChange={(e) => { setModeloId(e.target.value); setErros({}) }}>
            <option value="">Escolha…</option>
            {modelos.map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.nome}</option>)}
          </select>
          {erros.modelo && <small className="erro">{erros.modelo}</small>}
        </div>
        <div className={`campo ${erros.ambiente ? 'com-erro' : ''}`}>
          <label htmlFor="nv-ambiente">Ambiente</label>
          <input id="nv-ambiente" type="text" value={ambiente} placeholder="Ex.: Banheiro Social · Térreo"
            onChange={(e) => { setAmbiente(e.target.value); setErros({}) }} />
          {erros.ambiente && <small className="erro">{erros.ambiente}</small>}
        </div>
        {erroGeral && <div className="estado erro" role="alert">{erroGeral}</div>}
        <div className="acoes">
          <button type="button" className="btn sec" onClick={aoFechar} disabled={salvando}>Cancelar</button>
          <button type="submit" className="btn pri" disabled={salvando}>{salvando ? 'Criando…' : 'Abrir a ficha'}</button>
        </div>
      </form>
    </div>
  )
}

// A ficha em execução: cada item com OK, NC e N.A. Vistoria concluída vira só leitura.
export function VistoriaChecklist({ vistoria, ncs, pessoas, podeEditar, aoVoltar, abrirNc, recarregar, nome }) {
  const avisar = useAviso()
  const [painel, setPainel] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const progresso = progressoDaVistoria(vistoria)
  const concluida = vistoria.status === 'Concluída'
  const editavel = podeEditar && !concluida
  const ncDoItem = (itemId) => ncs.find((n) => n.vistoria_id === vistoria.id && n.item_id === itemId)

  const marcar = async (item, marca, nc = null) => {
    if (ocupado) return { erro: null }
    const atual = ncDoItem(item.id)
    if (atual && marca !== 'NC' && !window.confirm(`Isto apaga a ${atual.codigo}, que ainda está aberta. Continuar?`)) return { erro: null }
    setOcupado(true)
    const resposta = await responderItemDaVistoria(vistoria.id, item.id, marca, nc)
    setOcupado(false)
    if (resposta.erro) { avisar(resposta.erro); return resposta }
    recarregar()
    return resposta
  }

  const escolher = (item, marca) => {
    if (marca === 'NC') setPainel(item)
    else marcar(item, marca)
  }

  const salvarNc = async (dados) => {
    const resposta = await marcar(painel, 'NC', dados)
    if (!resposta.erro) { avisar('Não conformidade registrada.'); setPainel(null) }
    return resposta
  }

  const finalizar = async () => {
    if (!window.confirm('Depois de finalizar, a vistoria fica só para leitura. Finalizar?')) return
    setOcupado(true)
    const { erro } = await finalizarVistoria(vistoria.id)
    setOcupado(false)
    if (erro) { avisar(erro); return }
    avisar('Vistoria concluída.')
    recarregar()
  }

  return (
    <>
      <div className="qd-card-topo">
        <button className="link" onClick={aoVoltar}>← Voltar às vistorias</button>
        {concluida && <Tag tom="ok">✓ Concluída</Tag>}
      </div>
      <div className="card fvs-cabeca">
        <b>{vistoria.modelo_codigo} · {vistoria.modelo_nome}</b>
        <span className="t2">{vistoria.ambiente} · {dataBR(vistoria.criada_em, true)} · {nome('pessoa', vistoria.criada_por_id)}</span>
        <BarraDeConformidade progresso={progresso} />
        <div className="fvs-numeros">
          <span><b>{progresso.conformidade === null ? '—' : `${progresso.conformidade}%`}</b> conforme</span>
          <span>{progresso.verificados} de {progresso.total} itens verificados</span>
        </div>
      </div>

      {itensNumerados(vistoria.grupos).map((grupo) => (
        <div key={grupo.nome} className="card">
          <div className="card-h"><span className="rot">{grupo.nome}</span></div>
          {grupo.itens.map((item) => {
            const marca = vistoria.respostas[item.id]
            const nc = ncDoItem(item.id)
            return (
              <div key={item.id} className="fvs-item">
                <div className="fvs-item-titulo">
                  <b className="pl-cod">{item.numero}</b> {item.titulo}
                  {nc && <button className="link" onClick={() => abrirNc(nc.id)}>{nc.codigo} · {nc.status}</button>}
                </div>
                <div className="fvs-opcoes" role="group" aria-label={`Resposta do item ${item.numero}`}>
                  {RESPOSTAS_FVS.map((r) => (
                    <button key={r} type="button" aria-pressed={marca === r}
                      className={`fvs-opcao ${r === 'OK' ? 'ok' : r === 'NC' ? 'nc' : 'na'} ${marca === r ? 'on' : ''}`}
                      disabled={!editavel || ocupado} onClick={() => escolher(item, r)}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ))}

      {editavel && (
        <div className="acoes">
          <button className="btn pri" disabled={!podeFinalizarVistoria(vistoria) || ocupado} onClick={finalizar}>Finalizar vistoria</button>
        </div>
      )}
      {editavel && !podeFinalizarVistoria(vistoria) && (
        <p className="pl-nota">Marque OK, NC ou N.A. em todos os itens para finalizar. Faltam {progresso.pendentes}.</p>
      )}

      {painel && (
        <PainelDaNc item={painel} pessoas={pessoas}
          inicial={ncDoItem(painel.id) ? {
            descricao: ncDoItem(painel.id).descricao, solucao: ncDoItem(painel.id).solucao || '', severidade: ncDoItem(painel.id).severidade,
            responsavel_id: ncDoItem(painel.id).responsavel_id, fotos: ncDoItem(painel.id).fotos,
          } : null}
          aoSalvar={salvarNc} aoFechar={() => setPainel(null)} />
      )}
    </>
  )
}
