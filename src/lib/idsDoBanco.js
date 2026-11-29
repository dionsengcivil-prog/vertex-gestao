// Tradução de códigos entre o app e o banco, enquanto os dois convivem.
//
// Os dados de exemplo usam códigos curtos ('o1', 't1', 'in2', 'p5') e o banco só
// aceita uuid. Um código curto vira um uuid fixo, com o texto do código no fim
// e zeros na frente: 'o1' → 00000000-0000-0000-0000-000000006f31. A volta é
// exata. Assim a linha do banco continua apontando para a mesma torre, insumo
// ou pessoa que ainda mora nos dados de exemplo, e o seed sai sempre igual.
// Uuid de verdade (o que o banco gera) passa direto, nos dois sentidos.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Os 6 primeiros bytes zerados marcam o código traduzido: um uuid gerado pelo
// banco (versão 4) nunca começa assim. Por isso o código cabe em até 10 letras.
const TAMANHO_MAXIMO = 10
const MARCA = '0'.repeat(12)

export function paraBanco(id) {
  if (id === null || id === undefined || id === '') return null
  if (UUID.test(id)) return id.toLowerCase()
  if (id.length > TAMANHO_MAXIMO || !/^[\x21-\x7e]+$/.test(id)) throw new Error(`Código "${id}" não cabe num uuid.`)
  const hex = [...id].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('').padStart(32, '0')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function doBanco(uuid) {
  if (uuid === null || uuid === undefined) return null
  const hex = uuid.replace(/-/g, '').toLowerCase()
  if (!hex.startsWith(MARCA)) return uuid
  const bytes = hex.match(/../g).map((h) => parseInt(h, 16)).filter((b, i, todos) => todos.slice(0, i + 1).some((x) => x !== 0))
  const texto = String.fromCharCode(...bytes)
  return /^[\x21-\x7e]+$/.test(texto) ? texto : uuid
}

// Linha inteira: traduz só as colunas de código (as que terminam em _id, e o id).
export function linhaParaBanco(linha) {
  return Object.fromEntries(Object.entries(linha).map(([k, v]) => [k, k === 'id' || k.endsWith('_id') ? paraBanco(v) : v]))
}

export function linhaDoBanco(linha) {
  return Object.fromEntries(Object.entries(linha).map(([k, v]) => [k, k === 'id' || k.endsWith('_id') ? doBanco(v) : v]))
}
