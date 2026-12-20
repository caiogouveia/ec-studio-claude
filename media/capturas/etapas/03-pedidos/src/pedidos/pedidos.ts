import { z } from 'zod'
import { buscar } from '../catalogo/produtos.js'

export const NovoPedido = z.object({
  cliente: z.string().min(1),
  itens: z.array(z.object({ produto: z.number(), quantidade: z.number().int().positive() })).min(1),
})

export type Pedido = { id: number; cliente: string; total: number; criadoEm: string }

const pedidos: Pedido[] = []

export function criar(dados: z.infer<typeof NovoPedido>, agora = new Date()): Pedido {
  const total = dados.itens.reduce((soma, item) => {
    const produto = buscar(item.produto)
    if (!produto) throw new Error(`produto ${item.produto} não existe`)
    return soma + produto.preco * item.quantidade
  }, 0)
  const pedido = { id: pedidos.length + 1, cliente: dados.cliente, total, criadoEm: agora.toISOString() }
  pedidos.push(pedido)
  return pedido
}

export function listar(): Pedido[] {
  return [...pedidos]
}
