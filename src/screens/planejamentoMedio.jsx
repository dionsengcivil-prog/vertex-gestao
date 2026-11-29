import { useState } from 'react'
import { marcarRestricaoResolvida, mudarSemanaDaRestricao, salvarRestricaoPlanejada } from '../lib/dados.js'
import { SEMANAS_VISIVEIS, TIPOS_DE_RESTRICAO, folhas, restricoesDaSemana, semanasAPartirDeHoje } from '../lib/planejamento.js'
import { pode } from '../lib/perfis.js'
import { dataBR, somarDias } from '../lib/datas.js'
import { Chips, Formulario, Icon, Tag, Vazio, useAcao, useAviso } from '../components/index.jsx'

// Ícone e cor de cada tipo de restrição. A cor vem das variáveis de index.css.
const ICONE_DO_TIPO = {
  'Material': 'caixa', 'Mão de obra': 'usuarios', 'Método': 'metodo', 'Equipamento': 'engrenagem',
  'Projeto': 'projeto', 'Segurança': 'escudo', 'Logística': 'caminhao',
}
const classeDoTipo = (tipo) => 'tipo-' + tipo.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '-')
const SEMANAS_NA_TELA = SEMANAS_VISIVEIS.map((n) => ({ id: n, nome: `${n} semanas` }))

