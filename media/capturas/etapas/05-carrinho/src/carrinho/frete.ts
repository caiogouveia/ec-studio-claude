/** Frete fixo, grátis a partir de R$ 200. */
export function frete(subtotal: number): number {
  return subtotal >= 200 ? 0 : 24.9
}
