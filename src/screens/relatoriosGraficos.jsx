import { BLOQUEIO } from '../lib/relatorios.js'
import { Vazio } from '../components/index.jsx'

// Gráficos feitos só com CSS e SVG, sem biblioteca. Cor sempre por variável do index.css.

// O painel que ainda não tem dado: diz de qual módulo faltam lançamentos.
export function PainelBloqueado({ modulo }) {
  return <Vazio icone="cadeado" titulo="Painel bloqueado" texto={BLOQUEIO[modulo]} />
}

// Rosca com conic-gradient. `fatias`: [{ valor, cor, rotulo }]. Sem nada para somar, um anel cinza.
export function Rosca({ fatias, centro, sub, descricao }) {
  const total = fatias.reduce((s, f) => s + f.valor, 0)
  let acumulado = 0
  const trechos = fatias.filter((f) => f.valor > 0).map((f) => {
    const de = (100 * acumulado) / total
    acumulado += f.valor
    return `${f.cor} ${de}% ${(100 * acumulado) / total}%`
  })
  const fundo = total ? `conic-gradient(${trechos.join(', ')})` : 'var(--cinza)'
  return (
    <>
      <div className="bi-rosca" style={{ background: fundo }} role="img" aria-label={descricao}>
        <div className="bi-rosca-furo"><b>{centro}</b>{sub && <span>{sub}</span>}</div>
      </div>
      <ul className="bi-legenda">
        {fatias.map((f) => <li key={f.rotulo}><i style={{ background: f.cor }} />{f.rotulo}: <b>{f.valor}</b></li>)}
      </ul>
    </>
  )
}
