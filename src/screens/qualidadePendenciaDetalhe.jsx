import { useState } from 'react'
import { adicionarObservacaoNaPendencia, hoje, mudarStatusDaPendencia, salvarPendencia } from '../lib/dados.js'
import { useObra } from '../lib/ObraContext.jsx'
import { estaVencida, tomDaPendencia } from '../lib/qualidade.js'
import { dataBR } from '../lib/datas.js'
import { Tag, useAviso } from '../components/index.jsx'

// Campo de foto com pré-visualização na hora. capture="environment" abre a câmera traseira no celular.
// A foto fica só no aparelho (URL local): não há envio por enquanto.
export function CampoDeFoto({ id, rotulo, valor, aoMudar, ajuda }) {
  const escolher = (evento) => {
    const arquivo = evento.target.files[0]
    aoMudar(arquivo ? URL.createObjectURL(arquivo) : '')
  }
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} type="file" accept="image/*" capture="environment" onChange={escolher} />
      {ajuda && <small>{ajuda}</small>}
      {valor && <img className="qd-previa" src={valor} alt="Pré-visualização da foto" />}
    </div>
  )
}

const OBRIGATORIOS = ['descricao', 'local', 'empreiteiro_id', 'responsavel_id', 'prazo']

// Nova pendência: foto, o que é, onde, quem corrige, quem acompanha e até quando.
export function FormularioDaPendencia({ base, aoFechar }) {
  const avisar = useAviso()
  const [v, setV] = useState({
    descricao: '', local: '', pavimento: '', empreiteiro_id: '', responsavel_id: '', prazo: hoje(), data_vistoria: hoje(), foto: '',
  })
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState(null)
  const [salvando, setSalvando] = useState(false)

  const mudar = (campo, valor) => {
    setV((atual) => ({ ...atual, [campo]: valor }))
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: undefined }))
  }
  // Obrigatório avisa assim que a pessoa sai do campo vazio.
  const aoSair = (campo) => {
    if (OBRIGATORIOS.includes(campo) && !String(v[campo] || '').trim()) setErros((e) => ({ ...e, [campo]: 'Preencha este campo.' }))
  }
  const campoDe = (campo, rotulo, entrada, opcional = false) => (
    <div className={`campo ${erros[campo] ? 'com-erro' : ''}`}>
      <label htmlFor={`pd-${campo}`}>{rotulo}{opcional ? ' (opcional)' : ''}</label>
      {entrada}
      {erros[campo] && <small className="erro">{erros[campo]}</small>}
    </div>
  )

  const enviar = async (evento) => {
    evento.preventDefault()
    if (salvando) return
    const faltando = Object.fromEntries(OBRIGATORIOS.filter((c) => !String(v[c] || '').trim()).map((c) => [c, 'Preencha este campo.']))
    setErros(faltando)
    if (Object.keys(faltando).length) return
    setSalvando(true)
    setErroGeral(null)
    const { erro } = await salvarPendencia(v)
    setSalvando(false)
    if (erro) { setErroGeral(erro); return }
    avisar('Pendência registrada.')
    aoFechar()
  }

  return (
    <div className="fundo-folha" onClick={(e) => { if (e.target === e.currentTarget && !salvando) aoFechar() }}>
      <form className="folha" onSubmit={enviar} noValidate>
        <h2>Nova pendência</h2>
        <CampoDeFoto id="pd-foto" rotulo="Foto do problema (opcional)" valor={v.foto} aoMudar={(url) => mudar('foto', url)} />
        {campoDe('descricao', 'O que está errado',
          <textarea id="pd-descricao" rows={3} value={v.descricao} onChange={(e) => mudar('descricao', e.target.value)} onBlur={() => aoSair('descricao')} />)}
        {campoDe('local', 'Local',
          <input id="pd-local" type="text" value={v.local} onChange={(e) => mudar('local', e.target.value)} onBlur={() => aoSair('local')} />)}
        {campoDe('pavimento', 'Pavimento',
          <input id="pd-pavimento" type="text" value={v.pavimento} onChange={(e) => mudar('pavimento', e.target.value)} />, true)}
        {campoDe('empreiteiro_id', 'Empresa que corrige',
          <select id="pd-empreiteiro_id" value={v.empreiteiro_id} onChange={(e) => mudar('empreiteiro_id', e.target.value)} onBlur={() => aoSair('empreiteiro_id')}>
            <option value="">Escolha…</option>
            {base.empreiteiros.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>)}
        {campoDe('responsavel_id', 'Quem acompanha',
          <select id="pd-responsavel_id" value={v.responsavel_id} onChange={(e) => mudar('responsavel_id', e.target.value)} onBlur={() => aoSair('responsavel_id')}>
            <option value="">Escolha…</option>
            {base.pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>)}
        {campoDe('prazo', 'Prazo para corrigir',
          <input id="pd-prazo" type="date" value={v.prazo} onChange={(e) => mudar('prazo', e.target.value)} onBlur={() => aoSair('prazo')} />)}
        {campoDe('data_vistoria', 'Data da vistoria',
          <input id="pd-data_vistoria" type="date" value={v.data_vistoria} onChange={(e) => mudar('data_vistoria', e.target.value)} />)}
        {erroGeral && <div className="estado erro" role="alert">{erroGeral}</div>}
        <div className="acoes">
          <button type="button" className="btn sec" onClick={aoFechar} disabled={salvando}>Cancelar</button>
          <button type="submit" className="btn pri" disabled={salvando}>{salvando ? 'Salvando…' : 'Registrar pendência'}</button>
        </div>
      </form>
    </div>
  )
}

// A pendência inteira: fotos, dados, observações e os botões do fluxo.
export function DetalheDaPendencia({ pendencia: p, podeEditar, recarregar, aoFechar }) {
  const { nome } = useObra()
  const avisar = useAviso()
  const [nota, setNota] = useState('')
  const [resolvendo, setResolvendo] = useState(false)
  const [evidencia, setEvidencia] = useState('')
  const [erroDaEvidencia, setErroDaEvidencia] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const vencida = estaVencida(p, hoje())

  // Roda a gravação, avisa o resultado e recarrega. Devolve se deu certo.
  const agir = async (gravar, textoDeSucesso) => {
    if (ocupado) return false
    setOcupado(true)
    const { erro } = await gravar()
    setOcupado(false)
    if (erro) { avisar(erro); return false }
    avisar(textoDeSucesso)
    recarregar()
    return true
  }

  const confirmarResolucao = async () => {
    if (!evidencia) { setErroDaEvidencia('Tire ou escolha a foto da correção para resolver.'); return }
    const ok = await agir(() => mudarStatusDaPendencia(p.id, 'resolver', { fotoEvidencia: evidencia }), 'Pendência resolvida.')
    if (ok) { setResolvendo(false); setEvidencia('') }
  }

  const adicionarNota = async () => {
    const ok = await agir(() => adicionarObservacaoNaPendencia(p.id, nota), 'Observação adicionada.')
    if (ok) setNota('')
  }

  return (
    <div className="fundo-folha" onClick={(e) => { if (e.target === e.currentTarget) aoFechar() }}>
      <div className="folha" role="dialog" aria-label={`Pendência ${p.numero_registro}`}>
        <div className="qd-card-topo">
          <h2>Pendência #{p.numero_registro}</h2>
          <span className="qd-card-tags">
            {vencida && <span className="qd-selo">VENCIDO</span>}
            <Tag tom={tomDaPendencia(p.status)}>{p.status}</Tag>
          </span>
        </div>

        {p.foto && <img className="qd-previa grande" src={p.foto} alt="Foto do problema" />}
        <p>{p.descricao}</p>

        <div className="qd-dados">
          <div><span className="rot">Local</span><b>{p.local}{p.pavimento ? ` · ${p.pavimento}` : ''}</b></div>
          <div><span className="rot">Empresa</span><b>{nome('empreiteiro', p.empreiteiro_id)}</b></div>
          <div><span className="rot">Responsável</span><b>{nome('pessoa', p.responsavel_id)}</b></div>
          <div><span className="rot">Prazo</span><b>{dataBR(p.prazo, true)}</b></div>
          <div><span className="rot">Vistoria</span><b>{dataBR(p.data_vistoria, true)} · {nome('pessoa', p.vistoriado_por_id)}</b></div>
          {p.data_resolucao && <div><span className="rot">Resolvida em</span><b>{dataBR(p.data_resolucao, true)}</b></div>}
        </div>

        {p.foto_evidencia && (
          <>
            <span className="rot">Foto da correção</span>
            <img className="qd-previa grande" src={p.foto_evidencia} alt="Foto da correção" />
          </>
        )}

        <span className="rot">Observações</span>
        <pre className="qd-observacoes">{p.observacoes || 'Nenhuma observação ainda.'}</pre>

        {podeEditar && (
          <>
            <div className="campo">
              <label htmlFor="pd-nota">Nova observação</label>
              <textarea id="pd-nota" rows={2} value={nota} onChange={(e) => setNota(e.target.value)} />
            </div>
            <div className="acoes">
              <button className="btn sec" onClick={adicionarNota} disabled={ocupado}>Adicionar observação</button>
              {p.status === 'Pendente' && (
                <button className="btn pri" onClick={() => agir(() => mudarStatusDaPendencia(p.id, 'iniciar'), 'Pendência em andamento.')} disabled={ocupado}>
                  Colocar em andamento
                </button>
              )}
              {p.status === 'Em andamento' && !resolvendo && (
                <button className="btn ok" onClick={() => setResolvendo(true)} disabled={ocupado}>Resolver</button>
              )}
            </div>
          </>
        )}

        {resolvendo && (
          <div className="qd-resolver">
            <CampoDeFoto id="pd-evidencia" rotulo="Foto da correção (obrigatória)" valor={evidencia}
              aoMudar={(url) => { setEvidencia(url); setErroDaEvidencia(null) }} ajuda="Mostre como ficou depois de corrigido." />
            {erroDaEvidencia && <div className="estado erro" role="alert">{erroDaEvidencia}</div>}
            <div className="acoes">
              <button className="btn sec" onClick={() => { setResolvendo(false); setEvidencia(''); setErroDaEvidencia(null) }} disabled={ocupado}>Cancelar</button>
              <button className="btn ok" onClick={confirmarResolucao} disabled={ocupado}>Confirmar resolução</button>
            </div>
          </div>
        )}

        <div className="acoes">
          <button className="btn sec" onClick={aoFechar}>Fechar</button>
        </div>
      </div>
    </div>
  )
}
