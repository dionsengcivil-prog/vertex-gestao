import { useState } from 'react'
import {
  alternarSubtarefaPlanejada, desmarcarNaoRealizado, marcarNaoRealizado, mudarKanbanPlanejado, salvarSubtarefaPlanejada,
} from '../lib/dados.js'
import {
  CAUSAS_NAO_REALIZADO, STATUS_KANBAN, atividadesDaSemana, folhas, ppcDaSemana,
} from '../lib/planejamento.js'
import { pode } from '../lib/perfis.js'
import { dataBR, segundaDaSemana, somarDias } from '../lib/datas.js'
import { Barra, Cartao, Formulario, Icon, Kpi, Tag, Vazio, useAcao, useAviso } from '../components/index.jsx'

// Aba 4, curto prazo: a semana, em Kanban (A Fazer, Em Andamento, Concluído), com o
// PPC no topo. Não realizado pede a causa raiz. Move por botão, sem arrastar.
export function PlanejamentoCurto({ atividades, role, recarregar, hoje, irParaAba }) {
  const [semana, setSemana] = useState(segundaDaSemana(hoje))
  const [folha, setFolha] = useState(null)
  const agir = useAcao(recarregar)
  const avisar = useAviso()
  const pode_ = pode.operarCurto(role)

  const naSemana = atividadesDaSemana(folhas(atividades), semana, hoje)
  const resumo = ppcDaSemana(atividades, semana, hoje)
  // As 6 semanas até a escolhida, para ver se o planejamento está sendo cumprido.
  const historico = Array.from({ length: 6 }, (_, i) => somarDias(semana, -7 * (5 - i)))
    .map((s) => ({ semana: s, ...ppcDaSemana(atividades, s, hoje) }))
    .filter((h) => h.ppc !== null)

  const cartao = (a) => (
    <article key={a.id} className={`pl-card ${a.causa ? 'nao-realizado' : ''}`}>
      <div className="t1"><b className="pl-cod">{a.codigo}</b> {a.titulo}</div>
      <div className="t2">{dataBR(a.inicio)} a {dataBR(a.fim)}</div>
      {a.causa && <Tag tom="bad">Não realizado · {a.causa}</Tag>}
      {a.subtarefas.length > 0 && (
        <ul className="pl-checklist">
          {a.subtarefas.map((s) => (
            <li key={s.id}>
              {pode_
                ? <button className={`pl-check ${s.feita ? 'feita' : ''}`} aria-pressed={s.feita}
                  onClick={() => agir(() => alternarSubtarefaPlanejada(a.id, s.id))}>
                  <span className="pl-caixa">{s.feita && <Icon nome="certo" />}</span>{s.titulo}
                </button>
                : <span className={`pl-check ${s.feita ? 'feita' : ''}`}><span className="pl-caixa">{s.feita && <Icon nome="certo" />}</span>{s.titulo}</span>}
            </li>
          ))}
        </ul>
      )}
      {pode_ && (
        <div className="pl-card-acoes">
          {STATUS_KANBAN.filter((st) => st !== a.kanban).map((st) => (
            <button key={st} className="mini" onClick={() => agir(() => mudarKanbanPlanejado(a.id, st))}>→ {st}</button>
          ))}
          {a.causa
            ? <button className="mini" onClick={() => agir(() => desmarcarNaoRealizado(a.id), 'Marca de não realizado tirada.')}>Tirar não realizado</button>
            : a.kanban !== 'Concluído' && <button className="mini bad" onClick={() => setFolha({ tipo: 'causa', atividade: a })}>Não realizado</button>}
          <button className="mini" onClick={() => setFolha({ tipo: 'subtarefa', atividade: a })}>+ Subtarefa</button>
        </div>
      )}
    </article>
  )

  if (folhas(atividades).length === 0) {
    return (
      <Vazio icone="planejamento" titulo="O Kanban ainda não tem atividades"
        texto="Ele mostra as atividades da EAP que caem na semana. Crie as atividades na EAP primeiro."
        acao="Ir para a EAP" aoAgir={() => irParaAba('eap')} />
    )
  }

  return (
    <>
      <div className="kpis pl-ppc">
        <Kpi tom="acc" rotulo="PPC da semana" numero={resumo.ppc ?? '—'} sufixo={resumo.ppc != null ? '%' : ''}
          sub={`${resumo.feitas} de ${resumo.total} concluídas`} />
      </div>
      {resumo.ppc != null && <div className="pl-ppc-barra"><Barra percentual={resumo.ppc} tom="ok" /></div>}

      <div className="acoes">
        <button className="btn sec" onClick={() => setSemana(somarDias(semana, -7))}>◀ Semana anterior</button>
        <button className="btn sec" onClick={() => setSemana(somarDias(semana, 7))}>Próxima semana ▶</button>
      </div>
      <p className="pl-nota">Semana de {dataBR(semana)} a {dataBR(somarDias(semana, 6))}.</p>

      {naSemana.length === 0 ? (
        <Vazio icone="planejamento" titulo="Nenhuma atividade nesta semana"
          texto="Nenhuma atividade da EAP cai nesta semana. Escolha outra semana ou ajuste as datas na EAP."
          acao="Ir para a EAP" aoAgir={() => irParaAba('eap')} />
      ) : (
        <div className="pl-kanban">
          {STATUS_KANBAN.map((st) => {
            const cards = naSemana.filter((a) => a.kanban === st)
            return (
              <section key={st} className="pl-coluna">
                <header>
                  <span className="rot">{st}</span>
                  <span className="pl-contagem">{cards.length}</span>
                </header>
                {cards.length === 0 && <div className="linha-vazia">Nada aqui.</div>}
                {cards.map(cartao)}
              </section>
            )
          })}
        </div>
      )}

      {historico.length > 0 && (
        <Cartao rotulo="PPC das últimas semanas">
          <div className="ppc">
            {historico.map((h) => (
              <div key={h.semana}><b>{h.ppc}%</b><i style={{ height: `${h.ppc}%` }} /><span>{dataBR(h.semana)}</span></div>
            ))}
          </div>
        </Cartao>
      )}

      {folha?.tipo === 'causa' && (
        <Formulario titulo={`Por que ${folha.atividade.titulo} não foi feita?`} rotuloSalvar="Marcar como não realizado"
          campos={[{ nome: 'causa', rotulo: 'Causa raiz', tipo: 'lista', obrigatorio: true, opcoes: CAUSAS_NAO_REALIZADO.map((c) => ({ id: c, nome: c })) }]}
          aoSalvar={async (v) => {
            const resposta = await marcarNaoRealizado(folha.atividade.id, v.causa)
            if (!resposta.erro) avisar('Marcado como não realizado.')
            return resposta
          }}
          aoFechar={() => { setFolha(null); recarregar() }} />
      )}
      {folha?.tipo === 'subtarefa' && (
        <Formulario titulo={`Subtarefa de ${folha.atividade.titulo}`}
          campos={[{ nome: 'titulo', rotulo: 'O que precisa ser feito', tipo: 'texto', obrigatorio: true }]}
          aoSalvar={(v) => salvarSubtarefaPlanejada(folha.atividade.id, v)}
          aoFechar={() => { setFolha(null); recarregar() }} />
      )}
    </>
  )
}
