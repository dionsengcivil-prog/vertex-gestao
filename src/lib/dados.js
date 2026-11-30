// CAMADA DE DADOS: a única porta de entrada dos dados. Nenhuma tela lê o
// mockData nem o Supabase direto.
//
// MULTI-OBRA: a obra em uso é guardada aqui (definirObraAtual) e TODA função
// lê com `daObra`/`achar` e grava com `inserir`, que carimbam o obra_id por
// dentro. As telas nunca passam obra_id, e por isso nenhuma consegue esquecer
// o filtro nem gravar na obra errada.
//
// Obras e Suprimentos já moram no banco (Supabase), quando há .env.local. O
// resto trabalha numa cópia dos dados de exemplo, em memória: o que se grava
// vale até recarregar a página. Cada módulo troca só o miolo das funções; os
// nomes e o formato { data, erro } não mudam. Só este arquivo chama supabase.from.
import * as mock from './mockData.js'
import { supabase } from './supabase.js'
import { doBanco, linhaDoBanco, linhaParaBanco, paraBanco } from './idsDoBanco.js'
import { soColunas } from './esquema.js'
import { pode } from './perfis.js'
import {
  STATUS_ATIVO, itemQuePassaDeCem, ocupadoNoContratoGlobal, etapaAnterior, podeConcluirContrato, proximaEtapa, quantidadeQueCabe, resumoDoContrato,
  textoDoFaltante, unidadeDoServico, valorDaMedicao, valorTotalDoContrato, validarContratoGlobal, validarItensDoEscopo,
  validarValorDoBoletim,
} from './medicao.js'
import { previstoDeInsumos, resumoDeNotas, resumoFinanceiro, validarLinhaDoOrcamento } from './financeiro.js'
import { entradasDaNota, validarMovimento } from './estoque.js'
import { CAMPOS_SEMPRE_EDITAVEIS, etapaDoSuprimento, validarChegada, validarPedido, validarSuprimento } from './suprimentos.js'
import {
  RESPOSTAS_FVS, acrescentarObservacao, carimbo, podeFinalizarVistoria, proximoCodigo, proximoNumeroDePendencia, todosOsItens,
  statusVizinho, transicaoDaNc, transicaoDaPendencia, validarModeloFvs, validarNc, validarObservacao, validarPendencia,
} from './qualidade.js'
import { STATUS_KANBAN, proximaOrdem, validarAtividadeDoPlano as validarAtividadeDaEap, validarCalendarioDoPlano, validarCausaDoPlano, validarProgressoDoPlano, validarRestricaoDoPlano, validarSubtarefaDoPlano } from './planejamento.js'
import {
  avancoEditavel, diarioEditavel, medicaoEditavel, podeEntrarNaMedicao, transicaoDaMedicao,
  transicaoDoAvanco, transicaoDoDiario, validarAtividade, validarAvanco, validarCiclo, validarObra,
  conferirRecebimento, notaEditavel, totalDaNota, transicaoDaNota,
} from './fluxos.js'

const copiar = (lista) => lista.map((linha) => ({ ...linha }))
// Cópia profunda, para linhas com listas e objetos dentro (grupos de ficha, respostas, linha do tempo).
// Cópia profunda: a tela nunca recebe o objeto guardado, para não alterá-lo sem passar por aqui.
const clonar = (valor) => JSON.parse(JSON.stringify(valor))
// A subtarefa é uma lista dentro da atividade: copiada também, para a tela não mexer no original.
const copiarAtividade = (a) => ({ ...a, subtarefas: a.subtarefas.map((s) => ({ ...s })) })

// As "tabelas", com os nomes do PRD-BACKEND.
const t = {
  profiles: copiar(mock.mockProfiles),
  grupos_contrato: copiar(mock.mockGrupos),
  obras: copiar(mock.mockObras),
  membros: copiar(mock.mockMembros),
  fases: copiar(mock.mockFases),
  torres: copiar(mock.mockTorres),
  pavimentos: copiar(mock.mockPavimentos),
  servicos: copiar(mock.mockServicos),
  empreiteiros: copiar(mock.mockEmpreiteiros),
  contratos: copiar(mock.mockContratos),
  contrato_itens: copiar(mock.mockContratoItens),
  medicoes: copiar(mock.mockMedicoes),
  avancos: copiar(mock.mockAvancos),
  diarios: copiar(mock.mockDiarios),
  diario_efetivos: copiar(mock.mockDiarioEfetivos),
  diario_servicos: copiar(mock.mockDiarioServicos),
  fotos: copiar(mock.mockFotos),
  atividades_semana: copiar(mock.mockAtividadesSemana),
  restricoes: copiar(mock.mockRestricoes),
  fornecedores: copiar(mock.mockFornecedores),
  insumos: copiar(mock.mockInsumos),
  notas: copiar(mock.mockNotas),
  nota_itens: copiar(mock.mockNotaItens),
  movimentos_estoque: copiar(mock.mockMovimentosEstoque),
  orcamentos: copiar(mock.mockOrcamentos),
  suprimentos: copiar(mock.mockSuprimentos),
  planejamento_atividades: mock.mockPlanejamentoAtividades.map(copiarAtividade),
  planejamento_restricoes: copiar(mock.mockPlanejamentoRestricoes),
  planejamento_calendario: copiar(mock.mockPlanejamentoCalendario),
  qualidade_pendencias: copiar(mock.mockPendencias),
  qualidade_fvs_modelos: clonar(mock.mockFvsModelos),
  qualidade_fvs_vistorias: clonar(mock.mockFvsVistorias),
  qualidade_fvs_ncs: clonar(mock.mockFvsNcs),
  qualidade_gemba: clonar(mock.mockGembaObservacoes),
}

let obraAtual = null
let usuario = null
let contador = 0

export function definirObraAtual(obraId) {
  obraAtual = obraId
}

export function definirUsuarioAtual(profile) {
  usuario = profile
}

// A data de "hoje" usada nos cálculos. Com dados de exemplo é fixa.
export function hoje() {
  return mock.HOJE_MOCK
}

const resposta = (data) => Promise.resolve({ data, erro: null })
const falha = (erro) => Promise.resolve({ data: null, erro })
const daObra = (lista) => lista.filter((linha) => linha.obra_id === obraAtual)
const achar = (lista, id) => lista.find((linha) => linha.id === id && linha.obra_id === obraAtual)
const novoId = (prefixo) => `${prefixo}-novo${++contador}`
const vazio = (v) => (v === '' || v === undefined ? null : v)

// Toda linha nova nasce com o obra_id da obra em uso.
function inserir(lista, prefixo, dados) {
  const linha = { id: novoId(prefixo), obra_id: obraAtual, ...dados }
  lista.push(linha)
  return linha
}

function remover(lista, id) {
  const posicao = lista.findIndex((linha) => linha.id === id && linha.obra_id === obraAtual)
  if (posicao >= 0) lista.splice(posicao, 1)
}

// Devolve o texto do erro se o perfil em uso não puder; nulo se puder.
function negado(permissao) {
  return usuario && permissao(usuario.role) ? null : 'Seu perfil não pode fazer isso.'
}

// ---------- Banco (Supabase) ----------
// Obras e Suprimentos moram no banco quando existe .env.local com as chaves;
// sem ele (e nos testes, que rodam no Node), tudo segue nos dados de exemplo.
// Os outros módulos continuam nos dados de exemplo até a vez deles.
const noBanco = Boolean(supabase) && !mock.USAR_MOCK_SUPRIMENTOS

const ERRO_AO_SALVAR = 'Não foi possível salvar. Confira a conexão e tente de novo.'
const ERRO_AO_CARREGAR = 'Não foi possível carregar. Confira a conexão e tente de novo.'

// Chama o banco sem deixar uma queda de rede virar tela em branco.
async function chamar(consulta) {
  try {
    return await consulta()
  } catch {
    return { data: null, error: { code: 'rede' } }
  }
}

// Traduz o erro do banco para uma frase que a tela mostra.
function erroDoBanco(error, padrao = ERRO_AO_SALVAR) {
  if (error.code === '23514' || error.code === '23502') return 'O banco recusou: algum campo está fora do permitido. Confira e tente de novo.'
  if (error.code === '23505') return 'O banco recusou: já existe um registro com este código.'
  if (error.code === '42501') return 'O banco recusou por falta de permissão.'
  return padrao
}

// ---------- Acesso às tabelas dos módulos que moram no banco ----------
// Qualidade, Programação e Diário usam as mesmas quatro operações. Com banco (.env.local), a tabela
// é lida e gravada no Supabase; sem ele (e nos testes, que rodam no Node), nos dados de exemplo, em
// memória. A tela e as funções de cada módulo não sabem a diferença. Toda operação filtra por obra_id.
// Cada função devolve { data, erro }.

const MOCK_DA_TABELA = {
  qualidade_pendencias: mock.USAR_MOCK_QUALIDADE, qualidade_fvs_modelos: mock.USAR_MOCK_QUALIDADE, qualidade_fvs_vistorias: mock.USAR_MOCK_QUALIDADE,
  qualidade_fvs_ncs: mock.USAR_MOCK_QUALIDADE, qualidade_gemba: mock.USAR_MOCK_QUALIDADE,
  atividades_semana: mock.USAR_MOCK_PROGRAMACAO, restricoes: mock.USAR_MOCK_PROGRAMACAO,
  diarios: mock.USAR_MOCK_DIARIO, diario_efetivos: mock.USAR_MOCK_DIARIO, diario_servicos: mock.USAR_MOCK_DIARIO, fotos: mock.USAR_MOCK_DIARIO,
}
const noBancoDa = (tabela) => Boolean(supabase) && !MOCK_DA_TABELA[tabela]

// O começo do código de uma linha criada em memória (o banco gera o uuid dele).
const PREFIXO_DO_ID = {
  qualidade_pendencias: 'pd', qualidade_fvs_modelos: 'fm', qualidade_fvs_vistorias: 'fv', qualidade_fvs_ncs: 'nc', qualidade_gemba: 'gb',
  atividades_semana: 'at', restricoes: 'r', diarios: 'd', diario_efetivos: 'ef', diario_servicos: 'ds', fotos: 'f',
}

// O banco entrega, no máximo, 1.000 linhas por pedido: a leitura vai por páginas, para uma obra grande não perder linha em silêncio.
const LINHAS_POR_PAGINA = 1000

const ehColunaDeCodigo = (coluna) => coluna === 'id' || coluna.endsWith('_id')
const valorParaBanco = (coluna, valor) => (ehColunaDeCodigo(coluna) ? paraBanco(valor) : valor)
const combinaComFiltros = (linha, filtros) => Object.entries(filtros).every(([coluna, valor]) => linha[coluna] === valor)

// Do banco para o app: só as colunas que o app conhece, com os códigos no formato do app.
const linhaDaTabela = (tabela, linha) => soColunas(tabela, linhaDoBanco(linha))

// As linhas da obra em uso. `filtros` é { coluna: valor }, só de igualdade. Da mais antiga para a mais nova.
async function lerLinhas(tabela, filtros = {}) {
  if (!noBancoDa(tabela)) return resposta(clonar(daObra(t[tabela]).filter((l) => combinaComFiltros(l, filtros))))
  const linhas = []
  for (let de = 0; ; de += LINHAS_POR_PAGINA) {
    let consulta = supabase.from(tabela).select('*').eq('obra_id', paraBanco(obraAtual))
    for (const [coluna, valor] of Object.entries(filtros)) consulta = consulta.eq(coluna, valorParaBanco(coluna, valor))
    consulta = consulta.order('created_at').order('id').range(de, de + LINHAS_POR_PAGINA - 1)
    const { data, error } = await chamar(() => consulta)
    if (error) return falha(erroDoBanco(error, ERRO_AO_CARREGAR))
    linhas.push(...data)
    if (data.length < LINHAS_POR_PAGINA) break
  }
  return resposta(linhas.map((l) => linhaDaTabela(tabela, l)))
}

async function lerUmaLinha(tabela, id, naoAchou) {
  if (!noBancoDa(tabela)) {
    const linha = achar(t[tabela], id)
    return linha ? resposta(clonar(linha)) : falha(naoAchou)
  }
  const { data, error } = await chamar(() => supabase.from(tabela).select('*')
    .eq('obra_id', paraBanco(obraAtual)).eq('id', paraBanco(id)).maybeSingle())
  if (error) return falha(erroDoBanco(error, ERRO_AO_CARREGAR))
  return data ? resposta(linhaDaTabela(tabela, data)) : falha(naoAchou)
}

// Toda linha nova nasce com o obra_id da obra em uso; no banco, o id é gerado por ele.
async function criarLinha(tabela, dados) {
  if (!noBancoDa(tabela)) return resposta(clonar(inserir(t[tabela], PREFIXO_DO_ID[tabela], dados)))
  const { data, error } = await chamar(() => supabase.from(tabela)
    .insert(linhaParaBanco(soColunas(tabela, { ...dados, obra_id: obraAtual }))).select().single())
  if (error) return falha(erroDoBanco(error))
  return resposta(linhaDaTabela(tabela, data))
}

async function mudarLinha(tabela, id, mudancas, naoAchou) {
  if (!noBancoDa(tabela)) {
    const linha = achar(t[tabela], id)
    if (!linha) return falha(naoAchou)
    Object.assign(linha, mudancas)
    return resposta(clonar(linha))
  }
  const { data, error } = await chamar(() => supabase.from(tabela).update(linhaParaBanco(soColunas(tabela, mudancas)))
    .eq('obra_id', paraBanco(obraAtual)).eq('id', paraBanco(id)).select().maybeSingle())
  if (error) return falha(erroDoBanco(error))
  return data ? resposta(linhaDaTabela(tabela, data)) : falha(naoAchou)
}

