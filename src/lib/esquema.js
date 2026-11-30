// As colunas que o código lê e grava, por tabela que já está no banco.
// tests/check-schema.mjs compara esta lista com a foto das colunas do banco:
// se um lado ganhar ou perder coluna sem o outro, a régua fica vermelha.
// (id, created_at e updated_at o banco preenche sozinho.)

export const COLUNAS_NO_BANCO = {
  obras: [
    'id', 'grupo_contrato_id', 'nome', 'codigo', 'endereco', 'cliente', 'data_inicio', 'data_meta_entrega', 'situacao',
  ],
  suprimentos: [
    'id', 'obra_id', 'tipo', 'insumo_id', 'quantidade', 'descricao', 'fase_id', 'torre_id', 'pavimento_id',
    'data_necessidade', 'prazo_entrega_dias', 'fornecedor_id', 'data_pedido', 'data_prometida', 'data_chegada',
    'observacao', 'observacao_chegada', 'criado_por_id', 'criado_em', 'pedido_por_id', 'chegada_por_id',
  ],
  planejamento_atividades: [
    'id', 'obra_id', 'pai_id', 'ordem', 'titulo', 'inicio', 'fim', 'progresso', 'arquivada', 'kanban', 'causa', 'subtarefas',
  ],
  planejamento_restricoes: [
    'id', 'obra_id', 'atividade_id', 'tipo', 'descricao', 'semana_inicio', 'prazo', 'responsavel_id', 'resolvida',
  ],
  planejamento_calendario: [
    'id', 'obra_id', 'sabado', 'feriados',
  ],
  qualidade_pendencias: [
    'id', 'obra_id', 'numero_registro', 'descricao', 'local', 'pavimento', 'empreiteiro_id', 'responsavel_id', 'prazo',
    'data_vistoria', 'vistoriado_por_id', 'status', 'foto', 'foto_evidencia', 'data_resolucao', 'observacoes',
  ],
  qualidade_fvs_modelos: [
    'id', 'obra_id', 'codigo', 'nome', 'categoria', 'versao', 'grupos',
  ],
  qualidade_fvs_vistorias: [
    'id', 'obra_id', 'modelo_id', 'modelo_codigo', 'modelo_nome', 'ambiente', 'grupos', 'status', 'criada_em', 'criada_por_id',
    'concluida_em', 'respostas',
  ],
  qualidade_fvs_ncs: [
    'id', 'obra_id', 'codigo', 'vistoria_id', 'item_id', 'item_numero', 'titulo', 'ambiente', 'descricao', 'solucao', 'severidade',
    'responsavel_id', 'fotos', 'status', 'aberta_em', 'fechada_em', 'timeline',
  ],
  qualidade_gemba: [
    'id', 'obra_id', 'local', 'descricao', 'causa_raiz', 'acao', 'desperdicios', 'responsavel_id', 'prazo', 'status', 'foto',
  ],
  atividades_semana: [
    'id', 'obra_id', 'semana_inicio', 'torre_id', 'pavimento_id', 'servico_id', 'empreiteiro_id', 'status', 'causa',
  ],
  restricoes: [
    'id', 'obra_id', 'torre_id', 'pavimento_id', 'servico_id', 'tipo', 'descricao', 'data_abertura', 'responsavel_id', 'data_prometida',
    'data_remocao', 'status', 'criado_por_id',
  ],
  diarios: [
    'id', 'obra_id', 'data', 'clima_manha', 'clima_tarde', 'ocorrencias', 'status', 'autor_id', 'revisado_por_id',
  ],
  diario_efetivos: [
    'id', 'obra_id', 'diario_id', 'empreiteiro_id', 'torre_id', 'quantidade',
  ],
  diario_servicos: [
    'id', 'obra_id', 'diario_id', 'torre_id', 'pavimento_id', 'servico_id', 'empreiteiro_id', 'descricao',
  ],
  fotos: [
    'id', 'obra_id', 'diario_id', 'torre_id', 'pavimento_id', 'servico_id', 'url', 'legenda', 'publicada',
  ],
}

// Só as colunas conhecidas e preenchidas (undefined fica de fora; null vai, para
// apagar), para nunca mandar ao banco um campo do formulário que ele não tem.
export function soColunas(tabela, linha) {
  return Object.fromEntries(COLUNAS_NO_BANCO[tabela].filter((c) => linha[c] !== undefined).map((c) => [c, linha[c]]))
}
