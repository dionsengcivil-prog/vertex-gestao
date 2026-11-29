import { useState } from 'react'
import { carregarEstoque, hoje, salvarInsumo, salvarMovimento } from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import { useDados } from '../lib/useDados.js'
import { pode } from '../lib/perfis.js'
import { apropriacao, ordenarMovimentos, saldoDoInsumo, TIPOS_DE_LANCAMENTO } from '../lib/estoque.js'
import { dataBR } from '../lib/datas.js'
import { quantidade } from '../lib/formato.js'
import { Cartao, Chips, Estado, Formulario, Titulo, Vazio } from '../components/index.jsx'

const ABAS = [{ id: 'saldo', nome: 'Saldo' }, { id: 'apropriacao', nome: 'Apropriação' }]

// O formulário de Saída de insumo: torre e pavimento dependem da fase escolhida.
function FolhaDeSaida({ base, insumos, inicial, aoFechar }) {
  return (
    <Formulario titulo="Nova saída de insumo" rotuloSalvar="Salvar" inicial={{ tipo: 'Saída', data: hoje(), ...inicial }}
      campos={[
        { nome: 'tipo', rotulo: 'Tipo', tipo: 'lista', obrigatorio: true, opcoes: TIPOS_DE_LANCAMENTO.map((t) => ({ id: t, nome: t })),
          ajuda: 'Errou um lançamento? Ele não se apaga: lance um Estorno.' },
        { nome: 'insumo_id', rotulo: 'Insumo', tipo: 'lista', obrigatorio: true, opcoes: insumos },
        { nome: 'quantidade', rotulo: 'Quantidade', tipo: 'numero', obrigatorio: true, ajuda: 'Não pode passar do saldo em estoque.' },
        { nome: 'fase_origem_id', rotulo: 'Fase de origem', tipo: 'lista', obrigatorio: true, opcoes: base.fases, se: (v) => v.tipo === 'Transferência' },
        { nome: 'fase_id', rotulo: 'Fase de destino', tipo: 'lista', obrigatorio: true, opcoes: base.fases },
        { nome: 'torre_id', rotulo: 'Torre de destino', tipo: 'lista', obrigatorio: (v) => v.tipo === 'Saída' || v.tipo === 'Estorno',
          opcoes: (v) => base.torres.filter((t) => t.fase_id === v.fase_id), se: (v) => Boolean(v.fase_id) },
        { nome: 'pavimento_id', rotulo: 'Pavimento', tipo: 'lista',
          opcoes: (v) => base.pavimentos.filter((p) => p.torre_id === v.torre_id).sort((a, b) => b.ordem - a.ordem), se: (v) => Boolean(v.torre_id) },
        { nome: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true },
        { nome: 'observacao', rotulo: 'Observação', tipo: 'longo', obrigatorio: (v) => v.tipo === 'Estorno' },
      ]}
      aoSalvar={salvarMovimento} aoFechar={aoFechar} />
  )
}

