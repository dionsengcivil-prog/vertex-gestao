import { hoje } from '../lib/dados.js'
import { conformidadePorModelo, desperdiciosDoGemba, pendenciasPorEmpresa, pendenciasPorLocal, tomDaConformidade } from '../lib/relatorios.js'
import { classeDoDesperdicio } from '../lib/qualidade.js'
import { useObra } from '../lib/ObraContext.jsx'
import { Cartao } from '../components/index.jsx'
import { PainelBloqueado, Rosca } from './relatoriosGraficos.jsx'

// As cores da rosca de pendências por empresa; da sexta em diante, tudo entra em "Outras".
const PALETA = ['var(--p)', 'var(--accent)', 'var(--warn)', 'var(--danger)', 'var(--ok)']
const COR_DAS_OUTRAS = 'var(--apagado)'

// Painel 5, Qualidade e entrega: onde a obra está errando e quem cobrar antes de liberar o pagamento.
export function PainelQualidade({ dados, filtros }) {
  const { nome } = useObra()
  const dia = hoje()
  const conformidade = conformidadePorModelo(dados.vistorias, filtros, dia)
  const porEmpresa = pendenciasPorEmpresa(dados.pendencias, filtros, dia)
  const porLocal = pendenciasPorLocal(dados.pendencias, filtros, dia)
  const gemba = desperdiciosDoGemba(dados.gemba)

  return (
    <section className="bi-painel" aria-labelledby="bi-qualidade">
      <h2 id="bi-qualidade">Qualidade e entrega: o que falta corrigir antes de liberar o pagamento</h2>
      {(filtros.empresa || filtros.periodo !== 'tudo') && (
        <p className="bi-nota">
          {filtros.empresa ? 'O FVS e o Gemba não têm empresa (o responsável é uma pessoa): o filtro de empresa vale só para as pendências. ' : ''}
          {filtros.periodo !== 'tudo' ? 'O Gemba não guarda data: o período não se aplica a ele.' : ''}
        </p>
      )}
      <div className="bi-grade bi-iguais">
        <Cartao rotulo="% conforme por ficha FVS">
          {conformidade === null ? <PainelBloqueado modulo="qualidade" /> : <ConformidadePorModelo itens={conformidade} />}
        </Cartao>
        <Cartao rotulo="Pendências em aberto por empresa">
          {porEmpresa === null ? <PainelBloqueado modulo="qualidade" /> : <PendenciasPorEmpresa pendencias={porEmpresa} nome={nome} />}
        </Cartao>
        <Cartao rotulo="Mapa de pendências por local">
          {porLocal === null ? <PainelBloqueado modulo="qualidade" /> : <MapaPorLocal pendencias={porLocal} />}
        </Cartao>
        <Cartao rotulo="Ranking de desperdícios (Gemba Walk)">
          {gemba === null ? <PainelBloqueado modulo="qualidade" /> : <RankingDeDesperdicios gemba={gemba} />}
        </Cartao>
      </div>
    </section>
  )
}

// A pior ficha primeiro: é a que está gerando retrabalho. A cor da barra segue a faixa da regra.
function ConformidadePorModelo({ itens }) {
  if (!itens.length) return <p className="bi-vazio-texto">Nenhuma vistoria neste período.</p>
  return (
    <div className="bi-pareto-bloco">
      <ul className="bi-pareto larga">
        {itens.map((m) => (
          <li key={m.modelo_id} title={`${m.vistorias} vistoria(s): ${m.ok} OK, ${m.nc} NC`}>
            <span className="bi-pareto-nome">{m.codigo} · {m.nome}</span>
            <span className="bi-pareto-trilho"><i className={`faixa ${tomDaConformidade(m.conformidade)}`} style={{ width: `${m.conformidade ?? 0}%` }} /></span>
            <span className="bi-pareto-valor"><b>{m.conformidade === null ? '—' : `${m.conformidade}%`}</b></span>
          </li>
        ))}
      </ul>
      <p className="bi-nota">Conformidade = itens OK ÷ (OK + NC). Itens N.A. e ainda sem resposta ficam de fora.</p>
    </div>
  )
}

function PendenciasPorEmpresa({ pendencias, nome }) {
  if (!pendencias.total) return <p className="bi-vazio-texto">Nenhuma pendência em aberto neste filtro. Bom sinal.</p>
  const principais = pendencias.itens.slice(0, PALETA.length)
  const resto = pendencias.itens.slice(PALETA.length).reduce((s, i) => s + i.quantidade, 0)
  const fatias = [
    ...principais.map((i, n) => ({ rotulo: nome('empreiteiro', i.empreiteiro_id), valor: i.quantidade, cor: PALETA[n] })),
    ...(resto ? [{ rotulo: 'Outras empresas', valor: resto, cor: COR_DAS_OUTRAS }] : []),
  ]
  return <Rosca fatias={fatias} centro={pendencias.total} sub="em aberto" descricao={`${pendencias.total} pendências em aberto, por empresa`} />
}

// Treemap simples: cada local é um bloco, tão grande quanto o número de pendências. O maior é o mais problemático.
function MapaPorLocal({ pendencias }) {
  if (!pendencias.total) return <p className="bi-vazio-texto">Nenhuma pendência em aberto neste filtro. Bom sinal.</p>
  const haDestaque = pendencias.itens.some((l) => l.destaque)
  return (
    <div className="bi-mapa-bloco">
      <div className="bi-mapa" role="list">
        {pendencias.itens.map((l) => (
          <div key={l.local} role="listitem" className={`bi-bloco ${l.destaque ? 'topo' : ''}`}
            style={{ flexGrow: l.quantidade, flexBasis: `${Math.max(28, l.percentual)}%`, minHeight: `${56 + 22 * Math.min(l.quantidade, 4)}px` }}
            title={`${l.local}: ${l.quantidade} pendência(s)`}>
            <span>{l.local}</span>
            <b>{l.quantidade}</b>
          </div>
        ))}
      </div>
      <p className="bi-nota">{haDestaque ? 'O bloco em vermelho é o local com mais pendências em aberto.' : 'Nenhum local concentra mais pendências que os outros.'}</p>
    </div>
  )
}

function RankingDeDesperdicios({ gemba }) {
  const maior = gemba.itens[0]?.quantidade || 1
  return (
    <div className="bi-pareto-bloco">
      <ul className="bi-pareto larga">
        {gemba.itens.map((i) => (
          <li key={i.tipo}>
            <span className="bi-pareto-nome">{i.tipo}</span>
            <span className="bi-pareto-trilho"><i className={`desperdicio ${classeDoDesperdicio(i.tipo)}`} style={{ width: `${(100 * i.quantidade) / maior}%` }} /></span>
            <span className="bi-pareto-valor"><b>{i.quantidade}</b></span>
          </li>
        ))}
      </ul>
      <p className="bi-nota">{gemba.total} observação(ões). Uma observação com dois tipos conta nos dois.</p>
    </div>
  )
}
