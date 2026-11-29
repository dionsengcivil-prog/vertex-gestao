import { useState } from 'react'
import {
  carregarSuprimentos, desfazerChegada, desfazerPedido, excluirSuprimento, hoje, registrarChegada, registrarPedido, salvarSuprimento,
} from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import { useDados } from '../lib/useDados.js'
import { pode } from '../lib/perfis.js'
import {
  acoesDoSuprimento, atrasoDaChegada, CAMPOS_SEMPRE_EDITAVEIS, dataQueImporta, ehInsumo, diasNaEtapa, etapaDoSuprimento, filtrarSuprimentos,
  leadTime, limiteParaPedir, ordenarSuprimentos, resumoDoCronograma, situacaoDoSuprimento, tomDaEtapa, tomDaSituacaoDoSuprimento,
  TIPOS_DE_SUPRIMENTO,
} from '../lib/suprimentos.js'
import { dataBR } from '../lib/datas.js'
import { quantidade } from '../lib/formato.js'
import { CONFIRMAR_EXCLUSAO, Cartao, Chips, Estado, Formulario, Kpi, Tag, Titulo, Vazio, useAcao } from '../components/index.jsx'

const ETAPAS = [
  { id: 'abertos', nome: 'A pedir e pedido feito', etapas: ['A pedir', 'Pedido feito'] },
  { id: 'apedir', nome: 'A pedir', etapas: ['A pedir'] },
  { id: 'pedido', nome: 'Pedido feito', etapas: ['Pedido feito'] },
  { id: 'entregue', nome: 'Entregue', etapas: ['Entregue'] },
  { id: 'todas', nome: 'Todas', etapas: [] },
]
const TIPOS = [{ id: 'todos', nome: 'Todos os tipos' }, ...TIPOS_DE_SUPRIMENTO.map((t) => ({ id: t, nome: t }))]

const dias = (n) => (n === 1 ? '1 dia' : `${n} dias`)
const haQuanto = (n) => (n === 0 ? 'desde hoje' : `há ${dias(n)}`)

// O nome da linha: insumo com quantidade, ou a descrição do pacote.
function oQue(s, insumos) {
  if (s.tipo === 'Pacote de compra') return s.descricao
  const ins = insumos.find((i) => i.id === s.insumo_id) || { nome: '—', unidade: '' }
  return `${ins.nome} · ${quantidade(s.quantidade, ins.unidade)}`
}

// Formulário da linha. Depois de Pedido feito, só necessidade, prazo e observação.
function FolhaDaLinha({ base, insumos, linha, aoFechar }) {
  const soDatas = linha && etapaDoSuprimento(linha) !== 'A pedir'
  const campos = [
    { nome: 'tipo', rotulo: 'Tipo', tipo: 'lista', obrigatorio: true, opcoes: TIPOS_DE_SUPRIMENTO.map((t) => ({ id: t, nome: t })),
      ajuda: 'Pacote de compra é o que tem fabricação longa, como esquadrias ou elevadores.' },
    { nome: 'insumo_id', rotulo: 'Insumo', tipo: 'lista', opcoes: insumos, se: ehInsumo, obrigatorio: (v) => !(v.novo_insumo || '').trim() },
    { nome: 'novo_insumo', rotulo: 'Ou um insumo novo', tipo: 'texto', se: (v) => ehInsumo(v) && !v.insumo_id, ajuda: 'Escreva o nome se ele não estiver na lista.' },
    { nome: 'unidade', rotulo: 'Unidade do insumo novo', tipo: 'texto', obrigatorio: true, se: (v) => ehInsumo(v) && !v.insumo_id && Boolean((v.novo_insumo || '').trim()), ajuda: 'kg, saco, m³, un…' },
    { nome: 'quantidade', rotulo: 'Quantidade', tipo: 'numero', obrigatorio: true, se: ehInsumo, ajuda: 'Na unidade do insumo.' },
    { nome: 'descricao', rotulo: 'Descrição', tipo: 'texto', obrigatorio: true, se: (v) => v.tipo === 'Pacote de compra', ajuda: 'Ex.: Esquadrias de alumínio · Fase 1' },
    { nome: 'fase_id', rotulo: 'Fase', tipo: 'lista', obrigatorio: true, opcoes: base.fases },
    { nome: 'torre_id', rotulo: 'Torre', tipo: 'lista', obrigatorio: ehInsumo, se: (v) => Boolean(v.fase_id),
      opcoes: (v) => base.torres.filter((t) => t.fase_id === v.fase_id), ajuda: 'No pacote de compra, vazio = a fase inteira.' },
    { nome: 'pavimento_id', rotulo: 'Pavimento', tipo: 'lista', se: (v) => Boolean(v.torre_id),
      opcoes: (v) => base.pavimentos.filter((p) => p.torre_id === v.torre_id).sort((a, b) => b.ordem - a.ordem) },
    { nome: 'data_necessidade', rotulo: 'Necessidade na obra', tipo: 'data', obrigatorio: true, ajuda: 'O dia em que o material precisa estar na obra.' },
    { nome: 'prazo_entrega_dias', rotulo: 'Prazo de entrega (dias)', tipo: 'numero', obrigatorio: true,
      ajuda: 'O limite para pedir sai sozinho: a necessidade menos este prazo.' },
    { nome: 'observacao', rotulo: 'Observação', tipo: 'longo' },
  ]
  const salvar = (v) => salvarSuprimento(linha ? { ...v, id: linha.id } : v)
  return (
    <Formulario titulo={linha ? 'Editar suprimento' : 'Novo suprimento'} rotuloSalvar="Salvar"
      inicial={linha ? { ...linha } : { tipo: 'Insumo por torre' }}
      campos={soDatas ? campos.filter((c) => CAMPOS_SEMPRE_EDITAVEIS.includes(c.nome)) : campos}
      aoSalvar={salvar} aoFechar={aoFechar} />
  )
}

