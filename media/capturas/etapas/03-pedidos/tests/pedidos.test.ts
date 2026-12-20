import { describe, expect, it } from 'vitest'
import { criar } from '../src/pedidos/pedidos.js'

describe('pedidos', () => {
  it('soma o total pelos preços do catálogo', () => {
    const pedido = criar({ cliente: 'Bia', itens: [{ produto: 1, quantidade: 2 }] })
    expect(pedido.total).toBeCloseTo(99.8)
  })

  it('recusa produto inexistente', () => {
    expect(() => criar({ cliente: 'Bia', itens: [{ produto: 99, quantidade: 1 }] })).toThrow()
  })
})
