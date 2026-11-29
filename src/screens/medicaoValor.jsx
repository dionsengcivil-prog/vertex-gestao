import { useState } from 'react'
import { moeda } from '../lib/formato.js'
import { UNIDADES_DO_ITEM, unidadeDoServico, validarContratoGlobal, validarItensDoEscopo } from '../lib/medicao.js'

const novaLinha = (chave) => ({ chave, servico_id: '', torre_id: '', unidade: 'm2', quantidade: '', preco_unitario: '' })

// Cadastro do valor, aberto ao ativar o contrato. Duas formas: global (um valor
// fechado) ou por escopo (itens com serviço, torre, unidade, quantidade e preço).
export function CadastroDoValor({ servicos, torres, nomeDoEmpreiteiro, aoSalvar, aoFechar }) {
  const [modo, setModo] = useState(null)
  const [valorGlobal, setValorGlobal] = useState('')
  const [linhas, setLinhas] = useState([novaLinha(1)])
  const [proximaChave, setProximaChave] = useState(2)
  const [erro, setErro] = useState(null)
  const [salvando, setSalvando] = useState(false)

  const subtotal = (l) => (Number(l.quantidade) || 0) * (Number(l.preco_unitario) || 0)
  const totalDoEscopo = linhas.reduce((s, l) => s + subtotal(l), 0)

  const mudarLinha = (chave, mudancas) => setLinhas((atuais) => atuais.map((l) => (l.chave === chave ? { ...l, ...mudancas } : l)))
  // Ao escolher o serviço, a unidade vem do cadastro dele (o usuário pode trocar).
  const escolherServico = (chave, servico_id) => {
    const servico = servicos.find((s) => s.id === servico_id)
    mudarLinha(chave, { servico_id, unidade: servico ? unidadeDoServico(servico.unidade) : 'm2' })
  }
  const adicionarLinha = () => {
    setLinhas((atuais) => [...atuais, novaLinha(proximaChave)])
    setProximaChave((n) => n + 1)
  }
  const tirarLinha = (chave) => {
    if (!window.confirm('Tirar este item da lista? Ele ainda não foi salvo no contrato.')) return
    setLinhas((atuais) => atuais.filter((l) => l.chave !== chave))
  }

  const salvar = async () => {
    if (salvando) return
    const problema = !modo
      ? 'Escolha se o contrato é global ou por escopo.'
      : modo === 'Global' ? validarContratoGlobal(valorGlobal) : validarItensDoEscopo(linhas)
    if (problema) { setErro(problema); return }
    setErro(null)
    setSalvando(true)
    const valor = modo === 'Global'
      ? { tipo: 'Global', valor_global: valorGlobal }
      : { tipo: 'Escopo', itens: linhas }
    const resposta = await aoSalvar(valor)
    setSalvando(false)
    if (resposta.erro) setErro(resposta.erro)
    else aoFechar()
  }

  return (
    <div className="fundo-folha" onClick={(e) => { if (e.target === e.currentTarget && !salvando) aoFechar() }}>
      <div className="folha" role="dialog" aria-label="Valor do contrato">
        <h2>Valor do contrato · {nomeDoEmpreiteiro}</h2>
        <p className="pl-nota">Ao ativar, o contrato passa a receber medição. Escolha como ele é cobrado.</p>

        <div className="acoes">
          <button type="button" className={`btn ${modo === 'Global' ? 'pri' : 'sec'}`} aria-pressed={modo === 'Global'} onClick={() => setModo('Global')}>
            Global · valor fechado
          </button>
          <button type="button" className={`btn ${modo === 'Escopo' ? 'pri' : 'sec'}`} aria-pressed={modo === 'Escopo'} onClick={() => setModo('Escopo')}>
            Por escopo · item a item
          </button>
        </div>

        {modo === 'Global' && (
          <div className="campo">
            <label htmlFor="ct-valor-global">Valor total do contrato (R$)</label>
            <input id="ct-valor-global" type="number" inputMode="decimal" step="any" min="0" value={valorGlobal}
              onChange={(e) => setValorGlobal(e.target.value)} />
          </div>
        )}

        {modo === 'Escopo' && (
          <>
            {linhas.map((l, i) => (
              <div key={l.chave} className="ct-item">
                <div className="ct-item-topo">
                  <b>Item {i + 1}</b>
                  {linhas.length > 1 && <button type="button" className="mini bad" onClick={() => tirarLinha(l.chave)}>Tirar</button>}
                </div>
                <div className="campo">
                  <label htmlFor={`ct-servico-${l.chave}`}>Serviço</label>
                  <select id={`ct-servico-${l.chave}`} value={l.servico_id} onChange={(e) => escolherServico(l.chave, e.target.value)}>
                    <option value="">Escolha…</option>
                    {servicos.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
                  </select>
                </div>
                <div className="campo">
                  <label htmlFor={`ct-torre-${l.chave}`}>Torre</label>
                  <select id={`ct-torre-${l.chave}`} value={l.torre_id} onChange={(e) => mudarLinha(l.chave, { torre_id: e.target.value })}>
                    <option value="">Escolha…</option>
                    {torres.map((tr) => <option key={tr.id} value={tr.id}>{tr.nome}</option>)}
                  </select>
                </div>
                <div className="ct-item-linha">
                  <div className="campo">
                    <label htmlFor={`ct-unidade-${l.chave}`}>Unidade</label>
                    <select id={`ct-unidade-${l.chave}`} value={l.unidade} onChange={(e) => mudarLinha(l.chave, { unidade: e.target.value })}>
                      {UNIDADES_DO_ITEM.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div className="campo">
                    <label htmlFor={`ct-qtd-${l.chave}`}>Quantidade</label>
                    <input id={`ct-qtd-${l.chave}`} type="number" inputMode="decimal" step="any" min="0" value={l.quantidade}
                      onChange={(e) => mudarLinha(l.chave, { quantidade: e.target.value })} />
                  </div>
                  <div className="campo">
                    <label htmlFor={`ct-preco-${l.chave}`}>Preço unitário (R$)</label>
                    <input id={`ct-preco-${l.chave}`} type="number" inputMode="decimal" step="any" min="0" value={l.preco_unitario}
                      onChange={(e) => mudarLinha(l.chave, { preco_unitario: e.target.value })} />
                  </div>
                </div>
                <span className="t2">Subtotal: {moeda(subtotal(l))}</span>
              </div>
            ))}
            <button type="button" className="btn sec" onClick={adicionarLinha}>+ Adicionar item</button>
            <div className="ct-total">Valor total do contrato: <b>{moeda(totalDoEscopo)}</b></div>
          </>
        )}

        {erro && <div className="estado erro" role="alert">{erro}</div>}

        <div className="acoes">
          <button type="button" className="btn sec" onClick={aoFechar} disabled={salvando}>Cancelar</button>
          <button type="button" className="btn pri" onClick={salvar} disabled={salvando || !modo}>
            {salvando ? 'Salvando…' : 'Salvar valor e ativar'}
          </button>
        </div>
      </div>
    </div>
  )
}
