import { hoje } from '../lib/dados.js'
import { movimentoDoEstoque, pedidosPorEtapa, prazoDeEntrega, suprimentosAtrasados } from '../lib/relatorios.js'
import { tomDaEtapa } from '../lib/suprimentos.js'
import { useObra } from '../lib/ObraContext.jsx'
import { dataBR } from '../lib/datas.js'
import { Cartao, Tag } from '../components/index.jsx'

// Painel 4, Materiais: onde está cada pedido, o que está atrasado, quanto o canteiro espera pelo
// material e, se a obra usa o estoque, a movimentação. Sem valor em R$: é só prazo e quantidade.
export function PainelMateriais({ dados, filtros }) {
  const { nome } = useObra()
  const dia = hoje()
  const etapas = pedidosPorEtapa(dados.suprimentos, dia)
  const atrasados = suprimentosAtrasados(dados.suprimentos, dados.insumos, dia)
  const prazo = prazoDeEntrega(dados.suprimentos, filtros, dia)
  const estoque = movimentoDoEstoque(dados.movimentos, filtros, dia)
  const frente = (s) => `${nome('fase', s.fase_id)}${s.torre_id ? ` · ${nome('torre', s.torre_id)}` : ' · fase inteira'}`

  return (
    <section className="bi-painel" aria-labelledby="bi-materiais">
      <h2 id="bi-materiais">Materiais: o canteiro está esperando por quê?</h2>
      {(filtros.empresa || filtros.periodo !== 'tudo') && (
        <p className="bi-nota">
          {filtros.empresa ? 'Suprimento não tem empresa (tem fornecedor): o filtro de empresa não se aplica aqui. ' : ''}
          {filtros.periodo !== 'tudo' ? 'O período vale só para o prazo médio e para o estoque; etapas e atrasos são a posição de hoje.' : ''}
        </p>
      )}

      {etapas ? (
        <div className="bi-fluxo tres">
          {etapas.map((e) => (
            <div key={e.etapa} className="bi-mini">
              <Tag tom={tomDaEtapa(e.etapa)}>{e.etapa}</Tag>
              <b>{e.quantidade}</b>
              <span className={e.atrasados ? 'ruim' : ''}>{e.atrasados ? `${e.atrasados} atrasado(s)` : e.etapa === 'Entregue' ? 'já na obra' : 'nenhum atrasado'}</span>
            </div>
          ))}
        </div>
      ) : <Cartao rotulo="Pedidos por etapa"><SemSuprimento /></Cartao>}

      <div className="bi-grade bi-iguais">
        <Cartao rotulo="Atrasados">
          {atrasados === null ? <SemSuprimento /> : atrasados.length === 0 ? (
            <p className="bi-vazio-texto">Nada atrasado agora. Bom sinal.</p>
          ) : (
            <div className="bi-atraso">
              <div className="bi-atraso-total"><b>{atrasados.length}</b><span>suprimento(s) atrasado(s)</span></div>
              <ul>
                {atrasados.map((a) => (
                  <li key={a.id}>
                    <strong>{a.material}</strong>
                    <span>{frente(a)} · <b className="ruim">{a.dias} {a.dias === 1 ? 'dia' : 'dias'} de atraso</b></span>
                    <small>{a.etapa === 'A pedir' ? 'A pedir' : 'Pedido feito'}: {a.motivo}</small>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Cartao>

        <Cartao rotulo="Prazo de entrega: do pedido à chegada">
          {prazo === null ? <SemSuprimento /> : <PrazoDeEntrega prazo={prazo} />}
        </Cartao>
      </div>

      {estoque && (
        <Cartao rotulo="Movimentação do estoque por semana">
          {estoque.length === 0 ? <p className="bi-vazio-texto">Nenhum lançamento de estoque neste período.</p> : <MovimentoDoEstoque semanas={estoque} />}
        </Cartao>
      )}
    </section>
  )
}

function SemSuprimento() {
  return <p className="bi-vazio-texto">Ainda não há suprimento programado nesta obra. Lance as linhas no módulo Suprimentos para liberar este painel.</p>
}

// A média em dias e as últimas 4 semanas. O canteiro está esperando mais ou menos pelo material?
function PrazoDeEntrega({ prazo }) {
  const maior = Math.max(1, ...prazo.tendencia.map((t) => t.dias ?? 0))
  return (
    <div className="bi-prazo">
      <div className="bi-prazo-numero">
        <b>{prazo.media === null ? '—' : prazo.media}</b>
        <span>{prazo.media === null ? 'nenhuma entrega no período' : `${prazo.media === 1 ? 'dia' : 'dias'} em média · ${prazo.entregas} entrega(s)`}</span>
      </div>
      <div className="bi-mini-barras" role="list" aria-label="Prazo médio de entrega nas últimas 4 semanas">
        {prazo.tendencia.map((t) => (
          <div key={t.semana} role="listitem" className="bi-mini-barra" title={t.dias === null ? 'Sem entrega nesta semana' : `${t.entregas} entrega(s), ${t.dias} dias em média`}>
            <span>{t.dias === null ? '—' : `${t.dias} d`}</span>
            <div className="bi-mini-trilho"><i style={{ height: t.dias === null ? '0%' : `${Math.max(6, (100 * t.dias) / maior)}%` }} /></div>
            <small>{dataBR(t.semana)}</small>
          </div>
        ))}
      </div>
      <p className="bi-nota">Últimas 4 semanas, pela semana da chegada.</p>
    </div>
  )
}

// Entradas e saídas por semana. Conta lançamentos: cada insumo tem a sua unidade, então não dá para somar.
function MovimentoDoEstoque({ semanas }) {
  const maior = Math.max(1, ...semanas.flatMap((s) => [s.entradas, s.saidas, s.outros]))
  const barra = (n, classe) => (
    <div className="bi-dupla-coluna"><span>{n}</span><i className={classe} style={{ height: `${n ? Math.max(8, (100 * n) / maior) : 0}%` }} /></div>
  )
  return (
    <div className="bi-ppc">
      <div className="bi-duplas" role="list">
        {semanas.map((s) => (
          <div key={s.semana} role="listitem" className="bi-dupla" aria-label={`Semana de ${dataBR(s.semana)}: ${s.entradas} entradas, ${s.saidas} saídas, ${s.outros} outros`}>
            <div className="bi-dupla-barras">{barra(s.entradas, 'entrada')}{barra(s.saidas, 'saida')}{barra(s.outros, 'outro')}</div>
            <small>{dataBR(s.semana)}</small>
          </div>
        ))}
      </div>
      <ul className="bi-legenda">
        <li><i className="entrada" />Entradas</li>
        <li><i className="saida" />Saídas</li>
        <li><i className="outro" />Estornos e transferências</li>
      </ul>
      <p className="bi-nota">Conta lançamentos, não quantidade: cada insumo tem a sua unidade (saco, kg, m³).</p>
    </div>
  )
}
