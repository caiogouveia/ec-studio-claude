export type Regiao = 'sul' | 'sudeste' | 'centro-oeste' | 'nordeste' | 'norte'

export const TABELA: Record<Regiao, number> = {
  sul: 19.9, sudeste: 14.9, 'centro-oeste': 24.9, nordeste: 29.9, norte: 34.9,
}

export function regiaoDoCep(cep: string): Regiao {
  const d = Number(cep.replace(/\D/g, '')[0])
  return d <= 3 ? 'sudeste' : d <= 5 ? 'nordeste' : d === 6 ? 'norte' : d === 7 ? 'centro-oeste' : 'sul'
}
