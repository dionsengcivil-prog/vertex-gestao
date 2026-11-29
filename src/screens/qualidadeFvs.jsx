import { useState } from 'react'
import { useObra } from '../lib/ObraContext.jsx'
import { pode } from '../lib/perfis.js'
import { dataBR } from '../lib/datas.js'
import { progressoDaVistoria, resumoDoFvs } from '../lib/qualidade.js'
import { Chips, Tag, Vazio } from '../components/index.jsx'
import { BarraDeConformidade, NovaVistoria, VistoriaChecklist } from './qualidadeFvsVistoria.jsx'
import { DetalheDaNc, ListaDeNcs } from './qualidadeFvsNcs.jsx'
import { EditorDeModelo, ListaDeModelos } from './qualidadeFvsModelos.jsx'

const SECOES = [
  { id: 'vistorias', nome: 'Vistorias' },
  { id: 'ncs', nome: 'Não conformidades' },
  { id: 'modelos', nome: 'Modelos' },
]

// O tom do indicador de conformidade: 80% ou mais é bom, de 60 a 79 pede atenção.
const tomDaConformidade = (valor) => (valor === null ? 'neutro' : valor >= 80 ? 'bom' : valor >= 60 ? 'atencao' : 'ruim')

// Aba 2, FVS: modelos de ficha, vistorias (OK, NC, N.A.) e o tratamento das não conformidades.
export function QualidadeFvs({ modelos, vistorias, ncs, role, recarregar }) {
  const { base, nome } = useObra()
  const [secao, setSecao] = useState('vistorias')
  const [vistoriaId, setVistoriaId] = useState(null)
  const [ncId, setNcId] = useState(null)
  const [nova, setNova] = useState(false)
  const [editor, setEditor] = useState(null)
  const podeLancar = pode.lancarQualidade(role)
  const podeFechar = pode.fecharQualidade(role)

  const resumo = resumoDoFvs(vistorias, ncs)
  const vistoria = vistorias.find((v) => v.id === vistoriaId)
  const nc = ncs.find((n) => n.id === ncId)
  const ordenadas = [...vistorias].sort((a, b) => (a.status === b.status ? b.criada_em.localeCompare(a.criada_em) : a.status === 'Em andamento' ? -1 : 1))

  const fecharEditor = () => { setEditor(null); recarregar() }
  const depoisDeCriar = (id) => { setNova(false); recarregar(); setVistoriaId(id) }

  const ncAberta = nc && (
    <DetalheDaNc nc={nc} nome={nome} podeLancar={podeLancar} podeFechar={podeFechar} recarregar={recarregar} aoFechar={() => setNcId(null)} />
  )

  if (vistoriaId) {
    return (
      <>
        {vistoria
          ? <VistoriaChecklist vistoria={vistoria} ncs={ncs} pessoas={base.pessoas} podeEditar={podeLancar} nome={nome}
            aoVoltar={() => setVistoriaId(null)} abrirNc={setNcId} recarregar={recarregar} />
          : <div className="linha-vazia">Abrindo a ficha…</div>}
        {ncAberta}
      </>
    )
  }

  return (
    <>
      <div className="qd-kpis tres">
        <div className={`qd-kpi ${tomDaConformidade(resumo.conformidadeGeral)}`}><b>{resumo.conformidadeGeral === null ? '—' : `${resumo.conformidadeGeral}%`}</b><span>Conforme (geral)</span></div>
        <div className={`qd-kpi ${resumo.ncsAbertas ? 'ruim' : 'bom'}`}><b>{resumo.ncsAbertas}</b><span>NCs abertas</span></div>
        <div className="qd-kpi neutro"><b>{resumo.vistoriasConcluidas}</b><span>Vistorias concluídas</span></div>
      </div>

      <Chips opcoes={SECOES} valor={secao} aoMudar={setSecao} />

      {secao === 'vistorias' && (
        <>
          {podeLancar && modelos.length > 0 && <button className="btn pri qd-nova-fvs" onClick={() => setNova(true)}>+ Nova vistoria</button>}
          {vistorias.length === 0
            ? (
              <Vazio icone="qualidade" titulo="Nenhuma vistoria feita"
                texto={modelos.length ? 'Escolha um modelo de ficha e o ambiente para começar a verificar o serviço.' : 'Para vistoriar, primeiro crie um modelo de ficha, na seção Modelos.'}
                acao={podeLancar && modelos.length ? '+ Fazer a primeira vistoria' : null} aoAgir={() => setNova(true)} />
            )
            : (
              <div className="fvs-ncs">
                {ordenadas.map((v) => {
                  const p = progressoDaVistoria(v)
                  return (
                    <button key={v.id} className="fvs-nc" onClick={() => setVistoriaId(v.id)}>
                      <div className="qd-card-topo">
                        <b>{v.modelo_codigo}</b>
                        <Tag tom={v.status === 'Concluída' ? 'ok' : 'warn'}>{v.status === 'Concluída' ? '✓ Concluída' : 'Em andamento'}</Tag>
                      </div>
                      <p className="qd-desc">{v.modelo_nome}</p>
                      <span className="t2">{v.ambiente} · {dataBR(v.criada_em, true)}</span>
                      <BarraDeConformidade progresso={p} />
                      <span className="t2">{p.verificados} de {p.total} verificados · {p.conformidade === null ? 'sem conformidade ainda' : `${p.conformidade}% conforme`}</span>
                    </button>
                  )
                })}
              </div>
            )}
        </>
      )}

      {secao === 'ncs' && (
        ncs.length === 0
          ? <Vazio icone="qualidade" titulo="Nenhuma não conformidade" texto="Elas nascem quando você marca NC num item de uma vistoria." />
          : <ListaDeNcs ncs={ncs} nome={nome} aoAbrir={setNcId} />
      )}

      {secao === 'modelos' && (
        <>
          {podeFechar && <button className="btn pri qd-nova-fvs" onClick={() => setEditor({ modelo: null })}>+ Novo modelo</button>}
          {modelos.length === 0
            ? (
              <Vazio icone="qualidade" titulo="Nenhum modelo de ficha"
                texto="O modelo é a lista de verificação de um serviço, em grupos como Pré-execução, Execução e Acabamento."
                acao={podeFechar ? '+ Criar o primeiro modelo' : null} aoAgir={() => setEditor({ modelo: null })} />
            )
            : <ListaDeModelos modelos={modelos} podeEditar={podeFechar} aoEditar={(m) => setEditor({ modelo: m })} />}
          {!podeFechar && <p className="pl-nota">Só gerente e planejador criam e editam modelos.</p>}
        </>
      )}

      {nova && <NovaVistoria modelos={modelos} aoCriar={depoisDeCriar} aoFechar={() => setNova(false)} />}
      {editor && <EditorDeModelo modelo={editor.modelo} aoFechar={fecharEditor} />}
      {ncAberta}
    </>
  )
}
