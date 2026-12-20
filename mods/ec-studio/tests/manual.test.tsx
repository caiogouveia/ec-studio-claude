import { expect, test } from 'claude-code/testing'

import type { ManualPanel } from '../types'
import { cleanField, costOf, isPlainHtml } from '../hooks/project/manual.js'
import { pane, start, world } from './world.js'
import type { Engine, Found, On, World } from './world.js'

type Mounted = Awaited<ReturnType<typeof start>>

// The Projeto tab's sub-tabs and the Manual sub-tab (change project-tech-manual):
// the pane mounted on the shared world, the skill's script answered by it.

const PANEL: ManualPanel = {
  raiz: '/repo',
  heads: { backend: 'fc9142b' },
  limiar: 3,
  modulos: [
    {
      num: '01', titulo: 'Usuários', arquivo: '01-usuarios.html', alteracoes: 0, analisado: true, pendente: false, desatualizado: false,
      problemas: { Crítica: [], Alta: [], Média: [{ txt: 'Senha sem limite', evid: 'app/User.php:9' }], Baixa: [] }, alterados: [], avisos: [],
    },
    {
      num: '05', titulo: 'Pagamentos', arquivo: '05-pagamentos.html', alteracoes: 4, analisado: true, pendente: false, desatualizado: true,
      problemas: {
        Crítica: [{ txt: 'Estorno pode ser pedido duas vezes', evid: 'app/Services/PagamentoService.php:3' }],
        Alta: [{ txt: 'Rota de pagamentos sem permissão', evid: 'routes/api.php:3' }],
        Média: [],
        Baixa: [],
      },
      alterados: ['Cobranca', 'Estorno', 'Recibo', 'Taxa'].map(name => ({ lado: 'backend', arquivo: `app/Services/Pagamento/${name}.php`, origem: 'commit' })),
      avisos: [],
    },
    {
      num: '06', titulo: 'Relatórios', arquivo: '06-relatorios.html', alteracoes: 3, analisado: true, pendente: false, desatualizado: true,
      problemas: { Crítica: [{ txt: 'Exportação sem permissão', evid: 'app/Export.php:1' }], Alta: [], Média: [], Baixa: [] },
      alterados: [], avisos: [],
    },
    {
      num: '07', titulo: 'Legado', arquivo: '../../etc/passwd', alteracoes: null, analisado: true, pendente: false, desatualizado: false,
      problemas: { Crítica: [], Alta: [], Média: [], Baixa: [] }, alterados: [], avisos: ['commit de análise não encontrado'],
    },
  ],
  criticos: [
    { txt: 'Estorno pode ser pedido duas vezes', evid: 'app/Services/PagamentoService.php:3', modulos: ['05'] },
    { txt: 'Exportação sem permissão', evid: 'app/Export.php:1', modulos: ['06'] },
  ],
  contagem: { Crítica: 2, Alta: 1, Média: 1, Baixa: 0 },
  benchmarks: [{ titulo: 'Cache de cobrança', data: '2026-12-05', resumo: 'A listagem ficou 4 vezes mais rápida.', arquivo: 'cache-de-cobranca.html', destaques: ['120 ms | listagem'] }],
  validacao: {
    erros: [
      { txt: 'possível segredo (chave AWS) em modulos/05-pagamentos.html:12', arquivo: 'modulos/05-pagamentos.html', linha: 12, segredo: true },
      { txt: '06: link quebrado para 99-x.html', arquivo: 'modulos/06-relatorios.html', linha: 4, segredo: false },
    ],
    avisos: [{ txt: '07: commit de análise não encontrado', arquivo: null, linha: null, segredo: false }],
  },
  cobertura: { total: 3, grupos: [{ grupo: 'app/Services/', arquivos: ['app/Services/PagamentoLegado.php', 'app/Services/Relatorio/Exportador.php', 'app/Services/Relatorio/Gerador.php'] }] },
}

const isPainel = (line: string) => line.includes('manual.py painel --json')
const isIndice = (line: string) => line.includes('manual.py indice')
const reads = (w: World) => w.ran.filter(argv => isPainel(argv.join(' '))).length

type Extra = { draft: string; links: Map<string, string> }

