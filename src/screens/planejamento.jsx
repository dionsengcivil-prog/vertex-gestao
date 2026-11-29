import { useState } from 'react'
import { carregarPlanejamento, hoje } from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import { useDados } from '../lib/useDados.js'
import { Chips } from '../components/index.jsx'
import { PlanejamentoEap } from './planejamentoEap.jsx'
import { PlanejamentoLongo } from './planejamentoLongo.jsx'
import { PlanejamentoMedio } from './planejamentoMedio.jsx'
import { PlanejamentoCurto } from './planejamentoCurto.jsx'

const ABAS = [
  { id: 'eap', nome: 'EAP' },
  { id: 'longo', nome: 'Longo prazo' },
  { id: 'medio', nome: 'Médio prazo' },
  { id: 'curto', nome: 'Curto prazo' },
]

// Planejamento da obra (Last Planner): EAP → longo prazo → médio prazo (restrições)
// → curto prazo (Kanban e PPC). As quatro abas leem e gravam a MESMA lista de
// atividades: a mudança feita numa aparece nas outras depois de recarregar.
export function Planejamento({ params, profile }) {
  const { base } = useObra()
  const [aba, setAba] = useState(params.aba || 'eap')
  const { data, erro, carregando, recarregar } = useDados(carregarPlanejamento)
  const role = profile.role
  const dia = hoje()

  if (carregando) return <div className="corpo"><div className="estado">Carregando o planejamento…</div></div>
  if (erro) {
    return (
      <div className="corpo">
        <div className="card vazio">
          <h2>Não foi possível abrir o planejamento</h2>
          <p>{erro}</p>
          <button className="btn pri" onClick={recarregar}>Tentar de novo</button>
        </div>
      </div>
    )
  }

  const compartilhado = {
    atividades: data.atividades,
    restricoes: data.restricoes,
    calendario: data.calendario,
    pessoas: base.pessoas,
    role,
    hoje: dia,
    recarregar,
    irParaAba: setAba,
  }

  return (
    <div className="corpo">
      <Chips opcoes={ABAS} valor={aba} aoMudar={setAba} />
      <p className="pl-nota">Uma lista só de atividades para as quatro abas: o que muda numa aparece nas outras.</p>
      {aba === 'eap' && <PlanejamentoEap {...compartilhado} />}
      {aba === 'longo' && <PlanejamentoLongo {...compartilhado} />}
      {aba === 'medio' && <PlanejamentoMedio {...compartilhado} />}
      {aba === 'curto' && <PlanejamentoCurto {...compartilhado} />}
    </div>
  )
}
