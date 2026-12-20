const CUPONS: Record<string, number> = { BEMVINDO10: 0.1, NATAL15: 0.15 }

/** Desconto do cupom sobre o subtotal; cupom desconhecido não dá desconto. */
export function desconto(subtotal: number, codigo?: string): number {
  return codigo ? subtotal * (CUPONS[codigo.toUpperCase()] ?? 0) : 0
}