/** The world, with the script answering `panel` (or what `answer` says first), a prompt draft and resolved paths. */
const manualWorld = (on: On, panel: ManualPanel | (() => ManualPanel) = PANEL): World & Extra => {
  const w = Object.assign(world(on), { draft: '', links: new Map<string, string>() })
  w.answer = line => (isPainel(line) ? JSON.stringify(typeof panel === 'function' ? panel() : panel) : undefined)
  on('prompt.read', () => ({ value: { text: w.draft, cursor: 0 } }) as never)
  on('fs.stat', (_, e) => {
    const path = String((e as { path: string }).path)
    if (!path.startsWith('/repo/manual_tecnico')) throw new Error(' failed: ENOENT')

    return { value: { kind: 'file', size: 1, mtimeMs: 0, isLink: w.links.has(path), realPath: w.links.get(path) ?? path } as never }
  })

  return w
}

const projectTab = async ($: Engine, w: World, columns = 60) => {
  const ui = await start($, w, true, columns)
  await ui.press({ key: 'tab-project' })

  return ui
}

const manualOf = async ($: Engine, w: World, columns = 60) => {
  const ui = await projectTab($, w, columns)
  await ui.press({ key: 'psub-manual' })

  return ui
}

const textOf = async (ui: Mounted, key: string) => (await ui.findAll({ type: 'Button' })).find(one => one.key === key)?.text ?? ''
const allText = async (ui: Mounted) => (await ui.findAll({ type: 'Text' })).map(one => one.text).join('\n')
const activeSub = async (ui: Mounted, prefix: string) =>
  (await ui.findAll({ type: 'Button' })).find(one => (one.key ?? '').startsWith(prefix) && /^ .* $/.test(one.text))?.key

/** j until the cursor is on `key`. */
const cursorTo = async (ui: Mounted, key: string) => {
  for (let step = 0; step < 40; step++) {
    if ((await ui.findAll({ type: 'Button' })).some(one => one.key === key && one.text.startsWith('❯'))) return
    await ui.press({ key: 'key-down' })
  }
  throw new Error(`cursor never reached ${key}`)
}

// ── Sub-tabs ─────────────────────────────────────────────────────────────────

test('Projeto: opens on Resumo; [ and ] go to Manual; the sub-tab stays through another tab', async ($, on) => {
  const w = manualWorld(on)
  const ui = await projectTab($, w)

  expect(await activeSub(ui, 'psub-')).toBe('psub-summary')
  expect(await ui.find({ type: 'Text', text: /1 staged/ })).toBeDefined()
  expect(reads(w)).toBe(0)
  await ui.press({ key: 'key-sub-next' })
  expect(await activeSub(ui, 'psub-')).toBe('psub-manual')
  expect(reads(w)).toBe(1)

  await ui.press({ key: 'tab-spec' })
  const specSub = await activeSub(ui, 'sub-')
  await ui.press({ key: 'tab-project' })
  expect(await activeSub(ui, 'psub-')).toBe('psub-manual')
  await ui.press({ key: 'tab-spec' })
  expect(await activeSub(ui, 'sub-')).toBe(specSub)
  await ui.press({ key: 'tab-project' })
  await ui.press({ key: 'key-sub-prev' })
  expect(await activeSub(ui, 'psub-')).toBe('psub-summary')
  await ui.unmount()
})

// ── Reading ──────────────────────────────────────────────────────────────────

test('Manual: one read with --raiz at the git root; drawing runs nothing; r and a turn read again, only on show', async ($, on) => {
  const w = manualWorld(on)
  on('turn.complete', (_, e) => ({ text: (e as { answer: string }).answer }))
  const ui = await manualOf($, w)

  const painel = w.ran.filter(argv => isPainel(argv.join(' ')))
  expect(painel.length).toBe(1)
  expect(painel[0]?.[0]).toBe('python3')
  expect(painel[0]?.[1]).toMatch(/\/skills\/manual-tecnico\/scripts\/manual\.py$/)
  expect(painel[0]?.slice(2)).toEqual(['painel', '--json', '--raiz', '/repo'])

  await ui.unmount()
  const again = await $.ui.mount(pane(true, 60))
  await again.unmount()
  expect(reads(w)).toBe(1)

  const shown = await $.ui.mount(pane(true, 60))
  await shown.press({ key: 'refresh' })
  expect(reads(w)).toBe(2)
  await $.turn.complete({ turnId: 't1', answer: 'feito', durationMs: 1, isAborted: false, reason: 'answer' } as never)
  await w.clock.advance(1)
  expect(reads(w)).toBe(3)

  await shown.press({ key: 'psub-summary' })
  await $.turn.complete({ turnId: 't2', answer: 'feito', durationMs: 1, isAborted: false, reason: 'answer' } as never)
  await w.clock.advance(1)
  expect(reads(w)).toBe(3)
  await shown.unmount()
})

