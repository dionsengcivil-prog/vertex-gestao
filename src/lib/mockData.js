// ============================================================
// DADOS DE EXEMPLO (de mentira) para ver o app sem banco.
// Os nomes de campo são os mesmos das tabelas do PRD-BACKEND, para a troca
// pelo Supabase ser só trocar o miolo de dados.js. Na etapa do banco, estes
// dados viram a carga inicial ("seed").
//
// DUAS OBRAS, de propósito, e diferentes entre si: a o1 é a completa; a o2
// tem pouca coisa. Tela que só funciona com uma obra aparece quebrada aqui.
// ============================================================
import { somarDias } from './datas.js'

// A chave por módulo: false = o módulo lê e grava no banco (quando há .env.local).
// Obras e Suprimentos foram os primeiros; os outros continuam nestes dados de exemplo.
export const USAR_MOCK_SUPRIMENTOS = false
// Planejamento (EAP, restrições e calendário) mora no banco quando há .env.local.
export const USAR_MOCK_PLANEJAMENTO = false
// Qualidade (pendências, FVS e Gemba Walk) mora no banco quando há .env.local.
export const USAR_MOCK_QUALIDADE = false
// Programação (atividades da semana e restrições) e Diário (diário, efetivo, serviços e fotos) moram no banco quando há .env.local.
export const USAR_MOCK_PROGRAMACAO = false
export const USAR_MOCK_DIARIO = false

// "Hoje" dos dados de exemplo. Com o banco, passa a ser a data real.
export const HOJE_MOCK = '2026-11-13'

export const mockProfiles = [
  { id: 'p1', nome: 'Gerente de Exemplo', email: 'gerente@exemplo.test', role: 'gerente', ativo: true },
  { id: 'p2', nome: 'Planejador de Exemplo', email: 'planejador@exemplo.test', role: 'planejador', ativo: true },
  { id: 'p3', nome: 'Assistente de Exemplo', email: 'assistente@exemplo.test', role: 'assistente', ativo: true },
  { id: 'p4', nome: 'Administrativo de Exemplo', email: 'administrativo@exemplo.test', role: 'administrativo', ativo: true },
  { id: 'p5', nome: 'Almoxarife de Exemplo', email: 'almoxarife@exemplo.test', role: 'almoxarife', ativo: true },
  { id: 'p6', nome: 'Mestre de Exemplo', email: 'mestre@exemplo.test', role: 'mestre', ativo: true },
  { id: 'p7', nome: 'Diretoria de Exemplo', email: 'diretoria@exemplo.test', role: 'diretoria', ativo: true },
  { id: 'p8', nome: 'Cliente de Exemplo', email: 'cliente@exemplo.test', role: 'cliente', ativo: true },
  { id: 'p9', nome: 'Pessoa Nova', email: 'novo@exemplo.test', role: 'pendente', ativo: true },
]

export const mockGrupos = [
  { id: 'g1', nome: 'Residencial Modelo' },
  { id: 'g2', nome: 'Habitacional Modelo' },
]

export const mockObras = [
  { id: 'o1', grupo_contrato_id: 'g1', nome: 'Residencial Modelo', codigo: 'RM-01', endereco: 'Av. das Palmeiras, 1200', cliente: 'Incorporadora Modelo S.A.', data_inicio: '2025-03-10', data_meta_entrega: '2028-06-30', situacao: 'Em andamento' },
  { id: 'o2', grupo_contrato_id: 'g2', nome: 'Condomínio Modelo II', codigo: 'CM-02', endereco: 'Rua dos Ipês, 450', cliente: 'Habitacional Modelo Ltda.', data_inicio: '2026-09-01', data_meta_entrega: '2027-12-20', situacao: 'Em andamento' },
]

// Todos na o1; só gerente e planejador também na o2.
export const mockMembros = [
  ...['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'].map((p) => ({ id: `m-o1-${p}`, obra_id: 'o1', profile_id: p })),
  { id: 'm-o2-p1', obra_id: 'o2', profile_id: 'p1' },
  { id: 'm-o2-p2', obra_id: 'o2', profile_id: 'p2' },
  // Só o almoxarife confere recebimento: sem ele a nota da obra não sai de Lançada.
  { id: 'm-o2-p5', obra_id: 'o2', profile_id: 'p5' },
]

export const mockFases = [
  { id: 'f1', obra_id: 'o1', nome: 'Fase 1', centro_custo: 'CC-001', ordem: 1 },
  { id: 'f2', obra_id: 'o1', nome: 'Fase 2', centro_custo: 'CC-002', ordem: 2 },
  { id: 'f3', obra_id: 'o2', nome: 'Fase única', centro_custo: 'CC-010', ordem: 1 },
]

const torre = (id, obra_id, fase_id, nome, tipo, ordem, meta_lajes_mes = 4) => ({
  id, obra_id, fase_id, nome, tipo, ordem, meta_ciclo_dias: 7, meta_lajes_mes, status: 'Ativa',
})

export const mockTorres = [
  torre('t1', 'o1', 'f1', 'Torre 1', 'Torre', 1),
  torre('t2', 'o1', 'f1', 'Torre 2', 'Torre', 2),
  torre('ta1', 'o1', 'f1', 'Anexo F1', 'Anexo', 3),
  torre('tg1', 'o1', 'f1', 'Garagem G1', 'Garagem', 4),
  torre('t3', 'o1', 'f2', 'Torre 3', 'Torre', 5),
  torre('t4', 'o1', 'f2', 'Torre 4', 'Torre', 6),
  torre('t5', 'o1', 'f2', 'Torre 5', 'Torre', 7),
  torre('ta2', 'o1', 'f2', 'Anexo F2', 'Anexo', 8),
  torre('ba', 'o2', 'f3', 'Bloco A', 'Torre', 1, 3),
  torre('bb', 'o2', 'f3', 'Bloco B', 'Torre', 2, 3),
  torre('bc', 'o2', 'f3', 'Bloco C', 'Torre', 3, 3),
  torre('bd', 'o2', 'f3', 'Bloco D', 'Torre', 4, 3),
]

// Gera os pavimentos de uma torre: os `feitos` primeiros já concretados, um por
// semana, terminando em `ultimaReal`. `ajustes` sobrescreve pavimentos específicos.
function pavimentos(obra_id, torre_id, total, feitos, ultimaReal, ajustes = {}) {
  const lista = []
  for (let ordem = 1; ordem <= total; ordem++) {
    const p = {
      id: `${torre_id}-p${ordem}`, obra_id, torre_id, nome: `${ordem}º pavimento`, ordem,
      etapa_ciclo: 'Não iniciado',
      data_prevista_pilares: null, data_real_pilares: null,
      data_prevista_laje: null, data_real_laje: null,
      data_prevista_concretagem: null, data_real_concretagem: null,
    }
    if (ordem <= feitos) {
      const real = somarDias(ultimaReal, -7 * (feitos - ordem))
      Object.assign(p, {
        etapa_ciclo: 'Concretado',
        data_prevista_pilares: somarDias(real, -6), data_real_pilares: somarDias(real, -6),
        data_prevista_laje: somarDias(real, -3), data_real_laje: somarDias(real, -3),
        data_prevista_concretagem: real, data_real_concretagem: real,
      })
    }
    lista.push(Object.assign(p, ajustes[ordem] || {}))
  }
  return lista
}

export const mockPavimentos = [
  ...pavimentos('o1', 't1', 24, 13, '2026-11-07', {
    13: { data_prevista_concretagem: '2026-11-06' },
    14: { etapa_ciclo: 'Laje', data_prevista_pilares: '2026-11-09', data_real_pilares: '2026-11-09', data_prevista_laje: '2026-11-12', data_real_laje: '2026-11-12', data_prevista_concretagem: '2026-11-14' },
    15: { data_prevista_concretagem: '2026-11-21' },
  }),
  ...pavimentos('o1', 't2', 24, 11, '2026-11-10', {
    11: { data_prevista_concretagem: '2026-11-05' },
    12: { etapa_ciclo: 'Pilares e escada', data_prevista_pilares: '2026-11-10', data_real_pilares: '2026-11-10', data_prevista_concretagem: '2026-11-17' },
  }),
  ...pavimentos('o1', 't3', 24, 0, null, { 1: { data_prevista_concretagem: '2026-11-30' } }),
  ...pavimentos('o1', 't4', 24, 0, null),
  ...pavimentos('o1', 't5', 24, 0, null),
  ...pavimentos('o1', 'ta1', 1, 0, null),
  ...pavimentos('o1', 'tg1', 1, 0, null),
  ...pavimentos('o1', 'ta2', 1, 0, null),
  ...pavimentos('o2', 'ba', 5, 2, '2026-11-05', {
    1: { data_prevista_concretagem: '2026-10-27' },
    3: { etapa_ciclo: 'Laje', data_prevista_pilares: '2026-11-10', data_real_pilares: '2026-11-10', data_prevista_laje: '2026-11-12', data_real_laje: '2026-11-12', data_prevista_concretagem: '2026-11-14' },
  }),
  ...pavimentos('o2', 'bb', 5, 1, '2026-11-06', {
    2: { etapa_ciclo: 'Pilares e escada', data_prevista_pilares: '2026-11-11', data_real_pilares: '2026-11-11', data_prevista_concretagem: '2026-11-18' },
  }),
  ...pavimentos('o2', 'bc', 5, 0, null, { 1: { data_prevista_concretagem: '2026-12-02' } }),
  ...pavimentos('o2', 'bd', 5, 0, null),
]

