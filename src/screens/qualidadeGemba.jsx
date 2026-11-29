import { useState } from 'react'
import { hoje, moverObservacaoGemba, salvarObservacaoGemba } from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import {
  FILTROS_DE_PRAZO_GEMBA, STATUS_DA_OBSERVACAO, TIPOS_DE_DESPERDICIO, filtrarObservacoes, observacaoVencida, rankingDeDesperdicios,
  statusVizinho,
} from '../lib/qualidade.js'
import { pode } from '../lib/perfis.js'
import { dataBR } from '../lib/datas.js'
import { Cartao, Icon, Vazio, useAviso } from '../components/index.jsx'
import { CampoDeFoto } from './qualidadePendenciaDetalhe.jsx'

// A cor de cada tipo de desperdício vem de uma classe (gb-t-espera, gb-t-retrabalho...).
const classeDoTipo = (tipo) => 'gb-t-' + tipo.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '-')

function Etiqueta({ tipo }) {
  return <span className={`gb-tag on ${classeDoTipo(tipo)}`}>{tipo}</span>
}

const OBRIGATORIOS = ['local', 'descricao', 'causa_raiz', 'acao', 'responsavel_id']

// Nova observação: onde, o que foi visto, causa raiz, ação, tipos de desperdício, responsável e prazo.
function FormularioDaObservacao({ pessoas, aoFechar }) {
  const avisar = useAviso()
  const [v, setV] = useState({ local: '', descricao: '', causa_raiz: '', acao: '', desperdicios: [], responsavel_id: '', prazo: hoje(), foto: '' })
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState(null)
  const [salvando, setSalvando] = useState(false)

  const mudar = (campo, valor) => {
    setV((atual) => ({ ...atual, [campo]: valor }))
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: undefined }))
  }
  // Parte do estado mais novo (não do que estava na tela), para dois toques seguidos não se perderem.
  const alternarTipo = (tipo) => {
    setV((atual) => ({
      ...atual,
      desperdicios: atual.desperdicios.includes(tipo) ? atual.desperdicios.filter((d) => d !== tipo) : [...atual.desperdicios, tipo],
    }))
    setErros((e) => ({ ...e, desperdicios: undefined }))
  }
  const aoSair = (campo) => {
    if (OBRIGATORIOS.includes(campo) && !String(v[campo] || '').trim()) setErros((e) => ({ ...e, [campo]: 'Preencha este campo.' }))
  }
  const campoDe = (campo, rotulo, entrada) => (
    <div className={`campo ${erros[campo] ? 'com-erro' : ''}`}>
      <label htmlFor={`gb-${campo}`}>{rotulo}</label>
      {entrada}
      {erros[campo] && <small className="erro">{erros[campo]}</small>}
    </div>
  )
  const texto = (campo, linhas) => (linhas
    ? <textarea id={`gb-${campo}`} rows={linhas} value={v[campo]} onChange={(e) => mudar(campo, e.target.value)} onBlur={() => aoSair(campo)} />
    : <input id={`gb-${campo}`} type="text" value={v[campo]} onChange={(e) => mudar(campo, e.target.value)} onBlur={() => aoSair(campo)} />)

  const enviar = async (evento) => {
    evento.preventDefault()
    if (salvando) return
    const faltando = Object.fromEntries(OBRIGATORIOS.filter((c) => !String(v[c] || '').trim()).map((c) => [c, 'Preencha este campo.']))
    if (v.desperdicios.length === 0) faltando.desperdicios = 'Escolha pelo menos um tipo de desperdício.'
    setErros(faltando)
    if (Object.keys(faltando).length) return
    setSalvando(true)
    setErroGeral(null)
    const { erro } = await salvarObservacaoGemba(v)
    setSalvando(false)
    if (erro) { setErroGeral(erro); return }
    avisar('Observação registrada.')
    aoFechar()
  }

  return (
    <div className="fundo-folha" onClick={(e) => { if (e.target === e.currentTarget && !salvando) aoFechar() }}>
      <form className="folha" onSubmit={enviar} noValidate>
        <h2>Nova observação</h2>
        <CampoDeFoto id="gb-foto" rotulo="Foto (opcional)" valor={v.foto} aoMudar={(url) => mudar('foto', url)} />
        {campoDe('local', 'Local', texto('local'))}
        {campoDe('descricao', 'O que foi observado', texto('descricao', 3))}
        {campoDe('causa_raiz', 'Causa raiz', texto('causa_raiz', 2))}
        {campoDe('acao', 'Ação que será feita', texto('acao', 2))}
        <div className={`campo ${erros.desperdicios ? 'com-erro' : ''}`}>
          <span className="rot">Tipos de desperdício (um ou mais)</span>
          <div className="gb-tipos">
            {TIPOS_DE_DESPERDICIO.map((tipo) => (
              <button key={tipo} type="button" aria-pressed={v.desperdicios.includes(tipo)}
                className={`gb-tag ${classeDoTipo(tipo)} ${v.desperdicios.includes(tipo) ? 'on' : ''}`} onClick={() => alternarTipo(tipo)}>
                {tipo}
              </button>
            ))}
          </div>
          {erros.desperdicios && <small className="erro">{erros.desperdicios}</small>}
        </div>
        {campoDe('responsavel_id', 'Responsável',
          <select id="gb-responsavel_id" value={v.responsavel_id} onChange={(e) => mudar('responsavel_id', e.target.value)} onBlur={() => aoSair('responsavel_id')}>
            <option value="">Escolha…</option>
            {pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>)}
        <div className="campo">
          <label htmlFor="gb-prazo">Prazo (opcional)</label>
          <input id="gb-prazo" type="date" value={v.prazo} onChange={(e) => mudar('prazo', e.target.value)} />
          <small>Sem prazo? Apague a data.</small>
        </div>
        {erroGeral && <div className="estado erro" role="alert">{erroGeral}</div>}
        <div className="acoes">
          <button type="button" className="btn sec" onClick={aoFechar} disabled={salvando}>Cancelar</button>
          <button type="submit" className="btn pri" disabled={salvando}>{salvando ? 'Salvando…' : 'Registrar observação'}</button>
        </div>
      </form>
    </div>
  )
}