test('Manual: after the agent updates 05, the turn\'s end shows it up to date', async ($, on) => {
  let panel = PANEL
  const w = manualWorld(on, () => panel)
  on('turn.complete', (_, e) => ({ text: (e as { answer: string }).answer }))
  const ui = await manualOf($, w)
  expect(await textOf(ui, 'mod:05')).toContain('4 alterados · DESATUALIZADO')

  panel = { ...PANEL, modulos: PANEL.modulos.map(one => (one.num === '05' ? { ...one, alteracoes: 0, desatualizado: false, alterados: [] } : one)) }
  await $.turn.complete({ turnId: 't1', answer: 'feito', durationMs: 1, isAborted: false, reason: 'answer' } as never)
  await w.clock.advance(1)
  await ui.unmount()
  const shown = await $.ui.mount(pane(true, 60))
  expect(await textOf(shown, 'mod:05')).toContain('0 alterados')
  expect(await textOf(shown, 'mod:05')).not.toContain('DESATUALIZADO')
  await shown.unmount()
})

test('Manual: a slow read keeps the last result with a notice; with none, only the notice', async ($, on) => {
  const w = manualWorld(on)
  const ui = await manualOf($, w)
  expect(await textOf(ui, 'mod:05')).toContain('Pagamentos')

  w.fail = line => (isPainel(line) ? 'process timed out after 30000 ms' : undefined)
  await ui.press({ key: 'refresh' })
  expect(await ui.find({ type: 'Text', text: /a leitura não terminou · r tenta de novo/ })).toBeDefined()
  expect(await textOf(ui, 'mod:05')).toContain('Pagamentos')
  // The pane still answers.
  await ui.press({ key: 'key-down' })
  await ui.unmount()
})

test('Manual: a first read that runs out of time shows only the notice', async ($, on) => {
  const w = manualWorld(on)
  w.fail = line => (isPainel(line) ? 'process timed out after 30000 ms' : undefined)
  const ui = await manualOf($, w)

  expect(await ui.find({ type: 'Text', text: /a leitura não terminou · r tenta de novo/ })).toBeDefined()
  expect(await ui.find({ key: 'mod:05' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /python3/ })).toBeUndefined()
  await ui.unmount()
})

// ── What it shows ────────────────────────────────────────────────────────────

test('Manual: header counts, criticals with their modules, outdated and unknown modules, groups, benchmarks, validation', async ($, on) => {
  const w = manualWorld(on)
  const ui = await manualOf($, w, 80)
  const text = await allText(ui)

  expect(text).toContain('2 críticos')
  expect(await textOf(ui, 'crit:0')).toContain('Estorno pode ser pedido duas vezes · 05')
  expect(await textOf(ui, 'crit:1')).toContain('Exportação sem permissão · 06')
  expect(await textOf(ui, 'mod:05')).toContain('05 Pagamentos · 4 alterados · DESATUALIZADO')
  expect(await textOf(ui, 'mod:01')).not.toContain('DESATUALIZADO')
  expect(await textOf(ui, 'mod:07')).toContain('? alterados')
  expect(await textOf(ui, 'cob:app/Services/')).toContain('app/Services/ · 3 arquivos')
  expect(await textOf(ui, 'bench:cache-de-cobranca.html')).toContain('2026-12-05 Cache de cobrança')
  expect(text).toContain('Validação · 2 erros · 1 aviso')
  const rows = (await ui.findAll({ type: 'Button' })).map(one => one.key ?? '').filter(key => /^(crit|mod|cob|bench|val):/.test(key))
  expect(rows).toEqual(['crit:0', 'crit:1', 'mod:01', 'mod:05', 'mod:06', 'mod:07', 'cob:app/Services/', 'bench:cache-de-cobranca.html', 'val:0', 'val:1', 'val:2'])
  // The secret first, with file and line and no value.
  expect(await textOf(ui, 'val:0')).toContain('possível segredo (chave AWS) em modulos/05-pagamentos.html:12')
  await ui.unmount()
})

