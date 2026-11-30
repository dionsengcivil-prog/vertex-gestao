import { fluxoDosContratos, matrizDeEmpreiteiros, saldoPorContrato } from '../lib/relatorios.js'
import { tomDaEtapaDoContrato } from '../lib/medicao.js'
import { moeda } from '../lib/formato.js'
import { useObra } from '../lib/ObraContext.jsx'
import { Barra, Cartao, Tag } from '../components/index.jsx'
import { PainelBloqueado } from './relatoriosGraficos.jsx'

// Painel 3, Contratos e Medições: o fluxo dos contratos, quanto cada empreiteiro já mediu e quanto
// ainda vai sair do caixa. Valores em R$: só chega a quem vê valor. É a posição de hoje.
export function PainelContratos({ dados, filtros }) {
  const { nome } = useObra()
  const fluxo = fluxoDosContratos(dados.contratos, dados.itens, filtros)
  const matriz = matrizDeEmpreiteiros(dados, filtros)
  const saldos = saldoPorContrato(dados, filtros)

  return (
    <section className="bi-painel" aria-labelledby="bi-contratos">
      <h2 id="bi-contratos">Contratos e medições: quanto já foi medido e quanto ainda vai sair do caixa</h2>
      {filtros.periodo !== 'tudo' && <p className="bi-nota">Contratos e saldos mostram a posição de hoje: o período não se aplica a este painel.</p>}

      {fluxo ? (
        <div className="bi-fluxo quatro">
          {fluxo.map((f) => (
            <div key={f.etapa} className="bi-mini">
              <Tag tom={tomDaEtapaDoContrato(f.etapa)}>{f.etapa}</Tag>
              <b>{f.quantidade}</b>
              <span>{f.quantidade === 0 ? 'nenhum contrato' : f.valor > 0 ? moeda(f.valor) : 'valor a definir'}</span>
            </div>
          ))}
        </div>
      ) : <Cartao rotulo="Fluxo dos contratos"><PainelBloqueado modulo="medicao" /></Cartao>}

      <Cartao rotulo="Matriz de empreiteiros">
        {matriz === null ? <PainelBloqueado modulo="medicao" /> : matriz.length === 0 ? (
          <p className="bi-vazio-texto">Nenhum contrato ativo ou concluído neste filtro ainda.</p>
        ) : <MatrizDeEmpreiteiros linhas={matriz} nome={nome} />}
      </Cartao>

      <Cartao rotulo="Saldo a medir por contrato">
        {saldos === null ? <PainelBloqueado modulo="medicao" /> : saldos.length === 0 ? (
          <p className="bi-vazio-texto">Nenhum contrato ativo com saldo a medir neste filtro.</p>
        ) : <SaldoPorContrato linhas={saldos} nome={nome} />}
      </Cartao>
    </section>
  )
}

function MatrizDeEmpreiteiros({ linhas, nome }) {
  const total = linhas.reduce((t, l) => ({ valorTotal: t.valorTotal + l.valorTotal, medido: t.medido + l.medido, saldo: t.saldo + l.saldo }), { valorTotal: 0, medido: 0, saldo: 0 })
  const percentualTotal = total.valorTotal ? Math.min(100, Math.round((100 * total.medido) / total.valorTotal)) : 0
  return (
    <div className="bi-tabela-rolagem">
      <table className="bi-tabela">
        <thead>
          <tr><th>Empreiteiro</th><th className="num">Valor total</th><th>% medido</th><th className="num">Saldo a medir</th></tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.empreiteiro_id}>
              <td>{nome('empreiteiro', l.empreiteiro_id)}<br /><small className="t2">{l.contratos} contrato(s)</small></td>
              <td className="num">{moeda(l.valorTotal)}</td>
              <td><div className="bi-celula-barra"><Barra percentual={l.percentual} /><b>{l.percentual}%</b></div></td>
              <td className="num">{moeda(l.saldo)}</td>
            </tr>
          ))}
        </tbody>
        {linhas.length > 1 && (
          <tfoot>
            <tr>
              <td>Total</td>
              <td className="num">{moeda(total.valorTotal)}</td>
              <td><div className="bi-celula-barra"><Barra percentual={percentualTotal} /><b>{percentualTotal}%</b></div></td>
              <td className="num">{moeda(total.saldo)}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

function SaldoPorContrato({ linhas, nome }) {
  const maior = linhas[0].saldo
  return (
    <ul className="bi-pareto larga bi-pareto-bloco">
      {linhas.map((l) => (
        <li key={l.contrato_id} title={`${l.numero}: contratado ${moeda(l.contratado)}, medido ${moeda(l.medido)} (${l.percentual}%)`}>
          <span className="bi-pareto-nome">{l.numero} · {nome('empreiteiro', l.empreiteiro_id)}</span>
          <span className="bi-pareto-trilho"><i className="topo" style={{ width: `${(100 * l.saldo) / maior}%` }} /></span>
          <span className="bi-pareto-valor"><b>{moeda(l.saldo)}</b></span>
        </li>
      ))}
    </ul>
  )
}
