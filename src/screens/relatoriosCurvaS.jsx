import { useState } from 'react'
import { dataBR, diasEntre } from '../lib/datas.js'
import { useLargura } from '../lib/useLargura.js'

// Curva S interativa, só com SVG e CSS. O gráfico mede a própria largura: a letra tem sempre o
// tamanho real (12 px), em tela larga ou estreita. Passe o mouse ou o dedo para ler cada semana;
// no teclado, use as setas. O app guarda só o progresso de HOJE, não o de cada semana: por isso o
// real é um ponto (hoje), e o atraso é a distância entre o ponto e a curva do planejado.

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const MARGEM = { e: 40, d: 16, t: 22, b: 28 }
const LARGURA_DO_ROTULO = 40

// O primeiro dia de cada mês dentro do intervalo, com o nome curto (o ano só em janeiro).
function viradasDeMes(inicio, fim) {
  const viradas = []
  let [ano, mes] = inicio.slice(0, 7).split('-').map(Number)
  for (let n = 0; n < 240; n++) {
    const primeiro = `${ano}-${String(mes).padStart(2, '0')}-01`
    if (primeiro > fim) break
    if (primeiro >= inicio) viradas.push({ dia: primeiro, nome: `${MESES[mes - 1]}${mes === 1 ? `/${String(ano).slice(2)}` : ''}` })
    mes += 1
    if (mes > 12) { mes = 1; ano += 1 }
  }
  return viradas
}

// Uma curva suave por pontos, sem ondas: a interpolação monotônica (Fritsch-Carlson) nunca passa
// de um ponto para além do vizinho, então a curva S, que só cresce, continua só crescendo.
function caminhoSuave(pontos) {
  const n = pontos.length
  if (n < 3) return pontos.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ')
  const dx = []
  const inclinacao = []
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pontos[i + 1][0] - pontos[i][0]
    inclinacao[i] = dx[i] ? (pontos[i + 1][1] - pontos[i][1]) / dx[i] : 0
  }
  const t = [inclinacao[0]]
  for (let i = 1; i < n - 1; i++) t[i] = inclinacao[i - 1] * inclinacao[i] <= 0 ? 0 : (inclinacao[i - 1] + inclinacao[i]) / 2
  t[n - 1] = inclinacao[n - 2]
  for (let i = 0; i < n - 1; i++) {
    if (inclinacao[i] === 0) { t[i] = 0; t[i + 1] = 0; continue }
    const a = t[i] / inclinacao[i]
    const b = t[i + 1] / inclinacao[i]
    const h = a * a + b * b
    if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * inclinacao[i]; t[i + 1] = k * b * inclinacao[i] }
  }
  let d = `M${pontos[0][0].toFixed(1)},${pontos[0][1].toFixed(1)}`
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pontos[i]
    const [x1, y1] = pontos[i + 1]
    d += ` C${(x0 + dx[i] / 3).toFixed(1)},${(y0 + (t[i] * dx[i]) / 3).toFixed(1)} ${(x1 - dx[i] / 3).toFixed(1)},${(y1 - (t[i + 1] * dx[i]) / 3).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`
  }
  return d
}