// `filtros` confere que a linha é mesmo a que a tela acha que é (por exemplo, do diário aberto).
async function apagarLinha(tabela, id, filtros = {}) {
  const naoAchou = 'Registro não encontrado nesta obra.'
  if (!noBancoDa(tabela)) {
    const linha = achar(t[tabela], id)
    if (!linha || !combinaComFiltros(linha, filtros)) return falha(naoAchou)
    remover(t[tabela], id)
    return resposta(true)
  }
  let consulta = supabase.from(tabela).delete().eq('obra_id', paraBanco(obraAtual)).eq('id', paraBanco(id))
  for (const [coluna, valor] of Object.entries(filtros)) consulta = consulta.eq(coluna, valorParaBanco(coluna, valor))
  const { data, error } = await chamar(() => consulta.select('id'))
  if (error) return falha(erroDoBanco(error))
  return data.length ? resposta(true) : falha(naoAchou)
}

// ---------- Entrada e obras ----------

export function listarUsuariosDeExemplo() {
  return resposta(copiar(t.profiles))
}

export function buscarPerfil(profileId) {
  const perfil = t.profiles.find((p) => p.id === profileId)
  return perfil ? resposta({ ...perfil }) : falha('Usuário não encontrado.')
}

// Só as obras em que a pessoa está em `membros`. A lista de obras vem do banco;
// `membros` ainda mora nos dados de exemplo até o passo do login.
export async function listarObrasDoUsuario(profileId) {
  if (noBanco) {
    const { data, error } = await chamar(() => supabase.from('obras').select('*').order('codigo'))
    if (error) return falha(erroDoBanco(error, ERRO_AO_CARREGAR))
    // O que veio do banco passa a valer também para as outras telas (Estrutura, códigos repetidos).
    for (const obra of data.map(linhaDoBanco)) {
      const daMemoria = t.obras.find((o) => o.id === obra.id)
      if (daMemoria) Object.assign(daMemoria, soColunas('obras', obra))
      else t.obras.push(soColunas('obras', obra))
    }
  }
  const ids = t.membros.filter((m) => m.profile_id === profileId).map((m) => m.obra_id)
  return resposta(copiar(t.obras.filter((o) => ids.includes(o.id))))
}

// O cadastro básico da obra em uso, que quase toda tela precisa.
export function carregarBase() {
  return resposta({
    fases: copiar(daObra(t.fases)).sort((a, b) => a.ordem - b.ordem),
    torres: copiar(daObra(t.torres)).sort((a, b) => a.ordem - b.ordem),
    pavimentos: copiar(daObra(t.pavimentos)),
    servicos: copiar(daObra(t.servicos)),
    empreiteiros: copiar(daObra(t.empreiteiros)),
    pessoas: copiar(t.profiles.filter((p) => t.membros.some((m) => m.obra_id === obraAtual && m.profile_id === p.id))),
  })
}

// ---------- Painel ----------

export async function carregarPainel() {
  const [restricoes, diarios, efetivos] = await Promise.all([lerLinhas(T_RESTRICOES, { status: 'Aberta' }), lerLinhas(T_DIARIOS), lerLinhas(T_EFETIVOS)])
  const erro = restricoes.erro || diarios.erro || efetivos.erro
  if (erro) return falha(erro)
  return resposta({
    avancos: copiar(daObra(t.avancos)),
    contratos: copiar(daObra(t.contratos)),
    itens: copiar(daObra(t.contrato_itens)),
    restricoes: restricoes.data,
    diarios: diarios.data,
    efetivos: efetivos.data,
    // Bloco 4 só para quem vê a saúde financeira.
    financeiro: usuario && pode.verFinanceiro(usuario.role) ? resumoDaObra() : null,
  })
}

// ---------- Avanço e ciclo ----------

export function listarAvancosDaTorre(torreId) {
  return resposta(copiar(daObra(t.avancos).filter((a) => a.torre_id === torreId)))
}

export async function carregarPavimento(pavimentoId) {
  const fotos = await lerLinhas(T_FOTOS, { pavimento_id: pavimentoId })
  if (fotos.erro) return falha(fotos.erro)
  return resposta({
    avancos: copiar(daObra(t.avancos).filter((a) => a.pavimento_id === pavimentoId)),
    fotos: fotos.data,
  })
}

export function salvarAvanco({ pavimento_id, servico_id, empreiteiro_id, quantidade, data, observacao }) {
  const sem = negado(pode.lancarAvanco)
  if (sem) return falha(sem)
  const pavimento = achar(t.pavimentos, pavimento_id)
  if (!pavimento) return falha('Pavimento não encontrado nesta obra.')
  const avanco = {
    torre_id: pavimento.torre_id, pavimento_id, servico_id, empreiteiro_id, quantidade: Number(quantidade), data,
    observacao: vazio(observacao), status: 'Lançado', lancado_por_id: usuario.id, conferido_por_id: null, medicao_id: null,
  }
  const invalido = validarAvanco(avanco, daObra(t.contratos), daObra(t.contrato_itens))
  if (invalido) return falha(invalido)
  return resposta(inserir(t.avancos, 'a', avanco))
}

export function mudarStatusDoAvanco(avancoId, acao) {
  const sem = negado(pode.conferirAvanco)
  if (sem) return falha(sem)
  const avanco = achar(t.avancos, avancoId)
  if (!avanco) return falha('Avanço não encontrado nesta obra.')
  const { status, erro } = transicaoDoAvanco(avanco, acao)
  if (erro) return falha(erro)
  avanco.status = status
  avanco.conferido_por_id = status === 'Conferido' ? usuario.id : null
  return resposta({ ...avanco })
}

export function excluirAvanco(avancoId) {
  const sem = negado(pode.lancarAvanco)
  if (sem) return falha(sem)
  const avanco = achar(t.avancos, avancoId)
  if (!avanco) return falha('Avanço não encontrado nesta obra.')
  if (!avancoEditavel(avanco)) return falha('Só avanço Lançado pode ser excluído.')
  remover(t.avancos, avancoId)
  return resposta(true)
}

export function atualizarCiclo(pavimentoId, mudancas) {
  const sem = negado(pode.lancarAvanco)
  if (sem) return falha(sem)
  const pavimento = achar(t.pavimentos, pavimentoId)
  if (!pavimento) return falha('Pavimento não encontrado nesta obra.')
  const campos = ['etapa_ciclo', 'data_real_pilares', 'data_real_laje', 'data_real_concretagem']
  // Datas previstas são do planejamento: assistente não mexe.
  if (pode.editarDatasPrevistas(usuario.role)) campos.push('data_prevista_pilares', 'data_prevista_laje', 'data_prevista_concretagem')
  const novo = { ...pavimento }
  for (const campo of campos) if (campo in mudancas) novo[campo] = vazio(mudancas[campo])
  const invalido = validarCiclo(novo)
  if (invalido) return falha(invalido)
  Object.assign(pavimento, novo)
  return resposta({ ...pavimento })
}

// ---------- Programação ----------
// A programação semanal (a base do PPC) e as restrições (o que está parado e por quê).

const T_ATIVIDADES_DA_SEMANA = 'atividades_semana'
const T_RESTRICOES = 'restricoes'
const ATIVIDADE_NAO_ACHADA = 'Atividade não encontrada nesta obra.'
const RESTRICAO_NAO_ACHADA = 'Restrição não encontrada nesta obra.'

export async function carregarProgramacao() {
  const [atividades, restricoes] = await Promise.all([lerLinhas(T_ATIVIDADES_DA_SEMANA), lerLinhas(T_RESTRICOES)])
  const erro = atividades.erro || restricoes.erro
  if (erro) return falha(erro)
  return resposta({ atividades: atividades.data, restricoes: restricoes.data })
}

export async function salvarAtividade({ semana_inicio, torre_id, pavimento_id, servico_id, empreiteiro_id }) {
  const sem = negado(pode.programarSemana)
  if (sem) return falha(sem)
  return criarLinha(T_ATIVIDADES_DA_SEMANA, {
    semana_inicio, torre_id, pavimento_id: vazio(pavimento_id), servico_id, empreiteiro_id: vazio(empreiteiro_id), status: 'Programada', causa: null,
  })
}

export async function mudarStatusDaAtividade(atividadeId, status, causa) {
  const sem = negado(pode.criarRestricao)
  if (sem) return falha(sem)
  const lida = await lerUmaLinha(T_ATIVIDADES_DA_SEMANA, atividadeId, ATIVIDADE_NAO_ACHADA)
  if (lida.erro) return falha(lida.erro)
  const nova = { status, causa: status === 'Não concluída' ? vazio(causa) : null }
  const invalido = validarAtividade({ ...lida.data, ...nova })
  if (invalido) return falha(invalido)
  return mudarLinha(T_ATIVIDADES_DA_SEMANA, atividadeId, nova, ATIVIDADE_NAO_ACHADA)
}

export async function salvarRestricao({ tipo, torre_id, pavimento_id, servico_id, descricao, responsavel_id, data_prometida }) {
  const sem = negado(pode.criarRestricao)
  if (sem) return falha(sem)
  return criarLinha(T_RESTRICOES, {
    torre_id, pavimento_id: vazio(pavimento_id), servico_id: vazio(servico_id), tipo, descricao, data_abertura: hoje(),
    responsavel_id, data_prometida: vazio(data_prometida), data_remocao: null, status: 'Aberta', criado_por_id: usuario.id,
  })
}

export async function removerRestricao(restricaoId) {
  const sem = negado(pode.removerRestricao)
  if (sem) return falha(sem)
  return mudarLinha(T_RESTRICOES, restricaoId, { status: 'Removida', data_remocao: hoje() }, RESTRICAO_NAO_ACHADA)
}

// ---------- Planejamento (Last Planner) ----------
// Uma lista só de atividades: EAP, cronograma, Kanban e PPC leem a mesma. Com
// banco (.env.local), as três tabelas moram no Supabase; sem ele, nos dados de
// exemplo, em memória. Só o acesso às tabelas (abaixo) conhece a diferença: as
// funções públicas são iguais nos dois casos.

const CALENDARIO_PADRAO = { sabado: false, feriados: [] }
const noBancoDoPlanejamento = Boolean(supabase) && !mock.USAR_MOCK_PLANEJAMENTO
const TABELA_ATIVIDADES = 'planejamento_atividades'
const TABELA_RESTRICOES = 'planejamento_restricoes'
const TABELA_CALENDARIO = 'planejamento_calendario'
const PREFIXO_DA_TABELA = { planejamento_atividades: 'pa', planejamento_restricoes: 'rs', planejamento_calendario: 'cal' }

// Do jeito que o app usa: progresso é número e subtarefas é sempre uma lista.
const paraApp = (tabela, linha) => (tabela === TABELA_ATIVIDADES
  ? { ...linha, progresso: Number(linha.progresso), subtarefas: linha.subtarefas || [] }
  : linha)
const copiarLinha = (tabela, linha) => (tabela === TABELA_ATIVIDADES ? copiarAtividade(linha) : { ...linha })

// Acesso às tabelas da obra em uso. Cada função devolve { data, erro }.
async function lerLinhasDoPlano(tabela) {
  if (!noBancoDoPlanejamento) return resposta(daObra(t[tabela]).map((l) => paraApp(tabela, copiarLinha(tabela, l))))
  let consulta = supabase.from(tabela).select('*').eq('obra_id', paraBanco(obraAtual))
  if (tabela === TABELA_ATIVIDADES) consulta = consulta.order('ordem')
  const { data, error } = await chamar(() => consulta)
  if (error) return falha(erroDoBanco(error, ERRO_AO_CARREGAR))
  return resposta(data.map((l) => paraApp(tabela, linhaDoBanco(l))))
}

async function lerLinhaDoPlano(tabela, id) {
  if (!noBancoDoPlanejamento) {
    const linha = achar(t[tabela], id)
    return linha ? resposta(paraApp(tabela, copiarLinha(tabela, linha))) : falha('Registro não encontrado nesta obra.')
  }
  const { data, error } = await chamar(() => supabase.from(tabela).select('*')
    .eq('obra_id', paraBanco(obraAtual)).eq('id', paraBanco(id)).maybeSingle())
  if (error) return falha(erroDoBanco(error, ERRO_AO_CARREGAR))
  if (!data) return falha('Registro não encontrado nesta obra.')
  return resposta(paraApp(tabela, linhaDoBanco(data)))
}

// Cria as linhas em lote, na ordem dada (o pai antes do filho). Se um lote falhar,
// as atividades que já entraram são apagadas: não fica metade da importação.
async function criarLinhasDoPlano(tabela, linhas) {
  if (!noBancoDoPlanejamento) {
    return resposta(linhas.map((l) => {
      const nova = { id: novoId(PREFIXO_DA_TABELA[tabela]), obra_id: obraAtual, ...l }
      t[tabela].push(nova)
      return paraApp(tabela, copiarLinha(tabela, nova))
    }))
  }
  const criadas = []
  for (let i = 0; i < linhas.length; i += 500) {
    const lote = linhas.slice(i, i + 500).map((l) => linhaParaBanco(soColunas(tabela, { ...l, obra_id: obraAtual })))
    const { data, error } = await chamar(() => supabase.from(tabela).insert(lote).select())
    if (error) {
      if (tabela === TABELA_ATIVIDADES) await apagarAtividadesDoPlano(criadas.map((c) => c.id))
      return falha(erroDoBanco(error))
    }
    criadas.push(...data.map((l) => paraApp(tabela, linhaDoBanco(l))))
  }
  return resposta(criadas)
}