export const mockServicos = [
  { id: 's1', obra_id: 'o1', nome: 'Forma', unidade: 'm²' },
  { id: 's9', obra_id: 'o1', nome: 'Placas de gesso', unidade: 'm²' },
  { id: 's10', obra_id: 'o1', nome: 'Juntas', unidade: 'm²' },
  { id: 's11', obra_id: 'o1', nome: 'Tabica', unidade: 'm' },
  { id: 's2', obra_id: 'o1', nome: 'Armação', unidade: 'kg' },
  { id: 's3', obra_id: 'o1', nome: 'Concretagem', unidade: 'm³' },
  { id: 's4', obra_id: 'o1', nome: 'Alvenaria', unidade: 'm²' },
  { id: 's5', obra_id: 'o1', nome: 'Contrapiso', unidade: 'm²' },
  { id: 's6', obra_id: 'o1', nome: 'Reboco', unidade: 'm²' },
  { id: 's7', obra_id: 'o2', nome: 'Alvenaria', unidade: 'm²' },
  { id: 's8', obra_id: 'o2', nome: 'Laje', unidade: 'm²' },
]

export const mockEmpreiteiros = [
  { id: 'e1', obra_id: 'o1', nome: 'Estrutural Alfa', cnpj: null },
  { id: 'e2', obra_id: 'o1', nome: 'Formas Beta', cnpj: null },
  { id: 'e3', obra_id: 'o1', nome: 'Alvenaria Gama', cnpj: null },
  { id: 'e4', obra_id: 'o1', nome: 'Acabamentos Delta', cnpj: null },
  { id: 'e5', obra_id: 'o2', nome: 'Alvenaria Sigma', cnpj: null },
  { id: 'e7', obra_id: 'o1', nome: 'Gesso Épsilon', cnpj: null },
  { id: 'e8', obra_id: 'o1', nome: 'Drywall Zeta', cnpj: null },
  { id: 'e9', obra_id: 'o1', nome: 'Pintura Eta', cnpj: null },
  { id: 'e10', obra_id: 'o1', nome: 'Impermeabilização Teta', cnpj: null },
  { id: 'e11', obra_id: 'o1', nome: 'Limpeza Iota', cnpj: null },
  { id: 'e6', obra_id: 'o2', nome: 'Lajes Ômega', cnpj: null },
]

export const mockContratos = [
  { id: 'c1', obra_id: 'o1', empreiteiro_id: 'e1', numero: 'CT-001', descricao: 'Estrutura de concreto', tipo: 'Escopo', valor_global: null, data_inicio: '2025-04-01', status: 'Aprovado / Ativo' },
  { id: 'c2', obra_id: 'o1', empreiteiro_id: 'e2', numero: 'CT-002', descricao: 'Formas e escoramento', tipo: 'Escopo', valor_global: null, data_inicio: '2025-04-01', status: 'Aprovado / Ativo' },
  { id: 'c3', obra_id: 'o1', empreiteiro_id: 'e3', numero: 'CT-003', descricao: 'Alvenaria de vedação', tipo: 'Escopo', valor_global: null, data_inicio: '2026-06-15', status: 'Aprovado / Ativo' },
  { id: 'c4', obra_id: 'o2', empreiteiro_id: 'e5', numero: 'CT-101', descricao: 'Alvenaria estrutural', tipo: 'Escopo', valor_global: null, data_inicio: '2026-09-15', status: 'Aprovado / Ativo' },
  { id: 'c5', obra_id: 'o1', empreiteiro_id: 'e7', numero: 'CT-005', descricao: 'Gesso liso e forro', tipo: 'Global', valor_global: 30000, data_inicio: '2026-08-01', status: 'Aprovado / Ativo' },
  { id: 'c6', obra_id: 'o1', empreiteiro_id: 'e8', numero: 'CT-006', descricao: 'Drywall: placas, juntas e tabica', tipo: 'Escopo', valor_global: null, data_inicio: '2026-09-01', status: 'Aprovado / Ativo' },
  { id: 'c7', obra_id: 'o1', empreiteiro_id: 'e9', numero: 'CT-007', descricao: 'Pintura interna', tipo: null, valor_global: null, data_inicio: '2026-11-13', status: 'Em Elaboração' },
  { id: 'c8', obra_id: 'o1', empreiteiro_id: 'e10', numero: 'CT-008', descricao: 'Impermeabilização dos banheiros', tipo: null, valor_global: null, data_inicio: '2026-11-13', status: 'Enviado p/ Aprovação' },
  { id: 'c9', obra_id: 'o1', empreiteiro_id: 'e11', numero: 'CT-009', descricao: 'Limpeza da obra e entrega', tipo: 'Global', valor_global: 5000, data_inicio: '2026-10-01', status: 'Concluído' },
]

export const mockContratoItens = [
  { id: 'i1', obra_id: 'o1', contrato_id: 'c1', servico_id: 's3', torre_id: 't1', preco_unitario: 95, quantidade_contratada: 4800 },
  { id: 'i2', obra_id: 'o1', contrato_id: 'c1', servico_id: 's3', torre_id: 't2', preco_unitario: 95, quantidade_contratada: 4800 },
  { id: 'i3', obra_id: 'o1', contrato_id: 'c1', servico_id: 's2', torre_id: 't1', preco_unitario: 2.1, quantidade_contratada: 380000 },
  { id: 'i4', obra_id: 'o1', contrato_id: 'c2', servico_id: 's1', torre_id: 't1', preco_unitario: 38, quantidade_contratada: 26000 },
  { id: 'i5', obra_id: 'o1', contrato_id: 'c2', servico_id: 's1', torre_id: 't2', preco_unitario: 38, quantidade_contratada: 26000 },
  { id: 'i6', obra_id: 'o1', contrato_id: 'c3', servico_id: 's4', torre_id: 't1', preco_unitario: 42, quantidade_contratada: 31000 },
  { id: 'i7', obra_id: 'o2', contrato_id: 'c4', servico_id: 's7', torre_id: 'ba', preco_unitario: 36, quantidade_contratada: 9500 },
  { id: 'i8', obra_id: 'o1', contrato_id: 'c6', servico_id: 's9', torre_id: 't1', unidade: 'm2', preco_unitario: 80, quantidade_contratada: 200 },
  { id: 'i9', obra_id: 'o1', contrato_id: 'c6', servico_id: 's10', torre_id: 't1', unidade: 'm2', preco_unitario: 40, quantidade_contratada: 200 },
  { id: 'i10', obra_id: 'o1', contrato_id: 'c6', servico_id: 's11', torre_id: 't1', unidade: 'm', preco_unitario: 120, quantidade_contratada: 50 },
]

export const mockMedicoes = [
  { id: 'md1', obra_id: 'o1', contrato_id: 'c1', numero: 5, periodo_inicio: '2026-10-01', periodo_fim: '2026-10-31', status: 'Aprovada', desconto: 0, valor_total: 823775, observacao: 'Acumulado das medições 1 a 5.', motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: 'p1', aprovado_em: '2026-11-02T14:00:00Z' },
  { id: 'md2', obra_id: 'o1', contrato_id: 'c1', numero: 6, periodo_inicio: '2026-11-01', periodo_fim: '2026-11-10', status: 'Aprovada', desconto: 0, valor_total: 18525, observacao: null, motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: 'p1', aprovado_em: '2026-11-11T13:30:00Z' },
  { id: 'md3', obra_id: 'o1', contrato_id: 'c1', numero: 7, periodo_inicio: '2026-11-11', periodo_fim: '2026-11-13', status: 'Em preparo', desconto: 0, valor_total: null, observacao: null, motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: null, aprovado_em: null },
  { id: 'md4', obra_id: 'o1', contrato_id: 'c2', numero: 4, periodo_inicio: '2026-10-01', periodo_fim: '2026-10-31', status: 'Aprovada', desconto: 0, valor_total: 1012700, observacao: 'Acumulado das medições 1 a 4.', motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: 'p1', aprovado_em: '2026-11-02T14:10:00Z' },
  { id: 'md5', obra_id: 'o1', contrato_id: 'c2', numero: 5, periodo_inicio: '2026-11-01', periodo_fim: '2026-11-10', status: 'Aguardando aprovação', desconto: 0, valor_total: null, observacao: null, motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: null, aprovado_em: null },
  { id: 'md6', obra_id: 'o1', contrato_id: 'c3', numero: 2, periodo_inicio: '2026-09-01', periodo_fim: '2026-10-19', status: 'Aprovada', desconto: 0, valor_total: 268900, observacao: 'Acumulado das medições 1 e 2.', motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: 'p1', aprovado_em: '2026-10-21T10:00:00Z' },
  { id: 'md7', obra_id: 'o1', contrato_id: 'c3', numero: 3, periodo_inicio: '2026-10-20', periodo_fim: '2026-10-31', status: 'Devolvida', desconto: 0, valor_total: null, observacao: null, motivo_devolucao: 'Quantidade do 5º pavimento não confere.', preparado_por_id: 'p2', aprovado_por_id: null, aprovado_em: null },
  { id: 'md8', obra_id: 'o2', contrato_id: 'c4', numero: 2, periodo_inicio: '2026-10-15', periodo_fim: '2026-11-05', status: 'Aprovada', desconto: 0, valor_total: 54000, observacao: 'Acumulado das medições 1 e 2.', motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: 'p1', aprovado_em: '2026-11-06T09:00:00Z' },
  // Drywall (contrato por escopo): 1º boletim aprovado (R$ 12.000); 2º em aprovação (R$ 2.400).
  { id: 'md90', obra_id: 'o1', contrato_id: 'c6', numero: 1, periodo_inicio: '2026-10-01', periodo_fim: '2026-10-31', status: 'Aprovada', desconto: 0, valor_total: 12000, valor_periodo: null, observacao: 'Placas e juntas do 1º ciclo.', motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: 'p1', aprovado_em: '2026-11-02T10:00:00Z' },
  { id: 'md91', obra_id: 'o1', contrato_id: 'c6', numero: 2, periodo_inicio: '2026-11-01', periodo_fim: '2026-11-13', status: 'Aguardando aprovação', desconto: 0, valor_total: null, valor_periodo: null, observacao: null, motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: null, aprovado_em: null },
  // Gesso (contrato global): 1º boletim aprovado em R$ 10.000 (33% do valor de R$ 30.000).
  // Limpeza (contrato global concluído): boletim único, 100% medido.
  { id: 'md93', obra_id: 'o1', contrato_id: 'c9', numero: 1, periodo_inicio: '2026-10-01', periodo_fim: '2026-10-31', status: 'Aprovada', desconto: 0, valor_total: 5000, valor_periodo: 5000, observacao: 'Limpeza e entrega, medição final.', motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: 'p1', aprovado_em: '2026-11-02T15:00:00Z' },
  { id: 'md92', obra_id: 'o1', contrato_id: 'c5', numero: 1, periodo_inicio: '2026-11-01', periodo_fim: '2026-11-13', status: 'Aprovada', desconto: 0, valor_total: 10000, valor_periodo: 10000, observacao: 'Primeiro pagamento do gesso.', motivo_devolucao: null, preparado_por_id: 'p2', aprovado_por_id: 'p1', aprovado_em: '2026-11-12T09:00:00Z' },
]

