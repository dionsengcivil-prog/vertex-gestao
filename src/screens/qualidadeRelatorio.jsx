import { hoje } from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import {
  carimbo, descreverFiltrosDoRelatorio, diasEmAberto, estaVencida, filtrarObservacoes, filtrarPendencias, observacaoVencida,
  pendentesPorResponsavel, progressoDaVistoria, rankingDeDesperdicios, resumoDasPendencias, tomDaNc, tomDaPendencia, tomDaSeveridade,
} from '../lib/qualidade.js'
import { dataBR } from '../lib/datas.js'
import { Tag } from '../components/index.jsx'

const horaAgora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

// Relatório de Qualidade para imprimir ou salvar em PDF (window.print). Respeita os filtros
// que estão ligados nas abas Pendências e Gemba; o FVS entra inteiro.
export function RelatorioDeQualidade({ dados, filtrosPendencias, filtrosGemba, aoVoltar }) {
  const { obra, nome } = useObra()
  const dia = hoje()
  const pendencias = filtrarPendencias(dados.pendencias, filtrosPendencias, dia).sort((a, b) => a.numero_registro - b.numero_registro)
  const resumo = resumoDasPendencias(pendencias)
  const porResponsavel = pendentesPorResponsavel(pendencias)
  const observacoes = filtrarObservacoes(dados.gemba, filtrosGemba, dia)
  const ranking = rankingDeDesperdicios(observacoes)
  const emAberto = observacoes.filter((o) => o.status !== 'Resolvido')
  const filtros = descreverFiltrosDoRelatorio(filtrosPendencias, filtrosGemba, (id) => nome('pessoa', id))
  const semFiltro = filtros.pendencias.length === 0 && filtros.gemba.length === 0

  return (
    <div className="rl">
      <div className="rl-acoes no-print">
        <button className="btn sec" onClick={aoVoltar}>← Voltar</button>
        <button className="btn pri" onClick={() => window.print()}>Imprimir / salvar PDF</button>
      </div>

      <header className="rl-cabeca">
        <div className="rl-marca">VERTEX</div>
        <h1>RELATÓRIO DE QUALIDADE</h1>
        <div className="rl-obra">{obra?.nome}</div>
        <div className="t2">Emitido em {dataBR(dia, true)}</div>
        <div className="rl-filtros">
          {semFiltro ? 'Filtros: nenhum (todos os registros)' : (
            <>
              {filtros.pendencias.length > 0 && <div>Pendências — {filtros.pendencias.join(' · ')}</div>}
              {filtros.gemba.length > 0 && <div>Gemba Walk — {filtros.gemba.join(' · ')}</div>}
            </>
          )}
        </div>
      </header>

      <section className="rl-secao">
        <h2>Pendências de vistoria</h2>
        <div className="qd-kpis">
          <div className="qd-kpi neutro"><b>{resumo.total}</b><span>Total</span></div>
          <div className="qd-kpi ruim"><b>{resumo.pendentes}</b><span>Pendentes</span></div>
          <div className="qd-kpi atencao"><b>{resumo.emAndamento}</b><span>Em andamento</span></div>
          <div className="qd-kpi bom"><b>{resumo.resolvidos}</b><span>Resolvidos</span></div>
        </div>

        <h3>Pendentes por responsável</h3>
        {porResponsavel.length === 0
          ? <p className="t2">Nenhuma pendência em aberto.</p>
          : (
            <table className="rl-tabela">
              <thead><tr><th>Responsável</th><th className="num">Em aberto</th></tr></thead>
              <tbody>
                {porResponsavel.map((r) => <tr key={r.responsavel_id}><td>{nome('pessoa', r.responsavel_id)}</td><td className="num">{r.quantidade}</td></tr>)}
              </tbody>
            </table>
          )}

        <h3>Registros</h3>
        {pendencias.length === 0 && <p className="t2">Nenhuma pendência com estes filtros.</p>}
        {pendencias.map((p) => (
          <article key={p.id} className="rl-registro">
            <div className="rl-foto">
              {p.foto ? <img src={p.foto} alt={`Foto da pendência ${p.numero_registro}`} /> : <span>Sem foto</span>}
            </div>
            <div className="rl-corpo">
              <div className="rl-dados">
                <div><span className="rot">Nº</span><b>#{p.numero_registro}</b></div>
                <div><span className="rot">Status</span><span>
                  <Tag tom={tomDaPendencia(p.status)}>{p.status}</Tag>{estaVencida(p, dia) && <span className="qd-selo">VENCIDO</span>}
                </span></div>
                <div><span className="rot">Data da vistoria</span><b>{dataBR(p.data_vistoria, true)}</b></div>
                <div><span className="rot">Vistoriado por</span><b>{nome('pessoa', p.vistoriado_por_id)}</b></div>
                <div><span className="rot">Responsável</span><b>{nome('pessoa', p.responsavel_id)}</b></div>
                <div><span className="rot">Prazo</span><b>{dataBR(p.prazo, true)}</b></div>
                <div><span className="rot">Local</span><b>{p.local}{p.pavimento ? ` · ${p.pavimento}` : ''}</b></div>
                <div><span className="rot">Empresa</span><b>{nome('empreiteiro', p.empreiteiro_id)}</b></div>
              </div>
              <p className="rl-desc">{p.descricao}</p>
              {p.observacoes && <pre className="rl-obs">{p.observacoes}</pre>}
            </div>
          </article>
        ))}
      </section>

      <section className="rl-secao">
        <h2>FVS — Fichas de Verificação de Serviço</h2>
        <h3>Andamento das vistorias</h3>
        {dados.vistorias.length === 0 ? <p className="t2">Nenhuma vistoria nesta obra.</p> : (
          <table className="rl-tabela">
            <thead><tr><th>Modelo / ambiente</th><th className="num">OK</th><th className="num">NC</th><th className="num">Conformidade</th><th>Status</th></tr></thead>
            <tbody>
              {dados.vistorias.map((v) => {
                const pr = progressoDaVistoria(v)
                return (
                  <tr key={v.id}>
                    <td><b>{v.modelo_codigo}</b> {v.modelo_nome}<br /><span className="t2">{v.ambiente}</span></td>
                    <td className="num">{pr.ok}</td>
                    <td className="num">{pr.nc}</td>
                    <td className="num">{pr.conformidade === null ? '—' : `${pr.conformidade}%`}</td>
                    <td><Tag tom={v.status === 'Concluída' ? 'ok' : 'warn'}>{v.status}</Tag></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        <h3>Não conformidades</h3>
        {dados.ncs.length === 0 ? <p className="t2">Nenhuma não conformidade aberta nesta obra.</p> : (
          <table className="rl-tabela">
            <thead><tr><th>Código</th><th>Título</th><th>Severidade</th><th>Status</th><th>Responsável</th><th className="num">Dias em aberto</th></tr></thead>
            <tbody>
              {dados.ncs.map((nc) => (
                <tr key={nc.id}>
                  <td><b>{nc.codigo}</b></td>
                  <td>{nc.titulo}<br /><span className="t2">{nc.ambiente}</span></td>
                  <td><Tag tom={tomDaSeveridade(nc.severidade)}>{nc.severidade}</Tag></td>
                  <td><Tag tom={tomDaNc(nc.status)}>{nc.status}</Tag></td>
                  <td>{nome('pessoa', nc.responsavel_id)}</td>
                  <td className="num">{diasEmAberto(nc, dia)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rl-secao">
        <h2>Gemba Walk</h2>
        <h3>Ranking de desperdícios</h3>
        {ranking.length === 0 ? <p className="t2">Nenhuma observação com estes filtros.</p> : (
          <table className="rl-tabela">
            <thead><tr><th>Desperdício</th><th className="num">Observações</th></tr></thead>
            <tbody>{ranking.map((r) => <tr key={r.tipo}><td>{r.tipo}</td><td className="num">{r.quantidade}</td></tr>)}</tbody>
          </table>
        )}

        <h3>Observações em aberto</h3>
        {emAberto.length === 0 ? <p className="t2">Nenhuma observação em aberto.</p> : (
          <table className="rl-tabela">
            <thead><tr><th>Local e observação</th><th>Ação</th><th>Responsável</th><th>Prazo</th><th>Status</th></tr></thead>
            <tbody>
              {emAberto.map((o) => (
                <tr key={o.id}>
                  <td><b>{o.local}</b><br />{o.descricao}<br /><span className="t2">{o.desperdicios.join(', ')}</span></td>
                  <td>{o.acao}</td>
                  <td>{nome('pessoa', o.responsavel_id)}</td>
                  <td>{o.prazo ? dataBR(o.prazo, true) : 'Sem prazo'}{observacaoVencida(o, dia) && <> <span className="qd-selo">VENCIDO</span></>}</td>
                  <td><Tag tom={tomDaPendencia(o.status)}>{o.status}</Tag></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <footer className="rl-rodape">Relatório gerado automaticamente em {carimbo(dia, horaAgora())}</footer>
    </div>
  )
}
