// CAMADA DE DADOS: a única porta de entrada dos dados. Nenhuma tela lê o
// mockData nem o Supabase direto.
//
// MULTI-OBRA: a obra em uso é guardada aqui (definirObraAtual) e TODA função
// lê com `daObra`/`achar` e grava com `inserir`, que carimbam o obra_id por
// dentro. As telas nunca passam obra_id, e por isso nenhuma consegue esquecer
// o filtro nem gravar na obra errada.
//
// Hoje o miolo trabalha numa cópia dos dados de exemplo, em memória: o que se
// grava vale até recarregar a página. Na etapa do Supabase, troca-se só o
// miolo de cada função; os nomes e o formato { data, erro } não mudam.
import * as mock from './mockData.js'
import { pode } from './perfis.js'
import { resumoDoContrato, valorDaMedicao } from './medicao.js'
import { previstoDeInsumos, resumoDeNotas, resumoFinanceiro, validarLinhaDoOrcamento } from './financeiro.js'
import { entradasDaNota, validarMovimento } from './estoque.js'
import { CAMPOS_SEMPRE_EDITAVEIS, etapaDoSuprimento, validarChegada, validarPedido, validarSuprimento } from './suprimentos.js'
import {
  avancoEditavel, diarioEditavel, medicaoEditavel, podeEntrarNaMedicao, transicaoDaMedicao,
  transicaoDoAvanco, transicaoDoDiario, validarAtividade, validarAvanco, validarCiclo, validarObra,
  conferirRecebimento, notaEditavel, totalDaNota, transicaoDaNota,
} from './fluxos.js'

const copiar = (lista) => lista.map((linha) => ({ ...linha }))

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

// ---------- Entrada e obras ----------

export function listarUsuariosDeExemplo() {
  return resposta(copiar(t.profiles))
}

export function buscarPerfil(profileId) {
  const perfil = t.profiles.find((p) => p.id === profileId)
  return perfil ? resposta({ ...perfil }) : falha('Usuário não encontrado.')
}

