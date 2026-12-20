import { describe, expect, it } from 'vitest'
import { paraCsv } from '../src/pedidos/exportar.js'

describe('paraCsv', () => {
  it('escreve o cabeçalho e uma linha por pedido', () => {
    const csv = paraCsv([{ id: 1, cliente: 'Bia', total: 99.8, criadoEm: '2026-12-10T10:00:00.000Z' }])
    expect(csv).toBe('id,cliente,total,criadoEm\n1,Bia,99.80,2026-12-10T10:00:00.000Z\n')
  })

  it('põe entre aspas o campo com vírgula ou aspas', () => {
    const csv = paraCsv([{ id: 2, cliente: 'Silva, "Zé"', total: 10, criadoEm: 'x' }])
    expect(csv).toContain('"Silva, ""Zé"""')
  })
})
