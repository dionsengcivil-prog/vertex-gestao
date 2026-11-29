import { useState } from 'react'
import { carregarQualidade } from '../lib/dados.js'
import { useDados } from '../lib/useDados.js'
import { Estado } from '../components/index.jsx'
import { QualidadeFvs } from './qualidadeFvs.jsx'
import { QualidadeGemba } from './qualidadeGemba.jsx'
import { QualidadePendencias } from './qualidadePendencias.jsx'
import { RelatorioDeQualidade } from './qualidadeRelatorio.jsx'

const ABAS = [
  { id: 'pendencias', nome: 'Pendências' },
  { id: 'fvs', nome: 'FVS' },
  { id: 'gemba', nome: 'Gemba Walk' },
]

const SEM_FILTRO_PENDENCIAS = { status: '', responsavel: '', prazo: 'todos', busca: '' }
const SEM_FILTRO_GEMBA = { desperdicio: '', prazo: 'todos', busca: '' }

// Qualidade da obra: pendências de vistoria, FVS (fichas de verificação) e Gemba Walk
// (caça aos desperdícios). Os dados da obra em uso são carregados uma vez, aqui, e as
// abas leem a mesma carga. Os filtros também moram aqui, para o relatório usar os mesmos.
export function Qualidade({ profile }) {
  const [aba, setAba] = useState('pendencias')
  const [relatorio, setRelatorio] = useState(false)
  const [filtrosPendencias, setFiltrosPendencias] = useState(SEM_FILTRO_PENDENCIAS)
  const [filtrosGemba, setFiltrosGemba] = useState(SEM_FILTRO_GEMBA)
  const { data, erro, carregando, recarregar } = useDados(carregarQualidade)

  if (carregando) return <div className="corpo"><Estado carregando /></div>
  if (erro) {
    return (
      <div className="corpo">
        <div className="card vazio">
          <h2>Não foi possível abrir a Qualidade</h2>
          <p>{erro}</p>
          <button className="btn pri" onClick={recarregar}>Tentar de novo</button>
        </div>
      </div>
    )
  }

  if (relatorio) {
    return (
      <div className="corpo">
        <div className="qd">
          <RelatorioDeQualidade dados={data} filtrosPendencias={filtrosPendencias} filtrosGemba={filtrosGemba} aoVoltar={() => setRelatorio(false)} />
        </div>
      </div>
    )
  }

  return (
    <div className="corpo">
      <div className="qd">
        <div className="qd-topo">
          <div className="qd-segmentos" role="tablist" aria-label="Áreas da Qualidade">
            {ABAS.map((a) => (
              <button key={a.id} role="tab" aria-selected={aba === a.id} className={aba === a.id ? 'on' : ''} onClick={() => setAba(a.id)}>
                {a.nome}
              </button>
            ))}
          </div>
          <button className="btn sec no-print" onClick={() => setRelatorio(true)}>Relatório</button>
        </div>

        {aba === 'pendencias' && (
          <QualidadePendencias pendencias={data.pendencias} role={profile.role} recarregar={recarregar}
            filtros={filtrosPendencias} setFiltros={setFiltrosPendencias} />
        )}
        {aba === 'fvs' && <QualidadeFvs modelos={data.modelos} vistorias={data.vistorias} ncs={data.ncs} role={profile.role} recarregar={recarregar} />}
        {aba === 'gemba' && (
          <QualidadeGemba observacoes={data.gemba} role={profile.role} recarregar={recarregar} filtros={filtrosGemba} setFiltros={setFiltrosGemba} />
        )}
      </div>
    </div>
  )
}
