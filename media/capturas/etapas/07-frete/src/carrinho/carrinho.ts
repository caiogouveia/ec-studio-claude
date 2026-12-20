import { buscar } from '../catalogo/produtos.js'
import { frete } from './frete.js'

export type Item = { produto: number; quantidade: number }

export function subtotal(itens: Item[]): number {
  return itens.reduce((soma, item) => soma + (buscar(item.produto)?.preco ?? 0) * item.quantidade, 0)
}

export function total(itens: Item[], cep?: string): number {
  const valor = subtotal(itens)
  return valor + frete(valor, cep)
}