test('Manual: the cursor\'s detail: a group\'s files, a module\'s problems and files, a critical, a message', async ($, on) => {
  const w = manualWorld(on)
  const ui = await manualOf($, w, 80)

  await cursorTo(ui, 'cob:app/Services/')
  let text = await allText(ui)
  for (const file of PANEL.cobertura.grupos[0]?.arquivos ?? []) expect(text).toContain(file)

  await cursorTo(ui, 'crit:0')
  text = await allText(ui)
  expect(text).toContain('evidência: app/Services/PagamentoService.php:3')
  expect(text).toContain('módulos: 05')
  expect(text).not.toContain('app/Services/Relatorio/Gerador.php')

  await cursorTo(ui, 'mod:05')
  text = await allText(ui)
  expect(text).toContain('C Estorno pode ser pedido duas vezes · app/Services/PagamentoService.php:3')
  expect(text).toContain('A Rota de pagamentos sem permissão · routes/api.php:3')
  expect(text).toContain('backend/app/Services/Pagamento/Taxa.php')

  await cursorTo(ui, 'val:1')
  text = await allText(ui)
  expect(text).toContain('modulos/06-relatorios.html:4')
  await ui.unmount()
})

test('Manual: no manual offers c (and only then); no python3 and a failing script are their own states', async ($, on) => {
  const w = manualWorld(on)
  w.answer = line => (isPainel(line) ? ['manual_tecnico/ não encontrado a partir de /repo', 2] : undefined)
  const ui = await manualOf($, w)

  expect(await ui.find({ type: 'Text', text: /Este projeto não tem Manual Técnico/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /criar manual/ })).toBeDefined()
  expect(await textOf(ui, 'key-manual-create')).toContain('~15 min, ~250 mil tokens')
  await ui.press({ key: 'key-manual-create' })
  expect(w.filled.at(-1)).toMatchObject({ text: '/ec-studio:manual-tecnico criar', mode: 'replace' })
  expect(w.submitted).toEqual([])

  w.answer = line => (isPainel(line) ? JSON.stringify(PANEL) : undefined)
  await ui.press({ key: 'refresh' })
  expect(await ui.find({ key: 'key-manual-create' })).toBeUndefined()

  w.answer = line => (isPainel(line) ? ['Traceback (most recent call last):\n  File x', 1] : undefined)
  await ui.press({ key: 'refresh' })
  expect(await ui.find({ type: 'Text', text: /Traceback \(most recent call last\):$/ })).toBeDefined()
  // The Resumo is not touched by it.
  await ui.press({ key: 'psub-summary' })
  expect(await ui.find({ type: 'Text', text: /1 staged/ })).toBeDefined()
  await ui.unmount()
})

test('Manual: without python3 it says so, not a timeout', async ($, on) => {
  const w = manualWorld(on)
  w.fail = line => (line === 'python3 --version' ? 'spawn python3 ENOENT' : undefined)
  const ui = await manualOf($, w)

  expect(await ui.find({ type: 'Text', text: /o manual precisa do python3/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /a leitura não terminou/ })).toBeUndefined()
  expect(reads(w)).toBe(0)
  await ui.unmount()
})

// ── Actions to the prompt ────────────────────────────────────────────────────

test('u: the outdated ones from outside a module, one module on its row; nothing outdated is told; never sent', async ($, on) => {
  const w = manualWorld(on)
  const ui = await manualOf($, w, 120)

  expect(await textOf(ui, 'key-manual-update')).toContain('atualizar 2 módulos (~30 min, ~500 mil tokens)')
  await ui.press({ key: 'key-manual-update' })
  expect(w.filled.at(-1)?.text).toBe('/ec-studio:manual-tecnico atualizar alterados')

  await cursorTo(ui, 'mod:05')
  expect(await textOf(ui, 'key-manual-update')).toContain('atualizar 05 (~15 min, ~250 mil tokens)')
  await ui.press({ key: 'key-manual-update' })
  expect(w.filled.at(-1)?.text).toBe('/ec-studio:manual-tecnico atualizar 05')

  // A draft in the prompt stays: nothing is put over it.
  w.draft = 'meu rascunho'
  const before = w.filled.length
  await ui.press({ key: 'key-manual-update' })
  expect(w.filled.length).toBe(before)
  expect(w.toasts.at(-1)).toContain('rascunho')
  expect(w.submitted).toEqual([])
  await ui.unmount()
})

test('u with nothing outdated says so and leaves the prompt', async ($, on) => {
  const w = manualWorld(on, { ...PANEL, modulos: PANEL.modulos.map(one => ({ ...one, desatualizado: false })) })
  const ui = await manualOf($, w)

  await ui.press({ key: 'key-manual-update' })
  expect(w.toasts.at(-1)).toContain('nada desatualizado')
  expect(w.filled).toEqual([])
  await ui.unmount()
})