async function atualizarLinhaDoPlano(tabela, id, mudancas) {
  if (!noBancoDoPlanejamento) {
    const linha = achar(t[tabela], id)
    if (!linha) return falha('Registro não encontrado nesta obra.')
    Object.assign(linha, mudancas)
    return resposta(paraApp(tabela, copiarLinha(tabela, linha)))
  }
  const { data, error } = await chamar(() => supabase.from(tabela)
    .update(linhaParaBanco(soColunas(tabela, mudancas)))
    .eq('obra_id', paraBanco(obraAtual)).eq('id', paraBanco(id)).select().maybeSingle())
  if (error) return falha(erroDoBanco(error))
  if (!data) return falha('Registro não encontrado nesta obra.')
  return resposta(paraApp(tabela, linhaDoBanco(data)))
}

// Apaga atividades pelo id. No banco, as restrições ligadas caem junto (on delete cascade).
async function apagarAtividadesDoPlano(ids) {
  if (!ids.length) return resposta(true)
  if (!noBancoDoPlanejamento) {
    const apagar = new Set(ids)
    t[TABELA_RESTRICOES] = t[TABELA_RESTRICOES].filter((r) => !(r.obra_id === obraAtual && apagar.has(r.atividade_id)))
    t[TABELA_ATIVIDADES] = t[TABELA_ATIVIDADES].filter((a) => !(a.obra_id === obraAtual && apagar.has(a.id)))
    return resposta(true)
  }
  for (let i = 0; i < ids.length; i += 500) {
    const { error } = await chamar(() => supabase.from(TABELA_ATIVIDADES).delete()
      .eq('obra_id', paraBanco(obraAtual)).in('id', ids.slice(i, i + 500).map(paraBanco)))
    if (error) return falha(erroDoBanco(error))
  }
  return resposta(true)
}

export async function carregarPlanejamento() {
  const sem = negado(pode.verPlanejamento)
  if (sem) return falha(sem)
  const [atividades, restricoes, calendarios] = await Promise.all([
    lerLinhasDoPlano(TABELA_ATIVIDADES), lerLinhasDoPlano(TABELA_RESTRICOES), lerLinhasDoPlano(TABELA_CALENDARIO),
  ])
  const erro = atividades.erro || restricoes.erro || calendarios.erro
  if (erro) return falha(erro)
  const cal = calendarios.data[0] || CALENDARIO_PADRAO
  return resposta({
    atividades: atividades.data,
    restricoes: restricoes.data,
    calendario: { sabado: Boolean(cal.sabado), feriados: [...cal.feriados].sort() },
  })
}

// ---------- Relatórios (o BI da obra) ----------
// Só leitura. Junta o que cada módulo guarda desta obra, para os painéis do módulo Relatórios.
// Lê as tabelas direto, e não as telas de cada módulo, de propósito: quem vê Relatórios (a
// diretoria, por exemplo) pode não ter a tela de Planejamento ou de Qualidade no menu, mas o
// painel é uma leitura agregada. Os valores em R$ só chegam a quem vê valor (todo perfil daqui vê).
export async function carregarRelatorios() {
  const sem = negado(pode.verRelatorios)
  if (sem) return falha(sem)
  const [atividades, calendarios, suprimentos, pendencias, vistorias, gemba, programacao, diarios, efetivos] = await Promise.all([
    lerLinhasDoPlano(TABELA_ATIVIDADES), lerLinhasDoPlano(TABELA_CALENDARIO), lerSuprimentosDaObra(),
    lerLinhas(T_PENDENCIAS), lerLinhas(T_VISTORIAS), lerLinhas(T_GEMBA),
    lerLinhas(T_ATIVIDADES_DA_SEMANA), lerLinhas(T_DIARIOS), lerLinhas(T_EFETIVOS),
  ])
  const erro = [atividades, calendarios, suprimentos, pendencias, vistorias, gemba, programacao, diarios, efetivos].find((l) => l.erro)?.erro
  if (erro) return falha(erro)
  const cal = calendarios.data[0] || CALENDARIO_PADRAO
  const obra = t.obras.find((o) => o.id === obraAtual)
  return resposta({
    obra: obra ? { nome: obra.nome, codigo: obra.codigo, data_inicio: obra.data_inicio, data_meta_entrega: obra.data_meta_entrega } : null,
    empresas: copiar(daObra(t.empreiteiros)),
    planejamento: { atividades: atividades.data, calendario: { sabado: Boolean(cal.sabado), feriados: [...cal.feriados].sort() } },
    programacao: programacao.data,
    diarios: diarios.data,
    efetivos: efetivos.data,
    contratos: copiar(daObra(t.contratos)),
    itens: copiar(daObra(t.contrato_itens)),
    medicoes: copiar(daObra(t.medicoes)),
    avancos: copiar(daObra(t.avancos)),
    suprimentos: suprimentos.data,
    insumos: copiar(daObra(t.insumos)),
    movimentos: copiar(daObra(t.movimentos_estoque)),
    pendencias: pendencias.data,
    vistorias: vistorias.data,
    gemba: gemba.data,
  })
}

// Cria (sem id) ou edita (com id) uma atividade da EAP.
export async function salvarAtividadePlanejada({ id, titulo, pai_id, inicio, fim }) {
  const sem = negado(pode.planejarLongo)
  if (sem) return falha(sem)
  const lista = await lerLinhasDoPlano(TABELA_ATIVIDADES)
  if (lista.erro) return falha(lista.erro)
  const dados = { titulo: (titulo || '').trim(), pai_id: vazio(pai_id), inicio, fim }
  const erro = validarAtividadeDaEap({ ...dados, id: id || null }, lista.data)
  if (erro) return falha(erro)
  if (id) return atualizarLinhaDoPlano(TABELA_ATIVIDADES, id, dados)
  const nova = { ...dados, ordem: proximaOrdem(lista.data, dados.pai_id), progresso: 0, arquivada: false, kanban: 'A Fazer', causa: null, subtarefas: [] }
  const criada = await criarLinhasDoPlano(TABELA_ATIVIDADES, [nova])
  return criada.erro ? falha(criada.erro) : resposta(criada.data[0])
}

export async function arquivarAtividadePlanejada(id, arquivar) {
  const sem = negado(pode.planejarLongo)
  if (sem) return falha(sem)
  return atualizarLinhaDoPlano(TABELA_ATIVIDADES, id, { arquivada: arquivar })
}

export async function atualizarProgressoPlanejado(id, progresso) {
  const sem = negado(pode.planejarLongo)
  if (sem) return falha(sem)
  const erro = validarProgressoDoPlano(progresso)
  if (erro) return falha(erro)
  return atualizarLinhaDoPlano(TABELA_ATIVIDADES, id, { progresso: Number(progresso) })
}

// Coluna do Kanban. Concluir apaga a causa de não realização: a atividade feita não tem motivo.
export async function mudarKanbanPlanejado(id, status) {
  const sem = negado(pode.operarCurto)
  if (sem) return falha(sem)
  if (!STATUS_KANBAN.includes(status)) return falha('Coluna desconhecida.')
  return atualizarLinhaDoPlano(TABELA_ATIVIDADES, id, status === 'Concluído' ? { kanban: status, causa: null } : { kanban: status })
}

export async function marcarNaoRealizado(id, causa) {
  const sem = negado(pode.operarCurto)
  if (sem) return falha(sem)
  const erro = validarCausaDoPlano(causa)
  if (erro) return falha(erro)
  const atual = await lerLinhaDoPlano(TABELA_ATIVIDADES, id)
  if (atual.erro) return falha(atual.erro)
  if (atual.data.kanban === 'Concluído') return falha('Esta atividade está concluída. Mude a coluna antes de marcar como não realizada.')
  return atualizarLinhaDoPlano(TABELA_ATIVIDADES, id, { causa })
}

export async function desmarcarNaoRealizado(id) {
  const sem = negado(pode.operarCurto)
  if (sem) return falha(sem)
  return atualizarLinhaDoPlano(TABELA_ATIVIDADES, id, { causa: null })
}

export async function salvarSubtarefaPlanejada(id, { titulo }) {
  const sem = negado(pode.operarCurto)
  if (sem) return falha(sem)
  const erro = validarSubtarefaDoPlano({ titulo })
  if (erro) return falha(erro)
  const atual = await lerLinhaDoPlano(TABELA_ATIVIDADES, id)
  if (atual.erro) return falha(atual.erro)
  return atualizarLinhaDoPlano(TABELA_ATIVIDADES, id, {
    subtarefas: [...atual.data.subtarefas, { id: novoId('st'), titulo: titulo.trim(), feita: false }],
  })
}

export async function alternarSubtarefaPlanejada(id, subtarefaId) {
  const sem = negado(pode.operarCurto)
  if (sem) return falha(sem)
  const atual = await lerLinhaDoPlano(TABELA_ATIVIDADES, id)
  if (atual.erro) return falha(atual.erro)
  if (!atual.data.subtarefas.some((s) => s.id === subtarefaId)) return falha('Subtarefa não encontrada.')
  const subtarefas = atual.data.subtarefas.map((s) => (s.id === subtarefaId ? { ...s, feita: !s.feita } : s))
  return atualizarLinhaDoPlano(TABELA_ATIVIDADES, id, { subtarefas })
}

export async function salvarRestricaoPlanejada({ atividade_id, tipo, descricao, semana_inicio, prazo, responsavel_id }) {
  const sem = negado(pode.criarRestricao)
  if (sem) return falha(sem)
  const lista = await lerLinhasDoPlano(TABELA_ATIVIDADES)
  if (lista.erro) return falha(lista.erro)
  const erro = validarRestricaoDoPlano({ atividade_id, tipo, descricao, semana_inicio, prazo, responsavel_id }, lista.data)
  if (erro) return falha(erro)
  const criada = await criarLinhasDoPlano(TABELA_RESTRICOES, [{
    atividade_id, tipo, descricao: descricao.trim(), semana_inicio, prazo, responsavel_id, resolvida: false,
  }])
  return criada.erro ? falha(criada.erro) : resposta(criada.data[0])
}

// Muda a semana em que a restrição aparece (o botão ◀ ▶ do quadro).
export async function mudarSemanaDaRestricao(id, semanaInicio) {
  const sem = negado(pode.criarRestricao)
  if (sem) return falha(sem)
  return atualizarLinhaDoPlano(TABELA_RESTRICOES, id, { semana_inicio: semanaInicio })
}

export async function marcarRestricaoResolvida(id, resolvida) {
  const sem = negado(pode.criarRestricao)
  if (sem) return falha(sem)
  return atualizarLinhaDoPlano(TABELA_RESTRICOES, id, { resolvida })
}

// Um calendário por obra: cria na primeira vez, depois só atualiza.
export async function salvarCalendarioPlanejamento(calendario) {
  const sem = negado(pode.planejarLongo)
  if (sem) return falha(sem)
  const erro = validarCalendarioDoPlano(calendario)
  if (erro) return falha(erro)
  const novo = { sabado: Boolean(calendario.sabado), feriados: [...calendario.feriados].sort() }
  const existentes = await lerLinhasDoPlano(TABELA_CALENDARIO)
  if (existentes.erro) return falha(existentes.erro)
  if (existentes.data[0]) return atualizarLinhaDoPlano(TABELA_CALENDARIO, existentes.data[0].id, novo)
  const criado = await criarLinhasDoPlano(TABELA_CALENDARIO, [novo])
  return criado.erro ? falha(criado.erro) : resposta(criado.data[0])
}

// Grava a planilha conferida. `itens` vêm de lib/planilha.js já sem erros, na ordem
// da EAP (o pai sempre antes do filho). "adicionar" soma às atividades que já existem;
// "substituir" grava as novas e depois apaga as antigas (e as restrições ligadas a elas).
export async function importarAtividadesPlanejadas(itens, modo) {
  const sem = negado(pode.planejarLongo)
  if (sem) return falha(sem)
  if (modo !== 'adicionar' && modo !== 'substituir') return falha('Escolha se a importação adiciona ou substitui as atividades.')
  if (!itens.length) return falha('Nada para importar.')
  if (itens.some((it) => it.erros && it.erros.length)) return falha('Ainda há erros na planilha. Corrija antes de importar.')

  const antigas = await lerLinhasDoPlano(TABELA_ATIVIDADES)
  if (antigas.erro) return falha(antigas.erro)
  const substituir = modo === 'substituir'

  // Próxima posição livre em cada nível: raiz (null) e cada pai importado.
  const proximaPosicao = new Map([[null, substituir ? 1 : proximaOrdem(antigas.data, null)]])
  const idPorCodigo = new Map()
  const linhas = []
  for (const it of itens) {
    const paiId = it.paiCodigo ? idPorCodigo.get(it.paiCodigo) : null
    if (it.paiCodigo && !paiId) return falha(`O item ${it.codigo} ficou sem o pai ${it.paiCodigo}. Nada foi gravado.`)
    const ordem = proximaPosicao.get(paiId ?? null) ?? 1
    proximaPosicao.set(paiId ?? null, ordem + 1)
    // O id é criado aqui, antes de gravar, para o filho saber o id do pai.
    const id = noBancoDoPlanejamento ? crypto.randomUUID() : novoId('pa')
    idPorCodigo.set(it.codigo, id)
    linhas.push({
      id, pai_id: paiId ?? null, ordem, titulo: it.titulo, inicio: it.inicio, fim: it.fim,
      progresso: 0, arquivada: false, kanban: 'A Fazer', causa: null, subtarefas: [],
    })
  }

  const criadas = await criarLinhasDoPlano(TABELA_ATIVIDADES, linhas)
  if (criadas.erro) return falha(criadas.erro)
  if (substituir) {
    const apagadas = await apagarAtividadesDoPlano(antigas.data.map((a) => a.id))
    if (apagadas.erro) return falha(`As novas atividades entraram, mas as antigas não foram apagadas (${apagadas.erro}). Apague as antigas antes de continuar.`)
  }
  return resposta({ total: itens.length })
}

