import { Router } from 'express'
import { total } from './carrinho.js'

export const carrinho = Router()

carrinho.post('/total', (req, res) => res.json({ total: total(req.body.itens ?? [], req.body.cep) }))
