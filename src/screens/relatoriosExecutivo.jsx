import { hoje } from '../lib/dados.js'
import { curvaS, custoMedido, evolucaoDaObra, ppcGeral, prazoDaObra } from '../lib/relatorios.js'
import { milhares } from '../lib/formato.js'
import { dataBR } from '../lib/datas.js'
import { Cartao, Kpi } from '../components/index.jsx'
import { CurvaS } from './relatoriosCurvaS.jsx'
import { PainelBloqueado, Rosca } from './relatoriosGraficos.jsx'

const TOM_DA_EVOLUCAO = { ok: 'grn', atencao: 'acc', atraso: 'red' }

// Painel 1, Executivo: "como está a saúde da obra hoje?". Três números, a curva S e o PPC geral.
export function PainelExecutivo({ dados, filtros }) {
  const dia = hoje()
  const { atividades, calendario } = dados.planejamento
  const evolucao = evolucaoDaObra(atividades, calendario, dia)
  const curva = curvaS(atividades, calendario, dia)
  const prazo = prazoDaObra(dados.obra, dia)
  const custo = custoMedido(dados, filtros, dia)
  const ppc = ppcGeral(dados.programacao, filtros, dia)
  const filtrado = Boolean(filtros.empresa) || filtros.periodo !== 'tudo'

  return (
    <section className="bi-painel" aria-labelledby="bi-executivo">
      <h2 id="bi-executivo">Executivo: como está a obra hoje</h2>

      <div className="kpis">
        {evolucao ? (
          <Kpi tom={TOM_DA_EVOLUCAO[evolucao.situacao]} rotulo="Evolução" numero={evolucao.real} sufixo="%"
            sub={`plan ${evolucao.planejado}% · ${evolucao.diferenca >= 0 ? '▲' : '▼'} ${Math.abs(evolucao.diferenca)} pts`} subRuim={evolucao.situacao !== 'ok'} />
        ) : <Kpi rotulo="Evolução" numero="—" sub="sem atividades no Planejamento" />}
        {prazo ? (
          <Kpi tom={prazo.situacao === 'vencido' ? 'red' : ''} rotulo="Prazo" numero={Math.abs(prazo.dias)} sufixo={prazo.dias < 0 ? 'dias de atraso' : 'dias'}
            sub={`meta ${dataBR(prazo.meta, true)}`} subRuim={prazo.situacao === 'vencido'} />
        ) : <Kpi rotulo="Prazo" numero="—" sub="obra sem data-meta" />}
        {custo ? (
          <Kpi tom="acc" rotulo="Custo medido" numero={milhares(custo.total)} sufixo="R$ mil"
            sub={`${custo.quantidade} medição(ões) aprovada(s)`} />
        ) : <Kpi rotulo="Custo medido" numero="—" sub="sem medições nesta obra" />}
      </div>
      {filtrado && <p className="bi-nota">Evolução, prazo e curva S são da obra inteira: o Planejamento não tem empresa nem período.</p>}

      <div className="bi-grade">
        <Cartao rotulo="Curva S: planejado × real">
          {curva ? <CurvaS curva={curva} /> : <PainelBloqueado modulo="planejamento" />}
        </Cartao>
        <Cartao rotulo="PPC geral">
          {ppc ? (
            <Rosca
              centro={ppc.ppc === null ? '—' : `${ppc.ppc}%`} sub={`${ppc.total} atividade(s)`}
              descricao={`PPC geral: ${ppc.ppc === null ? 'sem atividades' : `${ppc.ppc}%`}`}
              fatias={[
                { rotulo: 'Concluídas', valor: ppc.concluidas, cor: 'var(--ok)' },
                { rotulo: 'Não concluídas', valor: ppc.naoConcluidas, cor: 'var(--danger)' },
                { rotulo: 'A concluir', valor: ppc.aConcluir, cor: 'var(--cinza)' },
              ]} />
          ) : <PainelBloqueado modulo="programacao" />}
        </Cartao>
      </div>
    </section>
  )
}
