import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import { COMMON_KEYS, ENTER_ACTION, TAB_KEYS, TABS, WORKBENCH_ACTION } from '../hooks/tabs.js'

// The tab table: what the help says about the tabs and which engine action
// each chord borrows (design D4: the actions ec-ide and ec-spec borrowed; the
// Testes tab took ctrl+x 6 and the Workbench moved to ctrl+x 7, change testing-tab).

type On = Parameters<TestBody>[1]
type Engine = Parameters<TestBody>[0]

const pane = {
  plugin: 'ec-studio',
  component: 'Pane',
  requestId: 'ec-studio',
  surface: 'terminal',
  props: {
    title: 'ec-studio',
    isFocused: true,
    bodyColumns: 80,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 60 },
    view: {},
  },
} as const

const band = {
  plugin: 'ec-studio',
  component: 'AbovePrompt',
  requestId: 'band',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 3,
    bodyColumns: 120,
    scroll: { offset: 0, bodyRows: 3 },
    view: {},
  },
  surface: 'terminal',
} as const

/** The least of an engine the mod needs to start, in a clean repository. */
const engine = (on: On) => {
  on('command.register', (_, e) => ({ value: { command: String((e as { name: string }).name) } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: {} as never }))
  on('ui.panes', () => ({
    value: [{ id: 'ec-studio', title: 'ec-studio', isShown: true, isFocused: true, isPlaced: true }] as never,
  }))
  on('ui.toast', () => ({ value: undefined as never }))
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'no-surface' } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: '/repo' }))
  on('session.id', () => ({ value: 'sess-1' }))
  on('env.get', () => ({ value: undefined as never }))
  mock.clock(on, { now: 1_800_000_000_000 })
  on('fs.read', () => ({ value: '{"name":"ec-studio","version":"9.8.7"}' as never }))
  on('fs.exists', () => ({ value: false as never }))
  on('fs.list', () => ({ value: [] as never }))
  on('fs.write', () => ({ value: undefined as never }))
  on('process.run', (_, e) => {
    const line = [...(e as { argv: readonly string[] }).argv].join(' ')
    const stdout = line.includes('--show-toplevel') ? '/repo\n' : line.includes('status') ? '## main\0' : ''

    return { value: { exitCode: 0, stdout, stderr: '' } as never }
  })
}

const start = async ($: Engine, on: On) => {
  engine(on)
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
}

const helpRow = (key: string, words: string) => `${`${key} `.padEnd(8)}${words}`
/** The help row that starts with `key`, as drawn. */
const rowOf = async (ui: { find: (q: { type: string; text: RegExp }) => Promise<{ text: string } | undefined> }, key: string) =>
  (await ui.find({ type: 'Text', text: new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} `) }))?.text

test('the help names the tabs and the chords from the prompt word for word', async ($, on) => {
  await start($, on)
  const ui = await $.ui.mount(pane)
  await ui.press({ key: 'key-help' })

  expect(await rowOf(ui, '1-6')).toBe(helpRow('1-6', 'Arquivos · Diffs · Git · Specs · Projeto · Testes'))
  expect(await rowOf(ui, 'ctrl+x 0')).toBe(helpRow('ctrl+x 0', 'entra no CODE'))
  expect(await rowOf(ui, 'ctrl+x 1-6')).toBe(
    helpRow('ctrl+x 1-6', 'Arquivos · Diffs · Git · Specs · Projeto · Testes (a aba à mostra entra no CODE)'),
  )
  expect(await rowOf(ui, 'ctrl+x 7')).toBe(helpRow('ctrl+x 7', 'abre ou fecha o Workbench'))
  await ui.unmount()
})

test('open, the row above the prompt keeps every chord alive, in tab order', async ($, on) => {
  await start($, on)
  const ui = await $.ui.mount(band)
  const actions = (await ui.findAll({ type: 'Button' })).map(one => (one.props as { action?: string }).action)

  expect(actions).toEqual([
    'diff:previousSource',
    'app:toggleDiffNoiseFilter',
    'app:toggleDiffPreSession',
    'app:cycleDiffBase',
    'app:toggleReplTab',
    'settings:periodDay',
    'settings:sortByTokens',
    'settings:periodWeek',
  ])
  await ui.unmount()
})

// ── One source: the row above the prompt reads tabs.ts ─────────────────────
// keybindings.example.json is not checked here: the test loader takes only
// code files, and a .json import is refused.

test('the row above the prompt takes its actions from tabs.ts, in order', async ($, on) => {
  await start($, on)
  const ui = await $.ui.mount(band)
  const actions = (await ui.findAll({ type: 'Button' })).map(one => (one.props as { action?: string }).action)

  expect(actions).toEqual([ENTER_ACTION, ...TABS.map(def => def.action), WORKBENCH_ACTION])
  await ui.unmount()
})

// ── The key map (spec studio-modal-keyboard) ───────────────────────────────

const common = new Set(COMMON_KEYS.map(one => one.key))

test('no key of a tab takes a common key', () => {
  for (const [tab, keys] of Object.entries(TAB_KEYS)) {
    for (const { key } of keys) {
      // On an issue, l acts the row as everywhere: its row is the linked change.
      if (tab === 'issues' && key === 'l') continue
      expect(`${tab}:${common.has(key) ? key : ''}`).toBe(`${tab}:`)
    }
  }
})

test('the hotkeys must be what the engine takes: a digit, a lowercase letter or ASCII punctuation', () => {
  const keys = [...COMMON_KEYS, ...Object.values(TAB_KEYS).flat()].map(one => one.key)
  for (const key of keys) {
    expect(/^([0-9a-z]|[!-/:-@[-`{-~])$/.test(key) ? key : `refused ${key}`).toBe(key)
  }
})

test('every key a tab draws in CODE is in the map', async ($, on) => {
  await start($, on)
  const ui = await $.ui.mount(pane)

  const seen: string[] = []
  for (const def of TABS) {
    await ui.press({ key: `tab-${def.tab}` })
    const allowed = new Set([...common, ...TAB_KEYS[def.tab].map(one => one.key)])
    const drawn = (await ui.findAll({ type: 'Button' }))
      .filter(one => !(one.key ?? '').startsWith('trap-'))
      .map(one => (one.props as { hotkey?: string }).hotkey)
      .filter((key): key is string => key !== undefined)
    expect(drawn.filter(key => !allowed.has(key)).map(key => `${def.tab}:${key}`)).toEqual([])
    seen.push(...drawn)
  }
  // In CODE the map is drawn: j, k and the Git tab's c are among the keys seen.
  expect(seen).toEqual(expect.arrayContaining(['j', 'k', 'c']))
  await ui.unmount()
})