// O cronograma de suprimentos: o que precisa chegar, para onde e até quando.
export function Suprimentos({ goto, profile }) {
  const { base, local, nome } = useObra()
  const [etapa, setEtapa] = useState('abertos')
  const [tipo, setTipo] = useState('todos')
  const [faseId, setFaseId] = useState('todas')
  const [torreId, setTorreId] = useState('todas')
  const [folha, setFolha] = useState(false)
  const { data, erro, carregando, recarregar } = useDados(carregarSuprimentos)
  const podeCriar = pode.planejarSuprimento(profile.role)

  if (carregando || erro) {
    return <div className="corpo"><Estado carregando={carregando} erro={erro} />{erro && <button className="btn sec" onClick={recarregar}>Tentar de novo</button>}</div>
  }

  const agora = hoje()
  const novo = folha && <FolhaDaLinha base={base} insumos={data.insumos} aoFechar={() => { setFolha(false); recarregar() }} />

  if (data.suprimentos.length === 0) {
    return (
      <div className="corpo">
        <Vazio icone="suprimentos" titulo="Nenhum suprimento programado." texto="Comece pelo que precisa chegar nas próximas semanas."
          acao={podeCriar ? '+ Novo suprimento' : null} aoAgir={() => setFolha(true)} />
        {novo}
      </div>
    )
  }

  const resumo = resumoDoCronograma(data.suprimentos, agora)
  const torresDaFase = base.torres.filter((t) => faseId === 'todas' || t.fase_id === faseId)
  const lista = ordenarSuprimentos(filtrarSuprimentos(data.suprimentos, {
    etapas: ETAPAS.find((e) => e.id === etapa).etapas,
    tipo: tipo === 'todos' ? null : tipo,
    faseId: faseId === 'todas' ? null : faseId,
    torreId: torreId === 'todas' ? null : torreId,
  }), agora)

  return (
    <div className="corpo">
      <div className="kpis">
        <Kpi tom={resumo.atrasados ? 'red' : 'grn'} rotulo="Atrasados" numero={resumo.atrasados} sub="pedir ou chegar" subRuim={resumo.atrasados > 0}
          aoClicar={() => setEtapa('abertos')} />
        <Kpi tom="acc" rotulo="Pedir em 7 dias" numero={resumo.paraPedirEm7Dias} sub="limite chegando" aoClicar={() => setEtapa('apedir')} />
        <Kpi rotulo="Aguardando" numero={resumo.aguardandoChegada} sub="pedido feito" aoClicar={() => setEtapa('pedido')} />
      </div>

      {podeCriar && <div className="acoes"><button className="btn pri" onClick={() => setFolha(true)}>+ Novo suprimento</button></div>}

      <Chips valor={etapa} aoMudar={setEtapa} opcoes={ETAPAS} />
      <Chips valor={tipo} aoMudar={setTipo} opcoes={TIPOS} />
      {base.fases.length > 1 && (
        <Chips valor={faseId} aoMudar={(f) => { setFaseId(f); setTorreId('todas') }} opcoes={[{ id: 'todas', nome: 'Todas as fases' }, ...base.fases]} />
      )}
      <Chips valor={torreId} aoMudar={setTorreId} opcoes={[{ id: 'todas', nome: 'Todas as torres' }, ...torresDaFase]} />

      <Cartao rotulo={`Suprimentos · ${lista.length}`}>
        {lista.length === 0 && <div className="linha-vazia">Nenhum suprimento com estes filtros.</div>}
        {lista.map((s) => {
          const situacao = situacaoDoSuprimento(s, agora)
          const importa = dataQueImporta(s)
          const naEtapa = diasNaEtapa(s, agora)
          const etapaDaLinha = etapaDoSuprimento(s)
          return (
            <button key={s.id} className={`lin ${situacao === 'Atrasado' ? 'alerta' : ''}`} onClick={() => goto('suprimento', { suprimentoId: s.id })}>
              <span className="tx">
                <span className="t1">{oQue(s, data.insumos)}</span>
                <span className="t2">{nome('fase', s.fase_id)}{s.torre_id ? ` · ${local(s.torre_id, s.pavimento_id)}` : ' · fase inteira'}</span>
                <span className="t2">
                  {situacao === 'Atrasado' ? <b>{importa.rotulo} {dataBR(importa.data)}</b> : `${importa.rotulo} ${dataBR(importa.data)}`}
                  {' · '}necessidade {dataBR(s.data_necessidade)}
                  {naEtapa != null && ` · ${haQuanto(naEtapa)} em ${etapaDaLinha}`}
                  {etapaDaLinha === 'Entregue' && ` · ${atrasoDaChegada(s)}`}
                </span>
              </span>
              <span className="botoes">
                <Tag tom={tomDaEtapa(etapaDaLinha)}>{etapaDaLinha}</Tag>
                {situacao && <Tag tom={tomDaSituacaoDoSuprimento(situacao)}>{situacao}</Tag>}
              </span>
            </button>
          )
        })}
      </Cartao>
      {novo}
    </div>
  )
}