// ---------- Qualidade ----------
// Pendências de vistoria, FVS (modelos, vistorias, não conformidades) e Gemba Walk. Com banco
// (.env.local), as cinco tabelas moram no Supabase; sem ele (e nos testes, que rodam no Node),
// nos dados de exemplo, em memória. Só o acesso às tabelas (logo abaixo) conhece a diferença:
// as funções públicas são iguais nos dois casos.

const T_PENDENCIAS = 'qualidade_pendencias'
const T_MODELOS = 'qualidade_fvs_modelos'
const T_VISTORIAS = 'qualidade_fvs_vistorias'
const T_NCS = 'qualidade_fvs_ncs'
const T_GEMBA = 'qualidade_gemba'

// A hora do relógio do aparelho; a DATA vem sempre de hoje(), nunca de new Date().
export const horaAgora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
const seloAgora = () => carimbo(hoje(), horaAgora())

// O id de um item novo de modelo FVS vive dentro do modelo e é citado pela NC: no banco, um uuid.
const novoIdDeItem = () => (noBancoDa(T_MODELOS) ? crypto.randomUUID() : novoId('fi'))

export async function carregarQualidade() {
  const sem = negado(pode.verQualidade)
  if (sem) return falha(sem)
  const leituras = await Promise.all([T_PENDENCIAS, T_MODELOS, T_VISTORIAS, T_NCS, T_GEMBA].map((tabela) => lerLinhas(tabela)))
  const falhou = leituras.find((l) => l.erro)
  if (falhou) return falha(falhou.erro)
  const [pendencias, modelos, vistorias, ncs, gemba] = leituras.map((l) => l.data)
  return resposta({ pendencias, modelos, vistorias, ncs, gemba })
}

export async function salvarPendencia(valores) {
  const sem = negado(pode.lancarQualidade)
  if (sem) return falha(sem)
  const dados = {
    descricao: (valores.descricao || '').trim(),
    local: (valores.local || '').trim(),
    pavimento: vazio((valores.pavimento || '').trim()),
    empreiteiro_id: valores.empreiteiro_id,
    responsavel_id: valores.responsavel_id,
    prazo: valores.prazo,
    data_vistoria: valores.data_vistoria || hoje(),
  }
  const erro = validarPendencia(dados)
  if (erro) return falha(erro)
  if (!achar(t.empreiteiros, dados.empreiteiro_id)) return falha('Empresa não encontrada nesta obra.')
  if (!t.membros.some((m) => m.obra_id === obraAtual && m.profile_id === dados.responsavel_id)) return falha('Este responsável não participa desta obra.')
  const existentes = await lerLinhas(T_PENDENCIAS)
  if (existentes.erro) return falha(existentes.erro)
  return criarLinha(T_PENDENCIAS, {
    ...dados, numero_registro: proximoNumeroDePendencia(existentes.data), vistoriado_por_id: usuario.id, status: 'Pendente',
    foto: vazio(valores.foto), foto_evidencia: null, data_resolucao: null, observacoes: '',
  })
}

const PENDENCIA_NAO_ACHADA = 'Pendência não encontrada nesta obra.'

// acao: 'iniciar' (Pendente → Em andamento) ou 'resolver' (Em andamento → Resolvido, com a foto da correção).
export async function mudarStatusDaPendencia(id, acao, { fotoEvidencia = '' } = {}) {
  const sem = negado(pode.lancarQualidade)
  if (sem) return falha(sem)
  const lida = await lerUmaLinha(T_PENDENCIAS, id, PENDENCIA_NAO_ACHADA)
  if (lida.erro) return falha(lida.erro)
  const pendencia = lida.data
  const { status, erro } = transicaoDaPendencia(pendencia, acao, { fotoEvidencia })
  if (erro) return falha(erro)
  const nota = acao === 'resolver' ? 'Resolvida, com a foto da correção.' : 'Colocada em andamento.'
  const mudancas = { status, observacoes: acrescentarObservacao(pendencia.observacoes, nota, seloAgora()) }
  if (acao === 'resolver') Object.assign(mudancas, { foto_evidencia: fotoEvidencia, data_resolucao: hoje() })
  return mudarLinha(T_PENDENCIAS, id, mudancas, PENDENCIA_NAO_ACHADA)
}

// A nota nova entra com data e hora, em cima do que já estava escrito.
export async function adicionarObservacaoNaPendencia(id, texto) {
  const sem = negado(pode.lancarQualidade)
  if (sem) return falha(sem)
  if (!texto || !texto.trim()) return falha('Escreva a observação.')
  const lida = await lerUmaLinha(T_PENDENCIAS, id, PENDENCIA_NAO_ACHADA)
  if (lida.erro) return falha(lida.erro)
  return mudarLinha(T_PENDENCIAS, id, { observacoes: acrescentarObservacao(lida.data.observacoes, texto, seloAgora()) }, PENDENCIA_NAO_ACHADA)
}

// ---------- Qualidade: FVS ----------
// Modelos de ficha, vistorias (marcar OK, NC ou N.A. em cada item) e não conformidades.

const MODELO_NAO_ACHADO = 'Modelo não encontrado nesta obra.'
const VISTORIA_NAO_ACHADA = 'Vistoria não encontrada nesta obra.'
const NC_NAO_ACHADA = 'Não conformidade não encontrada nesta obra.'

// Só gerente e planejador mexem nos modelos. Editar sobe a versão; vistorias antigas guardam a sua cópia.
export async function salvarModeloFvs({ id, nome, categoria, grupos }) {
  const sem = negado(pode.fecharQualidade)
  if (sem) return falha(sem)
  const limpo = {
    nome: (nome || '').trim(),
    categoria,
    grupos: grupos.map((g) => ({
      nome: (g.nome || '').trim(),
      itens: g.itens.map((i) => ({ id: i.id || novoIdDeItem(), titulo: (i.titulo || '').trim() })),
    })),
  }
  const erro = validarModeloFvs(limpo)
  if (erro) return falha(erro)
  if (id) {
    const lida = await lerUmaLinha(T_MODELOS, id, MODELO_NAO_ACHADO)
    if (lida.erro) return falha(lida.erro)
    return mudarLinha(T_MODELOS, id, { ...limpo, versao: lida.data.versao + 1 }, MODELO_NAO_ACHADO)
  }
  const todos = await lerLinhas(T_MODELOS)
  if (todos.erro) return falha(todos.erro)
  return criarLinha(T_MODELOS, { ...limpo, codigo: proximoCodigo('FVS-', todos.data.map((m) => m.codigo), 2), versao: 1 })
}

export async function criarVistoria({ modelo_id, ambiente }) {
  const sem = negado(pode.lancarQualidade)
  if (sem) return falha(sem)
  const lido = await lerUmaLinha(T_MODELOS, modelo_id, MODELO_NAO_ACHADO)
  if (lido.erro) return falha(lido.erro)
  const modelo = lido.data
  const local = (ambiente || '').trim()
  if (!local) return falha('Informe o ambiente. Ex.: Banheiro Social · Térreo.')
  return criarLinha(T_VISTORIAS, {
    modelo_id, modelo_codigo: modelo.codigo, modelo_nome: modelo.nome, ambiente: local, grupos: clonar(modelo.grupos),
    status: 'Em andamento', criada_em: hoje(), criada_por_id: usuario.id, concluida_em: null, respostas: {},
  })
}

// Marca um item da vistoria: OK, NC ou N.A. Marcar NC pede os dados da não conformidade e a cria,
// ligada ao item. Tirar o NC de um item só é possível enquanto a NC está Aberta; a NC some junto.
export async function responderItemDaVistoria(vistoriaId, itemId, marca, nc = null) {
  const sem = negado(pode.lancarQualidade)
  if (sem) return falha(sem)
  const lida = await lerUmaLinha(T_VISTORIAS, vistoriaId, VISTORIA_NAO_ACHADA)
  if (lida.erro) return falha(lida.erro)
  const vistoria = lida.data
  if (vistoria.status === 'Concluída') return falha('Vistoria concluída não muda mais.')
  const item = todosOsItens(vistoria.grupos).find((i) => i.id === itemId)
  if (!item) return falha('Item não encontrado nesta vistoria.')
  if (!RESPOSTAS_FVS.includes(marca)) return falha('Escolha OK, NC ou N.A.')

  const todasAsNcs = await lerLinhas(T_NCS)
  if (todasAsNcs.erro) return falha(todasAsNcs.erro)
  const atual = todasAsNcs.data.find((n) => n.vistoria_id === vistoriaId && n.item_id === itemId)
  if (atual && atual.status !== 'Aberta') return falha(`A ${atual.codigo} já foi encaminhada. Trate a NC em vez de mudar a resposta do item.`)

  // A NC é gravada antes da resposta: se a segunda gravação falhar, repetir o toque conserta.
  let resultado = atual || null
  if (marca === 'NC') {
    const erro = validarNc(nc || {})
    if (erro) return falha(erro)
    if (!t.membros.some((m) => m.obra_id === obraAtual && m.profile_id === nc.responsavel_id)) return falha('Este responsável não participa desta obra.')
    const dados = {
      descricao: nc.descricao.trim(), solucao: vazio((nc.solucao || '').trim()), severidade: nc.severidade,
      responsavel_id: nc.responsavel_id, fotos: [...(nc.fotos || [])],
    }
    const gravada = atual
      ? await mudarLinha(T_NCS, atual.id, dados, NC_NAO_ACHADA)
      : await criarLinha(T_NCS, {
        ...dados, codigo: proximoCodigo('NC-', todasAsNcs.data.map((n) => n.codigo), 3), vistoria_id: vistoriaId, item_id: itemId,
        item_numero: item.numero, titulo: item.titulo, ambiente: vistoria.ambiente, status: 'Aberta', aberta_em: hoje(), fechada_em: null,
        timeline: [{ em: hoje(), hora: horaAgora(), por_id: usuario.id, acao: 'Aberta', nota: '' }],
      })
    if (gravada.erro) return falha(gravada.erro)
    resultado = gravada.data
  } else if (atual) {
    const apagada = await apagarLinha(T_NCS, atual.id)
    if (apagada.erro) return falha(apagada.erro)
  }
  const gravada = await mudarLinha(T_VISTORIAS, vistoriaId, { respostas: { ...vistoria.respostas, [itemId]: marca } }, VISTORIA_NAO_ACHADA)
  if (gravada.erro) return falha(gravada.erro)
  return resposta({ vistoria: gravada.data, nc: resultado })
}

export async function finalizarVistoria(vistoriaId) {
  const sem = negado(pode.lancarQualidade)
  if (sem) return falha(sem)
  const lida = await lerUmaLinha(T_VISTORIAS, vistoriaId, VISTORIA_NAO_ACHADA)
  if (lida.erro) return falha(lida.erro)
  const vistoria = lida.data
  if (vistoria.status === 'Concluída') return falha('Esta vistoria já foi concluída.')
  if (!podeFinalizarVistoria(vistoria)) return falha('Ainda há item pendente. Marque OK, NC ou N.A. em todos.')
  return mudarLinha(T_VISTORIAS, vistoriaId, { status: 'Concluída', concluida_em: hoje() }, VISTORIA_NAO_ACHADA)
}

// acao: 'encaminhar' | 'corrigir' | 'aprovar' | 'reprovar'. Cada mudança entra na linha do tempo da NC.
// Aprovar e reprovar são de quem fecha (gerente e planejador); os outros passos, de quem lança.
export async function mudarStatusDaNc(ncId, acao, { nota = '' } = {}) {
  const sem = negado(acao === 'aprovar' || acao === 'reprovar' ? pode.fecharQualidade : pode.lancarQualidade)
  if (sem) return falha(sem)
  const lida = await lerUmaLinha(T_NCS, ncId, NC_NAO_ACHADA)
  if (lida.erro) return falha(lida.erro)
  const nc = lida.data
  const { status, registro, erro } = transicaoDaNc(nc, acao, { nota })
  if (erro) return falha(erro)
  return mudarLinha(T_NCS, ncId, {
    status,
    fechada_em: status === 'Fechada' ? hoje() : null,
    timeline: [...nc.timeline, { em: hoje(), hora: horaAgora(), por_id: usuario.id, acao: registro, nota: nota.trim() }],
  }, NC_NAO_ACHADA)
}

// ---------- Qualidade: Gemba Walk ----------
// Observações de desperdício feitas caminhando pela obra.

