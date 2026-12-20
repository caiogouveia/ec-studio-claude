import { Router } from 'express'
import { produtos, buscar } from './produtos.js'

export const catalogo = Router()

catalogo.get('/', (req, res) => {
  const q = String(req.query.q ?? '').toLowerCase()
  res.json(q ? produtos.filter(p => p.nome.toLowerCase().includes(q)) : produtos)
})

catalogo.get('/:id', (req, res) => {
  const produto = buscar(Number(req.params.id))
  if (!produto) return res.status(404).json({ erro: 'produto não encontrado' })
  res.json(produto)
})
