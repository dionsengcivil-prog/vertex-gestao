import { useState } from 'react'
import { hoje } from '../lib/dados.js'
import { efetivoEClima, paretoDeCausas, ppcSemanal } from '../lib/relatorios.js'
import { useLargura } from '../lib/useLargura.js'
import { dataBR } from '../lib/datas.js'
import { Cartao } from '../components/index.jsx'
import { PainelBloqueado } from './relatoriosGraficos.jsx'

// Painel 2, Ritmo & Produção: o PPC semana a semana, o porquê de não cumprir (Pareto) e como o
// clima mexe no efetivo da obra.
export function PainelRitmo({ dados, filtros }) {
  const dia = hoje()
  const semanas = ppcSemanal(dados.programacao, filtros, dia)
  const pareto = paretoDeCausas(dados.programacao, filtros, dia)
  const clima = efetivoEClima(dados.diarios, dados.efetivos, filtros, dia)

  return (
    <section className="bi-painel" aria-labelledby="bi-ritmo">
      <h2 id="bi-ritmo">Ritmo e produção: a obra está cumprindo o que planeja?</h2>
      <div className="bi-grade">
        <Cartao rotulo="PPC por semana">
          {semanas ? <PpcSemanal semanas={semanas} /> : <PainelBloqueado modulo="programacao" />}
        </Cartao>
        <Cartao rotulo="Pareto das causas">
          {pareto ? <Pareto pareto={pareto} /> : <PainelBloqueado modulo="programacao" />}
        </Cartao>
      </div>
      <Cartao rotulo="Clima e efetivo">
        {clima ? <EfetivoEClima clima={clima} /> : <PainelBloqueado modulo="diario" />}
      </Cartao>
    </section>
  )
}

// ---------- PPC por semana ----------
// Uma barra por semana, cheia até 100%: o verde (concluídas) fica embaixo, para se ver o verde
// dominar o histórico. A altura de cada parte é a fração de atividades daquela semana.

function PpcSemanal({ semanas }) {
  const [ativa, setAtiva] = useState(null)
  if (!semanas.length) return <p className="bi-vazio-texto">Nenhuma semana programada neste filtro.</p>
  const semana = semanas[ativa] ?? semanas[semanas.length - 1]
  const detalhe = `Semana de ${dataBR(semana.semana)}: ${semana.concluidas} concluída(s), ${semana.naoConcluidas} não concluída(s), ${semana.aConcluir} a concluir`
  return (
    <div className="bi-ppc">
      <div className="bi-barras" role="list" onMouseLeave={() => setAtiva(null)}>
        {semanas.map((s, i) => (
          <div key={s.semana} role="listitem" tabIndex={0} className={`bi-barra ${i === (ativa ?? semanas.length - 1) ? 'on' : ''}`}
            aria-label={`Semana de ${dataBR(s.semana)}: PPC ${s.ppc === null ? 'sem atividades' : `${s.ppc}%`}`}
            onMouseEnter={() => setAtiva(i)} onFocus={() => setAtiva(i)} onBlur={() => setAtiva(null)} onClick={() => setAtiva(i)}>
            <span className="bi-barra-pct">{s.ppc === null ? '—' : `${s.ppc}%`}</span>
            <div className="bi-barra-pilha">
              {s.aConcluir > 0 && <i className="aberto" style={{ height: `${(100 * s.aConcluir) / s.total}%` }} />}
              {s.naoConcluidas > 0 && <i className="nao" style={{ height: `${(100 * s.naoConcluidas) / s.total}%` }} />}
              {s.concluidas > 0 && <i className="feito" style={{ height: `${(100 * s.concluidas) / s.total}%` }} />}
            </div>
            <span className="bi-barra-semana">{dataBR(s.semana)}</span>
          </div>
        ))}
      </div>
      <p className="bi-detalhe" aria-live="polite">{detalhe}</p>
      <ul className="bi-legenda">
        <li><i className="feito" />Concluídas</li>
        <li><i className="nao" />Não concluídas</li>
        <li><i className="aberto" />A concluir</li>
      </ul>
    </div>
  )
}

// ---------- Pareto das causas ----------

function Pareto({ pareto }) {
  if (!pareto.total) return <p className="bi-vazio-texto">Nenhuma atividade deixou de ser feita neste filtro. Bom sinal.</p>
  const maior = pareto.itens[0].quantidade
  return (
    <div className="bi-pareto-bloco">
      <ul className="bi-pareto">
        {pareto.itens.map((item, n) => (
          <li key={item.causa} title={`Acumulado: ${item.acumulado}%`}>
            <span className="bi-pareto-nome">{item.causa}</span>
            <span className="bi-pareto-trilho"><i className={n === 0 ? 'topo' : ''} style={{ width: `${(100 * item.quantidade) / maior}%` }} /></span>
            <span className="bi-pareto-valor"><b>{item.quantidade}</b> · {item.percentual}%</span>
          </li>
        ))}
      </ul>
      <p className="bi-nota">{pareto.total} atividade(s) não concluída(s). Atacar as duas primeiras causas resolve {pareto.itens[Math.min(1, pareto.itens.length - 1)].acumulado}% do problema.</p>
    </div>
  )
}

// ---------- Clima e efetivo ----------
// Colunas = gente na obra por dia (do diário); o ícone em cima é o clima; o fundo azulado marca o
// dia de chuva. Passe o mouse ou o dedo, ou use as setas, para ler cada dia.

const MARGEM = { e: 34, d: 8, t: 30, b: 24 }
const NOME_DO_CLIMA = { sol: 'Sol', nublado: 'Nublado', chuva: 'Chuva' }