export async function salvarObservacaoGemba(valores) {
  const sem = negado(pode.lancarQualidade)
  if (sem) return falha(sem)
  const dados = {
    local: (valores.local || '').trim(),
    descricao: (valores.descricao || '').trim(),
    causa_raiz: (valores.causa_raiz || '').trim(),
    acao: (valores.acao || '').trim(),
    desperdicios: [...new Set(valores.desperdicios || [])],
    responsavel_id: valores.responsavel_id,
    prazo: vazio(valores.prazo),
  }
  const erro = validarObservacao(dados)
  if (erro) return falha(erro)
  if (!t.membros.some((m) => m.obra_id === obraAtual && m.profile_id === dados.responsavel_id)) return falha('Este responsável não participa desta obra.')
  return criarLinha(T_GEMBA, { ...dados, status: 'Pendente', foto: vazio(valores.foto) })
}

// Move a observação um passo no quadro: Pendente, Em andamento, Resolvido (para frente ou para trás).
export async function moverObservacaoGemba(id, status) {
  const sem = negado(pode.lancarQualidade)
  if (sem) return falha(sem)
  const lida = await lerUmaLinha(T_GEMBA, id, 'Observação não encontrada nesta obra.')
  if (lida.erro) return falha(lida.erro)
  if (statusVizinho(lida.data.status, 'frente') !== status && statusVizinho(lida.data.status, 'tras') !== status) {
    return falha('Mova a observação um passo por vez.')
  }
  return mudarLinha(T_GEMBA, id, { status }, 'Observação não encontrada nesta obra.')
}

// ---------- Diário ----------
// O diário de cada dia, com o efetivo, os serviços do dia e as fotos. Rascunho → Enviado → Revisado.

const T_DIARIOS = 'diarios'
const T_EFETIVOS = 'diario_efetivos'
const T_SERVICOS_DO_DIA = 'diario_servicos'
const T_FOTOS = 'fotos'
const DIARIO_NAO_ACHADO = 'Diário não encontrado nesta obra.'
const FOTO_NAO_ACHADA = 'Foto não encontrada nesta obra.'

// Os nomes que a tela usa para dizer de qual lista tirar uma linha.
const TABELA_DO_DIARIO = { diario_efetivos: T_EFETIVOS, diario_servicos: T_SERVICOS_DO_DIA, fotos: T_FOTOS }

export async function listarDiarios() {
  const leituras = await Promise.all([T_DIARIOS, T_EFETIVOS, T_FOTOS, T_SERVICOS_DO_DIA].map((tabela) => lerLinhas(tabela)))
  const falhou = leituras.find((l) => l.erro)
  if (falhou) return falha(falhou.erro)
  const [diarios, efetivos, fotos, servicos] = leituras.map((l) => l.data)
  const lista = diarios
    .map((d) => {
      const doDia = fotos.filter((f) => f.diario_id === d.id)
      return {
        ...d,
        efetivo_total: efetivos.filter((e) => e.diario_id === d.id).reduce((s, e) => s + e.quantidade, 0),
        total_fotos: doDia.length,
        // Para a lista: as 4 fotos mais novas e os serviços do dia, sem carregar o diário inteiro.
        miniaturas: doDia.slice(-4).reverse(),
        servicos: servicos.filter((s) => s.diario_id === d.id),
      }
    })
    .sort((a, b) => (a.data < b.data ? 1 : -1))
  return resposta(lista)
}

export async function carregarDiario(diarioId) {
  const lido = await lerUmaLinha(T_DIARIOS, diarioId, DIARIO_NAO_ACHADO)
  if (lido.erro) return falha(lido.erro)
  const doDiario = { diario_id: diarioId }
  const [efetivos, servicos, fotos] = await Promise.all([lerLinhas(T_EFETIVOS, doDiario), lerLinhas(T_SERVICOS_DO_DIA, doDiario), lerLinhas(T_FOTOS, doDiario)])
  const erro = efetivos.erro || servicos.erro || fotos.erro
  if (erro) return falha(erro)
  return resposta({ diario: lido.data, efetivos: efetivos.data, servicos: servicos.data, fotos: fotos.data })
}

// Um diário por obra por dia: se o de hoje já existe, devolve o que existe.
export async function abrirDiarioDeHoje() {
  const sem = negado(pode.lancarDiario)
  if (sem) return falha(sem)
  const doDia = { data: hoje() }
  const existentes = await lerLinhas(T_DIARIOS, doDia)
  if (existentes.erro) return falha(existentes.erro)
  if (existentes.data[0]) return resposta(existentes.data[0])
  const criado = await criarLinha(T_DIARIOS, {
    data: hoje(), clima_manha: 'Sol', clima_tarde: 'Sol', ocorrencias: null, status: 'Rascunho', autor_id: usuario.id, revisado_por_id: null,
  })
  if (criado.erro) {
    // Duas pessoas abrindo o diário de hoje ao mesmo tempo: o banco recusa o segundo, e a tela recebe o que já existe.
    const jaExiste = await lerLinhas(T_DIARIOS, doDia)
    if (!jaExiste.erro && jaExiste.data[0]) return resposta(jaExiste.data[0])
  }
  return criado
}

// Acha o diário e confere se ainda dá para mexer nele.
async function diarioAberto(diarioId) {
  const sem = negado(pode.lancarDiario)
  if (sem) return { erro: sem }
  const lido = await lerUmaLinha(T_DIARIOS, diarioId, DIARIO_NAO_ACHADO)
  if (lido.erro) return { erro: lido.erro }
  if (!diarioEditavel(lido.data)) return { erro: 'Este diário já foi enviado e não pode mais ser alterado.' }
  return { diario: lido.data }
}

export async function salvarDiario(diarioId, { clima_manha, clima_tarde, ocorrencias }) {
  const { erro } = await diarioAberto(diarioId)
  if (erro) return falha(erro)
  return mudarLinha(T_DIARIOS, diarioId, { clima_manha, clima_tarde, ocorrencias: vazio(ocorrencias) }, DIARIO_NAO_ACHADO)
}

export async function adicionarEfetivo(diarioId, { empreiteiro_id, torre_id, quantidade }) {
  const { erro } = await diarioAberto(diarioId)
  if (erro) return falha(erro)
  if (!(Number(quantidade) > 0)) return falha('O efetivo precisa ser maior que zero.')
  return criarLinha(T_EFETIVOS, { diario_id: diarioId, empreiteiro_id, torre_id, quantidade: Math.round(Number(quantidade)) })
}

export async function adicionarServicoDoDia(diarioId, { torre_id, pavimento_id, servico_id, empreiteiro_id, descricao }) {
  const { erro } = await diarioAberto(diarioId)
  if (erro) return falha(erro)
  return criarLinha(T_SERVICOS_DO_DIA, {
    diario_id: diarioId, torre_id, pavimento_id: vazio(pavimento_id), servico_id, empreiteiro_id: vazio(empreiteiro_id), descricao: vazio(descricao),
  })
}

export async function adicionarFoto(diarioId, { torre_id, pavimento_id, servico_id, legenda, url }) {
  const { erro } = await diarioAberto(diarioId)
  if (erro) return falha(erro)
  return criarLinha(T_FOTOS, {
    diario_id: diarioId, torre_id, pavimento_id: vazio(pavimento_id), servico_id: vazio(servico_id), url: url || '', legenda: vazio(legenda), publicada: false,
  })
}

// tabela: 'diario_efetivos' | 'diario_servicos' | 'fotos'. A linha tem que ser do diário aberto.
export async function removerDoDiario(diarioId, tabela, id) {
  const { erro } = await diarioAberto(diarioId)
  if (erro) return falha(erro)
  if (!TABELA_DO_DIARIO[tabela]) return falha('Tabela inválida.')
  return apagarLinha(TABELA_DO_DIARIO[tabela], id, { diario_id: diarioId })
}

export async function mudarStatusDoDiario(diarioId, acao) {
  const sem = negado(acao === 'enviar' ? pode.lancarDiario : pode.revisarDiario)
  if (sem) return falha(sem)
  const lido = await lerUmaLinha(T_DIARIOS, diarioId, DIARIO_NAO_ACHADO)
  if (lido.erro) return falha(lido.erro)
  const efetivos = await lerLinhas(T_EFETIVOS, { diario_id: diarioId })
  if (efetivos.erro) return falha(efetivos.erro)
  const { status, erro } = transicaoDoDiario(lido.data, acao, efetivos.data.length)
  if (erro) return falha(erro)
  return mudarLinha(T_DIARIOS, diarioId, { status, revisado_por_id: status === 'Revisado' ? usuario.id : null }, DIARIO_NAO_ACHADO)
}

// A chave de publicar foto continua valendo mesmo com o diário revisado.
export async function alternarPublicacaoDaFoto(fotoId) {
  const sem = negado(pode.publicarFoto)
  if (sem) return falha(sem)
  const lida = await lerUmaLinha(T_FOTOS, fotoId, FOTO_NAO_ACHADA)
  if (lida.erro) return falha(lida.erro)
  return mudarLinha(T_FOTOS, fotoId, { publicada: !lida.data.publicada }, FOTO_NAO_ACHADA)
}

// ---------- Contratos e medição (tem valor: só gerente, planejador e diretoria) ----------

export function carregarMedicoes() {
  const sem = negado(pode.verValores)
  if (sem) return falha(sem)
  return resposta({
    contratos: copiar(daObra(t.contratos)),
    itens: copiar(daObra(t.contrato_itens)),
    medicoes: copiar(daObra(t.medicoes)),
    avancos: copiar(daObra(t.avancos)),
  })
}

// Número automático do contrato da obra: CT-001, CT-002... (o maior número + 1).
function proximoNumeroDeContrato() {
  const numeros = daObra(t.contratos).map((c) => Number(String(c.numero).replace(/\D/g, '')) || 0)
  return `CT-${String(Math.max(0, ...numeros) + 1).padStart(3, '0')}`
}

// Contrato novo nasce em "Em Elaboração", sem valor: o valor entra ao ativar.
export function salvarContrato({ empreiteiro_id, descricao }) {
  const sem = negado(pode.alterarEstrutura)
  if (sem) return falha(sem)
  if (!achar(t.empreiteiros, empreiteiro_id)) return falha('Empreiteiro não encontrado nesta obra.')
  const texto = (descricao || '').trim()
  if (!texto) return falha('Descreva o serviço do contrato.')
  return resposta(inserir(t.contratos, 'c', {
    empreiteiro_id, numero: proximoNumeroDeContrato(), descricao: texto, tipo: null, valor_global: null,
    data_inicio: hoje(), status: 'Em Elaboração',
  }))
}

// Anda o contrato uma etapa (para frente ou para trás). Ao ativar, grava o valor:
// global (valor fechado) ou por escopo (itens). Ao concluir, exige 100% medido.
export function moverContrato(contratoId, etapa, valor = null) {
  const sem = negado(pode.alterarEstrutura)
  if (sem) return falha(sem)
  const contrato = achar(t.contratos, contratoId)
  if (!contrato) return falha('Contrato não encontrado nesta obra.')
  const atual = contrato.status
  if (proximaEtapa(atual) !== etapa && etapaAnterior(atual) !== etapa) return falha('O contrato só anda uma etapa por vez.')

  if (etapa === STATUS_ATIVO && proximaEtapa(atual) === etapa && !contrato.tipo) {
    if (!valor) return falha('Cadastre o valor do contrato antes de ativar.')
    if (valor.tipo === 'Global') {
      const erro = validarContratoGlobal(valor.valor_global)
      if (erro) return falha(erro)
      Object.assign(contrato, { tipo: 'Global', valor_global: Number(valor.valor_global) })
    } else if (valor.tipo === 'Escopo') {
      const erro = validarItensDoEscopo(valor.itens)
      if (erro) return falha(erro)
      const achouTudo = valor.itens.every((l) => achar(t.servicos, l.servico_id) && achar(t.torres, l.torre_id))
      if (!achouTudo) return falha('Serviço ou torre não encontrado nesta obra.')
      for (const l of valor.itens) {
        inserir(t.contrato_itens, 'i', {
          contrato_id: contratoId, servico_id: l.servico_id, torre_id: l.torre_id, unidade: l.unidade,
          preco_unitario: Number(l.preco_unitario), quantidade_contratada: Number(l.quantidade),
        })
      }
      Object.assign(contrato, { tipo: 'Escopo', valor_global: null })
    } else {
      return falha('Escolha se o contrato é global ou por escopo.')
    }
  }

  if (etapa === 'Concluído') {
    const resumo = resumoDoContrato(contrato, daObra(t.contrato_itens), daObra(t.medicoes), daObra(t.avancos), daObra(t.contratos))
    if (!podeConcluirContrato(resumo)) return falha(`Só dá para concluir com tudo medido. Ainda faltam ${textoDoFaltante(resumo)}.`)
  }
  if (etapaAnterior(atual) === etapa && atual === STATUS_ATIVO) {
    const aprovada = daObra(t.medicoes).some((m) => m.contrato_id === contratoId && m.status === 'Aprovada')
    if (aprovada) return falha('Este contrato tem medição aprovada. Ela não se desfaz, então o contrato não volta de Aprovado / Ativo.')
  }

  contrato.status = etapa
  return resposta({ ...contrato })
}

