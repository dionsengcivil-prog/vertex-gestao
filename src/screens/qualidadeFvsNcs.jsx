import { useState } from 'react'
import { hoje, mudarStatusDaNc } from '../lib/dados.js'
import { diasEmAberto, tomDaNc, tomDaSeveridade } from '../lib/qualidade.js'
import { dataBR } from '../lib/datas.js'
import { Tag, useAviso } from '../components/index.jsx'

// Lista das não conformidades: as abertas primeiro, as mais antigas em cima.
export function ListaDeNcs({ ncs, nome, aoAbrir }) {
  const dia = hoje()
  const ordenadas = [...ncs].sort((a, b) => {
    const abertaA = a.status !== 'Fechada'
    const abertaB = b.status !== 'Fechada'
    if (abertaA !== abertaB) return abertaA ? -1 : 1
    return diasEmAberto(b, dia) - diasEmAberto(a, dia)
  })
  return (
    <div className="fvs-ncs">
      {ordenadas.map((nc) => (
        <button key={nc.id} className="fvs-nc" onClick={() => aoAbrir(nc.id)}>
          <div className="qd-card-topo">
            <b>{nc.codigo}</b>
            <span className="qd-card-tags">
              <Tag tom={tomDaSeveridade(nc.severidade)}>{nc.severidade}</Tag>
              <Tag tom={tomDaNc(nc.status)}>{nc.status}</Tag>
            </span>
          </div>
          <p className="qd-desc">{nc.titulo}</p>
          <span className="t2">{nc.ambiente} · item {nc.item_numero}</span>
          <span className="t2">{nome('pessoa', nc.responsavel_id)} · {diasEmAberto(nc, dia)} {diasEmAberto(nc, dia) === 1 ? 'dia' : 'dias'} {nc.status === 'Fechada' ? 'até fechar' : 'em aberto'}</span>
        </button>
      ))}
    </div>
  )
}

// A NC por inteiro: o problema, as fotos, a linha do tempo e o próximo passo do fluxo.
export function DetalheDaNc({ nc, nome, podeLancar, podeFechar, recarregar, aoFechar }) {
  const avisar = useAviso()
  const [nota, setNota] = useState('')
  const [erro, setErro] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const dia = hoje()

  const agir = async (acao, texto) => {
    if (ocupado) return
    setErro(null)
    setOcupado(true)
    const resposta = await mudarStatusDaNc(nc.id, acao, { nota })
    setOcupado(false)
    if (resposta.erro) { setErro(resposta.erro); return }
    avisar(texto)
    setNota('')
    recarregar()
  }

  return (
    <div className="fundo-folha" onClick={(e) => { if (e.target === e.currentTarget) aoFechar() }}>
      <div className="folha" role="dialog" aria-label={`Não conformidade ${nc.codigo}`}>
        <div className="qd-card-topo">
          <h2>{nc.codigo}</h2>
          <span className="qd-card-tags">
            <Tag tom={tomDaSeveridade(nc.severidade)}>{nc.severidade}</Tag>
            <Tag tom={tomDaNc(nc.status)}>{nc.status}</Tag>
          </span>
        </div>
        <p><b>{nc.titulo}</b></p>
        <p>{nc.descricao}</p>
        {nc.solucao && <p className="t2"><b>Solução proposta:</b> {nc.solucao}</p>}

        <div className="qd-dados">
          <div><span className="rot">Ambiente</span><b>{nc.ambiente} · item {nc.item_numero}</b></div>
          <div><span className="rot">Responsável</span><b>{nome('pessoa', nc.responsavel_id)}</b></div>
          <div><span className="rot">Aberta em</span><b>{dataBR(nc.aberta_em, true)}</b></div>
          <div><span className="rot">{nc.status === 'Fechada' ? 'Tempo até fechar' : 'Em aberto há'}</span><b>{diasEmAberto(nc, dia)} dias</b></div>
        </div>

        {nc.fotos.length > 0 && (
          <div className="fvs-fotos">
            {nc.fotos.map((url, i) => <img key={url} className="fvs-foto-grande" src={url} alt={`Foto ${i + 1} da ${nc.codigo}`} />)}
          </div>
        )}

        <span className="rot">Linha do tempo</span>
        <ol className="fvs-timeline">
          {nc.timeline.map((passo, i) => (
            <li key={i}>
              <b>{passo.acao}</b> por {nome('pessoa', passo.por_id)}
              <span className="t2">{dataBR(passo.em)} {passo.hora}{passo.nota ? ` · ${passo.nota}` : ''}</span>
            </li>
          ))}
        </ol>

        {nc.status !== 'Fechada' && (podeLancar || podeFechar) && (
          <div className="campo">
            <label htmlFor="nc-nota">Nota (opcional; obrigatória para reprovar)</label>
            <textarea id="nc-nota" rows={2} value={nota} onChange={(e) => { setNota(e.target.value); setErro(null) }} />
          </div>
        )}
        {erro && <div className="estado erro" role="alert">{erro}</div>}

        <div className="acoes">
          {nc.status === 'Aberta' && podeLancar && (
            <button className="btn pri" disabled={ocupado} onClick={() => agir('encaminhar', 'NC encaminhada para correção.')}>Encaminhar p/ correção</button>
          )}
          {nc.status === 'Encaminhada' && podeLancar && (
            <button className="btn pri" disabled={ocupado} onClick={() => agir('corrigir', 'NC marcada como corrigida.')}>Marcar corrigida</button>
          )}
          {nc.status === 'Corrigida' && podeFechar && (
            <>
              <button className="btn bad" disabled={ocupado} onClick={() => agir('reprovar', 'NC reprovada: volta para correção.')}>Reprovar</button>
              <button className="btn ok" disabled={ocupado} onClick={() => agir('aprovar', 'NC aprovada e fechada.')}>Aprovar e fechar</button>
            </>
          )}
          <button className="btn sec" onClick={aoFechar}>Fechar</button>
        </div>
        {nc.status === 'Corrigida' && !podeFechar && <p className="pl-nota">Só gerente e planejador aprovam ou reprovam a correção.</p>}
      </div>
    </div>
  )
}