const avanco = (id, obra_id, torre_id, ordem, servico_id, empreiteiro_id, quantidade, data, status, medicao_id = null) => ({
  id, obra_id, torre_id, pavimento_id: `${torre_id}-p${ordem}`, servico_id, empreiteiro_id, quantidade, data,
  observacao: null, status, lancado_por_id: 'p3', conferido_por_id: status === 'Lançado' ? null : 'p2', medicao_id,
})

export const mockAvancos = [
  avanco('a1', 'o1', 't1', 13, 's3', 'e1', 195, '2026-11-10', 'Medido', 'md2'),
  avanco('a2', 'o1', 't1', 14, 's1', 'e2', 1050, '2026-11-11', 'Conferido'),
  avanco('a3', 'o1', 't1', 14, 's2', 'e1', 15200, '2026-11-11', 'Conferido'),
  avanco('a4', 'o1', 't2', 12, 's1', 'e2', 480, '2026-11-12', 'Lançado'),
  // Drywall (CT-006): 100 placas e 100 juntas já medidas; 20 m² de tabica em aprovação; 40 e 30 m² conferidos para testar o limite de 100%.
  avanco('a90', 'o1', 't1', 2, 's9', 'e8', 100, '2026-10-20', 'Medido', 'md90'),
  avanco('a91', 'o1', 't1', 2, 's10', 'e8', 100, '2026-10-20', 'Medido', 'md90'),
  avanco('a92', 'o1', 't1', 2, 's11', 'e8', 20, '2026-11-11', 'Conferido', 'md91'),
  avanco('a93', 'o1', 't1', 2, 's11', 'e8', 40, '2026-11-12', 'Conferido'),
  avanco('a94', 'o1', 't1', 2, 's11', 'e8', 30, '2026-11-12', 'Conferido'),
  avanco('a5', 'o1', 't1', 6, 's4', 'e3', 610, '2026-11-12', 'Conferido'),
  avanco('a6', 'o1', 't2', 11, 's3', 'e1', 198, '2026-11-13', 'Lançado'),
  avanco('a7', 'o1', 't2', 11, 's1', 'e2', 1050, '2026-11-06', 'Conferido', 'md5'),
  avanco('a8', 'o1', 't1', 5, 's4', 'e3', 610, '2026-10-28', 'Conferido', 'md7'),
  avanco('a9', 'o2', 'ba', 3, 's7', 'e5', 420, '2026-11-12', 'Conferido'),
]

// ---------- Diário ----------
const diario = (id, obra_id, data, clima_manha, clima_tarde, status, ocorrencias = null) => ({
  id, obra_id, data, clima_manha, clima_tarde, ocorrencias, status, autor_id: 'p6',
  revisado_por_id: status === 'Revisado' ? 'p3' : null,
})

// [empreiteiro, torre, quantidade] de um dia viram linhas de diario_efetivos.
const efetivosDoDia = (obra_id, diario_id, linhas) =>
  linhas.map(([empreiteiro_id, torre_id, quantidade], n) => ({
    id: `${diario_id}-e${n}`, obra_id, diario_id, empreiteiro_id, torre_id, quantidade,
  }))

const semanaCheiaO1 = [['e1', 't1', 22], ['e1', 't2', 16], ['e2', 't1', 15], ['e2', 't2', 14], ['e3', 't1', 24], ['e4', 't1', 12]]
const diasSemanaAnteriorO1 = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06']
const diasSemanaAnteriorO2 = ['2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06']

// Dias de 19 a 30/10 (RM-01): clima variado e efetivo menor quando chove (nublado 97%, chuva fraca 85%, chuva forte 55%).
const climaDosDiasAntigos = [
  ['2026-10-19', 'Sol', 'Sol'], ['2026-10-20', 'Sol', 'Nublado'], ['2026-10-21', 'Nublado', 'Chuva fraca'], ['2026-10-22', 'Chuva forte', 'Chuva forte'],
  ['2026-10-23', 'Chuva fraca', 'Nublado'], ['2026-10-26', 'Sol', 'Sol'], ['2026-10-27', 'Sol', 'Sol'], ['2026-10-28', 'Nublado', 'Nublado'],
  ['2026-10-29', 'Chuva fraca', 'Sol'], ['2026-10-30', 'Sol', 'Sol'],
]
const fatorDoClima = (manha, tarde) => (manha.startsWith('Chuva forte') || tarde.startsWith('Chuva forte') ? 0.55
  : manha.startsWith('Chuva') || tarde.startsWith('Chuva') ? 0.85 : manha === 'Nublado' && tarde === 'Nublado' ? 0.97 : 1)
const idDoDiarioAntigo = (data) => `d-${data.slice(5).replace('-', '')}`

export const mockDiarios = [
  ...climaDosDiasAntigos.map(([data, manha, tarde]) => diario(idDoDiarioAntigo(data), 'o1', data, manha, tarde, 'Revisado')),
  diario('d-1113', 'o1', '2026-11-13', 'Sol', 'Nublado', 'Rascunho'),
  diario('d-1112', 'o1', '2026-11-12', 'Sol', 'Sol', 'Enviado', 'Grua parada das 14h às 16h para manutenção preventiva.'),
  diario('d-1111', 'o1', '2026-11-11', 'Chuva fraca', 'Nublado', 'Revisado'),
  diario('d-1110', 'o1', '2026-11-10', 'Chuva forte', 'Chuva fraca', 'Revisado', 'Concretagem do 11º da Torre 2 atrasou por causa da chuva.'),
  ...diasSemanaAnteriorO1.map((data) => diario(`d-${data.slice(5).replace('-', '')}`, 'o1', data, 'Sol', 'Sol', 'Revisado')),
  diario('d2-1113', 'o2', '2026-11-13', 'Sol', 'Sol', 'Enviado'),
  diario('d2-1112', 'o2', '2026-11-12', 'Sol', 'Nublado', 'Revisado'),
  ...diasSemanaAnteriorO2.map((data) => diario(`d2-${data.slice(5).replace('-', '')}`, 'o2', data, 'Sol', 'Sol', 'Revisado')),
]

export const mockDiarioEfetivos = [
  ...climaDosDiasAntigos.flatMap(([data, manha, tarde]) => efetivosDoDia('o1', idDoDiarioAntigo(data),
    semanaCheiaO1.map(([emp, torre, q]) => [emp, torre, Math.round(q * fatorDoClima(manha, tarde))]))),
  ...efetivosDoDia('o1', 'd-1113', [['e1', 't1', 22], ['e1', 't2', 16], ['e2', 't1', 11], ['e2', 't2', 10], ['e3', 't1', 24], ['e4', 't1', 13]]),
  ...efetivosDoDia('o1', 'd-1112', [['e1', 't1', 22], ['e1', 't2', 16], ['e2', 't1', 15], ['e2', 't2', 14], ['e3', 't1', 24], ['e4', 't1', 13]]),
  ...efetivosDoDia('o1', 'd-1111', [['e1', 't1', 18], ['e1', 't2', 12], ['e2', 't1', 13], ['e2', 't2', 12], ['e3', 't1', 22], ['e4', 't1', 11]]),
  ...efetivosDoDia('o1', 'd-1110', [['e1', 't1', 12], ['e1', 't2', 8], ['e2', 't1', 10], ['e2', 't2', 8], ['e3', 't1', 15], ['e4', 't1', 8]]),
  ...diasSemanaAnteriorO1.flatMap((data) => efetivosDoDia('o1', `d-${data.slice(5).replace('-', '')}`, semanaCheiaO1)),
  ...efetivosDoDia('o2', 'd2-1113', [['e5', 'ba', 16], ['e5', 'bb', 11], ['e6', 'ba', 14]]),
  ...efetivosDoDia('o2', 'd2-1112', [['e5', 'ba', 16], ['e5', 'bb', 11], ['e6', 'ba', 14]]),
  ...diasSemanaAnteriorO2.flatMap((data) => efetivosDoDia('o2', `d2-${data.slice(5).replace('-', '')}`, [['e5', 'ba', 15], ['e5', 'bb', 10], ['e6', 'ba', 14]])),
]

