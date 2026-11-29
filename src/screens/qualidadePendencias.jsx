import { useState } from 'react'
import { hoje } from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import {
  FILTROS_DE_PRAZO, STATUS_DA_PENDENCIA, estaVencida, filtrarPendencias, pendentesPorResponsavel, resumoDasPendencias, tomDaPendencia,
} from '../lib/qualidade.js'
import { pode } from '../lib/perfis.js'
import { dataBR } from '../lib/datas.js'
import { Cartao, Icon, Tag, Vazio } from '../components/index.jsx'
import { DetalheDaPendencia, FormularioDaPendencia } from './qualidadePendenciaDetalhe.jsx'

// Aba 1, Pendências: vistoria rápida. Indicadores, quem tem mais pendência, filtros e os cartões.
export function QualidadePendencias({ pendencias, role, recarregar, filtros, setFiltros }) {
  const { base, nome } = useObra()
  const dia = hoje()
  const [aberta, setAberta] = useState(null)
  const [nova, setNova] = useState(false)
  const podeLancar = pode.lancarQualidade(role)

  const resumo = resumoDasPendencias(pendencias)
  const porResponsavel = pendentesPorResponsavel(pendencias)
  const visiveis = filtrarPendencias(pendencias, filtros, dia).sort((a, b) => b.numero_registro - a.numero_registro)
  const mudarFiltro = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: valor }))
  const pendenciaAberta = pendencias.find((p) => p.id === aberta)
  const fecharNova = () => { setNova(false); recarregar() }

  if (pendencias.length === 0) {
    return (
      <>
        <Vazio icone="foto" titulo="Nenhuma pendência registrada"
          texto="Na vistoria, registre cada problema com foto, local, empresa e prazo. Quem corrige e quem acompanha ficam à vista."
          acao={podeLancar ? '+ Registrar a primeira pendência' : null} aoAgir={() => setNova(true)} />
        {nova && <FormularioDaPendencia base={base} aoFechar={fecharNova} />}
      </>
    )
  }

  return (
    <>
      <div className="qd-kpis">
        <div className="qd-kpi neutro"><b>{resumo.total}</b><span>Total</span></div>
        <div className="qd-kpi ruim"><b>{resumo.pendentes}</b><span>Pendentes</span></div>
        <div className="qd-kpi atencao"><b>{resumo.emAndamento}</b><span>Em andamento</span></div>
        <div className="qd-kpi bom"><b>{resumo.resolvidos}</b><span>Resolvidos</span></div>
      </div>

      <Cartao rotulo="Pendentes por responsável">
        {porResponsavel.length === 0
          ? <div className="linha-vazia">Nenhuma pendência em aberto.</div>
          : (
            <div className="qd-responsaveis">
              {porResponsavel.map((r) => (
                <button key={r.responsavel_id} className={`qd-badge ${filtros.responsavel === r.responsavel_id ? 'on' : ''}`}
                  onClick={() => mudarFiltro('responsavel', filtros.responsavel === r.responsavel_id ? '' : r.responsavel_id)}>
                  {nome('pessoa', r.responsavel_id)} <b>{r.quantidade}</b>
                </button>
              ))}
            </div>
          )}
      </Cartao>

      <div className="qd-filtros">
        <div className="campo">
          <label htmlFor="qd-busca">Buscar</label>
          <input id="qd-busca" type="search" placeholder="Texto ou local" value={filtros.busca} onChange={(e) => mudarFiltro('busca', e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="qd-status">Status</label>
          <select id="qd-status" value={filtros.status} onChange={(e) => mudarFiltro('status', e.target.value)}>
            <option value="">Todos</option>
            {STATUS_DA_PENDENCIA.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="qd-resp">Responsável</label>
          <select id="qd-resp" value={filtros.responsavel} onChange={(e) => mudarFiltro('responsavel', e.target.value)}>
            <option value="">Todos</option>
            {base.pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="qd-prazo">Prazo</label>
          <select id="qd-prazo" value={filtros.prazo} onChange={(e) => mudarFiltro('prazo', e.target.value)}>
            {FILTROS_DE_PRAZO.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
        </div>
      </div>

      {podeLancar && <button className="btn pri qd-nova" onClick={() => setNova(true)}>+ Nova pendência</button>}

      {visiveis.length === 0
        ? <div className="linha-vazia">Nenhuma pendência com estes filtros.</div>
        : (
          <div className="qd-grid">
            {visiveis.map((p) => (
              <button key={p.id} className={`qd-card ${p.status === 'Resolvido' ? 'resolvida' : ''}`} onClick={() => setAberta(p.id)}>
                <div className="qd-card-topo">
                  <b>#{p.numero_registro}</b>
                  <span className="qd-card-tags">
                    {estaVencida(p, dia) && <span className="qd-selo">VENCIDO</span>}
                    <Tag tom={tomDaPendencia(p.status)}>{p.status}</Tag>
                  </span>
                </div>
                <div className="qd-foto">
                  {p.foto ? <img src={p.foto} alt={`Foto da pendência ${p.numero_registro}`} /> : <div className="qd-sem-foto"><Icon nome="foto" /></div>}
                </div>
                <p className="qd-desc">{p.descricao}</p>
                <span className="t2">{nome('pessoa', p.responsavel_id)} · prazo {dataBR(p.prazo, true)}</span>
              </button>
            ))}
          </div>
        )}

      {podeLancar && (
        <button className="qd-fab" aria-label="Nova pendência, com a câmera" onClick={() => setNova(true)}><Icon nome="foto" /></button>
      )}

      {nova && <FormularioDaPendencia base={base} aoFechar={fecharNova} />}
      {pendenciaAberta && (
        <DetalheDaPendencia pendencia={pendenciaAberta} podeEditar={podeLancar} recarregar={recarregar} aoFechar={() => setAberta(null)} />
      )}
    </>
  )
}