// Só as obras em que a pessoa está em `membros`.
export function listarObrasDoUsuario(profileId) {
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

export function carregarPainel() {
  return resposta({
    avancos: copiar(daObra(t.avancos)),
    contratos: copiar(daObra(t.contratos)),
    itens: copiar(daObra(t.contrato_itens)),
    restricoes: copiar(daObra(t.restricoes).filter((r) => r.status === 'Aberta')),
    diarios: copiar(daObra(t.diarios)),
    efetivos: copiar(daObra(t.diario_efetivos)),
    // Bloco 4 só para quem vê a saúde financeira.
    financeiro: usuario && pode.verFinanceiro(usuario.role) ? resumoDaObra() : null,
  })
}

// ---------- Avanço e ciclo ----------

export function listarAvancosDaTorre(torreId) {
  return resposta(copiar(daObra(t.avancos).filter((a) => a.torre_id === torreId)))
}

export function carregarPavimento(pavimentoId) {
  return resposta({
    avancos: copiar(daObra(t.avancos).filter((a) => a.pavimento_id === pavimentoId)),
    fotos: copiar(daObra(t.fotos).filter((f) => f.pavimento_id === pavimentoId)),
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

export function carregarProgramacao() {
  return resposta({
    atividades: copiar(daObra(t.atividades_semana)),
    restricoes: copiar(daObra(t.restricoes)),
  })
}

export function salvarAtividade({ semana_inicio, torre_id, pavimento_id, servico_id, empreiteiro_id }) {
  const sem = negado(pode.programarSemana)
  if (sem) return falha(sem)
  return resposta(inserir(t.atividades_semana, 'at', {
    semana_inicio, torre_id, pavimento_id: vazio(pavimento_id), servico_id, empreiteiro_id: vazio(empreiteiro_id), status: 'Programada', causa: null,
  }))
}

export function mudarStatusDaAtividade(atividadeId, status, causa) {
  const sem = negado(pode.criarRestricao)
  if (sem) return falha(sem)
  const atividade = achar(t.atividades_semana, atividadeId)
  if (!atividade) return falha('Atividade não encontrada nesta obra.')
  const nova = { ...atividade, status, causa: status === 'Não concluída' ? vazio(causa) : null }
  const invalido = validarAtividade(nova)
  if (invalido) return falha(invalido)
  Object.assign(atividade, nova)
  return resposta({ ...atividade })
}

export function salvarRestricao({ tipo, torre_id, pavimento_id, servico_id, descricao, responsavel_id, data_prometida }) {
  const sem = negado(pode.criarRestricao)
  if (sem) return falha(sem)
  return resposta(inserir(t.restricoes, 'r', {
    torre_id, pavimento_id: vazio(pavimento_id), servico_id: vazio(servico_id), tipo, descricao, data_abertura: hoje(),
    responsavel_id, data_prometida: vazio(data_prometida), data_remocao: null, status: 'Aberta', criado_por_id: usuario.id,
  }))
}

export function removerRestricao(restricaoId) {
  const sem = negado(pode.removerRestricao)
  if (sem) return falha(sem)
  const restricao = achar(t.restricoes, restricaoId)
  if (!restricao) return falha('Restrição não encontrada nesta obra.')
  restricao.status = 'Removida'
  restricao.data_remocao = hoje()
  return resposta({ ...restricao })
}

// ---------- Diário ----------

export function listarDiarios() {
  const efetivos = daObra(t.diario_efetivos)
  const fotos = daObra(t.fotos)
  const servicos = daObra(t.diario_servicos)
  const lista = daObra(t.diarios)
    .map((d) => {
      const doDia = fotos.filter((f) => f.diario_id === d.id)
      return {
        ...d,
        efetivo_total: efetivos.filter((e) => e.diario_id === d.id).reduce((s, e) => s + e.quantidade, 0),
        total_fotos: doDia.length,
        // Para a lista: as 4 fotos mais novas e os serviços do dia, sem carregar o diário inteiro.
        miniaturas: copiar(doDia.slice(-4).reverse()),
        servicos: copiar(servicos.filter((s) => s.diario_id === d.id)),
      }
    })
    .sort((a, b) => (a.data < b.data ? 1 : -1))
  return resposta(lista)
}

export function carregarDiario(diarioId) {
  const diario = achar(t.diarios, diarioId)
  if (!diario) return falha('Diário não encontrado nesta obra.')
  return resposta({
    diario: { ...diario },
    efetivos: copiar(daObra(t.diario_efetivos).filter((e) => e.diario_id === diarioId)),
    servicos: copiar(daObra(t.diario_servicos).filter((s) => s.diario_id === diarioId)),
    fotos: copiar(daObra(t.fotos).filter((f) => f.diario_id === diarioId)),
  })
}

// Um diário por obra por dia: se o de hoje já existe, devolve o que existe.
export function abrirDiarioDeHoje() {
  const sem = negado(pode.lancarDiario)
  if (sem) return falha(sem)
  const existente = daObra(t.diarios).find((d) => d.data === hoje())
  if (existente) return resposta({ ...existente })
  return resposta(inserir(t.diarios, 'd', {
    data: hoje(), clima_manha: 'Sol', clima_tarde: 'Sol', ocorrencias: null, status: 'Rascunho', autor_id: usuario.id, revisado_por_id: null,
  }))
}

// Acha o diário e confere se ainda dá para mexer nele.
function diarioAberto(diarioId) {
  const sem = negado(pode.lancarDiario)
  if (sem) return { erro: sem }
  const diario = achar(t.diarios, diarioId)
  if (!diario) return { erro: 'Diário não encontrado nesta obra.' }
  if (!diarioEditavel(diario)) return { erro: 'Este diário já foi enviado e não pode mais ser alterado.' }
  return { diario }
}

export function salvarDiario(diarioId, { clima_manha, clima_tarde, ocorrencias }) {
  const { diario, erro } = diarioAberto(diarioId)
  if (erro) return falha(erro)
  Object.assign(diario, { clima_manha, clima_tarde, ocorrencias: vazio(ocorrencias) })
  return resposta({ ...diario })
}

export function adicionarEfetivo(diarioId, { empreiteiro_id, torre_id, quantidade }) {
  const { erro } = diarioAberto(diarioId)
  if (erro) return falha(erro)
  if (!(Number(quantidade) > 0)) return falha('O efetivo precisa ser maior que zero.')
  return resposta(inserir(t.diario_efetivos, 'ef', { diario_id: diarioId, empreiteiro_id, torre_id, quantidade: Math.round(Number(quantidade)) }))
}

export function adicionarServicoDoDia(diarioId, { torre_id, pavimento_id, servico_id, empreiteiro_id, descricao }) {
  const { erro } = diarioAberto(diarioId)
  if (erro) return falha(erro)
  return resposta(inserir(t.diario_servicos, 'ds', {
    diario_id: diarioId, torre_id, pavimento_id: vazio(pavimento_id), servico_id, empreiteiro_id: vazio(empreiteiro_id), descricao: vazio(descricao),
  }))
}

export function adicionarFoto(diarioId, { torre_id, pavimento_id, servico_id, legenda, url }) {
  const { erro } = diarioAberto(diarioId)
  if (erro) return falha(erro)
  return resposta(inserir(t.fotos, 'f', {
    diario_id: diarioId, torre_id, pavimento_id: vazio(pavimento_id), servico_id: vazio(servico_id), url: url || '', legenda: vazio(legenda), publicada: false,
  }))
}

// tabela: 'diario_efetivos' | 'diario_servicos' | 'fotos'
export function removerDoDiario(diarioId, tabela, id) {
  const { erro } = diarioAberto(diarioId)
  if (erro) return falha(erro)
  if (!['diario_efetivos', 'diario_servicos', 'fotos'].includes(tabela)) return falha('Tabela inválida.')
  remover(t[tabela], id)
  return resposta(true)
}

export function mudarStatusDoDiario(diarioId, acao) {
  const sem = negado(acao === 'enviar' ? pode.lancarDiario : pode.revisarDiario)
  if (sem) return falha(sem)
  const diario = achar(t.diarios, diarioId)
  if (!diario) return falha('Diário não encontrado nesta obra.')
  const linhas = daObra(t.diario_efetivos).filter((e) => e.diario_id === diarioId).length
  const { status, erro } = transicaoDoDiario(diario, acao, linhas)
  if (erro) return falha(erro)
  diario.status = status
  diario.revisado_por_id = status === 'Revisado' ? usuario.id : null
  return resposta({ ...diario })
}

// A chave de publicar foto continua valendo mesmo com o diário revisado.
export function alternarPublicacaoDaFoto(fotoId) {
  const sem = negado(pode.publicarFoto)
  if (sem) return falha(sem)
  const foto = achar(t.fotos, fotoId)
  if (!foto) return falha('Foto não encontrada nesta obra.')
  foto.publicada = !foto.publicada
  return resposta({ ...foto })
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

export function salvarContrato({ empreiteiro_id, numero, data_inicio }) {
  const sem = negado(pode.alterarEstrutura)
  if (sem) return falha(sem)
  if (daObra(t.contratos).some((c) => c.numero.toUpperCase() === numero.trim().toUpperCase())) return falha('Já existe um contrato com este número nesta obra.')
  return resposta(inserir(t.contratos, 'c', { empreiteiro_id, numero: numero.trim(), data_inicio, status: 'Ativo' }))
}

export function salvarItemDoContrato(contratoId, { servico_id, torre_id, preco_unitario, quantidade_contratada }) {
  const sem = negado(pode.alterarEstrutura)
  if (sem) return falha(sem)
  if (!achar(t.contratos, contratoId)) return falha('Contrato não encontrado nesta obra.')
  if (daObra(t.contrato_itens).some((i) => i.contrato_id === contratoId && i.servico_id === servico_id && i.torre_id === torre_id)) {
    return falha('Este contrato já tem este serviço nesta torre.')
  }
  if (!(Number(preco_unitario) > 0) || !(Number(quantidade_contratada) > 0)) return falha('Preço e quantidade precisam ser maiores que zero.')
  return resposta(inserir(t.contrato_itens, 'i', {
    contrato_id: contratoId, servico_id, torre_id, preco_unitario: Number(preco_unitario), quantidade_contratada: Number(quantidade_contratada),
  }))
}

export function criarMedicao(contratoId, { periodo_inicio, periodo_fim }) {
  const sem = negado(pode.prepararMedicao)
  if (sem) return falha(sem)
  if (!achar(t.contratos, contratoId)) return falha('Contrato não encontrado nesta obra.')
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
  if (avanco.medicao_id === medicaoId) {
    avanco.medicao_id = null
  } else if (podeEntrarNaMedicao(avanco, achar(t.contratos, medicao.contrato_id))) {
    avanco.medicao_id = medicaoId
  } else {
    return falha('Este avanço não pode entrar nesta medição.')
  }
  return resposta({ ...avanco })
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
  const { status, erro } = transicaoDaMedicao(medicao, acao, { avancosIncluidos: incluidos.length, motivo })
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
export function salvarObra({ id, nome, codigo, grupo, endereco, cliente, data_inicio, data_meta_entrega, situacao }) {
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
    Object.assign(t.obras.find((o) => o.id === id), dados)
    return resposta({ ...dados })
  }
  const obra = { ...dados, id: novoId('o') }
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

export function carregarSuprimentos() {
  const sem = negado(pode.verSuprimentos)
  if (sem) return falha(sem)
  return resposta({
    suprimentos: copiar(daObra(t.suprimentos)),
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
export function salvarSuprimento({ id, ...valores }) {
  const sem = negado(pode.planejarSuprimento)
  if (sem) return falha(sem)
  if (!id) {
    const { linha, erro } = linhaDoSuprimento(valores)
    if (erro) return falha(erro)
    return resposta({ ...inserir(t.suprimentos, 'su', {
      ...linha, fornecedor_id: null, data_pedido: null, data_prometida: null, data_chegada: null, observacao_chegada: null,
      criado_por_id: usuario.id, criado_em: hoje(), pedido_por_id: null, chegada_por_id: null,
    }) })
  }
  const existente = achar(t.suprimentos, id)
  if (!existente) return falha('Suprimento não encontrado nesta obra.')
  const etapa = etapaDoSuprimento(existente)
  if (etapa === 'Entregue') return falha('Este suprimento já chegou. Desfaça a chegada para corrigir.')
  const pedido = etapa === 'Pedido feito'
  const base = pedido
    ? { ...existente, ...Object.fromEntries(CAMPOS_SEMPRE_EDITAVEIS.map((c) => [c, valores[c]])) }
    : valores
  const { linha, erro } = linhaDoSuprimento(base)
  if (erro) return falha(erro)
  return resposta({ ...Object.assign(existente, linha) })
}

export function excluirSuprimento(id) {
  const sem = negado(pode.planejarSuprimento)
  if (sem) return falha(sem)
  const existente = achar(t.suprimentos, id)
  if (!existente) return falha('Suprimento não encontrado nesta obra.')
  if (etapaDoSuprimento(existente) !== 'A pedir') return falha('Só se exclui suprimento ainda a pedir. Desfaça o pedido antes.')
  remover(t.suprimentos, id)
  return resposta(true)
}

export function registrarPedido(id, { fornecedor_id, novo_fornecedor, data_pedido, data_prometida }) {
  const sem = negado(pode.registrarPedido)
  if (sem) return falha(sem)
  const s = achar(t.suprimentos, id)
  if (!s) return falha('Suprimento não encontrado nesta obra.')
  const erro = validarPedido(s, { data_pedido, data_prometida }, hoje())
  if (erro) return falha(erro)
  if (!fornecedor_id && !(novo_fornecedor || '').trim()) return falha('Escolha um fornecedor da lista ou escreva o nome de um novo.')
  const fornecedor = acharOuCriar(t.fornecedores, 'fo', fornecedor_id, novo_fornecedor, { cnpj: null })
  if (!fornecedor) return falha('Fornecedor não encontrado nesta obra.')
  Object.assign(s, { fornecedor_id: fornecedor.id, data_pedido, data_prometida, pedido_por_id: usuario.id })
  return resposta({ ...s })
}

// Volta para A pedir, para corrigir pedido registrado por engano.
export function desfazerPedido(id) {
  const sem = negado(pode.registrarPedido)
  if (sem) return falha(sem)
  const s = achar(t.suprimentos, id)
  if (!s) return falha('Suprimento não encontrado nesta obra.')
  if (etapaDoSuprimento(s) !== 'Pedido feito') return falha('Só se desfaz o pedido de linha com pedido feito e sem chegada.')
  Object.assign(s, { fornecedor_id: null, data_pedido: null, data_prometida: null, pedido_por_id: null })
  return resposta({ ...s })
}

export function registrarChegada(id, { data_chegada, observacao }) {
  const sem = negado(pode.registrarChegada)
  if (sem) return falha(sem)
  const s = achar(t.suprimentos, id)
  if (!s) return falha('Suprimento não encontrado nesta obra.')
  const erro = validarChegada(s, { data_chegada }, hoje())
  if (erro) return falha(erro)
  Object.assign(s, { data_chegada, observacao_chegada: vazio((observacao || '').trim()), chegada_por_id: usuario.id })
  return resposta({ ...s })
}

export function desfazerChegada(id) {
  const sem = negado(pode.registrarChegada)
  if (sem) return falha(sem)
  const s = achar(t.suprimentos, id)
  if (!s) return falha('Suprimento não encontrado nesta obra.')
  if (etapaDoSuprimento(s) !== 'Entregue') return falha('Este suprimento ainda não chegou.')
  Object.assign(s, { data_chegada: null, observacao_chegada: null, chegada_por_id: null })
  return resposta({ ...s })
}