export const mockDiarioServicos = [
  { id: 'ds1', obra_id: 'o1', diario_id: 'd-1113', torre_id: 't1', pavimento_id: 't1-p14', servico_id: 's1', empreiteiro_id: 'e2', descricao: 'Fechamento da forma da laje.' },
  { id: 'ds2', obra_id: 'o1', diario_id: 'd-1113', torre_id: 't2', pavimento_id: 't2-p12', servico_id: 's2', empreiteiro_id: 'e1', descricao: 'Armação de pilares, parada à tarde por falta de aço.' },
  { id: 'ds3', obra_id: 'o1', diario_id: 'd-1113', torre_id: 't1', pavimento_id: 't1-p6', servico_id: 's4', empreiteiro_id: 'e3', descricao: null },
  { id: 'ds4', obra_id: 'o1', diario_id: 'd-1112', torre_id: 't1', pavimento_id: 't1-p14', servico_id: 's2', empreiteiro_id: 'e1', descricao: 'Armação positiva da laje.' },
  { id: 'ds5', obra_id: 'o1', diario_id: 'd-1112', torre_id: 't2', pavimento_id: 't2-p12', servico_id: 's1', empreiteiro_id: 'e2', descricao: 'Forma de pilares.' },
  { id: 'ds6', obra_id: 'o2', diario_id: 'd2-1113', torre_id: 'ba', pavimento_id: 'ba-p3', servico_id: 's7', empreiteiro_id: 'e5', descricao: 'Elevação de alvenaria estrutural.' },
]

// Sem imagem de verdade ainda: `url` vazio vira um quadro cinza com a legenda.
const fotos = (obra_id, diario_id, lista) =>
  lista.map(([torre_id, ordem, servico_id, legenda, publicada], n) => ({
    id: `${diario_id}-f${n}`, obra_id, diario_id, torre_id, pavimento_id: ordem ? `${torre_id}-p${ordem}` : null,
    servico_id, url: '', legenda, publicada: Boolean(publicada),
  }))

export const mockFotos = [
  ...fotos('o1', 'd-1113', [['t1', 14, 's1', 'Forma da laje fechada', true], ['t1', 14, 's2', 'Armação positiva'], ['t2', 12, 's2', 'Pilares aguardando aço'], ['t1', 6, 's4', 'Alvenaria do 6º'], ['t1', null, null, 'Vista geral da Torre 1', true], ['t2', 12, 's1', 'Forma de pilares'], ['t1', 14, 's1', 'Escoramento']]),
  ...fotos('o1', 'd-1112', [['t1', 14, 's2', 'Armação da laje'], ['t1', 14, 's2', 'Detalhe da armação negativa'], ['t2', 12, 's1', 'Gastalho dos pilares'], ['t2', 11, 's3', 'Laje do 11º concretada', true], ['t1', 6, 's4', 'Marcação de alvenaria'], ['t1', 13, 's3', 'Cura da laje do 13º'], ['t2', null, null, 'Vista geral da Torre 2', true], ['t1', null, null, 'Grua em manutenção'], ['t1', 14, 's1', 'Forma de borda']]),
  ...fotos('o1', 'd-1111', [['t1', 14, 's1', 'Início da forma'], ['t1', 14, 's1', 'Cimbramento'], ['t2', 11, 's3', 'Lançamento do concreto'], ['t1', 6, 's4', 'Alvenaria'], ['t2', 12, 's2', 'Arranque de pilares']]),
  ...fotos('o1', 'd-1110', [['t2', 11, 's3', 'Concretagem sob chuva'], ['t1', 14, 's2', 'Aço estocado'], ['t1', 13, 's3', 'Desforma']]),
  ...fotos('o2', 'd2-1113', [['ba', 3, 's7', 'Alvenaria do 3º', true], ['bb', 2, 's7', 'Estoque de bloco baixo']]),
]

