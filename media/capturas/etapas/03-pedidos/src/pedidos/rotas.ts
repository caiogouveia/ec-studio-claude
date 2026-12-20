import { Router } from 'express'
import { NovoPedido, criar, listar } from './pedidos.js'

export const pedidos = Router()

pedidos.get('/', (_req, res) => res.json(listar()))

pedidos.post('/', (req, res) => {
  const dados = NovoPedido.safeParse(req.body)
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues })
  res.status(201).json(criar(dados.data))
})
