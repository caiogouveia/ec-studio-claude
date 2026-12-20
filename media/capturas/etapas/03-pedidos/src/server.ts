import express from 'express'
import { catalogo } from './catalogo/rotas.js'
import { pedidos } from './pedidos/rotas.js'

const app = express()
app.use(express.json())
app.use('/produtos', catalogo)
app.use('/pedidos', pedidos)

app.listen(3000, () => console.log('loja em http://localhost:3000'))