// Aba 3, médio prazo (lookahead): de 3 a 6 semanas à frente, uma coluna por semana,
// com as restrições que impedem cada atividade. Move por botão, sem arrastar.
export function PlanejamentoMedio({ atividades, restricoes, pessoas, role, recarregar, hoje }) {
  const [quantas, setQuantas] = useState(4)
  const [responsavel, setResponsavel] = useState('')
  const [mostrarResolvidas, setMostrarResolvidas] = useState(false)
  const [folhaAberta, setFolhaAberta] = useState(false)
  const agir = useAcao(recarregar)
  const avisar = useAviso()
  const pode_ = pode.criarRestricao(role)
  const semanas = semanasAPartirDeHoje(hoje, quantas)
  const porId = (lista, id) => lista.find((x) => x.id === id)
  const nomeDaAtividade = (id) => {
    const a = porId(atividades, id)
    return a ? a.titulo : '(atividade removida)'
  }
  const nomeDaPessoa = (id) => porId(pessoas, id)?.nome ?? '—'
  const atividadesProgramaveis = folhas(atividades)

  const visiveis = restricoes.filter((r) =>
    (mostrarResolvidas || !r.resolvida) && (!responsavel || r.responsavel_id === responsavel))

  const salvar = async (valores) => {
    const resposta = await salvarRestricaoPlanejada(valores)
    if (!resposta.erro) avisar('Restrição registrada.')
    return resposta
  }

  const cartao = (r) => {
    const vencida = !r.resolvida && r.prazo < hoje
    const tom = r.resolvida ? 'ok' : vencida ? 'bad' : ''
    return (
      <div key={r.id} className={`pl-restricao ${classeDoTipo(r.tipo)} ${r.resolvida ? 'resolvida' : ''}`}>
        <div className="pl-restricao-topo">
          <span className="pl-tipo"><Icon nome={ICONE_DO_TIPO[r.tipo]} />{r.tipo}</span>
          <Tag tom={tom}>{r.resolvida ? 'Resolvida' : vencida ? 'Vencida' : `Prazo ${dataBR(r.prazo)}`}</Tag>
        </div>
        <div className="t1">{r.descricao}</div>
        <div className="t2">{nomeDaAtividade(r.atividade_id)} · resp. {nomeDaPessoa(r.responsavel_id)}</div>
        {pode_ && (
          <div className="pl-restricao-acoes">
            <button className="mini" aria-label="Mover para a semana anterior"
              onClick={() => agir(() => mudarSemanaDaRestricao(r.id, somarDias(r.semana_inicio, -7)))}>◀ Semana</button>
            <button className="mini" aria-label="Mover para a próxima semana"
              onClick={() => agir(() => mudarSemanaDaRestricao(r.id, somarDias(r.semana_inicio, 7)))}>Semana ▶</button>
            <button className="mini ok" onClick={() => agir(() => marcarRestricaoResolvida(r.id, !r.resolvida),
              r.resolvida ? 'Restrição reaberta.' : 'Restrição resolvida.')}>
              {r.resolvida ? 'Reabrir' : 'Resolvida'}
            </button>
          </div>
        )}
      </div>
    )
  }

  if (restricoes.length === 0) {
    return (
      <>
        <Vazio icone="planejamento" titulo="Nenhuma restrição registrada"
          texto="Restrição é o que impede uma atividade de começar: material, mão de obra, projeto. Registre aqui o que trava, quem destrava e até quando."
          acao={pode_ ? '+ Registrar a primeira restrição' : null} aoAgir={() => setFolhaAberta(true)} />
        {folhaAberta && (
          <Formulario titulo="Nova restrição" campos={camposDaRestricao(atividadesProgramaveis, semanas, pessoas)}
            inicial={{ semana_inicio: semanas[0], prazo: hoje }} aoSalvar={salvar}
            aoFechar={() => { setFolhaAberta(false); recarregar() }} />
        )}
      </>
    )
  }

  return (
    <>
      <div className="acoes pl-filtros">
        <Chips opcoes={SEMANAS_NA_TELA} valor={quantas} aoMudar={setQuantas} />
        <div className="campo">
          <label htmlFor="pl-responsavel">Responsável</label>
          <select id="pl-responsavel" value={responsavel} onChange={(e) => setResponsavel(e.target.value)}>
            <option value="">Todos</option>
            {pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
        <button className="chip" aria-pressed={mostrarResolvidas} onClick={() => setMostrarResolvidas(!mostrarResolvidas)}>
          {mostrarResolvidas ? 'Esconder resolvidas' : 'Mostrar resolvidas'}
        </button>
        {pode_ && <button className="btn pri" onClick={() => setFolhaAberta(true)}>+ Restrição</button>}
      </div>

      <div className="pl-quadro">
        {semanas.map((semana) => {
          const naSemana = restricoesDaSemana(visiveis, semana)
          return (
            <section key={semana} className="pl-coluna">
              <header>
                <span className="rot">Semana {dataBR(semana)} a {dataBR(somarDias(semana, 6))}</span>
                <span className="pl-contagem">{naSemana.length}</span>
              </header>
              {naSemana.length === 0 && <div className="linha-vazia">Nada travando esta semana.</div>}
              {naSemana.map(cartao)}
            </section>
          )
        })}
      </div>
      {visiveis.length === 0 && <div className="linha-vazia">Nenhuma restrição nas semanas e filtros escolhidos.</div>}

      {folhaAberta && (
        <Formulario titulo="Nova restrição" campos={camposDaRestricao(atividadesProgramaveis, semanas, pessoas)}
          inicial={{ semana_inicio: semanas[0], prazo: hoje }} aoSalvar={salvar}
          aoFechar={() => { setFolhaAberta(false); recarregar() }} />
      )}
    </>
  )
}

function camposDaRestricao(atividades, semanas, pessoas) {
  return [
    { nome: 'descricao', rotulo: 'O que está travando', tipo: 'texto', obrigatorio: true },
    { nome: 'tipo', rotulo: 'Tipo', tipo: 'lista', opcoes: TIPOS_DE_RESTRICAO.map((t) => ({ id: t, nome: t })), obrigatorio: true },
    { nome: 'atividade_id', rotulo: 'Atividade travada', tipo: 'lista', obrigatorio: true,
      opcoes: atividades.map((a) => ({ id: a.id, nome: a.titulo })) },
    { nome: 'semana_inicio', rotulo: 'Semana em que trava', tipo: 'lista', obrigatorio: true,
      opcoes: semanas.map((s) => ({ id: s, nome: `Semana de ${dataBR(s)}` })) },
    { nome: 'prazo', rotulo: 'Prazo para resolver', tipo: 'data', obrigatorio: true },
    { nome: 'responsavel_id', rotulo: 'Quem vai destravar', tipo: 'lista', obrigatorio: true,
      opcoes: pessoas.map((p) => ({ id: p.id, nome: p.nome })) },
  ]
}