// Saldo e apropriação de insumo. Nenhum valor em reais nesta tela.
export function Estoque({ goto, profile }) {
  const { base, nome } = useObra()
  const [aba, setAba] = useState('saldo')
  const [faseId, setFaseId] = useState('todas')
  const [torreId, setTorreId] = useState('todas')
  const [folha, setFolha] = useState(null)
  const { data, erro, carregando, recarregar } = useDados(carregarEstoque)
  const role = profile.role

  if (carregando || erro) return <div className="corpo"><Estado carregando={carregando} erro={erro} /></div>

  const fechar = () => { setFolha(null); recarregar() }
  const insumo = (id) => data.insumos.find((i) => i.id === id) || { nome: '—', unidade: '' }
  const botoes = (
    <div className="acoes">
      {pode.lancarSaida(role) && data.insumos.length > 0 && <button className="btn pri" onClick={() => setFolha('saida')}>+ Nova saída</button>}
      {pode.criarInsumo(role) && <button className="btn sec" onClick={() => setFolha('insumo')}>+ Novo insumo</button>}
    </div>
  )
  const folhas = (
    <>
      {folha === 'saida' && <FolhaDeSaida base={base} insumos={data.insumos} aoFechar={fechar} />}
      {folha === 'insumo' && (
        <Formulario titulo="Novo insumo" rotuloSalvar="Cadastrar"
          campos={[
            { nome: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true },
            { nome: 'unidade', rotulo: 'Unidade', tipo: 'texto', obrigatorio: true, ajuda: 'kg, saco, m³, un…' },
          ]}
          aoSalvar={salvarInsumo} aoFechar={fechar} />
      )}
    </>
  )

  if (data.insumos.length === 0) {
    return (
      <div className="corpo">
        <Vazio icone="estoque" titulo="Nenhum insumo cadastrado." texto="O insumo entra sozinho quando uma nota é validada, ou pode ser cadastrado aqui."
          acao={pode.criarInsumo(role) ? '+ Novo insumo' : null} aoAgir={() => setFolha('insumo')} />
        {folhas}
      </div>
    )
  }

  const torresDaFase = base.torres.filter((t) => faseId === 'todas' || t.fase_id === faseId)
  const filtro = { faseId: faseId === 'todas' ? null : faseId, torreId: torreId === 'todas' ? null : torreId, previstos: data.previstos }
  const linhas = apropriacao(data.movimentos, filtro)
  const transferencias = ordenarMovimentos(data.movimentos.filter((m) => m.tipo === 'Transferência'
    && (!filtro.faseId || m.fase_id === filtro.faseId || m.fase_origem_id === filtro.faseId)))

  return (
    <div className="corpo">
      {botoes}
      <Chips valor={aba} aoMudar={setAba} opcoes={ABAS} />

      {aba === 'saldo' && (
        <Cartao rotulo={`Insumos · ${data.insumos.length}`}>
          {data.insumos.map((i) => {
            const saldo = saldoDoInsumo(data.movimentos, i.id)
            return (
              <button key={i.id} className="lin" onClick={() => goto('insumo', { insumoId: i.id })}>
                <span className="tx"><span className="t1">{i.nome}</span><span className="t2">{i.unidade}</span></span>
                <span className="botoes"><span className="val">{quantidade(saldo, i.unidade)}</span></span>
              </button>
            )
          })}
        </Cartao>
      )}

      {aba === 'apropriacao' && (
        <>
          {base.fases.length > 1 && (
            <Chips valor={faseId} aoMudar={(f) => { setFaseId(f); setTorreId('todas') }} opcoes={[{ id: 'todas', nome: 'Todas as fases' }, ...base.fases]} />
          )}
          <Chips valor={torreId} aoMudar={setTorreId} opcoes={[{ id: 'todas', nome: 'Todas as torres' }, ...torresDaFase]} />
          <Cartao rotulo="Consumo por torre">
            {linhas.length === 0 && <div className="linha-vazia">Nenhuma saída para torre com estes filtros.</div>}
            {linhas.map((l) => {
              const ins = insumo(l.insumo_id)
              return (
                <div key={`${l.insumo_id}-${l.torre_id}`} className={`lin ${l.desvio > 0 ? 'alerta' : ''}`}>
                  <span className="tx">
                    <span className="t1">{ins.nome}</span>
                    <span className="t2">
                      {nome('torre', l.torre_id)} · {l.previsto == null ? 'previsto: sem orçamento' : `previsto ${quantidade(l.previsto, ins.unidade)}`}
                      {l.desvio > 0 && <b> · passou {quantidade(l.desvio, ins.unidade)}</b>}
                      {l.desvio != null && l.desvio <= 0 && ` · sobra ${quantidade(-l.desvio, ins.unidade)}`}
                    </span>
                  </span>
                  <span className="botoes"><span className="val">{quantidade(l.consumido, ins.unidade)}</span></span>
                </div>
              )
            })}
          </Cartao>
          <Cartao rotulo={`Transferências entre fases · ${transferencias.length}`}>
            {transferencias.length === 0 && <div className="linha-vazia">Nenhuma transferência entre fases.</div>}
            {transferencias.map((m) => (
              <div key={m.id} className="lin">
                <span className="tx">
                  <span className="t1">{insumo(m.insumo_id).nome}</span>
                  <span className="t2">{dataBR(m.data)} · {nome('fase', m.fase_origem_id)} → {nome('fase', m.fase_id)}</span>
                </span>
                <span className="botoes"><span className="val">{quantidade(m.quantidade, insumo(m.insumo_id).unidade)}</span></span>
              </div>
            ))}
          </Cartao>
        </>
      )}
      {folhas}
    </div>
  )
}

// Histórico de um insumo: todo movimento, o mais recente em cima.
export function Insumo({ goto, params, profile }) {
  const { base, nome } = useObra()
  const [folha, setFolha] = useState(false)
  const { data, erro, carregando, recarregar } = useDados(carregarEstoque)

  if (carregando || erro) return <div className="corpo"><Estado carregando={carregando} erro={erro} /></div>
  const ins = data.insumos.find((i) => i.id === params.insumoId)
  if (!ins) return <div className="corpo"><div className="estado erro">Insumo não encontrado nesta obra.</div></div>

  const movimentos = ordenarMovimentos(data.movimentos.filter((m) => m.insumo_id === ins.id))
  const destino = (m) => {
    const partes = m.tipo === 'Transferência' ? [`${nome('fase', m.fase_origem_id)} → ${nome('fase', m.fase_id)}`] : [nome('fase', m.fase_id)]
    if (m.torre_id) partes.push(nome('torre', m.torre_id))
    if (m.pavimento_id) partes.push(nome('pavimento', m.pavimento_id))
    return partes.join(' · ')
  }
  const sinal = { 'Entrada': '+', 'Saída': '−', 'Estorno': '+', 'Transferência': '' }

  return (
    <div className="corpo">
      <Titulo texto={ins.nome} aoVoltar={() => goto('estoque')} />
      <Cartao rotulo="Saldo em estoque">
        <div className="total"><span className="rot">{ins.unidade}</span><b>{quantidade(saldoDoInsumo(data.movimentos, ins.id), ins.unidade)}</b></div>
      </Cartao>
      {pode.lancarSaida(profile.role) && <div className="acoes"><button className="btn pri" onClick={() => setFolha(true)}>+ Nova saída</button></div>}
      <Cartao rotulo={`Movimentos · ${movimentos.length}`}>
        {movimentos.length === 0 && <div className="linha-vazia">Nenhum movimento deste insumo.</div>}
        {movimentos.map((m) => (
          <div key={m.id} className="lin">
            <span className="tx">
              <span className="t1">{m.tipo}{m.nota_item_id ? ' · da nota' : ''}</span>
              <span className="t2">{dataBR(m.data)} · {destino(m)} · {nome('pessoa', m.lancado_por_id)}</span>
              {m.observacao && <span className="t2"><b>{m.observacao}</b></span>}
            </span>
            <span className="botoes"><span className="val">{sinal[m.tipo]}{quantidade(m.quantidade, ins.unidade)}</span></span>
          </div>
        ))}
      </Cartao>
      {folha && <FolhaDeSaida base={base} insumos={data.insumos} inicial={{ insumo_id: ins.id }} aoFechar={() => { setFolha(false); recarregar() }} />}
    </div>
  )
}
