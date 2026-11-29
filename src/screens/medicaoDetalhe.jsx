import { useState } from 'react'
import { alternarAvancoNaMedicao, carregarMedicoes, mudarStatusDaMedicao, salvarMedicao, salvarQuantidadesDoBoletim, salvarValorDoBoletim } from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import { useDados } from '../lib/useDados.js'
import { medicaoEditavel, podeEntrarNaMedicao } from '../lib/fluxos.js'
import {
  derivarLinhaDoBoletim, ocupadoNoContratoGlobal, precoDoAvanco, resumoDosItens, tomDaMedicao, valorDaMedicao, valorDoAvanco, valorTotalDoContrato,
} from '../lib/medicao.js'
import { moeda, preco, quantidade } from '../lib/formato.js'
import { dataBR } from '../lib/datas.js'
import { pode } from '../lib/perfis.js'
import { Cartao, EXPORTAR_DEPOIS, Estado, Formulario, Tag, Titulo, useAcao, useAviso } from '../components/index.jsx'

// Uma medição: os avanços incluídos, o total, e aprovar ou devolver.
export function MedicaoDetalhe({ goto, params, profile }) {
  const { nome, local, unidade } = useObra()
  const avisar = useAviso()
  const [folha, setFolha] = useState(null)
  const [digitado, setDigitado] = useState({ valor: '', percentual: '' })
  // Boletim por escopo digitado por item: o que a pessoa está digitando em cada linha, antes de salvar.
  const [edicoes, setEdicoes] = useState({})
  const { data, erro, carregando, recarregar } = useDados(carregarMedicoes)
  const agir = useAcao(recarregar)
  const role = profile.role

  if (carregando || erro) return <div className="corpo"><Estado carregando={carregando} erro={erro} /></div>

  const { contratos, itens, medicoes, avancos } = data
  const medicao = medicoes.find((m) => m.id === params.medicaoId)
  if (!medicao) return <div className="corpo"><div className="estado erro">Medição não encontrada nesta obra.</div></div>

  const contrato = contratos.find((c) => c.id === medicao.contrato_id)
  const incluidos = avancos.filter((a) => a.medicao_id === medicao.id)
  const total = valorDaMedicao(medicao, avancos, contratos, itens)
  const editando = medicaoEditavel(medicao) && pode.prepararMedicao(role)
  const global = contrato.tipo === 'Global'
  // Os dois modos do escopo não se misturam: ou o boletim vem dos avanços, ou é digitado por item.
  const digitadoPorItem = (medicao.itens_digitados || []).length > 0
  const livres = editando && !digitadoPorItem ? avancos.filter((a) => podeEntrarNaMedicao(a, contrato)) : []
  const valorTotal = valorTotalDoContrato(contrato, itens)
  const centavos = (v) => Math.round(v * 100) / 100
  // Quanto o contrato já tem medido com este boletim (aprovado, em aprovação e este).
  const acumuladoOutros = global
    ? ocupadoNoContratoGlobal(contrato.id, medicoes, medicao.id)
    : medicoes.filter((m) => m.contrato_id === contrato.id && m.id !== medicao.id).reduce((s, m) => s + valorDaMedicao(m, avancos, contratos, itens), 0)
  const acumuladoComEste = centavos(acumuladoOutros + total)
  const percentualComEste = valorTotal ? Math.round((100 * acumuladoComEste) / valorTotal) : 0
  const itensResumo = global ? [] : resumoDosItens(contrato, itens, avancos, medicao, medicoes)
  const modoDigitar = editando && !global && incluidos.length === 0
  // Valores de uma linha: o que está sendo digitado, ou o que já foi salvo no boletim.
  const valoresDaLinha = (item) => {
    if (edicoes[item.id]) return edicoes[item.id]
    const salvo = (medicao.itens_digitados || []).find((l) => l.item_id === item.id)
    return salvo ? derivarLinhaDoBoletim(item, 'quantidade', String(salvo.quantidade)) : { quantidade: '', percentual: '', valor: '' }
  }
  const digitarNaLinha = (item, campo, texto) => setEdicoes((atuais) => ({ ...atuais, [item.id]: derivarLinhaDoBoletim(item, campo, texto) }))
  const totalDigitado = itensResumo.reduce((soma, r) => soma + (Number(valoresDaLinha(r.item).quantidade) || 0) * r.item.preco_unitario, 0)
  const novoAcumulado = centavos(acumuladoOutros + totalDigitado)
  const salvarDigitacao = () => agir(async () => {
    const resposta = await salvarQuantidadesDoBoletim(medicao.id, itensResumo.map((r) => ({ item_id: r.item.id, quantidade: valoresDaLinha(r.item).quantidade })))
    if (!resposta.erro) setEdicoes({})
    return resposta
  }, 'Quantidades do boletim salvas.')
  const limparDigitacao = () => {
    if (!window.confirm('Limpar as quantidades digitadas deste boletim? Elas ainda não foram enviadas.')) return
    agir(async () => {
      const resposta = await salvarQuantidadesDoBoletim(medicao.id, [])
      if (!resposta.erro) setEdicoes({})
      return resposta
    }, 'Digitação limpa.')
  }
  // Global: digitar o valor calcula o %; digitar o % calcula o valor (em centavos).
  const digitarValor = (v) => setDigitado({
    valor: v,
    percentual: valorTotal && v !== '' && Number.isFinite(Number(v)) ? String(centavos((Number(v) / valorTotal) * 100)).replace('.', ',') : '',
  })
  const digitarPercentual = (p) => {
    const n = Number(String(p).replace(',', '.'))
    setDigitado({ percentual: p, valor: p !== '' && Number.isFinite(n) ? String(centavos((valorTotal * n) / 100)) : '' })
  }
  const salvarBoletimGlobal = () => agir(() => salvarValorDoBoletim(medicao.id, digitado.valor), 'Valor do boletim salvo.')
  const fechar = () => { setFolha(null); recarregar() }

  const linhaDoAvanco = (a, botao) => (
    <div key={a.id} className="lin">
      <span className="tx">
        <span className="t1">{local(a.torre_id, a.pavimento_id)} · {nome('servico', a.servico_id)}</span>
        <span className="t2">{dataBR(a.data)} · {quantidade(a.quantidade, unidade(a.servico_id))} × {preco(precoDoAvanco(a, contratos, itens))}</span>
      </span>
      <span className="botoes"><span className="val">{moeda(valorDoAvanco(a, contratos, itens))}</span>{botao}</span>
    </div>
  )

  return (
    <div className="corpo">
      <Titulo texto={`Medição nº ${medicao.numero}`} aoVoltar={() => goto('contrato', { contratoId: contrato.id })}>
        <Tag tom={tomDaMedicao(medicao.status)}>{medicao.status}</Tag>
      </Titulo>

      <Cartao rotulo={`${nome('empreiteiro', contrato.empreiteiro_id)} · ${contrato.numero}`} lado={<span className="rot">{dataBR(medicao.periodo_inicio)} a {dataBR(medicao.periodo_fim)}</span>}>
        {medicao.motivo_devolucao && <div className="lin alerta"><span className="tx"><span className="t1">Devolvida</span><span className="t2"><b>{medicao.motivo_devolucao}</b></span></span></div>}
        {incluidos.length === 0 && (
          <div className="linha-vazia">
            {medicao.status === 'Aprovada' ? (medicao.observacao || 'Medição antiga, sem o detalhe dos avanços.') : 'Nenhum avanço incluído ainda nesta medição.'}
          </div>
        )}
        {incluidos.map((a) => linhaDoAvanco(a, editando && (
          <button className="mini bad" onClick={() => agir(() => alternarAvancoNaMedicao(medicao.id, a.id))}>Tirar</button>
        )))}
        {medicao.desconto > 0 && <div className="total"><span className="rot">Desconto{medicao.observacao ? ` · ${medicao.observacao}` : ''}</span><b>− {moeda(medicao.desconto)}</b></div>}
        <div className="total"><span className="rot">Total da medição</span><b>{moeda(total)}</b></div>
        {valorTotal > 0 && (
          <div className="total"><span className="rot">Acumulado do contrato com este boletim</span><b>{moeda(acumuladoComEste)} · {percentualComEste}%</b></div>
        )}
      </Cartao>

      {global && (
        <Cartao rotulo="Valor deste boletim · contrato global">
          {editando ? (
            <>
              <div className="ct-item-linha">
                <div className="campo">
                  <label htmlFor="bol-valor">Valor (R$)</label>
                  <input id="bol-valor" type="number" inputMode="decimal" step="any" min="0" value={digitado.valor}
                    onChange={(e) => digitarValor(e.target.value)} />
                </div>
                <div className="campo">
                  <label htmlFor="bol-perc">Percentual do valor total (%)</label>
                  <input id="bol-perc" type="number" inputMode="decimal" step="any" min="0" value={digitado.percentual}
                    onChange={(e) => digitarPercentual(e.target.value)} />
                </div>
              </div>
              <div className="acoes">
                <button className="btn pri" onClick={salvarBoletimGlobal}>Salvar valor do boletim</button>
              </div>
            </>
          ) : (
            <div className="linha-vazia">Valor deste boletim: {moeda(medicao.valor_periodo || 0)}.</div>
          )}
          <div className="linha-vazia">
            Acumulado com este boletim: {moeda(acumuladoComEste)} de {moeda(valorTotal)} ({percentualComEste}%). Saldo: {moeda(Math.max(0, valorTotal - acumuladoComEste))}.
          </div>
        </Cartao>
      )}

      {modoDigitar && (
        <Cartao rotulo="Digitar por item" lado={digitadoPorItem && <button className="link" onClick={limparDigitacao}>Limpar</button>}>
          <div className="linha-vazia">Digite quantidade, % ou R$ em cada item: o app calcula os outros dois. A quantidade é o que vale.</div>
          {itensResumo.map((r) => {
            const un = r.item.unidade || unidade(r.item.servico_id)
            const v = valoresDaLinha(r.item)
            const passou = Number(v.quantidade) > r.cabe + 1e-9
            return (
              <div key={r.item.id} className="ct-item">
                <div className="ct-item-topo">
                  <b>{nome('servico', r.item.servico_id)} · {nome('torre', r.item.torre_id)}</b>
                  <span className="t2">{preco(r.item.preco_unitario)}/{un}</span>
                </div>
                <span className="t2">Contratado {quantidade(r.contratado, un)} · já medido {r.percentual}% · cabem {quantidade(r.cabe, un)}</span>
                <div className="ct-item-linha">
                  <div className="campo">
                    <label htmlFor={`dq-${r.item.id}`}>Quantidade ({un})</label>
                    <input id={`dq-${r.item.id}`} type="number" inputMode="decimal" step="any" min="0" value={v.quantidade}
                      onChange={(e) => digitarNaLinha(r.item, 'quantidade', e.target.value)} />
                  </div>
                  <div className="campo">
                    <label htmlFor={`dp-${r.item.id}`}>Percentual (%)</label>
                    <input id={`dp-${r.item.id}`} type="number" inputMode="decimal" step="any" min="0" value={v.percentual}
                      onChange={(e) => digitarNaLinha(r.item, 'percentual', e.target.value)} />
                  </div>
                  <div className="campo">
                    <label htmlFor={`dv-${r.item.id}`}>Valor (R$)</label>
                    <input id={`dv-${r.item.id}`} type="number" inputMode="decimal" step="any" min="0" value={v.valor}
                      onChange={(e) => digitarNaLinha(r.item, 'valor', e.target.value)} />
                  </div>
                </div>
                {passou && <span className="t2"><b>Passa de 100% do item: cabem {quantidade(r.cabe, un)}.</b></span>}
              </div>
            )
          })}
          <div className="total"><span className="rot">Total do boletim</span><b>{moeda(totalDigitado)}</b></div>
          {valorTotal > 0 && (
            <div className="total"><span className="rot">Novo acumulado do contrato</span><b>{moeda(novoAcumulado)} · {Math.round((100 * novoAcumulado) / valorTotal)}%</b></div>
          )}
          <div className="acoes">
            <button className="btn pri" onClick={salvarDigitacao}>Salvar quantidades do boletim</button>
          </div>
        </Cartao>
      )}

      {editando && !global && incluidos.length > 0 && (
        <div className="linha-vazia">Este boletim vem dos avanços conferidos. Para digitar por item, tire os avanços incluídos.</div>
      )}

      {!global && !modoDigitar && itensResumo.length > 0 && (
        <Cartao rotulo="Resumo por item">
          {itensResumo.map((r) => {
            const un = r.item.unidade || unidade(r.item.servico_id)
            return (
              <div key={r.item.id} className="lin">
                <span className="tx">
                  <span className="t1">{nome('servico', r.item.servico_id)} · {nome('torre', r.item.torre_id)}</span>
                  <span className="t2">
                    Contratado {quantidade(r.contratado, un)} · medido {r.percentual}% · neste boletim {quantidade(r.neste, un)} · falta {quantidade(r.saldo, un)}
                  </span>
                </span>
                <span className="botoes"><span className="val">{moeda(r.valorNeste)}</span></span>
              </div>
            )
          })}
        </Cartao>
      )}

      {editando && !digitadoPorItem && (
        <Cartao rotulo={`Avanços conferidos ainda sem medição · ${livres.length}`}>
          {livres.length === 0 && <div className="linha-vazia">Não há avanço conferido deste empreiteiro para medir.</div>}
          {livres.map((a) => linhaDoAvanco(a, (
            <button className="mini ok" onClick={() => agir(() => alternarAvancoNaMedicao(medicao.id, a.id))}>Incluir</button>
          )))}
        </Cartao>
      )}

      <div className="acoes">
        {editando && (
          <>
            <button className="btn sec" onClick={() => setFolha('desconto')}>Desconto e observação</button>
            <button className="btn pri" onClick={() => agir(() => mudarStatusDaMedicao(medicao.id, 'enviar'), 'Medição enviada para aprovação.')}>Enviar para aprovação</button>
          </>
        )}
        {medicao.status === 'Aguardando aprovação' && pode.aprovarMedicao(role) && (
          <>
            <button className="btn bad" onClick={() => setFolha('devolver')}>Devolver</button>
            <button className="btn ok" onClick={() => agir(() => mudarStatusDaMedicao(medicao.id, 'aprovar'), 'Medição aprovada: os avanços passaram a Medido.')}>✓ Aprovar</button>
          </>
        )}
        <button className="btn sec" onClick={() => avisar(EXPORTAR_DEPOIS)}>Exportar</button>
      </div>

      {folha === 'desconto' && (
        <Formulario titulo="Desconto e observação" inicial={{ desconto: medicao.desconto, observacao: medicao.observacao || '' }}
          campos={[
            { nome: 'desconto', rotulo: 'Desconto (R$)', tipo: 'numero' },
            { nome: 'observacao', rotulo: 'Observação', tipo: 'texto', ajuda: 'Explique o desconto.' },
          ]}
          aoSalvar={(v) => salvarMedicao(medicao.id, v)} aoFechar={fechar} />
      )}
      {folha === 'devolver' && (
        <Formulario titulo="Devolver medição" rotuloSalvar="Devolver"
          campos={[{ nome: 'motivo', rotulo: 'Motivo da devolução', tipo: 'longo', obrigatorio: true }]}
          aoSalvar={(v) => mudarStatusDaMedicao(medicao.id, 'devolver', v.motivo)} aoFechar={fechar} />
      )}
    </div>
  )
}