// Aba 3, Gemba Walk: o ranking de onde a obra mais perde, e o quadro Pendente, Em andamento e Resolvido.
export function QualidadeGemba({ observacoes, role, recarregar, filtros, setFiltros }) {
  const { base, nome } = useObra()
  const avisar = useAviso()
  const dia = hoje()
  const [nova, setNova] = useState(false)
  const [abertas, setAbertas] = useState({})
  const [movendo, setMovendo] = useState(false)
  const podeLancar = pode.lancarQualidade(role)

  const ranking = rankingDeDesperdicios(observacoes)
  const visiveis = filtrarObservacoes(observacoes, filtros, dia)
  const mudarFiltro = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: valor }))
  const fecharNova = () => { setNova(false); recarregar() }

  const mover = async (observacao, status) => {
    if (movendo) return
    setMovendo(true)
    const { erro } = await moverObservacaoGemba(observacao.id, status)
    setMovendo(false)
    if (erro) { avisar(erro); return }
    avisar(`Observação em "${status}".`)
    recarregar()
  }

  if (observacoes.length === 0) {
    return (
      <>
        <Vazio icone="qualidade" titulo="Nenhuma observação ainda"
          texto="Caminhe pela obra e registre onde há desperdício: retrabalho, espera, transporte, movimentação, estoque, superprodução ou processo desnecessário."
          acao={podeLancar ? '+ Registrar a primeira observação' : null} aoAgir={() => setNova(true)} />
        {nova && <FormularioDaObservacao pessoas={base.pessoas} aoFechar={fecharNova} />}
      </>
    )
  }

  const maior = ranking[0]?.quantidade || 1

  const cartao = (o) => {
    const antes = statusVizinho(o.status, 'tras')
    const depois = statusVizinho(o.status, 'frente')
    const vencida = observacaoVencida(o, dia)
    return (
      <article key={o.id} className="gb-card">
        {o.foto && <div className="qd-foto"><img src={o.foto} alt={`Foto: ${o.local}`} /></div>}
        <span className="gb-local"><Icon nome="estrutura" />{o.local}</span>
        <p className="qd-desc">{o.descricao}</p>
        <div className="gb-tags">{o.desperdicios.map((tipo) => <Etiqueta key={tipo} tipo={tipo} />)}</div>
        <span className="t2">
          {nome('pessoa', o.responsavel_id)} · {o.prazo ? `prazo ${dataBR(o.prazo, true)}` : 'sem prazo'}
          {vencida && <> <span className="qd-selo">VENCIDO</span></>}
        </span>
        <button className="link" aria-expanded={Boolean(abertas[o.id])} onClick={() => setAbertas((a) => ({ ...a, [o.id]: !a[o.id] }))}>
          {abertas[o.id] ? 'Esconder causa e ação' : 'Ver causa e ação'}
        </button>
        {abertas[o.id] && (
          <div className="gb-detalhe">
            <p><b>Causa raiz:</b> {o.causa_raiz}</p>
            <p><b>Ação:</b> {o.acao}</p>
          </div>
        )}
        {podeLancar && (
          <div className="ct-card-acoes">
            {antes && <button className="mini" disabled={movendo} onClick={() => mover(o, antes)}>◀ {antes}</button>}
            {depois && <button className="mini ok" disabled={movendo} onClick={() => mover(o, depois)}>{depois} ▶</button>}
          </div>
        )}
      </article>
    )
  }

  return (
    <>
      <Cartao rotulo="Ranking de desperdícios">
        <div className="gb-ranking">
          {ranking.map((r) => (
            <button key={r.tipo} className={`gb-linha ${filtros.desperdicio === r.tipo ? 'on' : ''}`}
              onClick={() => mudarFiltro('desperdicio', filtros.desperdicio === r.tipo ? '' : r.tipo)}>
              <span className={`gb-tag on ${classeDoTipo(r.tipo)}`}>{r.tipo}</span>
              <span className="gb-barra"><i className={classeDoTipo(r.tipo)} style={{ width: `${(100 * r.quantidade) / maior}%` }} /></span>
              <b>{r.quantidade}</b>
            </button>
          ))}
        </div>
      </Cartao>

      <div className="gb-filtros">
        <div className="campo">
          <label htmlFor="gb-busca">Buscar</label>
          <input id="gb-busca" type="search" placeholder="Texto, local, causa ou ação" value={filtros.busca} onChange={(e) => mudarFiltro('busca', e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="gb-tipo">Tipo de desperdício</label>
          <select id="gb-tipo" value={filtros.desperdicio} onChange={(e) => mudarFiltro('desperdicio', e.target.value)}>
            <option value="">Todos</option>
            {TIPOS_DE_DESPERDICIO.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="gb-prazo-filtro">Prazo</label>
          <select id="gb-prazo-filtro" value={filtros.prazo} onChange={(e) => mudarFiltro('prazo', e.target.value)}>
            {FILTROS_DE_PRAZO_GEMBA.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
        </div>
      </div>

      {podeLancar && <button className="btn pri qd-nova-fvs" onClick={() => setNova(true)}>+ Nova observação</button>}

      {visiveis.length === 0 && <div className="linha-vazia">Nenhuma observação com estes filtros.</div>}
      <div className="gb-kanban">
        {STATUS_DA_OBSERVACAO.map((status) => {
          const doStatus = visiveis.filter((o) => o.status === status)
          return (
            <section key={status} className="ct-coluna">
              <header><span className="rot">{status}</span><span className="pl-contagem">{doStatus.length}</span></header>
              {doStatus.length === 0 && <div className="linha-vazia">Nada aqui.</div>}
              {doStatus.map(cartao)}
            </section>
          )
        })}
      </div>

      {nova && <FormularioDaObservacao pessoas={base.pessoas} aoFechar={fecharNova} />}
    </>
  )
}