// Item do contrato por escopo. Só antes de concluir e só em contrato por escopo.
export function salvarItemDoContrato(contratoId, { servico_id, torre_id, preco_unitario, quantidade_contratada }) {
  const sem = negado(pode.alterarEstrutura)
  if (sem) return falha(sem)
  const contrato = achar(t.contratos, contratoId)
  if (!contrato) return falha('Contrato não encontrado nesta obra.')
  if (contrato.tipo === 'Global') return falha('Contrato global não tem itens: o valor é um só.')
  if (contrato.status === 'Concluído') return falha('Contrato concluído não recebe item novo.')
  if (daObra(t.contrato_itens).some((i) => i.contrato_id === contratoId && i.servico_id === servico_id && i.torre_id === torre_id)) {
    return falha('Este contrato já tem este serviço nesta torre.')
  }
  if (!(Number(preco_unitario) > 0) || !(Number(quantidade_contratada) > 0)) return falha('Preço e quantidade precisam ser maiores que zero.')
  const servico = achar(t.servicos, servico_id)
  return resposta(inserir(t.contrato_itens, 'i', {
    contrato_id: contratoId, servico_id, torre_id, unidade: unidadeDoServico(servico?.unidade),
    preco_unitario: Number(preco_unitario), quantidade_contratada: Number(quantidade_contratada),
  }))
}

export function criarMedicao(contratoId, { periodo_inicio, periodo_fim }) {
  const sem = negado(pode.prepararMedicao)
  if (sem) return falha(sem)
  const contrato = achar(t.contratos, contratoId)
  if (!contrato) return falha('Contrato não encontrado nesta obra.')
  if (contrato.status !== STATUS_ATIVO) return falha('Só contrato Aprovado / Ativo recebe medição.')
  if (periodo_fim < periodo_inicio) return falha('O fim do período não pode ser antes do início.')
  const numeros = daObra(t.medicoes).filter((m) => m.contrato_id === contratoId).map((m) => m.numero)
  return resposta(inserir(t.medicoes, 'md', {
    contrato_id: contratoId, numero: Math.max(0, ...numeros) + 1, periodo_inicio, periodo_fim, status: 'Em preparo', desconto: 0,
    valor_total: null, observacao: null, motivo_devolucao: null, preparado_por_id: usuario.id, aprovado_por_id: null, aprovado_em: null,
  }))
}

// Acha a medição e confere se ainda está em preparo.
function medicaoAberta(medicaoId) {
  const sem = negado(pode.prepararMedicao)
  if (sem) return { erro: sem }
  const medicao = achar(t.medicoes, medicaoId)
  if (!medicao) return { erro: 'Medição não encontrada nesta obra.' }
  if (!medicaoEditavel(medicao)) return { erro: 'Esta medição já foi enviada e não pode mais ser alterada.' }
  return { medicao }
}

// Põe ou tira um avanço conferido da medição.
export function alternarAvancoNaMedicao(medicaoId, avancoId) {
  const { medicao, erro } = medicaoAberta(medicaoId)
  if (erro) return falha(erro)
  const avanco = achar(t.avancos, avancoId)
  if (!avanco) return falha('Avanço não encontrado nesta obra.')
  // Os dois modos não se misturam: boletim digitado por item não recebe avanço.
  if (medicao.itens_digitados && medicao.itens_digitados.length && avanco.medicao_id !== medicaoId) {
    return falha('Este boletim foi digitado por item e não aceita avanços. Limpe a digitação para usar avanços.')
  }
  if (avanco.medicao_id === medicaoId) {
    avanco.medicao_id = null
  } else if (podeEntrarNaMedicao(avanco, achar(t.contratos, medicao.contrato_id))) {
    // Trava em 100%: o avanço não pode passar da quantidade contratada do item.
    const contrato = achar(t.contratos, medicao.contrato_id)
    const cabe = quantidadeQueCabe(avanco, contrato, daObra(t.contrato_itens), daObra(t.avancos), daObra(t.medicoes))
    if (cabe !== null && avanco.quantidade > cabe + 1e-9) {
      return falha(`Passa de 100% deste item. Ainda cabem ${cabe} do que foi contratado.`)
    }
    avanco.medicao_id = medicaoId
  } else {
    return falha('Este avanço não pode entrar nesta medição.')
  }
  return resposta({ ...avanco })
}

// Contrato global: o valor deste boletim (R$). O percentual sai dele, na tela.
export function salvarValorDoBoletim(medicaoId, valor) {
  const { medicao, erro } = medicaoAberta(medicaoId)
  if (erro) return falha(erro)
  const contrato = achar(t.contratos, medicao.contrato_id)
  if (contrato.tipo !== 'Global') return falha('Este contrato é por escopo: o valor do boletim vem dos avanços conferidos.')
  const acumuladoOutros = ocupadoNoContratoGlobal(contrato.id, daObra(t.medicoes), medicao.id)
  const erroDoValor = validarValorDoBoletim(valor, { valorTotal: valorTotalDoContrato(contrato, []), acumuladoOutros })
  if (erroDoValor) return falha(erroDoValor)
  medicao.valor_periodo = Number(valor)
  return resposta({ ...medicao })
}

// Contrato por escopo, boletim digitado por item: [{ item_id, quantidade }]. A quantidade é a
// fonte da verdade (% e R$ saem dela, na tela). Linha vazia ou zero não entra. Nenhum item passa
// de 100% do contratado, somando avanços e outros boletins. Lista vazia limpa a digitação.
export function salvarQuantidadesDoBoletim(medicaoId, linhas) {
  const { medicao, erro } = medicaoAberta(medicaoId)
  if (erro) return falha(erro)
  const contrato = achar(t.contratos, medicao.contrato_id)
  if (contrato.tipo === 'Global') return falha('Contrato global não tem itens: digite o valor do boletim.')
  if (daObra(t.avancos).some((a) => a.medicao_id === medicaoId)) return falha('Este boletim já tem avanços incluídos. Tire-os para digitar por item.')
  const limpas = []
  for (const l of linhas) {
    const q = Number(l.quantidade)
    if (l.quantidade === '' || l.quantidade === null || l.quantidade === undefined || q === 0) continue
    if (!Number.isFinite(q) || q < 0) return falha('A quantidade de cada item precisa ser um número maior que zero.')
    if (limpas.some((x) => x.item_id === l.item_id)) return falha('Há um item repetido no boletim.')
    limpas.push({ item_id: l.item_id, quantidade: q })
  }
  const itens = daObra(t.contrato_itens)
  const passou = itemQuePassaDeCem(limpas, contrato, itens, daObra(t.avancos), daObra(t.medicoes), medicaoId)
  if (passou) {
    if (passou.semItem) return falha('Item não encontrado neste contrato.')
    const item = itens.find((i) => i.id === passou.item_id)
    const servico = achar(t.servicos, item.servico_id)
    return falha(`${servico ? servico.nome : 'O item'}: passa de 100% do contratado. Ainda cabem ${passou.cabe}.`)
  }
  medicao.itens_digitados = limpas
  return resposta({ ...medicao })
}

export function salvarMedicao(medicaoId, { desconto, observacao }) {
  const { medicao, erro } = medicaoAberta(medicaoId)
  if (erro) return falha(erro)
  if (Number(desconto) < 0) return falha('O desconto não pode ser negativo.')
  Object.assign(medicao, { desconto: Number(desconto) || 0, observacao: vazio(observacao) })
  return resposta({ ...medicao })
}

// acao: 'enviar' | 'aprovar' | 'devolver'. Aprovar grava o valor e trava os
// avanços como Medido — tudo ou nada.
export function mudarStatusDaMedicao(medicaoId, acao, motivo = '') {
  const sem = negado(acao === 'enviar' ? pode.prepararMedicao : pode.aprovarMedicao)
  if (sem) return falha(sem)
  const medicao = achar(t.medicoes, medicaoId)
  if (!medicao) return falha('Medição não encontrada nesta obra.')
  const incluidos = daObra(t.avancos).filter((a) => a.medicao_id === medicaoId)
  // Global não tem avanço: "enviar" pede um valor digitado no boletim.
  const contrato = achar(t.contratos, medicao.contrato_id)
  const referencia = contrato?.tipo === 'Global'
    ? (medicao.valor_periodo > 0 ? 1 : 0)
    : incluidos.length || (medicao.itens_digitados || []).length
  const { status, erro } = transicaoDaMedicao(medicao, acao, { avancosIncluidos: referencia, motivo })
  if (erro) return falha(erro)
  if (status === 'Aprovada') {
    medicao.valor_total = valorDaMedicao(medicao, daObra(t.avancos), daObra(t.contratos), daObra(t.contrato_itens))
    medicao.aprovado_por_id = usuario.id
    medicao.aprovado_em = `${hoje()}T12:00:00Z`
    for (const avanco of incluidos) avanco.status = 'Medido'
  }
  medicao.status = status
  medicao.motivo_devolucao = status === 'Devolvida' ? motivo.trim() : null
  return resposta({ ...medicao })
}

// ---------- Estrutura (só gerente) ----------

export function carregarObraAtual() {
  const obra = t.obras.find((o) => o.id === obraAtual)
  if (!obra) return falha('Obra não encontrada.')
  return resposta({ obra: { ...obra }, grupo: t.grupos_contrato.find((g) => g.id === obra.grupo_contrato_id), grupos: copiar(t.grupos_contrato) })
}

// Com `id` edita a obra em uso; sem `id` abre uma obra nova. Quem cria a obra
// entra como membro dela — sem isso não enxergaria a obra que acabou de criar.
export async function salvarObra({ id, nome, codigo, grupo, endereco, cliente, data_inicio, data_meta_entrega, situacao }) {
  const sem = negado(pode.alterarEstrutura)
  if (sem) return falha(sem)
  const dados = {
    id, nome: nome.trim(), codigo: codigo.trim().toUpperCase(), endereco: vazio(endereco), cliente: vazio(cliente),
    data_inicio, data_meta_entrega: vazio(data_meta_entrega), situacao,
  }
  const invalido = validarObra(dados, t.obras)
  if (invalido) return falha(invalido)

  // O grupo de contrato é escolhido pelo nome; nome novo cria o grupo.
  const nomeDoGrupo = (grupo || dados.nome).trim()
  let grupoDaObra = t.grupos_contrato.find((g) => g.nome.toLowerCase() === nomeDoGrupo.toLowerCase())
  if (!grupoDaObra) {
    grupoDaObra = { id: novoId('g'), nome: nomeDoGrupo }
    t.grupos_contrato.push(grupoDaObra)
  }
  dados.grupo_contrato_id = grupoDaObra.id

  if (id) {
    if (id !== obraAtual) return falha('Só dá para editar a obra em uso.')
    if (noBanco) {
      const { error } = await chamar(() => supabase.from('obras').update(linhaParaBanco(soColunas('obras', { ...dados, id: undefined }))).eq('id', paraBanco(id)))
      if (error) return falha(erroDoBanco(error))
    }
    Object.assign(t.obras.find((o) => o.id === id), dados)
    return resposta({ ...dados })
  }
  let obra = { ...dados, id: novoId('o') }
  if (noBanco) {
    const { data, error } = await chamar(() => supabase.from('obras').insert(linhaParaBanco(soColunas('obras', { ...dados, id: undefined }))).select().single())
    if (error) return falha(erroDoBanco(error))
    obra = { ...dados, id: doBanco(data.id) }
  }
  t.obras.push(obra)
  t.membros.push({ id: novoId('m'), obra_id: obra.id, profile_id: usuario.id })
  return resposta({ ...obra })
}

export function salvarFase({ nome, centro_custo }) {
  const sem = negado(pode.alterarEstrutura)
  if (sem) return falha(sem)
  return resposta(inserir(t.fases, 'f', { nome: nome.trim(), centro_custo: centro_custo.trim(), ordem: daObra(t.fases).length + 1 }))
}

// Cria a torre e já gera os pavimentos dela, de 1 até `pavimentos`.
export function salvarTorre({ fase_id, nome, tipo, pavimentos, meta_ciclo_dias, meta_lajes_mes }) {
  const sem = negado(pode.alterarEstrutura)
  if (sem) return falha(sem)
  if (!achar(t.fases, fase_id)) return falha('Fase não encontrada nesta obra.')
  const total = Math.round(Number(pavimentos))
  if (!(total >= 1 && total <= 80)) return falha('Informe de 1 a 80 pavimentos.')
  const torre = inserir(t.torres, 't', {
    fase_id, nome: nome.trim(), tipo, ordem: daObra(t.torres).length + 1,
    meta_ciclo_dias: Math.round(Number(meta_ciclo_dias)) || 7, meta_lajes_mes: Math.round(Number(meta_lajes_mes)) || 4, status: 'Ativa',
  })
  for (let ordem = 1; ordem <= total; ordem++) {
    inserir(t.pavimentos, 'p', {
      torre_id: torre.id, nome: `${ordem}º pavimento`, ordem, etapa_ciclo: 'Não iniciado',
      data_prevista_pilares: null, data_real_pilares: null, data_prevista_laje: null, data_real_laje: null,
      data_prevista_concretagem: null, data_real_concretagem: null,
    })
  }
  return resposta({ ...torre })
}

export function salvarServico({ nome, unidade }) {
  const sem = negado(pode.alterarEstrutura)
  if (sem) return falha(sem)
  return resposta(inserir(t.servicos, 's', { nome: nome.trim(), unidade: unidade.trim() }))
}

export function salvarEmpreiteiro({ nome, cnpj }) {
  const sem = negado(pode.alterarEstrutura)
  if (sem) return falha(sem)
  return resposta(inserir(t.empreiteiros, 'e', { nome: nome.trim(), cnpj: vazio(cnpj) }))
}

