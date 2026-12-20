import { Router } from 'express'
import { produtos, buscar } from './produtos.js'

export const catalogo = Router()

catalogo.get('/', (_req, res) => res.json(produtos))

catalogo.get('/:id', (req, res) => {
  const produto = buscar(Number(req.params.id))
  if (!produto) return res.status(404).json({ erro: 'produto não encontrado' })
  res.json(produto)
})