export const mockAtividadesSemana = [
  // Semanas mais antigas da RM-01: o histórico do PPC (o gráfico semanal dos Relatórios precisa de 8 semanas).
  { id: 'at15', obra_id: 'o1', semana_inicio: '2026-09-21', torre_id: 't1', pavimento_id: 't1-p2', servico_id: 's1', empreiteiro_id: 'e2', status: 'Concluída', causa: null },
  { id: 'at16', obra_id: 'o1', semana_inicio: '2026-09-21', torre_id: 't1', pavimento_id: 't1-p2', servico_id: 's2', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at17', obra_id: 'o1', semana_inicio: '2026-09-21', torre_id: 't2', pavimento_id: 't2-p1', servico_id: 's3', empreiteiro_id: 'e1', status: 'Não concluída', causa: 'Material' },
  { id: 'at18', obra_id: 'o1', semana_inicio: '2026-09-21', torre_id: 't1', pavimento_id: 't1-p1', servico_id: 's4', empreiteiro_id: 'e3', status: 'Não concluída', causa: 'Projeto' },
  { id: 'at19', obra_id: 'o1', semana_inicio: '2026-09-28', torre_id: 't1', pavimento_id: 't1-p3', servico_id: 's1', empreiteiro_id: 'e2', status: 'Concluída', causa: null },
  { id: 'at20', obra_id: 'o1', semana_inicio: '2026-09-28', torre_id: 't1', pavimento_id: 't1-p3', servico_id: 's3', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at21', obra_id: 'o1', semana_inicio: '2026-09-28', torre_id: 't2', pavimento_id: 't2-p2', servico_id: 's2', empreiteiro_id: 'e1', status: 'Não concluída', causa: 'Mão de obra' },
  { id: 'at22', obra_id: 'o1', semana_inicio: '2026-09-28', torre_id: 't1', pavimento_id: 't1-p2', servico_id: 's4', empreiteiro_id: 'e3', status: 'Não concluída', causa: 'Clima' },
  { id: 'at23', obra_id: 'o1', semana_inicio: '2026-10-05', torre_id: 't1', pavimento_id: 't1-p5', servico_id: 's1', empreiteiro_id: 'e2', status: 'Concluída', causa: null },
  { id: 'at24', obra_id: 'o1', semana_inicio: '2026-10-05', torre_id: 't1', pavimento_id: 't1-p5', servico_id: 's2', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at25', obra_id: 'o1', semana_inicio: '2026-10-05', torre_id: 't2', pavimento_id: 't2-p3', servico_id: 's3', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at26', obra_id: 'o1', semana_inicio: '2026-10-05', torre_id: 't1', pavimento_id: 't1-p3', servico_id: 's4', empreiteiro_id: 'e3', status: 'Não concluída', causa: 'Material' },
  { id: 'at27', obra_id: 'o1', semana_inicio: '2026-10-12', torre_id: 't1', pavimento_id: 't1-p7', servico_id: 's1', empreiteiro_id: 'e2', status: 'Concluída', causa: null },
  { id: 'at28', obra_id: 'o1', semana_inicio: '2026-10-12', torre_id: 't1', pavimento_id: 't1-p7', servico_id: 's2', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at29', obra_id: 'o1', semana_inicio: '2026-10-12', torre_id: 't2', pavimento_id: 't2-p5', servico_id: 's3', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at30', obra_id: 'o1', semana_inicio: '2026-10-12', torre_id: 't2', pavimento_id: 't2-p4', servico_id: 's2', empreiteiro_id: 'e1', status: 'Não concluída', causa: 'Clima' },
  { id: 'at31', obra_id: 'o1', semana_inicio: '2026-10-12', torre_id: 't1', pavimento_id: 't1-p4', servico_id: 's4', empreiteiro_id: 'e3', status: 'Não concluída', causa: 'Equipamento' },
  { id: 'at32', obra_id: 'o1', semana_inicio: '2026-10-19', torre_id: 't1', pavimento_id: 't1-p9', servico_id: 's1', empreiteiro_id: 'e2', status: 'Concluída', causa: null },
  { id: 'at33', obra_id: 'o1', semana_inicio: '2026-10-19', torre_id: 't1', pavimento_id: 't1-p9', servico_id: 's3', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at34', obra_id: 'o1', semana_inicio: '2026-10-19', torre_id: 't2', pavimento_id: 't2-p7', servico_id: 's2', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at35', obra_id: 'o1', semana_inicio: '2026-10-19', torre_id: 't1', pavimento_id: 't1-p4', servico_id: 's4', empreiteiro_id: 'e3', status: 'Não concluída', causa: 'Material' },
  { id: 'at1', obra_id: 'o1', semana_inicio: '2026-11-09', torre_id: 't1', pavimento_id: 't1-p14', servico_id: 's1', empreiteiro_id: 'e2', status: 'Concluída', causa: null },
  { id: 'at2', obra_id: 'o1', semana_inicio: '2026-11-09', torre_id: 't1', pavimento_id: 't1-p14', servico_id: 's2', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at3', obra_id: 'o1', semana_inicio: '2026-11-09', torre_id: 't1', pavimento_id: 't1-p14', servico_id: 's3', empreiteiro_id: 'e1', status: 'Programada', causa: null },
  { id: 'at4', obra_id: 'o1', semana_inicio: '2026-11-09', torre_id: 't2', pavimento_id: 't2-p12', servico_id: 's2', empreiteiro_id: 'e1', status: 'Não concluída', causa: 'Material' },
  { id: 'at5', obra_id: 'o1', semana_inicio: '2026-11-09', torre_id: 't1', pavimento_id: 't1-p6', servico_id: 's4', empreiteiro_id: 'e3', status: 'Concluída', causa: null },
  { id: 'at6', obra_id: 'o1', semana_inicio: '2026-11-02', torre_id: 't1', pavimento_id: 't1-p13', servico_id: 's3', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at7', obra_id: 'o1', semana_inicio: '2026-11-02', torre_id: 't2', pavimento_id: 't2-p11', servico_id: 's3', empreiteiro_id: 'e1', status: 'Não concluída', causa: 'Clima' },
  { id: 'at8', obra_id: 'o1', semana_inicio: '2026-11-02', torre_id: 't1', pavimento_id: 't1-p5', servico_id: 's4', empreiteiro_id: 'e3', status: 'Concluída', causa: null },
  { id: 'at9', obra_id: 'o1', semana_inicio: '2026-11-02', torre_id: 't2', pavimento_id: 't2-p11', servico_id: 's1', empreiteiro_id: 'e2', status: 'Concluída', causa: null },
  { id: 'at10', obra_id: 'o1', semana_inicio: '2026-10-26', torre_id: 't1', pavimento_id: 't1-p12', servico_id: 's3', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at11', obra_id: 'o1', semana_inicio: '2026-10-26', torre_id: 't2', pavimento_id: 't2-p10', servico_id: 's3', empreiteiro_id: 'e1', status: 'Concluída', causa: null },
  { id: 'at12', obra_id: 'o1', semana_inicio: '2026-10-26', torre_id: 't1', pavimento_id: 't1-p4', servico_id: 's4', empreiteiro_id: 'e3', status: 'Não concluída', causa: 'Mão de obra' },
  { id: 'at13', obra_id: 'o2', semana_inicio: '2026-11-09', torre_id: 'ba', pavimento_id: 'ba-p3', servico_id: 's7', empreiteiro_id: 'e5', status: 'Concluída', causa: null },
  { id: 'at14', obra_id: 'o2', semana_inicio: '2026-11-09', torre_id: 'bb', pavimento_id: 'bb-p2', servico_id: 's7', empreiteiro_id: 'e5', status: 'Programada', causa: null },
]

export const mockRestricoes = [
  { id: 'r1', obra_id: 'o1', torre_id: 't2', pavimento_id: 't2-p12', servico_id: 's2', tipo: 'Material', descricao: 'Aço CA-50 10 mm não entregue', data_abertura: '2026-11-08', responsavel_id: 'p4', data_prometida: '2026-11-14', data_remocao: null, status: 'Aberta', criado_por_id: 'p2' },
  { id: 'r2', obra_id: 'o1', torre_id: 't1', pavimento_id: null, servico_id: null, tipo: 'Equipamento', descricao: 'Grua em manutenção preventiva', data_abertura: '2026-11-12', responsavel_id: 'p2', data_prometida: null, data_remocao: null, status: 'Aberta', criado_por_id: 'p2' },
  { id: 'r3', obra_id: 'o1', torre_id: 't3', pavimento_id: 't3-p1', servico_id: 's1', tipo: 'Projeto', descricao: 'Revisão de fôrma do térreo pendente', data_abertura: '2026-10-28', responsavel_id: 'p2', data_prometida: null, data_remocao: null, status: 'Aberta', criado_por_id: 'p2' },
  { id: 'r4', obra_id: 'o1', torre_id: 't1', pavimento_id: 't1-p6', servico_id: 's4', tipo: 'Mão de obra', descricao: 'Equipe reduzida', data_abertura: '2026-11-03', responsavel_id: 'p2', data_prometida: null, data_remocao: '2026-11-06', status: 'Removida', criado_por_id: 'p3' },
  { id: 'r5', obra_id: 'o2', torre_id: 'bb', pavimento_id: 'bb-p2', servico_id: 's7', tipo: 'Material', descricao: 'Bloco estrutural 14 em falta', data_abertura: '2026-11-11', responsavel_id: 'p2', data_prometida: '2026-11-16', data_remocao: null, status: 'Aberta', criado_por_id: 'p2' },
]

// ---------- Notas e almoxarifado ----------
export const mockFornecedores = [
  { id: 'fo1', obra_id: 'o1', nome: 'Aços Norte', cnpj: null },
  { id: 'fo2', obra_id: 'o1', nome: 'Cimentos Sul', cnpj: null },
  { id: 'fo3', obra_id: 'o1', nome: 'Blocos Leste', cnpj: null },
  { id: 'fo4', obra_id: 'o1', nome: 'Argamassas Oeste', cnpj: null },
  { id: 'fo5', obra_id: 'o2', nome: 'Blocos Centro', cnpj: null },
  { id: 'fo6', obra_id: 'o1', nome: 'Materiais Elétricos Norte', cnpj: null },
  { id: 'fo7', obra_id: 'o1', nome: 'Hidráulica Sul', cnpj: null },
]

export const mockInsumos = [
  { id: 'in1', obra_id: 'o1', nome: 'Aço CA-50 10 mm', unidade: 'kg' },
  { id: 'in2', obra_id: 'o1', nome: 'Cimento CP-II', unidade: 'saco' },
  { id: 'in3', obra_id: 'o1', nome: 'Bloco de concreto 14', unidade: 'un' },
  { id: 'in4', obra_id: 'o1', nome: 'Argamassa estabilizada', unidade: 'm³' },
  { id: 'in5', obra_id: 'o2', nome: 'Bloco estrutural 14', unidade: 'un' },
  // Catálogo de acabamento e instalações da RM-01: entram no cronograma de suprimentos antes de ter estoque.
  { id: 'in6', obra_id: 'o1', nome: 'Porcelanato 60x60 acetinado', unidade: 'm²' },
  { id: 'in7', obra_id: 'o1', nome: 'Argamassa colante AC-III', unidade: 'saco' },
  { id: 'in8', obra_id: 'o1', nome: 'Tinta acrílica fosca branca 18 L', unidade: 'lata' },
  { id: 'in9', obra_id: 'o1', nome: 'Fio flexível 2,5 mm² (rolo 100 m)', unidade: 'rolo' },
  { id: 'in10', obra_id: 'o1', nome: 'Tubo PVC esgoto 100 mm (barra 6 m)', unidade: 'barra' },
  { id: 'in11', obra_id: 'o1', nome: 'Tubo PVC soldável 25 mm (barra 6 m)', unidade: 'barra' },
  { id: 'in12', obra_id: 'o1', nome: 'Rejunte flexível cinza', unidade: 'kg' },
]

const nota = (id, obra_id, fase_id, fornecedor_id, numero, data_emissao, valor_total, status, extra = {}) => ({
  id, obra_id, fase_id, fornecedor_id, numero, data_emissao, valor_total, anexo_url: null, status,
  observacao_conferencia: null, lancada_por_id: 'p4', conferida_por_id: null, conferida_em: null,
  validada_por_id: null, validada_em: null, ...extra,
})

// Uma nota de cada status na o1; uma só, recém-lançada, na o2.
export const mockNotas = [
  nota('n1', 'o1', 'f1', 'fo1', '4410', '2026-11-06', 148200, 'Aguardando material'),
  nota('n2', 'o1', 'f1', 'fo2', '9912', '2026-11-09', 21450, 'Validada', { conferida_por_id: 'p5', conferida_em: '2026-11-10', validada_por_id: 'p4', validada_em: '2026-11-10' }),
  nota('n3', 'o1', 'f1', 'fo3', '2031', '2026-11-11', 37800, 'Divergente', { conferida_por_id: 'p5', conferida_em: '2026-11-12', observacao_conferencia: 'Faltaram 2 paletes.' }),
  nota('n4', 'o1', 'f2', 'fo2', '5520', '2026-11-12', 9750, 'Recebida conferida', { conferida_por_id: 'p5', conferida_em: '2026-11-13' }),
  nota('n5', 'o1', 'f1', 'fo4', '7781', '2026-11-13', 12300, 'Lançada'),
  nota('n6', 'o2', 'f3', 'fo5', '3310', '2026-11-12', 30600, 'Lançada', { lancada_por_id: 'p1' }),
]

export const mockNotaItens = [
  { id: 'ni1', obra_id: 'o1', nota_id: 'n1', insumo_id: 'in1', quantidade: 19000, valor_unitario: 7.8, quantidade_recebida: null },
  { id: 'ni2', obra_id: 'o1', nota_id: 'n2', insumo_id: 'in2', quantidade: 650, valor_unitario: 33, quantidade_recebida: 650 },
  { id: 'ni3', obra_id: 'o1', nota_id: 'n3', insumo_id: 'in3', quantidade: 12000, valor_unitario: 3.15, quantidade_recebida: 11760 },
  { id: 'ni4', obra_id: 'o1', nota_id: 'n4', insumo_id: 'in2', quantidade: 300, valor_unitario: 32.5, quantidade_recebida: 300 },
  { id: 'ni5', obra_id: 'o1', nota_id: 'n5', insumo_id: 'in4', quantidade: 30, valor_unitario: 410, quantidade_recebida: null },
  { id: 'ni6', obra_id: 'o2', nota_id: 'n6', insumo_id: 'in5', quantidade: 9000, valor_unitario: 3.4, quantidade_recebida: null },
]

const orc = (id, obra_id, fase_id, torre_id, categoria, valor_previsto, insumo_id = null, quantidade_prevista = null) => ({
  id, obra_id, fase_id, torre_id, categoria, insumo_id, quantidade_prevista, valor_previsto,
})

// O previsto, como viria da planilha do orçamento. A o1 completa; a o2 com duas linhas.
export const mockOrcamentos = [
  orc('or1', 'o1', 'f1', null, 'Receita', 42000000),
  orc('or2', 'o1', 'f2', null, 'Receita', 30000000),
  orc('or3', 'o1', 'f1', 't1', 'Mão de obra', 3200000),
  orc('or4', 'o1', 'f1', 't2', 'Mão de obra', 3200000),
  orc('or5', 'o1', 'f1', 't1', 'Material', 936000, 'in1', 120000),
  orc('or6', 'o1', 'f1', 't1', 'Material', 6600, 'in2', 200),
  orc('or7', 'o1', 'f1', 't2', 'Material', 9900, 'in2', 300),
  orc('or8', 'o1', 'f1', null, 'Equipamento', 480000),
  orc('or9', 'o1', 'f2', 't3', 'Mão de obra', 2800000),
  orc('or10', 'o2', 'f3', null, 'Receita', 8500000),
  orc('or11', 'o2', 'f3', 'ba', 'Mão de obra', 600000),
]

const mov = (id, insumo_id, tipo, quantidade, data, fase_id, extra = {}) => ({
  id, obra_id: 'o1', insumo_id, tipo, quantidade, data, fase_id, torre_id: null, pavimento_id: null,
  fase_origem_id: null, nota_item_id: null, observacao: null, lancado_por_id: 'p5', ...extra,
})

// Só na o1: a entrada da nota validada (NF 9912) e o consumo do cimento. A o2 começa sem movimento.
export const mockMovimentosEstoque = [
  mov('me1', 'in2', 'Entrada', 650, '2026-11-10', 'f1', { nota_item_id: 'ni2', lancado_por_id: 'p4' }),
  mov('me2', 'in2', 'Saída', 200, '2026-11-11', 'f1', { torre_id: 't1', pavimento_id: 't1-p14' }),
  mov('me3', 'in2', 'Saída', 150, '2026-11-12', 'f1', { torre_id: 't2', pavimento_id: 't2-p12', lancado_por_id: 'p3' }),
  mov('me4', 'in2', 'Estorno', 10, '2026-11-12', 'f1', { torre_id: 't1', observacao: 'Voltaram 10 sacos da Torre 1.' }),
  mov('me5', 'in2', 'Transferência', 50, '2026-11-13', 'f2', { fase_origem_id: 'f1' }),
]

// Cronograma de suprimentos. Hoje = 13/11. Na o1 (10 linhas) há um de cada
// situação: a pedir atrasado (su1, aço da laje: crítico), em atenção (su2), em
// dia (su3, su4, su12); pedido atrasado por passar da prometida (su5) e por
// prometer depois da necessidade (su7, crítico); pedido em dia (su6); entregue
// no prazo (su8) e com atraso (su9). A o2 tem só duas linhas.
const sup = (id, obra_id, tipo, fase_id, torre_id, data_necessidade, prazo_entrega_dias, criado_em, extra = {}) => ({
  id, obra_id, tipo, insumo_id: null, quantidade: null, descricao: null, fase_id, torre_id, pavimento_id: null,
  data_necessidade, prazo_entrega_dias, fornecedor_id: null, data_pedido: null, data_prometida: null, data_chegada: null,
  observacao: null, observacao_chegada: null, criado_por_id: 'p2', criado_em, pedido_por_id: null, chegada_por_id: null, ...extra,
})
const pedido = (fornecedor_id, data_pedido, data_prometida) => ({ fornecedor_id, data_pedido, data_prometida, pedido_por_id: 'p4' })

export const mockSuprimentos = [
  sup('su1', 'o1', 'Insumo por torre', 'f1', 't1', '2026-11-20', 10, '2026-11-02', { insumo_id: 'in1', quantidade: 12000, pavimento_id: 't1-p16' }),
  sup('su2', 'o1', 'Insumo por torre', 'f1', 't2', '2026-11-30', 13, '2026-11-06', { insumo_id: 'in2', quantidade: 400 }),
  sup('su3', 'o1', 'Insumo por torre', 'f1', 't1', '2026-12-20', 10, '2026-11-05', { insumo_id: 'in6', quantidade: 1850, pavimento_id: 't1-p2', observacao: 'Pisos do 1º ao 4º pavimento.' }),
  sup('su4', 'o1', 'Pacote de compra', 'f1', null, '2027-03-01', 90, '2026-10-20', { descricao: 'Esquadrias de alumínio · Fase 1', observacao: 'Fabricação sob medida.' }),
  sup('su5', 'o1', 'Insumo por torre', 'f1', 't1', '2026-11-18', 5, '2026-11-03', { insumo_id: 'in4', quantidade: 30, ...pedido('fo4', '2026-11-06', '2026-11-12') }),
  sup('su6', 'o1', 'Insumo por torre', 'f1', 't1', '2026-11-25', 10, '2026-11-04', { insumo_id: 'in9', quantidade: 120, ...pedido('fo6', '2026-11-10', '2026-11-22'), observacao: 'Enfiação do 1º ao 6º pavimento.' }),
  sup('su7', 'o1', 'Insumo por torre', 'f1', 't1', '2026-11-16', 5, '2026-11-04', { insumo_id: 'in2', quantidade: 200, ...pedido('fo2', '2026-11-09', '2026-11-18') }),
  sup('su8', 'o1', 'Insumo por torre', 'f1', 't2', '2026-11-10', 7, '2026-10-25', { insumo_id: 'in3', quantidade: 4000, ...pedido('fo3', '2026-11-01', '2026-11-08'), data_chegada: '2026-11-07', chegada_por_id: 'p5' }),
  sup('su9', 'o1', 'Insumo por torre', 'f1', 't1', '2026-11-05', 5, '2026-10-22', { insumo_id: 'in10', quantidade: 180, ...pedido('fo7', '2026-10-28', '2026-11-04'), data_chegada: '2026-11-07', chegada_por_id: 'p5', observacao_chegada: 'Chegou com 2 dias de atraso; prumadas do 1º ao 8º.' }),
  sup('su12', 'o1', 'Insumo por torre', 'f1', 't1', '2027-01-20', 7, '2026-11-12', { insumo_id: 'in8', quantidade: 90, observacao: 'Pintura interna do 1º ao 4º pavimento.' }),
  sup('su10', 'o2', 'Insumo por torre', 'f3', 'ba', '2026-11-24', 10, '2026-11-08', { insumo_id: 'in5', quantidade: 3000, criado_por_id: 'p1' }),
  sup('su11', 'o2', 'Insumo por torre', 'f3', 'bb', '2026-11-20', 7, '2026-11-01', { insumo_id: 'in5', quantidade: 2000, criado_por_id: 'p1', ...pedido('fo5', '2026-11-08', '2026-11-17'), pedido_por_id: 'p1' }),
]

// Planejamento (Last Planner). Hoje = 13/11, semana atual = 09/11 a 15/11.
// Cada atividade é uma linha só: a EAP, o cronograma, o Kanban e o PPC leem a
// mesma lista. `kanban` e `causa` valem para a atividade; `subtarefas` é o checklist.
const pa = (id, obra_id, pai_id, ordem, titulo, inicio, fim, progresso, extra = {}) => ({
  id, obra_id, pai_id, ordem, titulo, inicio, fim, progresso, arquivada: false, kanban: 'A Fazer', causa: null, subtarefas: [], ...extra,
})
const feita = (id, titulo) => ({ id, titulo, feita: true })
const aberta = (id, titulo) => ({ id, titulo, feita: false })

export const mockPlanejamentoAtividades = [
  pa('pa1', 'o1', null, 1, 'Demolição', '2026-10-19', '2026-11-06', 100),
  pa('pa2', 'o1', 'pa1', 1, 'Retirada de forro', '2026-10-19', '2026-10-23', 100, { kanban: 'Concluído' }),
  pa('pa3', 'o1', 'pa1', 2, 'Demolição de alvenaria', '2026-10-26', '2026-11-06', 80, {
    kanban: 'Em Andamento', subtarefas: [feita('st1', 'Isolar o bloco 2'), aberta('st2', 'Retirar entulho do 3º andar')],
  }),
  pa('pa4', 'o1', null, 2, 'Hidráulica', '2026-11-02', '2026-12-04', 60),
  pa('pa5', 'o1', 'pa4', 1, 'Prumadas', '2026-11-02', '2026-11-13', 100, { kanban: 'Concluído' }),
  pa('pa6', 'o1', 'pa4', 2, 'Ramais e pontos', '2026-11-09', '2026-11-20', 40, {
    kanban: 'Em Andamento', subtarefas: [feita('st3', 'Ramais do bloco 1'), aberta('st4', 'Pontos do 5º ao 8º andar')],
  }),
  pa('pa8', 'o1', null, 3, 'Elétrica', '2026-11-09', '2026-12-11', 30),
  pa('pa9', 'o1', 'pa8', 1, 'Eletrodutos', '2026-11-09', '2026-11-18', 50, { kanban: 'A Fazer', causa: 'Material' }),
  pa('pa10', 'o1', 'pa8', 2, 'Fiação e quadros', '2026-11-16', '2026-11-30', 0),
  pa('pa11', 'o1', null, 4, 'Reboco', '2026-11-23', '2026-12-18', 0),
  pa('pa12', 'o1', null, 5, 'Acabamento', '2026-12-07', '2027-01-15', 0),
  pa('pa13', 'o1', 'pa12', 1, 'Pintura interna', '2026-12-07', '2026-12-31', 0),
  pa('pb1', 'o2', null, 1, 'Canteiro e locação', '2026-09-01', '2026-09-12', 100, { kanban: 'Concluído' }),
  pa('pb2', 'o2', null, 2, 'Fundação', '2026-09-14', '2026-10-30', 70),
  pa('pb3', 'o2', 'pb2', 1, 'Estacas', '2026-09-14', '2026-10-02', 100, { kanban: 'Concluído' }),
  pa('pb4', 'o2', 'pb2', 2, 'Blocos e vigas', '2026-10-05', '2026-10-30', 40, { kanban: 'Em Andamento' }),
  pa('pb5', 'o2', null, 3, 'Estrutura', '2026-11-02', '2026-12-18', 0),
]

// Restrições: o que está travando cada atividade, em que semana, e quem destrava.
const rs = (id, obra_id, atividade_id, tipo, descricao, semana_inicio, prazo, responsavel_id, resolvida = false) => ({
  id, obra_id, atividade_id, tipo, descricao, semana_inicio, prazo, responsavel_id, resolvida,
})

export const mockPlanejamentoRestricoes = [
  rs('rs1', 'o1', 'pa3', 'Método', 'Definir a sequência da demolição do 3º andar', '2026-11-02', '2026-11-06', 'p2', true),
  rs('rs2', 'o1', 'pa6', 'Material', 'Tubos de 25 mm em falta na obra', '2026-11-09', '2026-11-16', 'p3'),
  rs('rs3', 'o1', 'pa9', 'Projeto', 'Projeto elétrico da Torre 2 com revisão pendente', '2026-11-09', '2026-11-20', 'p2'),
  rs('rs4', 'o1', 'pa10', 'Mão de obra', 'Falta eletricista na frente da Torre 1', '2026-11-16', '2026-11-24', 'p3', true),
  rs('rs5', 'o1', 'pa12', 'Logística', 'Acesso do caminhão de pintura bloqueado', '2026-11-16', '2026-11-17', 'p5', true),
  rs('rs8', 'o2', 'pb4', 'Método', 'Ordem de concretagem dos blocos', '2026-11-09', '2026-11-13', 'p2'),
]

// Calendário de cada obra: sábado trabalhado e feriados (dias que não contam).
export const mockPlanejamentoCalendario = [
  { obra_id: 'o1', sabado: false, feriados: ['2026-11-20', '2026-12-25', '2027-01-01'] },
  { obra_id: 'o2', sabado: true, feriados: ['2026-12-25'] },
]

// Qualidade. Hoje = 13/11/2026. As fotos de exemplo são quadros gerados aqui (não há imagem
// de verdade nos dados); a foto tirada na câmera aparece na hora e some ao recarregar.
const fotoDeExemplo = (fundo, legenda) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${fundo}"/>` +
  `<text x="200" y="150" font-family="Arial" font-size="22" fill="#ffffff" text-anchor="middle">${legenda}</text>` +
  `<text x="200" y="182" font-family="Arial" font-size="14" fill="#ffffff" text-anchor="middle" opacity="0.8">foto de exemplo</text></svg>`)

const pend = (id, obra_id, numero_registro, descricao, local, empreiteiro_id, responsavel_id, prazo, data_vistoria, vistoriado_por_id, status, extra = {}) => ({
  id, obra_id, numero_registro, descricao, local, pavimento: null, empreiteiro_id, responsavel_id, prazo, data_vistoria, vistoriado_por_id,
  status, foto: null, foto_evidencia: null, data_resolucao: null, observacoes: '', ...extra,
})

export const mockPendencias = [
  pend('pd1', 'o1', 1, 'Fissura diagonal na parede do hall do 5º pavimento, perto da porta do elevador.', 'Torre 1 · Hall', 'e3', 'p3', '2026-11-10', '2026-11-04', 'p2', 'Pendente', {
    pavimento: '5º', foto: fotoDeExemplo('#6B7A99', 'Fissura no hall'), observacoes: '[04/11/2026 09:12] Registrada na vistoria de recebimento da alvenaria.',
  }),
  pend('pd2', 'o1', 2, 'Rejunte irregular e com falhas no banheiro do apartamento modelo.', 'Torre 2 · Apto modelo', 'e4', 'p2', '2026-11-20', '2026-11-06', 'p3', 'Em andamento', {
    pavimento: '1º', foto: fotoDeExemplo('#8A6D4B', 'Rejunte com falhas'),
    observacoes: '[12/11/2026 16:40] Equipe refazendo o rejunte do piso; falta o box.\n[06/11/2026 10:05] Registrada na vistoria do apartamento modelo.',
  }),
  pend('pd3', 'o1', 3, 'Tubulação elétrica sem proteção sobre a laje do 3º pavimento.', 'Torre 1 · Laje', 'e1', 'p2', '2026-11-13', '2026-11-11', 'p3', 'Pendente', {
    pavimento: '3º', foto: fotoDeExemplo('#5B6F66', 'Tubulação exposta'),
  }),
  pend('pd4', 'o1', 4, 'Fôrma com folga na borda da laje antes da concretagem.', 'Torre 2 · Laje', 'e1', 'p3', '2026-11-18', '2026-11-12', 'p2', 'Pendente', {
    pavimento: '12º', foto: fotoDeExemplo('#7A5C5C', 'Folga na fôrma'),
  }),
  pend('pd5', 'o1', 5, 'Guarda-corpo sem rodapé no 8º pavimento.', 'Torre 1 · Periferia', 'e3', 'p1', '2026-11-09', '2026-11-05', 'p1', 'Resolvido', {
    pavimento: '8º', foto: fotoDeExemplo('#6B7A99', 'Sem rodapé'), foto_evidencia: fotoDeExemplo('#2E9E6B', 'Rodapé instalado'), data_resolucao: '2026-11-11',
    observacoes: '[11/11/2026 11:20] Rodapé instalado e conferido.\n[05/11/2026 08:30] Registrada na ronda de segurança.',
  }),
  pend('pd6', 'o1', 6, 'Falta de tela de proteção no shaft do 6º pavimento.', 'Torre 2 · Shaft', 'e4', 'p3', '2026-11-25', '2026-11-12', 'p3', 'Pendente', {
    pavimento: '6º', foto: fotoDeExemplo('#4F6B7A', 'Shaft sem tela'),
  }),
  pend('pd7', 'o2', 1, 'Umidade na parede do Bloco A, no 2º pavimento.', 'Bloco A · Parede externa', 'e5', 'p2', '2026-11-30', '2026-11-12', 'p1', 'Pendente', {
    pavimento: '2º', foto: fotoDeExemplo('#5B7A8A', 'Umidade na parede'),
  }),
  pend('pd8', 'o2', 2, 'Prumo irregular num pilar do Bloco B.', 'Bloco B · Pilar P4', 'e6', 'p2', '2026-11-16', '2026-11-10', 'p1', 'Em andamento', {
    observacoes: '[12/11/2026 15:10] Topografia vai conferir o prumo na segunda.\n[10/11/2026 09:00] Registrada na vistoria da fôrma.',
  }),
]

// FVS (Ficha de Verificação de Serviço). Modelos, vistorias (cada uma guarda uma cópia dos
// grupos do modelo, para mudar o modelo depois não mexer em vistoria antiga) e não conformidades.
const modeloFvs = (id, obra_id, codigo, nome, categoria, versao, grupos) => ({
  id, obra_id, codigo, nome, categoria, versao,
  grupos: grupos.map(([nomeDoGrupo, titulos], gi) => ({
    nome: nomeDoGrupo,
    itens: titulos.map((titulo, ii) => ({ id: `${id}-${gi + 1}-${ii + 1}`, titulo })),
  })),
})

const GRUPOS_IMPERMEABILIZACAO = [
  ['Pré-execução', ['Substrato limpo, seco e regularizado', 'Ralos e tubulações fixados e vedados', 'Meia-cana e arredondamento dos cantos executados']],
  ['Execução', ['Primer aplicado em toda a superfície', 'Número de demãos conforme o projeto', 'Reforço em ralos, cantos e rodapés', 'Subida na parede na altura mínima exigida']],
  ['Proteção e acabamento', ['Teste de estanqueidade de 24 h sem vazamento', 'Proteção mecânica aplicada', 'Limpeza e registro fotográfico']],
]
const GRUPOS_CERAMICA = [
  ['Preparação', ['Base nivelada e curada', 'Argamassa colante conforme a especificação', 'Paginação e juntas definidas']],
  ['Assentamento', ['Peças sem trincas ou lascas', 'Planeza e alinhamento', 'Juntas uniformes e preenchidas', 'Caimento para o ralo conforme o projeto']],
]

export const mockFvsModelos = [
  modeloFvs('fm1', 'o1', 'FVS-01', 'Impermeabilização — Áreas Molhadas', 'Impermeabilização', 1, GRUPOS_IMPERMEABILIZACAO),
  modeloFvs('fm2', 'o1', 'FVS-02', 'Revestimento Cerâmico', 'Acabamento', 2, GRUPOS_CERAMICA),
  modeloFvs('fm3', 'o2', 'FVS-01', 'Impermeabilização — Áreas Molhadas', 'Impermeabilização', 1, GRUPOS_IMPERMEABILIZACAO),
]

const vistoriaFvs = (id, obra_id, modelo, ambiente, status, criada_em, criada_por_id, respostas, concluida_em = null) => ({
  id, obra_id, modelo_id: modelo.id, modelo_codigo: modelo.codigo, modelo_nome: modelo.nome, ambiente,
  grupos: modelo.grupos.map((g) => ({ nome: g.nome, itens: g.itens.map((i) => ({ ...i })) })),
  status, criada_em, criada_por_id, concluida_em, respostas,
})

export const mockFvsVistorias = [
  // Concluída: 7 OK, 2 NC (reforço em ralos; proteção mecânica) e 1 N.A. → conformidade 78%.
  vistoriaFvs('fv1', 'o1', mockFvsModelos[0], 'Banheiro Social · Térreo', 'Concluída', '2026-11-05', 'p3', {
    'fm1-1-1': 'OK', 'fm1-1-2': 'OK', 'fm1-1-3': 'OK', 'fm1-2-1': 'OK', 'fm1-2-2': 'OK', 'fm1-2-3': 'NC', 'fm1-2-4': 'N.A.',
    'fm1-3-1': 'OK', 'fm1-3-2': 'NC', 'fm1-3-3': 'OK',
  }, '2026-11-05'),
  // Em andamento: falta o último item (caimento para o ralo).
  vistoriaFvs('fv2', 'o1', mockFvsModelos[1], 'Cozinha · Apto modelo', 'Em andamento', '2026-11-12', 'p3', {
    'fm2-1-1': 'OK', 'fm2-1-2': 'OK', 'fm2-1-3': 'OK', 'fm2-2-1': 'OK', 'fm2-2-2': 'NC', 'fm2-2-3': 'NC',
  }),
  vistoriaFvs('fv3', 'o2', mockFvsModelos[2], 'Banheiro · Bloco A', 'Em andamento', '2026-11-12', 'p1', { 'fm3-1-1': 'OK', 'fm3-1-2': 'OK' }),
]

const passo = (em, hora, por_id, acao, nota = '') => ({ em, hora, por_id, acao, nota })

export const mockFvsNcs = [
  {
    id: 'nc1', obra_id: 'o1', codigo: 'NC-001', vistoria_id: 'fv1', item_id: 'fm1-2-3', item_numero: '2.3', titulo: 'Reforço em ralos, cantos e rodapés',
    ambiente: 'Banheiro Social · Térreo', descricao: 'Sem reforço de manta nos cantos do box e ao redor do ralo.', solucao: 'Refazer o reforço com tela e nova demão.',
    severidade: 'Alta', responsavel_id: 'p3', fotos: [fotoDeExemplo('#7A5C5C', 'Canto sem reforço')], status: 'Fechada', aberta_em: '2026-11-05', fechada_em: '2026-11-10',
    timeline: [
      passo('2026-11-05', '14:18', 'p3', 'Aberta'),
      passo('2026-11-06', '08:40', 'p2', 'Encaminhada para correção', 'Impermeabilizadora aciona a equipe.'),
      passo('2026-11-09', '17:05', 'p3', 'Marcada como corrigida'),
      passo('2026-11-10', '09:30', 'p2', 'Aprovada e fechada'),
    ],
  },
  {
    id: 'nc2', obra_id: 'o1', codigo: 'NC-002', vistoria_id: 'fv1', item_id: 'fm1-3-2', item_numero: '3.2', titulo: 'Proteção mecânica aplicada',
    ambiente: 'Banheiro Social · Térreo', descricao: 'Proteção mecânica com trinca e falha na junta junto à porta.', solucao: 'Remover o trecho e refazer a proteção.',
    severidade: 'Média', responsavel_id: 'p2', fotos: [fotoDeExemplo('#8A6D4B', 'Proteção trincada')], status: 'Corrigida', aberta_em: '2026-11-05', fechada_em: null,
    timeline: [
      passo('2026-11-05', '14:20', 'p3', 'Aberta'),
      passo('2026-11-06', '08:42', 'p2', 'Encaminhada para correção'),
      passo('2026-11-12', '16:20', 'p3', 'Marcada como corrigida', 'Trecho refeito, aguardando a conferência.'),
    ],
  },
  {
    id: 'nc3', obra_id: 'o1', codigo: 'NC-003', vistoria_id: 'fv2', item_id: 'fm2-2-3', item_numero: '2.3', titulo: 'Juntas uniformes e preenchidas',
    ambiente: 'Cozinha · Apto modelo', descricao: 'Juntas com largura variando de 2 a 5 mm e falhas de rejunte.', solucao: 'Refazer o rejunte e nivelar a largura das juntas.',
    severidade: 'Baixa', responsavel_id: 'p3', fotos: [], status: 'Encaminhada', aberta_em: '2026-11-12', fechada_em: null,
    timeline: [
      passo('2026-11-12', '15:02', 'p3', 'Aberta'),
      passo('2026-11-12', '15:40', 'p2', 'Encaminhada para correção'),
    ],
  },
  {
    id: 'nc4', obra_id: 'o1', codigo: 'NC-004', vistoria_id: 'fv2', item_id: 'fm2-2-2', item_numero: '2.2', titulo: 'Planeza e alinhamento',
    ambiente: 'Cozinha · Apto modelo', descricao: 'Peças desalinhadas na parede da pia, com desnível visível.', solucao: 'Remover e reassentar as peças desalinhadas.',
    severidade: 'Média', responsavel_id: 'p2', fotos: [fotoDeExemplo('#4F6B7A', 'Peças desalinhadas')], status: 'Aberta', aberta_em: '2026-11-12', fechada_em: null,
    timeline: [passo('2026-11-12', '15:01', 'p3', 'Aberta')],
  },
]

// Gemba Walk: observações de desperdício feitas caminhando pela obra. Um registro pode ter mais de um tipo.
const gemba = (id, obra_id, local, descricao, causa_raiz, acao, desperdicios, responsavel_id, prazo, status, foto = null) => ({
  id, obra_id, local, descricao, causa_raiz, acao, desperdicios, responsavel_id, prazo, status, foto,
})

export const mockGembaObservacoes = [
  gemba('gb1', 'o1', 'Almoxarifado · Torre 1', 'Operários caminham 120 m até o almoxarifado para buscar cada ferramenta.',
    'Almoxarifado longe da frente de serviço.', 'Criar um ponto de apoio de ferramentas no 4º pavimento.', ['Movimentação', 'Espera'], 'p3', '2026-11-20', 'Pendente',
    fotoDeExemplo('#5B6F66', 'Ferramentas longe')),
  gemba('gb2', 'o1', 'Armação · Torre 2', 'Pilares refeitos porque as esperas ficaram fora de posição.',
    'O gabarito só foi conferido depois da armação.', 'Conferir o gabarito com a topografia antes de armar.', ['Retrabalho'], 'p2', '2026-11-10', 'Em andamento',
    fotoDeExemplo('#7A5C5C', 'Pilar refeito')),
  gemba('gb3', 'o1', 'Pátio de materiais', 'Paletes de bloco estocados além do consumo de duas semanas.',
    'Compra em lote grande para ganhar desconto.', 'Programar entregas semanais com o fornecedor.', ['Estoque', 'Superprodução'], 'p4', null, 'Pendente'),
  gemba('gb4', 'o1', 'Central de fôrma', 'Carpinteiros esperando o guincho para içar as fôrmas.',
    'Um único guincho para duas torres.', 'Escalonar os horários de içamento por torre.', ['Espera'], 'p2', '2026-11-06', 'Resolvido',
    fotoDeExemplo('#6B7A99', 'Espera pelo guincho')),
  gemba('gb5', 'o1', 'Acesso à Torre 2', 'Concreto levado em carrinho por 80 m, numa rampa irregular.',
    'Bomba posicionada longe da laje.', 'Reposicionar a bomba de concreto mais perto.', ['Transporte'], 'p3', '2026-11-13', 'Pendente'),
  gemba('gb6', 'o1', 'Escritório da obra', 'Três assinaturas para liberar uma requisição de material.',
    'Fluxo de aprovação sem alçada definida.', 'Definir a alçada de aprovação por valor.', ['Processo desnecessário'], 'p1', '2026-11-27', 'Em andamento'),
  gemba('gb7', 'o1', 'Torre 1 · 9º pavimento', 'Reboco refeito e equipe parada à espera da liberação da fiscalização.',
    'Liberação do serviço sem checklist prévio.', 'Aplicar a ficha de verificação antes de chamar a fiscalização.', ['Retrabalho', 'Espera'], 'p2', '2026-11-16', 'Pendente',
    fotoDeExemplo('#8A6D4B', 'Reboco refeito')),
  gemba('gb8', 'o2', 'Bloco A', 'Blocos movimentados duas vezes até chegar à frente de serviço.',
    'Descarga longe de onde o bloco é usado.', 'Descarregar direto no andar de consumo.', ['Transporte', 'Movimentação'], 'p2', null, 'Pendente'),
  gemba('gb9', 'o2', 'Bloco B · Depósito', 'Argamassa ensacada vencendo no depósito.',
    'Compra acima do ritmo de uso.', 'Controlar a validade e reduzir o lote de compra.', ['Estoque'], 'p2', '2026-11-18', 'Em andamento'),
]