function IconeDoClima({ tipo, x, y }) {
  return (
    <g transform={`translate(${x},${y})`} aria-hidden="true">
      {tipo === 'sol' && <circle className="bi-clima sol" r="4.5" />}
      {tipo !== 'sol' && <path className={`bi-clima ${tipo}`} d="M-6 3h11a3.5 3.5 0 0 0 0-7 4.5 4.5 0 0 0-8.5 1.2A3 3 0 0 0-6 3z" />}
      {tipo === 'chuva' && <path className="bi-clima gota" d="M-3 6l-1 3M1 6l-1 3M5 6l-1 3" />}
    </g>
  )
}

function EfetivoEClima({ clima }) {
  const [ref, largura] = useLargura(520)
  const [ativo, setAtivo] = useState(null)
  const altura = largura < 480 ? 210 : 250
  const areaL = Math.max(10, largura - MARGEM.e - MARGEM.d)
  const areaA = altura - MARGEM.t - MARGEM.b
  const { dias } = clima
  if (!dias.length) return <p className="bi-vazio-texto">Nenhum diário neste filtro.</p>

  const maximo = Math.max(10, ...dias.map((d) => d.efetivo))
  const passo = maximo > 100 ? 50 : 25
  const topo = Math.ceil(maximo / passo) * passo
  const faixa = areaL / dias.length
  const coluna = Math.max(2, Math.min(28, faixa * 0.62))
  const y = (v) => MARGEM.t + areaA * (1 - v / topo)
  const marcas = []
  for (let v = 0; v <= topo; v += passo) marcas.push(v)
  const mostrarIcone = faixa >= 14
  const passoDoRotulo = Math.max(1, Math.ceil(46 / faixa))

  const diaEm = (px) => Math.max(0, Math.min(dias.length - 1, Math.floor((px - MARGEM.e) / faixa)))
  const aoMover = (e) => {
    if (e.pointerType === 'touch' && e.type === 'pointermove' && e.buttons === 0) return
    setAtivo(diaEm(e.clientX - e.currentTarget.getBoundingClientRect().left))
  }
  const aoTeclar = (e) => {
    if (e.key === 'Escape') { setAtivo(null); return }
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    setAtivo((a) => Math.max(0, Math.min(dias.length - 1, (a ?? dias.length - 1) + (e.key === 'ArrowRight' ? 1 : -1))))
  }
  const dia = ativo === null ? null : dias[ativo]
  const xDoDia = (i) => MARGEM.e + faixa * (i + 0.5)

  return (
    <div className="bi-curva">
      <div className="bi-resumo">
        <div><span>Efetivo médio</span><b>{clima.mediaDoEfetivo}</b></div>
        <div><span>Dias de chuva</span><b>{clima.diasDeChuva}</b></div>
        <div><span>Média na chuva</span><b>{clima.mediaNaChuva ?? '—'}</b></div>
        <div><span>Média sem chuva</span><b>{clima.mediaSemChuva ?? '—'}</b></div>
      </div>
      <div ref={ref} className="bi-grafico" tabIndex={0} role="group" aria-label="Efetivo por dia e clima. Passe o mouse ou use as setas para ler cada dia."
        onPointerMove={aoMover} onPointerDown={aoMover} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setAtivo(null) }}
        onKeyDown={aoTeclar} onBlur={() => setAtivo(null)}>
        <svg style={{ width: largura, height: altura }} viewBox={`0 0 ${largura} ${altura}`} aria-hidden="true">
          {marcas.map((v) => (
            <g key={v}>
              <line className="bi-grade-linha" x1={MARGEM.e} x2={largura - MARGEM.d} y1={y(v)} y2={y(v)} />
              <text className="bi-texto" x={MARGEM.e - 8} y={y(v) + 4} textAnchor="end">{v}</text>
            </g>
          ))}
          {dias.map((d, i) => (
            <g key={d.data}>
              {d.clima === 'chuva' && <rect className="bi-faixa-chuva" x={MARGEM.e + faixa * i} y={MARGEM.t - 6} width={faixa} height={areaA + 6} />}
              <rect className={`bi-coluna ${i === ativo ? 'on' : ''}`} x={xDoDia(i) - coluna / 2} y={y(d.efetivo)} width={coluna} height={Math.max(0, y(0) - y(d.efetivo))} rx={Math.min(3, coluna / 2)} />
              {mostrarIcone && <IconeDoClima tipo={d.clima} x={xDoDia(i)} y={MARGEM.t - 16} />}
              {i % passoDoRotulo === 0 && <text className="bi-texto" x={xDoDia(i)} y={altura - 8} textAnchor="middle">{dataBR(d.data)}</text>}
            </g>
          ))}
        </svg>
        {dia && (
          <div className="bi-dica" style={{ left: Math.min(Math.max(xDoDia(ativo), 80), largura - 80) }}>
            <b>{dataBR(dia.data, true)}</b>
            <div><i className="real" />Efetivo <strong>{dia.efetivo}</strong></div>
            <div>{NOME_DO_CLIMA[dia.clima]}: manhã {dia.manha || '—'}, tarde {dia.tarde || '—'}</div>
          </div>
        )}
      </div>
      <p className="bi-sr" aria-live="polite">{dia ? `${dataBR(dia.data, true)}. Efetivo ${dia.efetivo}. ${NOME_DO_CLIMA[dia.clima]}.` : ''}</p>
      <ul className="bi-legenda">
        <li><i className="real" />Efetivo por dia</li>
        <li><i className="faixa-chuva" />Dia de chuva</li>
      </ul>
    </div>
  )
}