// ---------- Usuários (só gerente) ----------

export function listarUsuarios() {
  const sem = negado(pode.gerenciarUsuarios)
  if (sem) return falha(sem)
  return resposta({
    obras: copiar(t.obras),
    pessoas: t.profiles.map((p) => ({ ...p, obra_ids: t.membros.filter((m) => m.profile_id === p.id).map((m) => m.obra_id) })),
  })
}

// Libera ou edita uma pessoa: perfil, obras e se está ativa.
export function salvarUsuario(profileId, { role, obra_ids, ativo }) {
  const sem = negado(pode.gerenciarUsuarios)
  if (sem) return falha(sem)
  const pessoa = t.profiles.find((p) => p.id === profileId)
  if (!pessoa) return falha('Usuário não encontrado.')
  if (!obra_ids || obra_ids.length === 0) return falha('Escolha pelo menos uma obra.')
  if (profileId === usuario.id && role !== 'gerente') return falha('Você não pode tirar o seu próprio perfil de gerente.')
  Object.assign(pessoa, { role, ativo: ativo !== false })
  for (let i = t.membros.length - 1; i >= 0; i--) if (t.membros[i].profile_id === profileId) t.membros.splice(i, 1)
  for (const obra_id of obra_ids) t.membros.push({ id: novoId('m'), obra_id, profile_id: profileId })
  return resposta({ ...pessoa })
}

// ---------- Notas e almoxarifado (tem valor: gerente, planejador, administrativo, almoxarife) ----------

export function carregarNotas() {
  const sem = negado(pode.verNotas)
  if (sem) return falha(sem)
  return resposta({
    notas: copiar(daObra(t.notas)),
    itens: copiar(daObra(t.nota_itens)),
    fornecedores: copiar(daObra(t.fornecedores)),
    insumos: copiar(daObra(t.insumos)),
  })
}

// Escolhe-se da lista ou escreve-se um nome novo; nome que já existe é reaproveitado.
function acharOuCriar(lista, prefixo, id, nomeNovo, extra = {}) {
  if (id) return achar(lista, id) || null
  const nome = (nomeNovo || '').trim()
  if (!nome) return null
  return daObra(lista).find((x) => x.nome.toLowerCase() === nome.toLowerCase()) || inserir(lista, prefixo, { nome, ...extra })
}

// Confere o cabeçalho (na criação e na edição) e devolve os campos prontos para gravar.
// `notaId` é a própria nota, que não conta como duplicada de si mesma.
function cabecalhoDaNota({ fornecedor_id, novo_fornecedor, numero, data_emissao, fase_id, anexo_url }, notaId = null) {
  if (!achar(t.fases, fase_id)) return { erro: 'Fase não encontrada nesta obra.' }
  if (!(numero || '').trim()) return { erro: 'Informe o número da nota.' }
  if (!data_emissao) return { erro: 'Informe a data de emissão.' }
  if (data_emissao > hoje()) return { erro: 'A data de emissão não pode ser no futuro.' }
  if (!fornecedor_id && !(novo_fornecedor || '').trim()) return { erro: 'Escolha um fornecedor da lista ou escreva o nome de um novo.' }
  if (fornecedor_id && !achar(t.fornecedores, fornecedor_id)) return { erro: 'Fornecedor não encontrado nesta obra.' }
  const nomeNovo = (novo_fornecedor || '').trim().toLowerCase()
  const existente = fornecedor_id || daObra(t.fornecedores).find((f) => f.nome.toLowerCase() === nomeNovo)?.id
  if (existente && daObra(t.notas).some((n) => n.id !== notaId && n.fornecedor_id === existente && n.numero === numero.trim())) {
    return { erro: 'Esta nota já foi lançada: mesmo fornecedor e mesmo número.' }
  }
  // Só cria o fornecedor novo depois de tudo conferido, para não sobrar fornecedor de nota recusada.
  const fornecedor = acharOuCriar(t.fornecedores, 'fo', fornecedor_id, novo_fornecedor, { cnpj: null })
  return { campos: { fase_id, fornecedor_id: fornecedor.id, numero: numero.trim(), data_emissao, anexo_url: vazio(anexo_url) } }
}

export function salvarNota(valores) {
  const sem = negado(pode.lancarNota)
  if (sem) return falha(sem)
  const { campos, erro } = cabecalhoDaNota(valores)
  if (erro) return falha(erro)
  return resposta(inserir(t.notas, 'n', {
    ...campos, valor_total: 0,
    status: 'Lançada', observacao_conferencia: null, lancada_por_id: usuario.id,
    conferida_por_id: null, conferida_em: null, validada_por_id: null, validada_em: null,
  }))
}

// Fornecedor, número, data, fase e foto: só antes da conferência, como os itens.
export function editarNota(notaId, valores) {
  const { nota, erro: fechada } = notaAberta(notaId)
  if (fechada) return falha(fechada)
  const { campos, erro } = cabecalhoDaNota(valores, notaId)
  if (erro) return falha(erro)
  Object.assign(nota, campos)
  return resposta({ ...nota })
}

// Acha a nota e confere se os itens ainda podem mudar (antes da conferência).
function notaAberta(notaId) {
  const sem = negado(pode.lancarNota)
  if (sem) return { erro: sem }
  const nota = achar(t.notas, notaId)
  if (!nota) return { erro: 'Nota não encontrada nesta obra.' }
  if (!notaEditavel(nota)) return { erro: 'O recebimento desta nota já foi conferido; os itens não mudam mais.' }
  return { nota }
}

const itensDaNota = (notaId) => daObra(t.nota_itens).filter((i) => i.nota_id === notaId)

export function adicionarItemDaNota(notaId, { insumo_id, novo_insumo, unidade, quantidade, valor_unitario }) {
  const { nota, erro } = notaAberta(notaId)
  if (erro) return falha(erro)
  if (!(Number(quantidade) > 0) || !(Number(valor_unitario) > 0)) return falha('Quantidade e valor unitário precisam ser maiores que zero.')
  if (!insumo_id && !(novo_insumo || '').trim()) return falha('Escolha um insumo da lista ou escreva o nome de um novo.')
  if (!insumo_id && !(unidade || '').trim()) return falha('Informe a unidade do insumo novo (kg, saco, m³, un…).')
  const insumo = acharOuCriar(t.insumos, 'in', insumo_id, novo_insumo, { unidade: (unidade || '').trim() })
  if (!insumo) return falha('Insumo não encontrado nesta obra.')
  if (itensDaNota(notaId).some((i) => i.insumo_id === insumo.id)) return falha('Este insumo já está na nota.')
  const item = inserir(t.nota_itens, 'ni', {
    nota_id: notaId, insumo_id: insumo.id, quantidade: Number(quantidade), valor_unitario: Number(valor_unitario), quantidade_recebida: null,
  })
  nota.valor_total = totalDaNota(itensDaNota(notaId))
  return resposta({ ...item })
}

export function removerItemDaNota(notaId, itemId) {
  const { nota, erro } = notaAberta(notaId)
  if (erro) return falha(erro)
  remover(t.nota_itens, itemId)
  nota.valor_total = totalDaNota(itensDaNota(notaId))
  return resposta(true)
}

// O almoxarife informa quanto chegou de cada item: { [itemId]: quantidade }.
export function conferirNota(notaId, recebidas, observacao = '') {
  const sem = negado(pode.conferirNota)
  if (sem) return falha(sem)
  const nota = achar(t.notas, notaId)
  if (!nota) return falha('Nota não encontrada nesta obra.')
  const itens = itensDaNota(notaId)
  const { status, erro } = conferirRecebimento(nota, itens, recebidas, observacao)
  if (erro) return falha(erro)
  for (const item of itens) item.quantidade_recebida = Number(recebidas[item.id])
  Object.assign(nota, { status, observacao_conferencia: vazio(observacao.trim()), conferida_por_id: usuario.id, conferida_em: hoje() })
  return resposta({ ...nota })
}

// acao: 'aguardar' | 'validar'
export function mudarStatusDaNota(notaId, acao) {
  const sem = negado(acao === 'validar' ? pode.validarNota : pode.lancarNota)
  if (sem) return falha(sem)
  const nota = achar(t.notas, notaId)
  if (!nota) return falha('Nota não encontrada nesta obra.')
  const { status, erro } = transicaoDaNota(nota, acao, itensDaNota(notaId).length)
  if (erro) return falha(erro)
  // Validar põe cada item recebido no estoque. Tudo é montado antes de gravar,
  // para nunca ficar uma entrada sem a outra.
  const entradas = status === 'Validada' ? entradasDaNota(nota, itensDaNota(notaId)) : []
  nota.status = status
  if (status === 'Validada') Object.assign(nota, { validada_por_id: usuario.id, validada_em: hoje() })
  for (const e of entradas) {
    inserir(t.movimentos_estoque, 'me', { ...e, data: hoje(), torre_id: null, pavimento_id: null, fase_origem_id: null, observacao: null, lancado_por_id: usuario.id })
  }
  return resposta({ ...nota })
}

// ---------- Estoque e apropriação (só quantidade, nenhum valor) ----------

export function carregarEstoque() {
  const sem = negado(pode.verEstoque)
  if (sem) return falha(sem)
  return resposta({
    insumos: copiar(daObra(t.insumos)).sort((a, b) => a.nome.localeCompare(b.nome)),
    movimentos: copiar(daObra(t.movimentos_estoque)),
    // Só a quantidade prevista: o valor do orçamento nunca chega ao Estoque.
    previstos: previstoDeInsumos(daObra(t.orcamentos)),
  })
}

export function salvarInsumo({ nome, unidade }) {
  const sem = negado(pode.criarInsumo)
  if (sem) return falha(sem)
  const limpo = (nome || '').trim()
  if (!limpo || !(unidade || '').trim()) return falha('Informe o nome e a unidade do insumo.')
  if (daObra(t.insumos).some((i) => i.nome.toLowerCase() === limpo.toLowerCase())) return falha('Já existe um insumo com este nome.')
  return resposta({ ...inserir(t.insumos, 'in', { nome: limpo, unidade: unidade.trim() }) })
}

// Saída, Transferência ou Estorno. Movimento não se edita nem se apaga.
export function salvarMovimento({ tipo, insumo_id, quantidade, fase_id, torre_id, pavimento_id, fase_origem_id, data, observacao }) {
  const sem = negado(pode.lancarSaida)
  if (sem) return falha(sem)
  const mov = {
    tipo, insumo_id, quantidade, fase_id, data,
    torre_id: vazio(torre_id), pavimento_id: vazio(pavimento_id), fase_origem_id: tipo === 'Transferência' ? vazio(fase_origem_id) : null,
    observacao: vazio((observacao || '').trim()),
  }
  const erro = validarMovimento(mov, daObra(t.movimentos_estoque))
  if (erro) return falha(erro)
  // Tudo o que vem de lista precisa ser desta obra.
  if (!achar(t.insumos, insumo_id) || !achar(t.fases, fase_id)) return falha('Insumo ou fase não encontrado nesta obra.')
  if (mov.fase_origem_id && !achar(t.fases, mov.fase_origem_id)) return falha('Fase de origem não encontrada nesta obra.')
  const torre = mov.torre_id && achar(t.torres, mov.torre_id)
  if (mov.torre_id && (!torre || torre.fase_id !== fase_id)) return falha('Esta torre não é da fase de destino.')
  const pavimento = mov.pavimento_id && achar(t.pavimentos, mov.pavimento_id)
  if (mov.pavimento_id && (!pavimento || pavimento.torre_id !== mov.torre_id)) return falha('Este pavimento não é da torre escolhida.')
  if (data > hoje()) return falha('A data não pode ser no futuro.')
  return resposta({ ...inserir(t.movimentos_estoque, 'me', { ...mov, quantidade: Number(quantidade), nota_item_id: null, lancado_por_id: usuario.id }) })
}


// ---------- Orçamento e Financeiro (tem valor) ----------

const ordemDaFase = (faseId) => daObra(t.fases).find((f) => f.id === faseId)?.ordem ?? 99

export function carregarOrcamento() {
  const sem = negado(pode.editarOrcamento)
  if (sem) return falha(sem)
  return resposta({
    linhas: copiar(daObra(t.orcamentos)).sort((a, b) => ordemDaFase(a.fase_id) - ordemDaFase(b.fase_id)),
    insumos: copiar(daObra(t.insumos)).sort((a, b) => a.nome.localeCompare(b.nome)),
  })
}

// Confere a linha e que fase, torre e insumo são desta obra. Devolve os campos prontos.
function linhaDoOrcamento({ fase_id, torre_id, categoria, insumo_id, quantidade_prevista, valor_previsto }) {
  const linha = {
    fase_id, torre_id: vazio(torre_id), categoria, insumo_id: categoria === 'Material' ? vazio(insumo_id) : null,
    quantidade_prevista: vazio(quantidade_prevista) == null ? null : Number(quantidade_prevista), valor_previsto: Number(valor_previsto),
  }
  const erro = validarLinhaDoOrcamento(linha)
  if (erro) return { erro }
  if (!achar(t.fases, linha.fase_id)) return { erro: 'Fase não encontrada nesta obra.' }
  const torre = linha.torre_id && achar(t.torres, linha.torre_id)
  if (linha.torre_id && (!torre || torre.fase_id !== linha.fase_id)) return { erro: 'Esta torre não é da fase escolhida.' }
  if (linha.insumo_id && !achar(t.insumos, linha.insumo_id)) return { erro: 'Insumo não encontrado nesta obra.' }
  return { linha }
}

