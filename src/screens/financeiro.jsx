import { useState } from 'react'
import { carregarFinanceiro, hoje } from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import { useDados } from '../lib/useDados.js'
import { inicioDoMes, temNumeros, tomDoUso, usoDoCusto } from '../lib/financeiro.js'
import { moeda } from '../lib/formato.js'
import { Barra, Cartao, Chips, EXPORTAR_DEPOIS, Estado, Vazio, useAviso } from '../components/index.jsx'

const PERIODOS = [{ id: 'tudo', nome: 'Tudo' }, { id: 'mes', nome: 'Este mês' }]

// Os seis números de uma fase ou torre. `noMes` troca o incorrido pelo do mês.
function Numeros({ r, noMes }) {
  return (
    <div className="nums" style={{ padding: '0 14px' }}>
      <div><span className="rot">Receita prevista</span><b>{moeda(r.receita)}</b></div>
      <div><span className="rot">Custo previsto</span><b>{moeda(r.custo)}</b></div>
      <div><span className="rot">Comprometido</span><b>{moeda(r.comprometido)}</b></div>
      <div><span className="rot">{noMes ? 'Incorrido no mês' : 'Incorrido'}</span><b>{moeda(noMes ? r.incorridoNoPeriodo : r.incorrido)}</b></div>
      <div><span className="rot">Custo estimado</span><b>{moeda(r.estimado)}</b></div>
      <div className={r.saldo < 0 ? 'dest' : ''}><span className="rot">Saldo</span><b style={r.saldo < 0 ? { color: 'var(--danger)' } : undefined}>{moeda(r.saldo)}</b></div>
    </div>
  )
}


export function Financeiro() {
  const { base, nome } = useObra()
  const avisar = useAviso()
  const [periodo, setPeriodo] = useState('tudo')
  const [abertas, setAbertas] = useState([])
  const [porEmpreiteiro, setPorEmpreiteiro] = useState(false)
  const desde = periodo === 'mes' ? inicioDoMes(hoje()) : null
  const { data, erro, carregando } = useDados(() => carregarFinanceiro(desde), [desde])

  if (carregando || erro) return <div className="corpo"><Estado carregando={carregando} erro={erro} /></div>

  const noMes = periodo === 'mes'
  const alternar = (id) => setAbertas((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))
  const filtros = (
    <div className="acoes">
      <Chips valor={periodo} aoMudar={setPeriodo} opcoes={PERIODOS} />
      <button className="link" onClick={() => avisar(EXPORTAR_DEPOIS)}>Exportar</button>
    </div>
  )

  // Administrativo: só comprometido e incorrido de notas, por fase.
  if (!data.completo) {
    const vazio = data.fases.every((f) => !f.comprometido && !f.incorrido)
    return (
      <div className="corpo">
        {filtros}
        {vazio && <Vazio icone="financeiro" titulo="Sem lançamentos financeiros no período." />}
        {!vazio && (
          <Cartao rotulo="Notas por fase">
            {data.fases.map((f) => (
              <div key={f.fase_id} className="ct">
                <div className="ct-h"><span><b>{nome('fase', f.fase_id)}</b></span></div>
                <div className="nums" style={{ padding: '0 14px' }}>
                  <div><span className="rot">Comprometido em notas</span><b>{moeda(f.comprometido)}</b></div>
                  <div><span className="rot">{noMes ? 'Incorrido no mês' : 'Incorrido em notas'}</span><b>{moeda(noMes ? f.incorridoNoPeriodo : f.incorrido)}</b></div>
                </div>
              </div>
            ))}
          </Cartao>
        )}
      </div>
    )
  }

  const semNada = !data.fases.some(temNumeros)
  if (semNada) {
    return <div className="corpo">{filtros}<Vazio icone="financeiro" titulo="Sem lançamentos financeiros no período." texto="Cadastre o orçamento e os contratos para ver a saúde financeira." /></div>
  }

  const obra = data.fases.reduce((s, f) => ({ custo: s.custo + f.custo, estimado: s.estimado + f.estimado }), { custo: 0, estimado: 0 })

  return (
    <div className="corpo">
      {filtros}
      {!data.temOrcamento && <div className="estado">Sem orçamento cadastrado: receita e custo previsto aparecem zerados.</div>}
      <Cartao rotulo="Custo estimado da obra">
        <div className="total"><span className="rot">Incorrido + comprometido, contra {moeda(obra.custo)} previstos</span><b>{moeda(obra.estimado)}</b></div>
      </Cartao>

      {data.fases.map((f) => {
        const aberta = abertas.includes(f.fase_id)
        return (
          <Cartao key={f.fase_id} rotulo={nome('fase', f.fase_id)}
            lado={(f.torres.length > 0 || f.semTorre.comprometido || f.semTorre.incorrido) && (
              <button className="link" aria-expanded={aberta} onClick={() => alternar(f.fase_id)}>{aberta ? 'Fechar torres' : 'Abrir por torre'}</button>
            )}>
            <Numeros r={f} noMes={noMes} />
            <div style={{ padding: '0 14px 12px' }}><Barra percentual={usoDoCusto(f)} tom={tomDoUso(f)} /></div>
            {aberta && f.torres.map((t) => (
              <div key={t.torre_id} className="ct">
                <div className="ct-h"><span><b>{nome('torre', t.torre_id)}</b></span></div>
                <Numeros r={t} noMes={noMes} />
              </div>
            ))}
            {aberta && (
              <div className="ct">
                <div className="ct-h"><span><b>Fase inteira e notas</b><span className="rot">sem torre</span></span></div>
                <Numeros r={f.semTorre} noMes={noMes} />
              </div>
            )}
          </Cartao>
        )
      })}

      <Cartao rotulo="Por empreiteiro" lado={
        <button className="link" aria-expanded={porEmpreiteiro} onClick={() => setPorEmpreiteiro(!porEmpreiteiro)}>{porEmpreiteiro ? 'Fechar' : 'Abrir por empreiteiro'}</button>
      }>
        {porEmpreiteiro && data.porEmpreiteiro.length === 0 && <div className="linha-vazia">Nenhum contrato cadastrado.</div>}
        {porEmpreiteiro && data.porEmpreiteiro.map((c) => (
          <div key={c.contrato_id} className="ct">
            <div className="ct-h"><span><b>{nome('empreiteiro', c.empreiteiro_id)}</b><span className="rot">{c.numero} · {c.status}</span></span></div>
            <div className="nums" style={{ padding: '0 14px' }}>
              <div><span className="rot">Contratado</span><b>{moeda(c.contratado)}</b></div>
              <div><span className="rot">Medido</span><b>{moeda(c.medido)}</b></div>
              <div><span className="rot">Saldo</span><b>{moeda(c.saldo)}</b></div>
            </div>
            <div style={{ padding: '0 14px 12px' }}><Barra percentual={c.percentual} /></div>
          </div>
        ))}
      </Cartao>
      {base.fases.length === 0 && <div className="estado">Cadastre as fases da obra em Estrutura.</div>}
    </div>
  )
}