test('n and b: a field each; cleaned text to the prompt; empty closes; a missing change is told and the field stays', async ($, on) => {
  const w = manualWorld(on)
  w.entries = [{ name: '2026-12-01-cache-de-cobranca', kind: 'dir' }]
  const ui = await manualOf($, w)
  const field = async () => (await ui.findAll({ type: 'Input' })).find((one: Found) => one.key === 'manual-field')

  await ui.press({ key: 'key-manual-new' })
  expect(await field()).toBeDefined()
  await ui.input({ key: 'manual-field', text: 'Notificações' })
  expect(w.filled.at(-1)).toMatchObject({ text: '/ec-studio:manual-tecnico novo-modulo Notificações', mode: 'replace' })
  expect(await field()).toBeUndefined()

  await ui.press({ key: 'key-manual-new' })
  await ui.input({ key: 'manual-field', text: '/clear\nrm -rf' })
  expect(w.filled.at(-1)?.text).toBe('/ec-studio:manual-tecnico novo-modulo clear rm -rf')

  const before = w.filled.length
  await ui.press({ key: 'key-manual-new' })
  await ui.input({ key: 'manual-field', text: '   ' })
  expect(await field()).toBeUndefined()
  expect(w.filled.length).toBe(before)

  await ui.press({ key: 'key-manual-bench' })
  await ui.input({ key: 'manual-field', text: 'nao-existe' })
  expect(await ui.find({ type: 'Text', text: /change não encontrada/ })).toBeDefined()
  expect(await field()).toBeDefined()
  expect(w.filled.length).toBe(before)

  await ui.input({ key: 'manual-field', text: 'cache-de-cobranca' })
  expect(w.filled.at(-1)?.text).toBe('/ec-studio:manual-tecnico benchmark cache-de-cobranca')
  expect(w.submitted).toEqual([])
  await ui.unmount()
})

test('n: Esc (the keys back to the prompt) closes the field, the prompt untouched', async ($, on) => {
  const w = manualWorld(on)
  const ui = await manualOf($, w)

  await ui.press({ key: 'key-manual-new' })
  expect(await ui.find({ key: 'manual-field' })).toBeDefined()
  w.isFocused = false
  await w.clock.advance(1000)
  await ui.unmount()
  const shown = await $.ui.mount(pane(true, 60))
  expect(await shown.find({ key: 'manual-field' })).toBeUndefined()
  expect(w.filled).toEqual([])
  await shown.unmount()
})

// ── Actions the panel runs ───────────────────────────────────────────────────

test('i: two presses rebuild the index, then the manual is read again', async ($, on) => {
  const w = manualWorld(on)
  const ui = await manualOf($, w)
  const before = reads(w)

  await ui.press({ key: 'key-manual-index' })
  expect(await textOf(ui, 'key-manual-index')).toContain('i de novo regenera o índice')
  expect(w.ran.some(argv => isIndice(argv.join(' ')))).toBe(false)
  await ui.press({ key: 'key-manual-index' })
  const indice = w.ran.findIndex(argv => isIndice(argv.join(' ')))
  expect(indice).toBeGreaterThan(-1)
  expect(w.ran[indice]?.slice(2)).toEqual(['indice', '--raiz', '/repo'])
  expect(reads(w)).toBe(before + 1)
  expect(w.ran.findLastIndex(argv => isPainel(argv.join(' ')))).toBeGreaterThan(indice)
  expect(w.toasts.some(one => one.includes('índice regenerado'))).toBe(true)

  // Another key disarms.
  await ui.press({ key: 'key-manual-index' })
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-manual-index' })
  expect(w.ran.filter(argv => isIndice(argv.join(' '))).length).toBe(1)
  await ui.unmount()
})

test('i during a read runs after it, never beside it', async ($, on) => {
  const w = manualWorld(on)
  const ui = await manualOf($, w)
  let release: () => void = () => undefined
  const gate = new Promise<void>(resolve => {
    release = resolve
  })
  const order: string[] = []
  let isHeld = true
  w.hold = line => {
    if (isPainel(line) && isHeld) {
      isHeld = false
      order.push('painel:start')

      return gate.then(() => void order.push('painel:end'))
    }
    if (isIndice(line)) {
      order.push('indice')
    }

    return undefined
  }

  const reading = ui.press({ key: 'refresh' })
  await Promise.resolve()
  await ui.press({ key: 'key-manual-index' })
  const rebuilding = ui.press({ key: 'key-manual-index' })
  release()
  await reading
  await rebuilding
  expect(order.slice(0, 3)).toEqual(['painel:start', 'painel:end', 'indice'])
  await ui.unmount()
})

