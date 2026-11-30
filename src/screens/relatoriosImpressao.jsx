import { hoje, horaAgora } from '../lib/dados.js'
import { carimbo } from '../lib/qualidade.js'
import { descreverFiltros } from '../lib/relatorios.js'
import { dataBR } from '../lib/datas.js'

// O que só aparece no papel: o cabeçalho (construtora, título, obra, data e filtros) e o rodapé.
// Na tela ficam escondidos; o CSS de impressão (@media print) os mostra.

export function CabecalhoDeImpressao({ obra, filtros, nomeDaEmpresa }) {
  const ativos = descreverFiltros(filtros, nomeDaEmpresa)
  return (
    <header className="bi-impressao-cabeca">
      <div className="bi-impressao-marca">VERTEX</div>
      <h1>RELATÓRIO EXECUTIVO DA OBRA</h1>
      <div className="bi-impressao-obra">{obra ? `${obra.nome} · ${obra.codigo}` : ''}</div>
      <div>{dataBR(hoje(), true)}</div>
      <div className="bi-impressao-filtros">{ativos.length ? `Filtros: ${ativos.join(' · ')}` : 'Filtros: nenhum (obra inteira)'}</div>
    </header>
  )
}

export function RodapeDeImpressao() {
  return <footer className="bi-impressao-rodape">Gerado automaticamente em {carimbo(hoje(), horaAgora())}</footer>
}