export function salvarLinhaDoOrcamento({ id, ...valores }) {
  const sem = negado(pode.editarOrcamento)
  if (sem) return falha(sem)
  const { linha, erro } = linhaDoOrcamento(valores)
  if (erro) return falha(erro)
  if (id) {
    const existente = achar(t.orcamentos, id)
    if (!existente) return falha('Linha não encontrada nesta obra.')
    return resposta({ ...Object.assign(existente, linha) })
  }
  return resposta({ ...inserir(t.orcamentos, 'or', linha) })
}

export function excluirLinhaDoOrcamento(id) {
  const sem = negado(pode.editarOrcamento)
  if (sem) return falha(sem)
  if (!achar(t.orcamentos, id)) return falha('Linha não encontrada nesta obra.')
  remover(t.orcamentos, id)
  return resposta(true)
}

// A planilha é o espelho do orçamento: importar SUBSTITUI todas as linhas da obra,
// para que importar de novo não duplique nada. Ou entra tudo, ou nada.
export function importarOrcamento(linhas) {
  const sem = negado(pode.editarOrcamento)
  if (sem) return falha(sem)
  if (!linhas?.length) return falha('A planilha não tem linhas para importar.')
  const prontas = []
  for (const [n, valores] of linhas.entries()) {
    const { linha, erro } = linhaDoOrcamento(valores)
    if (erro) return falha(`Linha ${n + 2}: ${erro}`)
    prontas.push(linha)
  }
  for (const antiga of daObra(t.orcamentos)) remover(t.orcamentos, antiga.id)
  for (const linha of prontas) inserir(t.orcamentos, 'or', linha)
  return resposta({ importadas: prontas.length })
}

function resumoDaObra(desde = null) {
  return resumoFinanceiro({
    fases: copiar(daObra(t.fases)).sort((a, b) => a.ordem - b.ordem),
    torres: copiar(daObra(t.torres)).sort((a, b) => a.ordem - b.ordem),
    orcamentos: daObra(t.orcamentos), contratos: daObra(t.contratos), itens: daObra(t.contrato_itens),
    medicoes: daObra(t.medicoes), notas: daObra(t.notas), desde,
  })
}

// Gerente e planejador: tudo. Administrativo: só os totais de notas por fase;
// nada de receita, contrato ou medição sai daqui para ele.
export function carregarFinanceiro(desde = null) {
  if (usuario && pode.verFinanceiro(usuario.role)) {
    const contratos = daObra(t.contratos)
    const itens = daObra(t.contrato_itens)
    return resposta({
      completo: true,
      fases: resumoDaObra(desde),
      temOrcamento: daObra(t.orcamentos).length > 0,
      porEmpreiteiro: contratos.map((c) => ({
        contrato_id: c.id, numero: c.numero, empreiteiro_id: c.empreiteiro_id, status: c.status,
        ...resumoDoContrato(c, itens, daObra(t.medicoes), daObra(t.avancos), contratos),
      })),
    })
  }
  const sem = negado(pode.verFinanceiroDeNotas)
  if (sem) return falha(sem)
  return resposta({
    completo: false,
    fases: resumoDeNotas({ fases: copiar(daObra(t.fases)).sort((a, b) => a.ordem - b.ordem), notas: daObra(t.notas), desde }),
  })
}

// ---------- Cronograma de suprimentos (data e quantidade, nenhum valor) ----------
// Mora no banco quando há conexão (noBanco). Insumos, fornecedores, fases e
// torres continuam nos dados de exemplo: a linha guarda o código traduzido.

// Acha a linha da obra em uso: no banco ou nos dados de exemplo. Só as
// gravações usam, por isso a falha de rede aqui diz que não salvou.
async function lerSuprimento(id) {
  if (!noBanco) return { linha: achar(t.suprimentos, id) || null }
  const { data, error } = await chamar(() => supabase.from('suprimentos').select('*')
    .eq('obra_id', paraBanco(obraAtual)).eq('id', paraBanco(id)).maybeSingle())
  if (error) return { erro: erroDoBanco(error) }
  return { linha: data ? linhaDoBanco(data) : null }
}

// Grava as mudanças numa linha que já existe. Devolve { data, erro }.
async function mudarSuprimento(linha, mudancas) {
  if (!noBanco) return resposta({ ...Object.assign(linha, mudancas) })
  const { data, error } = await chamar(() => supabase.from('suprimentos').update(linhaParaBanco(soColunas('suprimentos', mudancas)))
    .eq('obra_id', paraBanco(obraAtual)).eq('id', paraBanco(linha.id)).select().single())
  if (error) return falha(erroDoBanco(error))
  return resposta(linhaDoBanco(data))
}

// Os suprimentos da obra em uso: do banco, quando há .env.local; senão, dos dados de exemplo.
async function lerSuprimentosDaObra() {
  if (!noBanco) return resposta(copiar(daObra(t.suprimentos)))
  const { data, error } = await chamar(() => supabase.from('suprimentos').select('*').eq('obra_id', paraBanco(obraAtual)))
  if (error) return falha(erroDoBanco(error, ERRO_AO_CARREGAR))
  return resposta(data.map(linhaDoBanco))
}

export async function carregarSuprimentos() {
  const sem = negado(pode.verSuprimentos)
  if (sem) return falha(sem)
  const lidos = await lerSuprimentosDaObra()
  if (lidos.erro) return falha(lidos.erro)
  return resposta({
    suprimentos: lidos.data,
    insumos: copiar(daObra(t.insumos)).sort((a, b) => a.nome.localeCompare(b.nome)),
    // Só o nome: o cronograma não carrega nada de nota nem de preço.
    fornecedores: daObra(t.fornecedores).map((f) => ({ id: f.id, nome: f.nome })).sort((a, b) => a.nome.localeCompare(b.nome)),
  })
}

// Monta a linha a partir do formulário e confere que fase, torre, pavimento e
// insumo são desta obra. O insumo novo só é criado depois de tudo conferido.
function linhaDoSuprimento(v) {
  const doInsumo = v.tipo === 'Insumo por torre'
  const novoInsumo = doInsumo && !v.insumo_id ? (v.novo_insumo || '').trim() : ''
  const linha = {
    tipo: v.tipo,
    insumo_id: doInsumo ? vazio(v.insumo_id) : null,
    quantidade: doInsumo && vazio(v.quantidade) != null ? Number(v.quantidade) : null,
    descricao: doInsumo ? null : vazio((v.descricao || '').trim()),
    fase_id: vazio(v.fase_id), torre_id: vazio(v.torre_id), pavimento_id: vazio(v.pavimento_id),
    data_necessidade: vazio(v.data_necessidade),
    prazo_entrega_dias: vazio(v.prazo_entrega_dias) == null ? null : Number(v.prazo_entrega_dias),
    observacao: vazio((v.observacao || '').trim()),
  }
  if (novoInsumo && !(v.unidade || '').trim()) return { erro: 'Informe a unidade do insumo novo (kg, saco, m³, un…).' }
  const erro = validarSuprimento({ ...linha, insumo_id: linha.insumo_id || (novoInsumo ? 'novo' : null) })
  if (erro) return { erro }
  if (!achar(t.fases, linha.fase_id)) return { erro: 'Fase não encontrada nesta obra.' }
  const torre = linha.torre_id && achar(t.torres, linha.torre_id)
  if (linha.torre_id && (!torre || torre.fase_id !== linha.fase_id)) return { erro: 'Esta torre não é da fase escolhida.' }
  const pavimento = linha.pavimento_id && achar(t.pavimentos, linha.pavimento_id)
  if (linha.pavimento_id && (!pavimento || pavimento.torre_id !== linha.torre_id)) return { erro: 'Este pavimento não é da torre escolhida.' }
  if (linha.insumo_id && !achar(t.insumos, linha.insumo_id)) return { erro: 'Insumo não encontrado nesta obra.' }
  if (novoInsumo) linha.insumo_id = acharOuCriar(t.insumos, 'in', null, novoInsumo, { unidade: v.unidade.trim() }).id
  return { linha }
}

// Sem id cria (entra como A pedir); com id edita. Depois de Pedido feito, só
// necessidade, prazo e observação mudam; linha Entregue não muda.
export async function salvarSuprimento({ id, ...valores }) {
  const sem = negado(pode.planejarSuprimento)
  if (sem) return falha(sem)
  if (!id) {
    const { linha, erro } = linhaDoSuprimento(valores)
    if (erro) return falha(erro)
    const nova = {
      ...linha, fornecedor_id: null, data_pedido: null, data_prometida: null, data_chegada: null, observacao_chegada: null,
      criado_por_id: usuario.id, criado_em: hoje(), pedido_por_id: null, chegada_por_id: null,
    }
    if (!noBanco) return resposta({ ...inserir(t.suprimentos, 'su', nova) })
    const { data, error } = await chamar(() => supabase.from('suprimentos')
      .insert(linhaParaBanco(soColunas('suprimentos', { ...nova, obra_id: obraAtual }))).select().single())
    if (error) return falha(erroDoBanco(error))
    return resposta(linhaDoBanco(data))
  }
  const { linha: existente, erro: semLinha } = await lerSuprimento(id)
  if (semLinha) return falha(semLinha)
  if (!existente) return falha('Suprimento não encontrado nesta obra.')
  const etapa = etapaDoSuprimento(existente)
  if (etapa === 'Entregue') return falha('Este suprimento já chegou. Desfaça a chegada para corrigir.')
  const base = etapa === 'Pedido feito'
    ? { ...existente, ...Object.fromEntries(CAMPOS_SEMPRE_EDITAVEIS.map((c) => [c, valores[c]])) }
    : valores
  const { linha, erro } = linhaDoSuprimento(base)
  if (erro) return falha(erro)
  return mudarSuprimento(existente, linha)
}

export async function excluirSuprimento(id) {
  const sem = negado(pode.apagarSuprimento)
  if (sem) return falha(sem)
  const { linha: existente, erro } = await lerSuprimento(id)
  if (erro) return falha(erro)
  if (!existente) return falha('Suprimento não encontrado nesta obra.')
  if (etapaDoSuprimento(existente) !== 'A pedir') return falha('Só se exclui suprimento ainda a pedir. Desfaça o pedido antes.')
  if (!noBanco) {
    remover(t.suprimentos, id)
    return resposta(true)
  }
  const { error } = await chamar(() => supabase.from('suprimentos').delete().eq('obra_id', paraBanco(obraAtual)).eq('id', paraBanco(id)))
  if (error) return falha(erroDoBanco(error))
  return resposta(true)
}

export async function registrarPedido(id, { fornecedor_id, novo_fornecedor, data_pedido, data_prometida }) {
  const sem = negado(pode.registrarPedido)
  if (sem) return falha(sem)
  const { linha: s, erro: semLinha } = await lerSuprimento(id)
  if (semLinha) return falha(semLinha)
  if (!s) return falha('Suprimento não encontrado nesta obra.')
  const erro = validarPedido(s, { data_pedido, data_prometida }, hoje())
  if (erro) return falha(erro)
  if (!fornecedor_id && !(novo_fornecedor || '').trim()) return falha('Escolha um fornecedor da lista ou escreva o nome de um novo.')
  const fornecedor = acharOuCriar(t.fornecedores, 'fo', fornecedor_id, novo_fornecedor, { cnpj: null })
  if (!fornecedor) return falha('Fornecedor não encontrado nesta obra.')
  return mudarSuprimento(s, { fornecedor_id: fornecedor.id, data_pedido, data_prometida, pedido_por_id: usuario.id })
}

// Volta para A pedir, para corrigir pedido registrado por engano.
export async function desfazerPedido(id) {
  const sem = negado(pode.registrarPedido)
  if (sem) return falha(sem)
  const { linha: s, erro } = await lerSuprimento(id)
  if (erro) return falha(erro)
  if (!s) return falha('Suprimento não encontrado nesta obra.')
  if (etapaDoSuprimento(s) !== 'Pedido feito') return falha('Só se desfaz o pedido de linha com pedido feito e sem chegada.')
  return mudarSuprimento(s, { fornecedor_id: null, data_pedido: null, data_prometida: null, pedido_por_id: null })
}

export async function registrarChegada(id, { data_chegada, observacao }) {
  const sem = negado(pode.registrarChegada)
  if (sem) return falha(sem)
  const { linha: s, erro: semLinha } = await lerSuprimento(id)
  if (semLinha) return falha(semLinha)
  if (!s) return falha('Suprimento não encontrado nesta obra.')
  const erro = validarChegada(s, { data_chegada }, hoje())
  if (erro) return falha(erro)
  return mudarSuprimento(s, { data_chegada, observacao_chegada: vazio((observacao || '').trim()), chegada_por_id: usuario.id })
}

export async function desfazerChegada(id) {
  const sem = negado(pode.registrarChegada)
  if (sem) return falha(sem)
  const { linha: s, erro } = await lerSuprimento(id)
  if (erro) return falha(erro)
  if (!s) return falha('Suprimento não encontrado nesta obra.')
  if (etapaDoSuprimento(s) !== 'Entregue') return falha('Este suprimento ainda não chegou.')
  return mudarSuprimento(s, { data_chegada: null, observacao_chegada: null, chegada_por_id: null })
}