// Uma linha do cronograma: as cinco datas, quem registrou e as ações de cada perfil.
export function Suprimento({ goto, params, profile }) {
  const { base, local, nome } = useObra()
  const [folha, setFolha] = useState(null)
  const { data, erro, carregando, recarregar } = useDados(carregarSuprimentos)
  const agir = useAcao(recarregar)
  const sair = useAcao(() => goto('suprimentos'))

  if (carregando || erro) {
    return <div className="corpo"><Estado carregando={carregando} erro={erro} />{erro && <button className="btn sec" onClick={recarregar}>Tentar de novo</button>}</div>
  }
  const s = data.suprimentos.find((x) => x.id === params.suprimentoId)
  if (!s) return <div className="corpo"><div className="estado erro">Suprimento não encontrado nesta obra.</div></div>

  const agora = hoje()
  const etapa = etapaDoSuprimento(s)
  const situacao = situacaoDoSuprimento(s, agora)
  const acoes = acoesDoSuprimento(s, profile.role)
  const naEtapa = diasNaEtapa(s, agora)
  const lead = leadTime(s)
  const fornecedor = data.fornecedores.find((f) => f.id === s.fornecedor_id)?.nome
  const fechar = () => { setFolha(null); recarregar() }
  const linha = (rotulo, valor, extra = null) => (
    <div className="lin"><span className="tx"><span className="t2">{rotulo}</span><span className="t1">{valor}</span>{extra && <span className="t2">{extra}</span>}</span></div>
  )
  const excluir = () => {
    if (window.confirm(CONFIRMAR_EXCLUSAO)) sair(() => excluirSuprimento(s.id), 'Suprimento excluído.')
  }

  return (
    <div className="corpo">
      <Titulo texto={oQue(s, data.insumos)} aoVoltar={() => goto('suprimentos')}>
        <Tag tom={tomDaEtapa(etapa)}>{etapa}</Tag>
        {situacao && <Tag tom={tomDaSituacaoDoSuprimento(situacao)}>{situacao}</Tag>}
      </Titulo>

      <Cartao rotulo="O que e para onde" lado={acoes.editar && <button className="link" onClick={() => setFolha('editar')}>Editar</button>}>
        {linha('Tipo', s.tipo)}
        {linha('Local', `${nome('fase', s.fase_id)}${s.torre_id ? ` · ${local(s.torre_id, s.pavimento_id)}` : ' · fase inteira'}`)}
        {linha('Prazo de entrega', dias(s.prazo_entrega_dias))}
        {s.observacao && linha('Observação', s.observacao)}
        {linha('Criado por', nome('pessoa', s.criado_por_id), s.criado_em ? `em ${dataBR(s.criado_em, true)}` : null)}
      </Cartao>

      <Cartao rotulo="Datas">
        {linha('Necessidade na obra', dataBR(s.data_necessidade, true))}
        {linha('Limite para pedir', dataBR(limiteParaPedir(s), true), 'Calculado: necessidade menos o prazo de entrega.')}
        {linha('Pedido feito', dataBR(s.data_pedido, true), s.data_pedido ? `${fornecedor || '—'} · registrado por ${nome('pessoa', s.pedido_por_id)}` : null)}
        {linha('Prometida pelo fornecedor', dataBR(s.data_prometida, true))}
        {linha('Chegada real', dataBR(s.data_chegada, true), s.data_chegada
          ? `${atrasoDaChegada(s)} · registrado por ${nome('pessoa', s.chegada_por_id)}${s.observacao_chegada ? ` · ${s.observacao_chegada}` : ''}`
          : null)}
        {naEtapa != null && linha('Nesta etapa', haQuanto(naEtapa))}
        {lead != null && linha('Do pedido à chegada', dias(lead))}
      </Cartao>

      <div className="acoes">
        {acoes.registrarPedido && <button className="btn pri" onClick={() => setFolha('pedido')}>Registrar pedido</button>}
        {acoes.registrarChegada && <button className="btn pri" onClick={() => setFolha('chegada')}>Registrar chegada</button>}
        {acoes.desfazerPedido && <button className="btn sec" onClick={() => agir(() => desfazerPedido(s.id), 'Pedido desfeito.')}>Desfazer pedido</button>}
        {acoes.desfazerChegada && <button className="btn sec" onClick={() => agir(() => desfazerChegada(s.id), 'Chegada desfeita.')}>Desfazer chegada</button>}
        {acoes.excluir && <button className="btn bad" onClick={excluir}>Excluir</button>}
      </div>

      {folha === 'editar' && <FolhaDaLinha base={base} insumos={data.insumos} linha={s} aoFechar={fechar} />}
      {folha === 'pedido' && (
        <Formulario titulo="Registrar pedido" rotuloSalvar="Registrar" inicial={{ data_pedido: agora }}
          campos={[
            { nome: 'fornecedor_id', rotulo: 'Fornecedor', tipo: 'lista', opcoes: data.fornecedores, obrigatorio: (v) => !(v.novo_fornecedor || '').trim() },
            { nome: 'novo_fornecedor', rotulo: 'Ou um fornecedor novo', tipo: 'texto', se: (v) => !v.fornecedor_id, ajuda: 'Escreva o nome se ele não estiver na lista.' },
            { nome: 'data_pedido', rotulo: 'Data do pedido', tipo: 'data', obrigatorio: true, ajuda: 'Não pode ser no futuro.' },
            { nome: 'data_prometida', rotulo: 'Data prometida', tipo: 'data', obrigatorio: true, ajuda: 'A data que o fornecedor prometeu entregar.' },
          ]}
          aoSalvar={(v) => registrarPedido(s.id, v)} aoFechar={fechar} />
      )}
      {folha === 'chegada' && (
        <Formulario titulo="Registrar chegada" rotuloSalvar="Registrar" inicial={{ data_chegada: agora }}
          campos={[
            { nome: 'data_chegada', rotulo: 'Chegada real', tipo: 'data', obrigatorio: true, ajuda: 'A conferência da quantidade continua na nota fiscal, em Notas.' },
            { nome: 'observacao', rotulo: 'Observação', tipo: 'longo', ajuda: 'Ex.: chegou parcial.' },
          ]}
          aoSalvar={(v) => registrarChegada(s.id, v)} aoFechar={fechar} />
      )}
    </div>
  )
}
