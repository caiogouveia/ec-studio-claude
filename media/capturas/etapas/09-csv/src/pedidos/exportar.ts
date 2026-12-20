import type { Pedido } from './pedidos.js'

const CABECALHO = ['id', 'cliente', 'total', 'criadoEm']

/** Um campo de CSV: entre aspas quando tem vírgula, aspas ou quebra de linha. */
function campo(valor: string | number): string {
  const texto = String(valor)
  return /[",\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto
}

export function paraCsv(pedidos: Pedido[]): string {
  const linhas = pedidos.map(p => [p.id, p.cliente, p.total.toFixed(2), p.criadoEm].map(campo).join(','))
  return [CABECALHO.join(','), ...linhas].join('\n') + '\n'
}
