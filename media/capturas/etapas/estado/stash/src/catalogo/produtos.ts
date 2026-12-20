export type Produto = { id: number; nome: string; preco: number; estoque: number }

export const produtos: Produto[] = ([
  { id: 1, nome: 'Caneca esmaltada', preco: 49.9, estoque: 12 },
  { id: 2, nome: 'Bule de ferro', preco: 189.0, estoque: 4 },
  { id: 3, nome: 'Coador de pano', preco: 19.5, estoque: 30 },
] as Produto[]).sort((a, b) => a.preco - b.preco)

export function buscar(id: number): Produto | undefined {
  return produtos.find(p => p.id === id)
}
