import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import { legacyNotice } from '../hooks/legacy.js'

// studio-distribution: the slash commands and opening and closing the pane.

type On = Parameters<TestBody>[1]
type Engine = Parameters<TestBody>[0]

const PANE = {
  plugin: 'ec-studio',
  component: 'Pane',
  requestId: 'ec-studio',
  surface: 'terminal',
  props: { title: 'ec-studio', isFocused: false, bodyColumns: 46, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

/** Runs one of the mod's commands as the person typing it. */
const runCommand = ($: Engine, command: string) =>
  $.command.run({ command, args: '' } as Parameters<typeof $.command.run>[0])

/** Waits for the refreshes session.start and the commands left running. */
const settle = async ($: Engine) => {
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  await ui.unmount()
}

type World = { commands: string[]; opened: unknown[]; closed: number; isOpen: boolean; columns: number; toasts: string[]; files: Map<string, string> }

const world = (on: On): World => {
  const w: World = { commands: [], opened: [], closed: 0, isOpen: false, columns: 160, toasts: [], files: new Map() }

  on('command.register', (_, e) => {
    const name = String((e as { name: string }).name)
    w.commands.push(name)

    return { value: { command: name } }
  })
  // The engine's floor: unasked (no focus here), a pane waits below 144 columns.
  on('ui.open', (_, e) => {
    w.opened.push(e)
    w.isOpen = true
    const isAsked = (e as { focus?: boolean }).focus === true

    return {
      value: (!isAsked && w.columns < 144
        ? { isPlaced: false, reason: `unasked: 144 columns; ${w.columns} now` }
        : { isPlaced: true }) as never,
    }
  })
  on('ui.close', () => {
    w.closed++
    w.isOpen = false

    return { value: {} as never }
  })
  on('ui.panes', () => ({
    value: (w.isOpen ? [{ id: 'ec-studio', title: 'ec-studio', isShown: true, isFocused: false, isPlaced: true }] : []) as never,
  }))
  on('ui.toast', (_, e) => {
    w.toasts.push(JSON.stringify(e))

    return { value: undefined as never }
  })
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'no-surface' } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: '/repo' }))
  on('session.id', () => ({ value: 'sess-1' }))
  on('env.get', () => ({ value: undefined as never }))
  mock.clock(on, { now: 1_800_000_000_000 })
  on('fs.read', (_, e) => ({ value: (w.files.get(String((e as { path: string }).path)) ?? '{"name":"ec-studio","version":"0.1.0"}') as never }))
  on('fs.exists', (_, e) => ({ value: w.files.has(String((e as { path: string }).path)) as never }))
  on('fs.list', () => ({ value: [] as never }))
  on('fs.write', () => ({ value: undefined as never }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } as never }))

  return w
}

test('the mod registers /ec-studio, /ec-workbench and /ec-projeto, and not the old commands', async ($, on) => {
  const w = world(on)
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  expect([...w.commands].sort()).toEqual(['ec-projeto', 'ec-studio', 'ec-wb', 'ec-workbench'])
  for (const old of ['ec-sidebar', 'ec-spec', 'sidebar', 'spec', 'projeto']) {
    expect(w.commands).not.toContain(old)
  }
  await settle($)
})

test('/ec-studio opens the pane, and closes it when open', async ($, on) => {
  const w = world(on)
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  // session.start seats the pane anew: start from a closed one.
  await runCommand($, 'ec-studio').catch(() => undefined)
  if (w.isOpen) {
    await runCommand($, 'ec-studio')
  }
  expect(w.isOpen).toBe(false)

  const opened = await runCommand($, 'ec-studio')
  expect(w.isOpen).toBe(true)
  expect(JSON.stringify(opened)).toContain('aberto')
  expect(JSON.stringify(w.opened.at(-1))).toContain('"columns":46')

  const closed = await runCommand($, 'ec-studio')
  expect(w.isOpen).toBe(false)
  expect(JSON.stringify(closed)).toContain('fechado')
  await settle($)
})

test('session.start asks for the dock unasked and unfocused, at 120 columns', async ($, on) => {
  const w = world(on)
  w.columns = 120
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  await settle($)

  // Below 144 the engine keeps it waiting: nothing else is asked or said.
  expect(w.opened.length).toBeGreaterThan(0)
  expect(w.opened.every(one => (one as { focus?: boolean }).focus !== true)).toBe(true)
  expect(JSON.stringify(w.opened[0])).toContain('"columns":46')
  expect(w.toasts).toEqual([])
})

test('session.start asks for the dock unasked and unfocused, at 144 columns', async ($, on) => {
  const w = world(on)
  w.columns = 144
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  await settle($)

  // From 144 the engine places it.
  expect(w.opened.length).toBeGreaterThan(0)
  expect(w.opened.every(one => (one as { focus?: boolean }).focus !== true)).toBe(true)
  expect(JSON.stringify(w.opened[0])).toContain('"columns":46')
  expect(w.toasts).toEqual([])
})

test('a pane collapsed in this session stays collapsed through a reload', async ($, on) => {
  const w = world(on)
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  await settle($)
  if (!w.isOpen) await runCommand($, 'ec-studio')
  await runCommand($, 'ec-studio') // closes: collapsed into the row above the prompt
  expect(w.isOpen).toBe(false)

  w.opened.length = 0
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  await settle($)
  expect(w.opened).toEqual([])
})

// ── 11.4: ec-ide or ec-spec still loaded ────────────────────────────────────

test('the coexistence notice names the old mods, their doubled chords and the doubled skill extensions', () => {
  const both = legacyNotice(['ec-ide', 'ec-spec'])
  expect(both).toContain('ec-ide e ec-spec ainda estão ativos nesta sessão')
  expect(both).toContain('ctrl+x 0 a 4')
  expect(both).toContain('ctrl+x 5 e 6')
  expect(both).toContain('extensões das skills openspec-* saem duplicadas')
  expect(both).toContain('scripts/update.sh --migrate')
  const one = legacyNotice(['ec-ide'])
  expect(one).toContain('ec-ide ainda está ativo')
  expect(one).not.toContain('skills')
})

test('an ec-spec mode file written in this session gives the notice once, not again on a reload', async ($, on) => {
  const w = world(on)
  const NOW = 1_800_000_000_000
  const FILE = '/tmp/claude-mods/sess-1/ec-spec.mode'
  w.files.set(FILE, JSON.stringify({ mode: 'normal', at: NOW - 5_000 }))
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  await settle($)
  const notices = () => w.toasts.filter(one => one.includes('ainda está ativo'))
  expect(notices().length).toBe(1)
  expect(notices()[0]).toContain('ec-spec ainda está ativo')
  expect(notices()[0]).not.toContain('ec-ide')

  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  await settle($)
  expect(notices().length).toBe(1)
})

test('a mode file older than a minute before the start is not the old mod here: no notice', async ($, on) => {
  const w = world(on)
  w.files.set('/tmp/claude-mods/sess-1/ec-ide.mode', JSON.stringify({ mode: 'normal', at: 1_800_000_000_000 - 10 * 60_000 }))
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  await settle($)
  expect(w.toasts.filter(one => one.includes('ainda está ativo'))).toEqual([])
})
