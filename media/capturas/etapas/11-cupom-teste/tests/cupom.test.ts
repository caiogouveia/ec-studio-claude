import { expect, it } from 'vitest'
import { desconto } from '../src/carrinho/cupom.js'

it('aplica 10% com BEMVINDO10', () => expect(desconto(100, 'bemvindo10')).toBe(10))
it('ignora cupom desconhecido', () => expect(desconto(100, 'XYZ')).toBe(0))
