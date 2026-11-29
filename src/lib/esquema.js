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
}

// Só as colunas conhecidas e preenchidas (undefined fica de fora; null vai, para
// apagar), para nunca mandar ao banco um campo do formulário que ele não tem.
export function soColunas(tabela, linha) {
  return Object.fromEntries(COLUNAS_NO_BANCO[tabela].filter((c) => linha[c] !== undefined).map((c) => [c, linha[c]]))
}