export function CurvaS({ curva }) {
  const [ref, largura] = useLargura(520)
  const [ativo, setAtivo] = useState(null)

  const altura = largura < 480 ? 220 : 270
  const areaL = Math.max(10, largura - MARGEM.e - MARGEM.d)
  const areaA = altura - MARGEM.t - MARGEM.b
  const x = (dia) => MARGEM.e + (diasEntre(curva.inicio, dia) / curva.totalDeDias) * areaL
  const y = (p) => MARGEM.t + areaA * (1 - p / 100)
  const xs = curva.pontos.map((p) => x(p.dia))
  const linha = caminhoSuave(curva.pontos.map((p, i) => [xs[i], y(p.planejado)]))
  const area = `${linha} L${x(curva.fim).toFixed(1)},${y(0)} L${x(curva.inicio).toFixed(1)},${y(0)} Z`
  const meses = viradasDeMes(curva.inicio, curva.fim)
  const passoDoMes = Math.max(1, Math.ceil(meses.length / Math.max(2, Math.floor(areaL / 70))))

  const xHoje = x(curva.hoje)
  const yPlano = y(curva.planejadoHoje)
  const yReal = y(curva.real)
  const diferenca = curva.real - curva.planejadoHoje
  const adiantado = diferenca >= 0

  // O ponto mais perto do dedo ou do mouse.
  const maisPerto = (px) => xs.reduce((melhor, xi, i) => (Math.abs(xi - px) < Math.abs(xs[melhor] - px) ? i : melhor), 0)
  const aoMover = (e) => {
    if (e.pointerType === 'touch' && e.type === 'pointermove' && e.buttons === 0) return
    setAtivo(maisPerto(e.clientX - e.currentTarget.getBoundingClientRect().left))
  }
  const aoSair = (e) => { if (e.pointerType === 'mouse') setAtivo(null) }
  const aoTeclar = (e) => {
    if (e.key === 'Escape') { setAtivo(null); return }
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const atual = ativo ?? maisPerto(xHoje)
    setAtivo(Math.max(0, Math.min(curva.pontos.length - 1, atual + (e.key === 'ArrowRight' ? 1 : -1))))
  }

  const ponto = ativo === null ? null : curva.pontos[ativo]
  const ehSemanaDeHoje = ponto && curva.hojeDentro && curva.hoje >= ponto.semana && curva.hoje <= ponto.dia
  const titulo = ponto && (ativo === 0 ? 'Início da obra' : `Semana de ${dataBR(ponto.semana)} a ${dataBR(ponto.dia)}`)
  const leitura = ponto && `${titulo}. Planejado ${ponto.planejado}%${ehSemanaDeHoje ? `. Real hoje ${curva.real}%` : ''}.`

  // Os dois rótulos de hoje ficam um acima e outro abaixo do par de pontos, do lado esquerdo da
  // linha (ou do direito, se não houver espaço), para nunca se encostarem.
  const aEsquerda = xHoje - LARGURA_DO_ROTULO - 14 >= MARGEM.e
  const xRotulo = aEsquerda ? xHoje - LARGURA_DO_ROTULO - 10 : xHoje + 10
  const planoEmCima = yPlano <= yReal
  const rotulos = [
    { chave: 'plano', texto: `${curva.planejadoHoje}%`, y: planoEmCima ? yPlano - 20 : yPlano + 4 },
    { chave: 'real', texto: `${curva.real}%`, y: planoEmCima ? yReal + 4 : yReal - 20 },
  ]

  return (
    <div className="bi-curva">
      <div className="bi-resumo">
        <div><i className="plano" /><span>Planejado hoje</span><b>{curva.planejadoHoje}%</b></div>
        <div><i className="real" /><span>Real hoje</span><b>{curva.real}%</b></div>
        <div className={adiantado ? 'bom' : 'ruim'}><span>{adiantado ? 'Adiantamento' : 'Defasagem'}</span><b>{adiantado ? '▲' : '▼'} {Math.abs(diferenca)} pts</b></div>
      </div>

      <div ref={ref} className="bi-grafico" tabIndex={0} role="group" aria-label="Curva S. Passe o mouse ou use as setas para ler cada semana."
        onPointerMove={aoMover} onPointerDown={aoMover} onPointerLeave={aoSair} onKeyDown={aoTeclar} onBlur={() => setAtivo(null)}>
        <svg style={{ width: largura, height: altura }} viewBox={`0 0 ${largura} ${altura}`} aria-hidden="true">
          <defs>
            <linearGradient id="bi-degrade" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" className="bi-degrade-topo" />
              <stop offset="100%" className="bi-degrade-base" />
            </linearGradient>
          </defs>
          {[0, 25, 50, 75, 100].map((p) => (
            <g key={p}>
              <line className="bi-grade-linha" x1={MARGEM.e} x2={largura - MARGEM.d} y1={y(p)} y2={y(p)} />
              <text className="bi-texto" x={MARGEM.e - 8} y={y(p) + 4} textAnchor="end">{p}%</text>
            </g>
          ))}
          {meses.filter((_, i) => i % passoDoMes === 0).map((m) => (
            <text key={m.dia} className="bi-texto" x={x(m.dia)} y={altura - 8} textAnchor="middle">{m.nome}</text>
          ))}
          <path d={area} fill="url(#bi-degrade)" />
          <path className="bi-linha-plano" d={linha} />

          {curva.hojeDentro && (
            <g className={ativo === null ? '' : 'bi-esmaecido'}>
              <line className="bi-hoje" x1={xHoje} x2={xHoje} y1={MARGEM.t - 4} y2={y(0)} />
              <text className="bi-texto bi-hoje-nome" x={xHoje} y={MARGEM.t - 8} textAnchor="middle">Hoje</text>
              <line className={adiantado ? 'bi-folga bom' : 'bi-folga ruim'} x1={xHoje} x2={xHoje} y1={yPlano} y2={yReal} />
              <circle className="bi-ponto-plano" cx={xHoje} cy={yPlano} r="3.5" />
              <circle className="bi-ponto-real" cx={xHoje} cy={yReal} r="5" />
              {rotulos.map((r) => (
                <g key={r.chave} transform={`translate(${xRotulo},${r.y})`}>
                  <rect className={`bi-etiqueta ${r.chave}`} width={LARGURA_DO_ROTULO} height="18" rx="9" />
                  <text className={`bi-etiqueta-texto ${r.chave}`} x={LARGURA_DO_ROTULO / 2} y="13" textAnchor="middle">{r.texto}</text>
                </g>
              ))}
            </g>
          )}

          {ponto && (
            <g>
              <line className="bi-mira" x1={xs[ativo]} x2={xs[ativo]} y1={MARGEM.t - 4} y2={y(0)} />
              <circle className="bi-ponto-plano grande" cx={xs[ativo]} cy={y(ponto.planejado)} r="5" />
              {ehSemanaDeHoje && <circle className="bi-ponto-real" cx={xHoje} cy={yReal} r="5" />}
            </g>
          )}
        </svg>

        {ponto && (
          <div className="bi-dica" style={{ left: Math.min(Math.max(xs[ativo], 80), largura - 80) }}>
            <b>{titulo}</b>
            <div><i className="plano" />Planejado <strong>{ponto.planejado}%</strong></div>
            {ehSemanaDeHoje && <div><i className="real" />Real hoje <strong>{curva.real}%</strong></div>}
          </div>
        )}
      </div>
      <p className="bi-sr" aria-live="polite">{leitura}</p>
    </div>
  )
}