test('o: the module page by its absolute path; the index off a row; a bad or escaping file is refused', async ($, on) => {
  const w = manualWorld(on)
  const ui = await manualOf($, w)
  // xdg-open goes detached through sh: the file is the last argument.
  const opened = () => w.ran.filter(argv => argv.some(one => one.includes('xdg-open'))).map(argv => ['xdg-open', argv.at(-1)])

  await ui.press({ key: 'key-manual-open' })
  expect(opened().at(-1)).toEqual(['xdg-open', '/repo/manual_tecnico/index.html'])

  await cursorTo(ui, 'mod:05')
  await ui.press({ key: 'key-manual-open' })
  expect(opened().at(-1)).toEqual(['xdg-open', '/repo/manual_tecnico/modulos/05-pagamentos.html'])

  await cursorTo(ui, 'bench:cache-de-cobranca.html')
  await ui.press({ key: 'key-manual-open' })
  expect(opened().at(-1)).toEqual(['xdg-open', '/repo/manual_tecnico/docs/cache-de-cobranca.html'])

  const count = opened().length
  await cursorTo(ui, 'mod:07')
  await ui.press({ key: 'key-manual-open' })
  expect(w.toasts.at(-1)).toContain('arquivo inválido no manifesto')

  w.links.set('/repo/manual_tecnico/modulos/06-relatorios.html', '/etc/shadow')
  await cursorTo(ui, 'mod:06')
  await ui.press({ key: 'key-manual-open' })
  expect(w.toasts.at(-1)).toContain('arquivo inválido no manifesto')
  expect(opened().length).toBe(count)
  await ui.unmount()
})

// ── Keys, help, Workbench ────────────────────────────────────────────────────

test('the help on the Manual sub-tab lists its six keys', async ($, on) => {
  const w = manualWorld(on)
  const ui = await manualOf($, w)
  await ui.press({ key: 'key-help' })
  const text = await allText(ui)

  for (const words of ['atualizar o módulo do cursor', 'novo módulo', 'benchmark de uma change', 'criar o manual', 'regenerar o índice', 'abrir no navegador']) {
    expect(text).toContain(words)
  }
  expect(text).toContain('Projeto (Resumo · Manual)')
  await ui.unmount()
})

test('Workbench on the Manual sub-tab: the list left, module 05 whole on the right', async ($, on) => {
  const w = manualWorld(on)
  const ui = await manualOf($, w)
  await cursorTo(ui, 'mod:05')
  await ui.press({ key: 'key-workbench' })
  await ui.unmount()

  const wb = await $.ui.mount({ ...pane(true, 140), requestId: 'ec-studio-wb', props: { ...pane(true, 140).props, title: 'ec-studio · Workbench', placement: 'full' } } as never)
  const right = await wb.find({ key: 'wb-detail' })
  expect(right).toBeDefined()
  expect(right?.text).toContain('Estorno pode ser pedido duas vezes')
  expect(right?.text).toContain('Rota de pagamentos sem permissão')
  expect(right?.text).toContain('backend/app/Services/Pagamento/Cobranca.php')
  expect((await wb.find({ key: 'wb-list' }))?.text).toContain('Relatórios')
  await wb.unmount()
})

// ── Pure parts ───────────────────────────────────────────────────────────────

test('the field text is cleaned; only plain .html names open; the cost grows by module', () => {
  expect(cleanField('  /novo\r\nmódulo  ')).toBe('novo módulo')
  expect(cleanField('x'.repeat(100)).length).toBe(80)
  expect(cleanField('//')).toBe('')
  expect(isPlainHtml('05-pagamentos.html')).toBe(true)
  for (const bad of ['../../etc/passwd', '-x.html', '.x.html', 'a/b.html', 'x.htm', '/abs.html']) expect(isPlainHtml(bad)).toBe(false)
  expect(costOf(1)).toBe('(~15 min, ~250 mil tokens)')
  expect(costOf(2)).toBe('(~30 min, ~500 mil tokens)')
  expect(costOf(4)).toBe('(~60 min, ~1 milhão de tokens)')
  expect(costOf(6)).toBe('(~90 min, ~1,5 milhão de tokens)')
  expect(costOf(17)).toBe('(~255 min, ~4,25 milhões de tokens)')
})
