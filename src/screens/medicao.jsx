import { useState } from 'react'
import { carregarMedicoes, salvarContrato } from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import { useDados } from '../lib/useDados.js'
import { resumoDoContrato, valorDaMedicao } from '../lib/medicao.js'
import { moeda, milhares } from '../lib/formato.js'
import { pode } from '../lib/perfis.js'
import { EXPORTAR_DEPOIS, Estado, Formulario, Kpi, Vazio, useAviso } from '../components/index.jsx'
import { FluxoDosContratos } from './medicaoFluxo.jsx'

// Contratos de empreiteiro: o fluxo (Kanban) e o que está para aprovar ou devolvido.
export function Medicao({ goto, profile }) {
  const { base, nome } = useObra()
  const avisar = useAviso()
  const [folha, setFolha] = useState(false)
  const { data, erro, carregando, recarregar } = useDados(carregarMedicoes)
  const podeMover = pode.alterarEstrutura(profile.role)

  if (carregando) return <div className="corpo"><Estado carregando /></div>
  if (erro) {
    return (
      <div className="corpo">
        <div className="card vazio">
          <h2>Não foi possível abrir os contratos</h2>
          <p>{erro}</p>
          <button className="btn pri" onClick={recarregar}>Tentar de novo</button>
        </div>
      </div>
    )
  }

  const { contratos, itens, medicoes, avancos } = data
  const aguardando = medicoes.filter((m) => m.status === 'Aguardando aprovação')
  const devolvidas = medicoes.filter((m) => m.status === 'Devolvida')
  const totalPronto = contratos.reduce((s, c) => s + resumoDoContrato(c, itens, medicoes, avancos, contratos).pronto, 0)
  const totalAguardando = aguardando.reduce((s, m) => s + valorDaMedicao(m, avancos, contratos, itens), 0)

  const formulario = folha && (
    <Formulario titulo="Novo contrato" rotuloSalvar="Criar em elaboração"
      campos={[
        { nome: 'empreiteiro_id', rotulo: 'Empreiteiro', tipo: 'lista', opcoes: base.empreiteiros, obrigatorio: true, ajuda: 'Não está na lista? Cadastre em Estrutura → Empreiteiros.' },
        { nome: 'descricao', rotulo: 'Serviço do contrato', tipo: 'texto', obrigatorio: true, ajuda: 'Ex.: Gesso liso e forro. O contrato nasce em elaboração e só vira ativo depois do valor.' },
      ]}
      aoSalvar={salvarContrato} aoFechar={() => { setFolha(false); recarregar() }} />
  )

  if (contratos.length === 0) {
    return (
      <div className="corpo">
        <Vazio icone="medicao" titulo="Nenhum contrato cadastrado" texto="Cadastre o contrato de cada empreiteiro. Ele começa em elaboração e, ao ativar, recebe o valor."
          acao={podeMover ? '+ Novo contrato' : null} aoAgir={() => setFolha(true)} />
        {formulario}
      </div>
    )
  }

  return (
    <div className="corpo">
      <div className="kpis">
        <Kpi rotulo="A medir" numero={milhares(totalPronto)} sub="R$ mil · conferido" />
        <Kpi tom="acc" rotulo="Aprovar" numero={aguardando.length} sub={aguardando.length ? moeda(totalAguardando) : 'nada pendente'} />
        <Kpi tom={devolvidas.length ? 'red' : 'grn'} rotulo="Devolvidas" numero={devolvidas.length} sub={devolvidas.length ? 'aguardam correção' : 'em dia'} subRuim={devolvidas.length > 0} />
      </div>

      <div className="acoes">
        {podeMover && <button className="btn sec" onClick={() => setFolha(true)}>+ Novo contrato</button>}
        <button className="link" onClick={() => avisar(EXPORTAR_DEPOIS)}>Exportar</button>
      </div>

      <FluxoDosContratos contratos={contratos} itens={itens} medicoes={medicoes} avancos={avancos} base={base} nome={nome}
        podeMover={podeMover} goto={goto} recarregar={recarregar} />

      {formulario}
    </div>
  )
}
