import { TABELA, regiaoDoCep } from './regioes.js'

/** Frete pela região do CEP, grátis a partir de R$ 200. */
export function frete(subtotal: number, cep = '01000-000'): number {
  return subtotal >= 200 ? 0 : TABELA[regiaoDoCep(cep)]
}
