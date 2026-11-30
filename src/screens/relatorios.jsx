import { useState } from 'react'
import { carregarRelatorios } from '../lib/dados.js'
import { useDados } from '../lib/useDados.js'
import { useObra } from '../lib/ObraContext.jsx'
import { PERIODOS, SEM_FILTRO, empresasComDados } from '../lib/relatorios.js'
import { Chips, Estado, Vazio } from '../components/index.jsx'
import { PainelContratos } from './relatoriosContratos.jsx'
import { PainelExecutivo } from './relatoriosExecutivo.jsx'
import { CabecalhoDeImpressao, RodapeDeImpressao } from './relatoriosImpressao.jsx'
import { PainelMateriais } from './relatoriosMateriais.jsx'
import { PainelQualidade } from './relatoriosQualidade.jsx'
import { PainelRitmo } from './relatoriosRitmo.jsx'

// O BI da obra. Os filtros de empresa e período valem para todos os painéis.
export function Relatorios() {
  const { nome } = useObra()
  const { data, erro, carregando, recarregar } = useDados(carregarRelatorios)
  const [filtros, setFiltros] = useState(SEM_FILTRO)

  if (carregando) return <div className="corpo"><Estado carregando /></div>
  if (erro) {
    return (
      <div className="corpo">
        <div className="card vazio">
          <h2>Não foi possível abrir os Relatórios</h2>
          <p>{erro}</p>
          <button className="btn pri" onClick={recarregar}>Tentar de novo</button>
        </div>
      </div>
    )
  }

  const semDado = !data.planejamento.atividades.length && !data.programacao.length && !data.medicoes.length && !data.diarios.length && !data.suprimentos.length
    && !data.vistorias.length && !data.pendencias.length && !data.gemba.length
  if (semDado) {
    return (
      <div className="corpo">
        <Vazio icone="relatorios" titulo="Ainda não há dados para os relatórios"
          texto="Os painéis nascem do que a obra lança: atividades no Planejamento, a programação da semana e as medições. Comece por um deles." />
      </div>
    )
  }

  const empresas = empresasComDados(data.empresas, data.programacao.map((a) => a.empreiteiro_id), data.contratos.map((c) => c.empreiteiro_id), data.efetivos.map((e) => e.empreiteiro_id), data.pendencias.map((p) => p.empreiteiro_id))

  return (
    <div className="corpo">
      <div className="bi">
        <CabecalhoDeImpressao obra={data.obra} filtros={filtros} nomeDaEmpresa={(id) => nome('empreiteiro', id)} />
        <div className="bi-acoes no-print">
          <button className="btn pri" onClick={() => window.print()}>Imprimir relatório executivo</button>
        </div>
        <div className="bi-filtros no-print">
          <div className="campo">
            <label htmlFor="bi-empresa">Empresa</label>
            <select id="bi-empresa" value={filtros.empresa} onChange={(e) => setFiltros((f) => ({ ...f, empresa: e.target.value }))}>
              <option value="">Todas as empresas</option>
              {empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select>
          </div>
          <Chips opcoes={PERIODOS} valor={filtros.periodo} aoMudar={(periodo) => setFiltros((f) => ({ ...f, periodo }))} />
        </div>

        <PainelExecutivo dados={data} filtros={filtros} />
        <PainelRitmo dados={data} filtros={filtros} />
        <PainelContratos dados={data} filtros={filtros} />
        <PainelMateriais dados={data} filtros={filtros} />
        <PainelQualidade dados={data} filtros={filtros} />
        <RodapeDeImpressao />
      </div>
    </div>
  )
}
