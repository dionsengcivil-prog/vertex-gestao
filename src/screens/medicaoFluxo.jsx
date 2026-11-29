import { useState } from 'react'
import { moverContrato } from '../lib/dados.js'
import { moeda } from '../lib/formato.js'
import {
  ETAPAS_DO_CONTRATO, STATUS_ATIVO, etapaAnterior, proximaEtapa, resumoDoContrato, valorTotalDoContrato,
} from '../lib/medicao.js'
import { Barra, Tag, useAviso } from '../components/index.jsx'
import { CadastroDoValor } from './medicaoValor.jsx'

// Fluxo dos contratos em quatro colunas. Mover é por botão (sem arrastar). Ao ativar,
// abre o cadastro do valor; o contrato só ativa depois de salvar o valor. Concluir
// só com 100% medido: a regra fica na camada de dados, e o aviso aparece aqui.
export function FluxoDosContratos({ contratos, itens, medicoes, avancos, base, nome, podeMover, goto, recarregar }) {
  const avisar = useAviso()
  const [ativando, setAtivando] = useState(null)

  const resumoDe = (contrato) => resumoDoContrato(contrato, itens, medicoes, avancos, contratos)
  const aberto = (contrato) => contrato.status !== 'Em Elaboração' && contrato.status !== 'Enviado p/ Aprovação'

  const mover = async (contrato, etapa, valor = null) => {
    const resposta = await moverContrato(contrato.id, etapa, valor)
    if (resposta.erro) {
      avisar(resposta.erro)
      return resposta
    }
    avisar(`Contrato de ${nome('empreiteiro', contrato.empreiteiro_id)} agora está em "${etapa}".`)
    recarregar()
    return resposta
  }

  // Ativar sem valor cadastrado abre o cadastro; com valor, anda direto.
  const avancar = (contrato, etapa) => {
    if (etapa === STATUS_ATIVO && !contrato.tipo) setAtivando(contrato)
    else mover(contrato, etapa)
  }

  const cartao = (contrato) => {
    const antes = etapaAnterior(contrato.status)
    const depois = proximaEtapa(contrato.status)
    const resumo = resumoDe(contrato)
    return (
      <article key={contrato.id} className="ct-card">
        <div className="ct-card-topo">
          <b>{nome('empreiteiro', contrato.empreiteiro_id)}</b>
          <span className="rot">{contrato.numero}</span>
        </div>
        <div className="t2">{contrato.descricao || 'Sem descrição'}</div>
        <div className="ct-valor">
          {contrato.tipo ? moeda(valorTotalDoContrato(contrato, itens)) : 'Valor a definir'}
          {contrato.tipo && <span className="t2"> · {contrato.tipo === 'Global' ? 'global' : 'por escopo'}</span>}
        </div>
        {contrato.status === STATUS_ATIVO && (
          <>
            <Barra percentual={resumo.percentual} />
            <span className="t2">{resumo.percentual}% medido · pronto p/ medir {moeda(resumo.pronto)}</span>
          </>
        )}
        <div className="ct-card-acoes">
          {podeMover && antes && <button className="mini" onClick={() => mover(contrato, antes)}>◀ {antes}</button>}
          {podeMover && depois && <button className="mini ok" onClick={() => avancar(contrato, depois)}>{depois} ▶</button>}
          {aberto(contrato) && <button className="link" onClick={() => goto('contrato', { contratoId: contrato.id })}>Abrir</button>}
        </div>
        {contrato.status === 'Concluído' && <Tag tom="info">100% medido</Tag>}
      </article>
    )
  }

  return (
    <>
      {!podeMover && <p className="pl-nota">Só o gerente move contratos entre as etapas.</p>}
      <div className="ct-kanban">
        {ETAPAS_DO_CONTRATO.map((etapa) => {
          const cards = contratos.filter((c) => c.status === etapa)
          return (
            <section key={etapa} className="ct-coluna">
              <header>
                <span className="rot">{etapa}</span>
                <span className="pl-contagem">{cards.length}</span>
              </header>
              {cards.length === 0 && <div className="linha-vazia">Nenhum contrato nesta etapa.</div>}
              {cards.map(cartao)}
            </section>
          )
        })}
      </div>

      {ativando && (
        <CadastroDoValor
          servicos={base.servicos}
          torres={base.torres}
          nomeDoEmpreiteiro={nome('empreiteiro', ativando.empreiteiro_id)}
          aoSalvar={(valor) => mover(ativando, STATUS_ATIVO, valor)}
          aoFechar={() => setAtivando(null)} />
      )}
    </>
  )
}
