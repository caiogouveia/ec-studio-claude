import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

// The pane's look and its modal keyboard (change unify-mods-ui-modal-keys).

type On = Parameters<TestBody>[1]
type Engine = Parameters<TestBody>[0]
type Found = { key: string | undefined; text: string; props: Record<string, unknown> }
type Mounted = { findAll: (query: { type: string }) => Promise<readonly Found[]> }

const RUNTIME = '/run/user/1000'
const MODE_FILE = `${RUNTIME}/claude-mods/sess-1/ec-studio.mode`

const pane = (isFocused: boolean, bodyColumns = 46) =>
  ({
    plugin: 'ec-studio',
    component: 'Pane',
    requestId: 'ec-studio',
    surface: 'terminal',
    props: {
      title: 'ec-studio',
      isFocused,
      bodyColumns,
      placement: 'dock',
      scroll: { offset: 0, bodyRows: 40 },
      view: {},
    },
  }) as const

const STATUS_LINE = {
  plugin: 'ec-studio',
  component: 'StatusLine',
  requestId: 'status',
  surface: 'terminal',
  props: { text: null, isManaged: false, isWorking: false, maxRows: 2, columns: 120 },
} as const

type World = {
  status: string
  trees: string
  isMerging: boolean
  top: 'repo' | 'not-repo' | 'missing'
  entries: { name: string; kind: string; size?: number }[]
  /** File texts by absolute path, for the Files preview. */
  files: Map<string, string>
  /** What prompt.fill and prompt.submit were asked. */
  filled: { text: string; mode?: string }[]
  submitted: string[]
  /** The children process.spawn started; each runs until `release()`. */
  spawned: string[][]
  release: () => void
  /** No herdr around: HERDR_PANE_ID unset. */
  isOutsideHerdr?: boolean
  /** hx is not installed. */
  isHelixMissing?: boolean
  closes: number
  /** What `git status --porcelain` says in the other worktrees. */
  treeStatus?: string
  /** The mark of the operation that stopped (rebase-merge, …), besides isMerging's MERGE_HEAD. */
  operationMark?: string
  /** The prompts model.complete was asked. */
  asked: string[]
  /** Answers git ahead of the table below: undefined goes on to it. */
  answer?: (line: string) => string | readonly [string, number] | undefined
  /** Every path fs.read was asked for. */
  reads: string[]
  ran: string[][]
  writes: Map<string, string>
  toasts: string[]
  opened: { focus?: boolean }[]
  isFocused: boolean
  clock: ReturnType<typeof mock.clock>
  /** A stale project.json left by project-glance, or undefined for none. */
  project?: string
  /** The last commits as the collector's `git log -3` prints them. */
  log: string
  /** Every command.register the mod made. */
  commands: string[]
  /** session.cwd fails, so nothing of the project can be read. */
  isCwdBroken?: boolean
}

const world = (on: On): World => {
  const w: World = {
    status: ['## main...origin/main', ' M src/app.ts', 'A  novo.md', ''].join('\0'),
    trees: 'worktree /repo\nHEAD abc\nbranch refs/heads/main\n',
    isMerging: false,
    top: 'repo',
    entries: [
      { name: 'src', kind: 'dir' },
      { name: 'app.ts', kind: 'file' },
      { name: 'novo.md', kind: 'file' },
      { name: 'notes.md', kind: 'file' },
    ],
    files: new Map(),
    reads: [],
    filled: [],
    submitted: [],
    spawned: [],
    release: () => undefined,
    closes: 0,
    asked: [],
    ran: [],
    writes: new Map(),
    toasts: [],
    opened: [],
    isFocused: false,
    clock: undefined as never,
    log: '96206aa\t1800000000\tfeat: glance\n',
    commands: [],
  }

  on('command.register', (_, e) => {
    const name = String((e as { name: string }).name)
    w.commands.push(name)

    return { value: { command: name } }
  })
  on('ui.open', (_, e) => {
    w.opened.push(e as { focus?: boolean })
    if ((e as { focus?: boolean }).focus === true) w.isFocused = true

    return { value: { isPlaced: true } }
  })
  on('ui.close', () => {
    w.closes++
    w.isFocused = false

    return { value: {} as never }
  })
  on('model.complete', (_, e) => {
    w.asked.push(String((e as { prompt: string }).prompt))

    return { value: { isAnswered: true, text: 'feat(export): exporta o relatório em csv\n\nCo-Authored-By: x' } } as never
  })
  on('prompt.fill', (_, e) => {
    w.filled.push(e as { text: string; mode?: string })

    return { isFilled: true } as never
  })
  on('prompt.submit', (_, e) => {
    w.submitted.push(String((e as { text: string }).text))

    return { value: {} } as never
  })
  // A stand-in stream: the child runs until the test lets it go.
  on('process.spawn', async function* (_, e) {
    w.spawned.push([...(e as { argv: readonly string[] }).argv])
    await new Promise<void>(resolve => {
      w.release = resolve
    })
    yield* []

    return { value: { code: 0, signal: null } } as never
  })
  on('ui.panes', () => ({
    value: [{ id: 'ec-studio', title: 'ec-studio', isShown: true, isFocused: w.isFocused, isPlaced: true }] as never,
  }))
  on('ui.toast', (_, e) => {
    w.toasts.push(String((e as { text?: string }).text ?? e))

    return { value: undefined as never }
  })
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'no-surface' } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.cwd', () => {
    if (w.isCwdBroken === true) throw new Error('no cwd')

    return { value: '/repo' }
  })
  on('session.id', () => ({ value: 'sess-1' }))
  on('env.get', (_, e) => {
    const name = (e as { name?: string }).name

    return { value: (name === 'XDG_RUNTIME_DIR' ? RUNTIME : name === 'HERDR_PANE_ID' && w.isOutsideHerdr !== true ? 'w1:p1' : undefined) as never }
  })
  w.clock = mock.clock(on, { now: 1_800_000_000_000 })
  on('fs.read', (_, e) => {
    w.reads.push(String((e as { path: string }).path))
    const asked = w.files.get(String((e as { path: string }).path))
    if (asked !== undefined) return { value: asked as never }
    if (String((e as { path: string }).path).endsWith('/project.json')) {
      if (w.project === undefined) throw new Error('ENOENT')

      return { value: w.project as never }
    }

    return { value: '{"name":"ec-studio","version":"9.8.7"}' as never }
  })
  on('fs.exists', (_, e) => ({
    value: ((w.isMerging && String((e as { path: string }).path).endsWith('MERGE_HEAD')) ||
      (w.operationMark !== undefined && String((e as { path: string }).path).endsWith(w.operationMark)) ||
      w.files.has(String((e as { path: string }).path))) as never,
  }))
  on('fs.list', () => ({ value: w.entries.map(one => ({ size: 0, ...one })) as never }))
  on('fs.write', (_, e) => {
    const { path, text } = e as unknown as { path: string; text: string }
    w.writes.set(path, text)

    return { value: undefined as never }
  })
  on('process.run', (_, e) => {
    const argv = [...(e as { argv: readonly string[] }).argv]
    w.ran.push(argv)
    const line = argv.join(' ')

    if (argv[0] === 'hx' && w.isHelixMissing === true) throw new Error('spawn hx ENOENT')
    if (argv.includes('--untracked-files=normal')) return { value: { exitCode: 0, stdout: w.treeStatus ?? '', stderr: '' } as never }
    if (line.includes('--show-toplevel')) {
      if (w.top === 'missing') throw new Error('spawn git ENOENT')
      if (w.top === 'not-repo') {
        return { value: { exitCode: 128, stdout: '', stderr: 'fatal: not a git repository' } as never }
      }
    }
    const own = w.answer?.(line)
    if (own !== undefined) {
      const [stdout, exitCode] = typeof own === 'string' ? [own, line.includes('--no-index') ? 1 : 0] : own

      return { value: { exitCode, stdout, stderr: exitCode === 0 ? '' : stdout } as never }
    }
    const stdout = line.includes('--porcelain=v2')
      ? ['# branch.oid abc', '# branch.head main', '# branch.upstream origin/main', '# branch.ab +2 -0',
          '1 M. N... 100644 100644 100644 a b src/app.ts'].join('\n')
      : line.startsWith('git log -3')
        ? w.log
        : line.includes('ls-files')
          ? '9000 src/app.ts\n1000 src/style.css\n'
          : line.includes('remote get-url')
            ? 'git@github.com:acme/acme.git\n'
            : line.includes('--git-path')
      ? ['MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD', 'REVERT_HEAD'].map(mark => `.git/${mark}`).join('\n')
      : line.includes('rev-parse')
        ? '/repo\n'
        : line.includes('for-each-ref')
          ? 'refs/heads/main\tmain\nrefs/heads/feature/x\tfeature/x\n'
          : line.includes('status')
            ? w.status
            : line.includes('worktree list')
              ? w.trees
              : line.includes('pane split')
                ? '{"result":{"pane":{"pane_id":"w1:p9"}}}'
                : ''

    return { value: { exitCode: line.includes('pane get') ? 1 : 0, stdout, stderr: '' } as never }
  })

  return w
}

const start = async ($: Engine, w: World, isFocused: boolean, bodyColumns = 46) => {
  w.isFocused = isFocused
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  // session.start seats the pane anew (a close, then an open): the focus asked stays.
  w.isFocused = isFocused
  const first = await $.ui.mount(pane(isFocused, bodyColumns))
  await first.press({ key: 'refresh' })
  // A drawing mounted while session.start's own refresh lands can keep the
  // older tree: draw again once the data is in.
  await first.unmount()

  return $.ui.mount(pane(isFocused, bodyColumns))
}

const legend = async (ui: Mounted) =>
  (await ui.findAll({ type: 'Button' }))
    .map(one => one.key ?? '')
    .filter(key => key.startsWith('key-') && key !== 'key-enter')
    .map(key => key.slice(4))

const marked = async (ui: Mounted) =>
  (await ui.findAll({ type: 'Button' })).filter(one => one.text.startsWith('❯')).map(one => one.key)

const ALLOWED = new Set(['claude', 'subtle', 'text', 'inverseText', 'success', 'warning', 'error', '#c084fc', '#60a5fa', '#f59e0b'])
const GIT_KEYS = ['commit', 'generate', 'push', 'stage-all', 'unstage-all', 'fetch', 'pull', 'insert', 'branch-new', 'switch', 'stash']

// ── 5.2 – 5.3: colors, header, tabs, footer ─────────────────────────────────

test('NORMAL: header rule without folder or branch, numbered tabs, entry chords', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, false)

  const header = await ui.find({ key: 'header' })
  expect(header?.text.startsWith('── ec-studio v9.8.7 ─')).toBe(true)
  expect(header?.text).not.toContain('CODE')
  expect(header?.text).not.toContain('main')
  expect(await ui.find({ type: 'Text', text: /repo/ })).toBeUndefined()
  const tabs = await ui.find({ key: 'tabs' })
  expect(tabs?.text).toContain('1 Arq')
  expect(tabs?.text).toContain('3 Git')
  expect(tabs?.text).toContain('4 Spc')
  expect(tabs?.text).toContain('5 Prj')
  expect(tabs?.text).not.toContain(':')
  expect((await ui.find({ key: 'key-enter' }))?.text).toBe('ctrl+x 0 entrar · ctrl+x 1-5 abas')

  for (const one of await ui.findAll({ type: 'Text' })) {
    const { color, backgroundColor } = one.props as { color?: string; backgroundColor?: string }
    if (color !== undefined) expect(ALLOWED.has(color)).toBe(true)
    if (backgroundColor !== undefined) expect(ALLOWED.has(backgroundColor)).toBe(true)
  }
  await ui.unmount()
})

test('CODE in Git: tab keys first, 0 ajuda last; at 30 columns one row each', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true, 30)

  expect((await ui.find({ key: 'header' }))?.text).toContain(' CODE ')
  await ui.press({ key: 'tab-git' })
  expect(await legend(ui)).toEqual([...GIT_KEYS, 'down', 'up', 'open', 'ends', 'workbench', 'collapse', 'help'])
  for (const key of ['header', 'tabs', 'keys']) {
    const box = await ui.find({ key })
    expect(box?.props.height).toBe(1)
    expect(box?.props.overflow).toBe('hidden')
  }
  await ui.unmount()
})

// ── 5.4: keymap per tab ─────────────────────────────────────────────────────

test('each tab draws (and arms) only its keys', async ($, on) => {
  const w = world(on)
  w.trees += '\nworktree /repo-feat\nHEAD def\nbranch refs/heads/feat\n'
  const ui = await start($, w, true)

  // Files: e only on a file row; h only below the root.
  expect(await legend(ui)).toEqual(['filter', 'down', 'up', 'open', 'ends', 'workbench', 'collapse', 'help'])
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-down' })
  expect(await marked(ui)).toEqual(['file:app.ts'])
  expect(await legend(ui)).toEqual(['filter', 'helix', 'agent', 'down', 'up', 'open', 'ends', 'workbench', 'collapse', 'help'])
  w.ran.length = 0
  await ui.press({ key: 'key-helix' })
  expect(w.ran.some(argv => argv.join(' ').includes("hx '/repo/app.ts'"))).toBe(true)
  await ui.press({ key: 'dir:src' })
  expect(await legend(ui)).toContain('back')

  // Diffs: the list filters; an open diff has e and h, no f.
  await ui.press({ key: 'tab-diff' })
  expect(await legend(ui)).toEqual(['filter', 'down', 'up', 'open', 'ends', 'workbench', 'collapse', 'help'])
  await ui.press({ key: 'diff:novo.md' })
  expect(await legend(ui)).toEqual(['helix', 'agent', 'down', 'up', 'open', 'back', 'ends', 'workbench', 'collapse', 'help'])

  // Git: o and z only while an operation waits; the Worktrees section's n and z
  // only with the cursor in it.
  await ui.press({ key: 'tab-git' })
  expect(await legend(ui)).not.toContain('continue')
  expect(await legend(ui)).not.toContain('abort')
  expect(await legend(ui)).not.toContain('tree-new')
  await ui.press({ key: 'key-up' }) // round the top: the last row, the new worktree's
  expect(await marked(ui)).toEqual(['tree-focus'])
  expect(await legend(ui)).toContain('tree-new')
  await ui.press({ key: 'key-up' })
  expect(await marked(ui)).toEqual(['rm:/repo-feat'])
  expect(await legend(ui)).toEqual(expect.arrayContaining(['tree-new', 'remove']))

  // 6–9 are no Button's hotkey (5 is the Projeto tab); the old chords (alt+c, …) are no Button's action.
  const buttons = await ui.findAll({ type: 'Button' })
  // Only a trap (a no-op that keeps the key in the pane) holds them.
  const hotkeys = buttons
    .filter(one => !(one.key ?? '').startsWith('trap-'))
    .map(one => (one.props as { hotkey?: string }).hotkey)
  for (const key of ['6', '7', '8', '9', 'x']) {
    expect(hotkeys).not.toContain(key)
    expect(buttons.some(one => one.key === `trap-${key}`)).toBe(true)
  }
  const all = buttons.map(one => (one.props as { hotkey?: string }).hotkey).filter(Boolean)
  expect([...all].sort()).toEqual([...'abcdefghijklmnopqrstuvwxyz0123456789-.'].sort())
  expect(buttons.map(one => (one.props as { action?: string }).action).filter(Boolean).sort()).toEqual([
    'app:cycleDiffBase',
    'app:toggleDiffNoiseFilter',
    'app:toggleDiffPreSession',
    'app:toggleReplTab',
    'diff:previousSource',
    'settings:periodDay',
  ])
  await ui.unmount()
})

test('c out of the Git tab commits nothing; z on the main worktree asks nothing', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)

  expect(await legend(ui)).not.toContain('commit')
  await ui.press({ key: 'tab-git' })
  expect(await legend(ui)).not.toContain('remove')
  expect(await ui.find({ type: 'Text', text: /Nenhuma worktree além da principal/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^n nova worktree$/ })).toBeDefined()
  await ui.unmount()
})

test('alt+<tab>: a hidden tab switches in NORMAL, the shown one enters CODE; alt+0 enters', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, false)
  w.opened.length = 0

  await ui.press({ key: 'tab-git' })
  expect((await ui.find({ key: 'tabs' }))?.text).toContain(' 3 Git ')
  expect(w.opened.some(one => one.focus === true)).toBe(false)
  await ui.press({ key: 'tab-git' })
  expect(w.opened.some(one => one.focus === true)).toBe(true)
  w.opened.length = 0
  await ui.press({ key: 'brand' })
  expect(w.opened.some(one => one.focus === true)).toBe(true)
  await ui.unmount()
})

// ── 5.5: two presses ────────────────────────────────────────────────────────

test('abort: z, z aborts; z, j, z does not', async ($, on) => {
  const w = world(on)
  w.status = ['## main', 'UU conflito.ts', ''].join('\0')
  w.isMerging = true
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })
  expect(await legend(ui)).toContain('continue')

  const aborted = () => w.ran.some(argv => argv.join(' ') === 'git merge --abort')
  await ui.press({ key: 'key-abort' })
  expect((await ui.find({ key: 'key-abort' }))?.text).toContain('abortar? z de novo')
  await ui.press({ key: 'key-down' })
  expect((await ui.find({ key: 'key-abort' }))?.text).not.toContain('de novo')
  await ui.press({ key: 'key-abort' })
  expect(aborted()).toBe(false)
  await ui.press({ key: 'key-abort' })
  expect(aborted()).toBe(true)
  await ui.unmount()
})

test('a second press after 5 s arms again instead of acting', async ($, on) => {
  const w = world(on)
  w.status = ['## main', 'UU conflito.ts', ''].join('\0')
  w.isMerging = true
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })
  const aborted = () => w.ran.some(argv => argv.join(' ') === 'git merge --abort')

  await ui.press({ key: 'key-abort' })
  expect((await ui.find({ key: 'key-abort' }))?.text).toContain('abortar? z de novo')
  await w.clock.advance(5000)
  expect((await ui.find({ key: 'key-abort' }))?.text).not.toContain('de novo')
  await ui.press({ key: 'key-abort' })
  expect(aborted()).toBe(false)
  await w.clock.advance(4000)
  await ui.press({ key: 'key-abort' })
  expect(aborted()).toBe(true)
  await ui.unmount()
})

test('nosso by the cursor: l, l', async ($, on) => {
  const w = world(on)
  w.status = ['## main', 'UU conflito.ts', ''].join('\0')
  w.isMerging = true
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })

  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-down' })
  expect(await marked(ui)).toEqual(['c-ours:conflito.ts'])
  await ui.press({ key: 'key-open' })
  expect(w.ran.some(argv => argv[1] === 'checkout')).toBe(false)
  expect((await ui.find({ key: 'c-ours:conflito.ts' }))?.text).toContain('nosso? l de novo')
  await ui.press({ key: 'key-open' })
  expect(w.ran).toContainEqual(['git', 'checkout', '--ours', '--', 'conflito.ts'])
  await ui.unmount()
})

test('merge: v shows the choices on the branch; l, l merges; l, k does not', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })
  const merged = () => w.ran.some(argv => argv[1] === 'merge')

  await ui.press({ key: 'key-switch' }) // off a branch row, b goes to the first branch
  expect(await marked(ui)).toEqual(['br:feature/x'])
  await ui.press({ key: 'key-merge-menu' })
  await ui.press({ key: 'key-down' })
  expect(await marked(ui)).toEqual(['mg:default:feature/x'])
  await ui.press({ key: 'key-open' })
  expect((await ui.find({ key: 'mg:default:feature/x' }))?.text).toContain('merge? l de novo')
  await ui.press({ key: 'key-up' })
  await ui.press({ key: 'key-down' })
  expect((await ui.find({ key: 'mg:default:feature/x' }))?.text).not.toContain('de novo')
  await ui.press({ key: 'key-open' })
  expect(merged()).toBe(false)
  await ui.press({ key: 'key-open' })
  expect(w.ran).toContainEqual(['git', 'merge', '--no-edit', 'feature/x'])
  await ui.unmount()
})

test('remove worktree: z, z', async ($, on) => {
  const w = world(on)
  w.trees += '\nworktree /repo-feat\nHEAD def\nbranch refs/heads/feat\n'
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })

  await ui.press({ key: 'key-up' })
  await ui.press({ key: 'key-up' })
  expect(await marked(ui)).toEqual(['rm:/repo-feat'])
  await ui.press({ key: 'key-remove' })
  expect((await ui.find({ key: 'key-remove' }))?.text).toContain('remover? z de novo')
  expect(w.ran.some(argv => argv.join(' ').includes('worktree remove'))).toBe(false)
  await ui.press({ key: 'key-remove' })
  expect(w.ran).toContainEqual(['git', 'worktree', 'remove', '/repo-feat'])
  await ui.unmount()
})

// ── 5.6: mode ───────────────────────────────────────────────────────────────

test('the status line shows only the mode, and ec-studio.mode follows it', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, false)
  const fileMode = () => JSON.parse(w.writes.get(MODE_FILE) ?? '{}').mode as string

  expect(fileMode()).toBe('normal')
  let status = await $.ui.mount(STATUS_LINE)
  expect((await status.findAll({ type: 'Text' })).length).toBe(0)
  await status.unmount()

  await ui.press({ key: 'brand' })
  expect(fileMode()).toBe('code')
  status = await $.ui.mount(STATUS_LINE)
  expect((await status.findAll({ type: 'Text' })).map(one => one.text)).toEqual([' CODE · ec-studio '])
  await status.unmount()

  await ui.press({ key: 'tab-git' })
  await ui.press({ key: 'message-focus' })
  expect(fileMode()).toBe('insert')
  status = await $.ui.mount(STATUS_LINE)
  expect(await status.find({ type: 'Text', text: /^ INSERT · ec-studio $/ })).toBeDefined()
  await status.unmount()

  w.isFocused = false
  await w.clock.advance(1000)
  expect(fileMode()).toBe('normal')
  await ui.unmount()
})

test('in INSERT no key of the map is armed: a letter goes to the field', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })
  await ui.press({ key: 'message-focus' })

  const armed = (await ui.findAll({ type: 'Button' }))
    .map(one => (one.props as { hotkey?: string }).hotkey)
    .filter(Boolean)
  expect(armed).toEqual([])
  await ui.unmount()
})

// ── 5.7: help, filter, empty states and git errors ──────────────────────────

test('0 opens the grouped help in place of the tab, 0 closes it', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })

  await ui.press({ key: 'key-help' })
  for (const group of [/^Comum$/, /^Esta aba$/, /^Pelo prompt$/]) {
    expect(await ui.find({ type: 'Text', text: group })).toBeDefined()
  }
  expect(await ui.find({ type: 'Text', text: /^c\s+commit$/ })).toBeDefined()
  expect(await ui.find({ key: 'commit' })).toBeUndefined()
  await ui.press({ key: 'key-help' })
  expect(await ui.find({ type: 'Text', text: /^Pelo prompt$/ })).toBeUndefined()
  expect(await ui.find({ key: 'commit' })).toBeDefined()
  await ui.unmount()
})

test('the Files filter: this folder only, cleared by a folder or tab change', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  const fileMode = () => JSON.parse(w.writes.get(MODE_FILE) ?? '{}').mode as string
  const rows = async () =>
    (await ui.findAll({ type: 'Button' })).map(one => one.key ?? '').filter(key => /^(dir|file):/.test(key))

  // The cursor on app.ts, which the filter hides: it goes to the first left.
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-filter' })
  expect(fileMode()).toBe('insert')
  await ui.input({ key: 'filter', text: 'MD' })
  expect(await rows()).toEqual(['file:notes.md', 'file:novo.md'])
  expect((await ui.find({ key: 'filter-line' }))?.text).toBe('filtro: MD ×')
  expect(await marked(ui)).toEqual(['file:notes.md'])
  expect(fileMode()).toBe('code')

  await ui.press({ key: 'key-filter' })
  expect((await ui.find({ key: 'filter' }))?.props.value).toBe('MD')
  await ui.input({ key: 'filter', text: '' })
  expect((await rows()).length).toBe(4)

  await ui.press({ key: 'key-filter' })
  await ui.input({ key: 'filter', text: 'zzz' })
  expect(await ui.find({ type: 'Text', text: /nada com «zzz»/ })).toBeDefined()

  await ui.press({ key: 'filter-clear' })
  expect((await rows()).length).toBe(4)
  await ui.press({ key: 'key-filter' })
  await ui.input({ key: 'filter', text: 'src' })
  await ui.press({ key: 'dir:src' })
  expect(await ui.find({ key: 'filter-line' })).toBeUndefined()
  await ui.press({ key: 'key-filter' })
  await ui.input({ key: 'filter', text: 'md' })
  await ui.press({ key: 'tab-diff' })
  expect(await ui.find({ key: 'filter-line' })).toBeUndefined()
  await ui.unmount()
})

test('Files: a conflict shows on the file and its folder; h at the root stays there', async ($, on) => {
  const w = world(on)
  w.status = ['## main', 'UU src/a.ts', ''].join('\0')
  w.entries = [
    { name: 'src', kind: 'dir' },
    { name: 'a.ts', kind: 'file' },
  ]
  const ui = await start($, w, true)

  expect(await legend(ui)).not.toContain('back')
  const folder = await ui.find({ key: 'dir:src' })
  expect(folder?.text).toContain('src !')
  expect(await ui.find({ type: 'Text', text: /^ !$/ })).toBeDefined()
  const bang = (await ui.findAll({ type: 'Text' })).filter(one => one.text === ' !')
  expect(bang.every(one => (one.props as { color?: string }).color === 'error')).toBe(true)

  await ui.press({ key: 'dir:src' })
  expect((await ui.find({ key: 'file:a.ts' }))?.text).toContain('a.ts !')
  expect(await legend(ui)).toContain('back')
  await ui.press({ key: 'key-back' })
  await ui.press({ key: 'key-down' })
  expect(await legend(ui)).not.toContain('back')
  await ui.unmount()
})

test('Files preview: numbered text read again at every refresh; h goes back to the list', async ($, on) => {
  const w = world(on)
  w.files.set('/repo/notes.md', 'um\ndois\n')
  w.entries.find(one => one.name === 'notes.md')!.size = 9
  const ui = await start($, w, true)

  await ui.press({ key: 'file:notes.md' })
  const line = (n: number) => ui.find({ type: 'Text', text: new RegExp(`^${n} \\S`) })
  expect((await line(1))?.text).toBe('1 um')
  expect((await line(2))?.text).toBe('2 dois')
  expect(await line(3)).toBeUndefined()

  w.files.set('/repo/notes.md', 'um\ndois\ntrês\n')
  await ui.press({ key: 'refresh' })
  expect((await line(3))?.text).toBe('3 três')

  expect(await legend(ui)).toEqual(expect.arrayContaining(['helix', 'back']))
  await ui.press({ key: 'key-back' })
  expect(await line(1)).toBeUndefined()
  expect(await marked(ui)).toEqual(['file:notes.md'])
  await ui.unmount()
})

test('Files preview: a PNG and a 2 MiB file show only a notice with the size', async ($, on) => {
  const w = world(on)
  w.entries.push({ name: 'logo.png', kind: 'file', size: 1536 }, { name: 'big.log', kind: 'file', size: 2 * 1024 * 1024 })
  w.files.set('/repo/logo.png', '\u0089PNG\r\n\u001a\n\u0000\u0000\u0000\rIHDR')
  w.files.set('/repo/big.log', 'x'.repeat(10))
  const ui = await start($, w, true)

  await ui.press({ key: 'file:logo.png' })
  expect(await ui.find({ type: 'Text', text: /^Arquivo binário \(1,5 KiB\): sem preview\.$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^1 / })).toBeUndefined()
  await ui.press({ key: 'key-back' })

  await ui.press({ key: 'file:big.log' })
  expect(await ui.find({ type: 'Text', text: /grande demais para o preview \(2,0 MiB; o limite é 1 MiB\)/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^1 / })).toBeUndefined()
  // Above 1 MiB the file is not even read.
  expect(w.reads).not.toContain('/repo/big.log')
  await ui.unmount()
})

test('Files: @ in the preview puts @src/git.ts in the prompt, submits nothing, and hands the keys back', async ($, on) => {
  const w = world(on)
  w.entries = [
    { name: 'src', kind: 'dir' },
    { name: 'git.ts', kind: 'file' },
  ]
  const ui = await start($, w, true)
  await ui.press({ key: 'dir:src' })
  await ui.press({ key: 'file:git.ts' })
  expect(await ui.find({ key: 'preview-helix' })).toBeDefined()
  w.opened.length = 0
  const closesBefore = w.closes

  await ui.press({ key: 'silent-agent-at' })
  expect(w.filled.map(({ text, mode }) => ({ text, mode }))).toEqual([{ text: '@src/git.ts ', mode: 'insert' }])
  expect(w.submitted).toEqual([])
  // The pane held the keys: closed and opened again without asking for them.
  expect(w.closes).toBe(closesBefore + 1)
  expect(w.opened.length).toBeGreaterThan(0)
  expect(w.opened.every(one => one.focus !== true)).toBe(true)
  expect(JSON.parse(w.writes.get(MODE_FILE) ?? '{}').mode).toBe('normal')
  await ui.unmount()
})

test('Files: y on a folder puts @src/ in the prompt', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await ui.press({ key: 'key-down' })
  expect(await marked(ui)).toEqual(['dir:src'])

  await ui.press({ key: 'key-agent' })
  expect(w.filled.map(({ text, mode }) => ({ text, mode }))).toEqual([{ text: '@src/ ', mode: 'insert' }])
  await ui.unmount()
})

test('Helix outside herdr: the default terminal, and the same file never twice', async ($, on) => {
  const w = world(on)
  w.isOutsideHerdr = true
  const ui = await start($, w, true)
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-down' })
  expect(await marked(ui)).toEqual(['file:app.ts'])

  await ui.press({ key: 'key-helix' })
  expect(w.spawned).toEqual([['xdg-terminal-exec', 'hx', '/repo/app.ts']])
  await ui.press({ key: 'key-helix' })
  expect(w.spawned.length).toBe(1)
  expect(w.toasts.some(one => one.includes('app.ts já está aberto no Helix'))).toBe(true)

  // Helix exits: the file can open again.
  w.release()
  await w.clock.advance(10)
  await ui.press({ key: 'key-helix' })
  expect(w.spawned.length).toBe(2)
  w.release()
  await ui.unmount()
})

test('Helix missing: says so and opens nothing', async ($, on) => {
  const w = world(on)
  w.isOutsideHerdr = true
  w.isHelixMissing = true
  const ui = await start($, w, true)
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-down' })

  await ui.press({ key: 'key-helix' })
  expect(w.spawned).toEqual([])
  expect(w.toasts.some(one => one.includes('Helix não encontrado'))).toBe(true)
  await ui.unmount()
})

test('Diffs: +N -M per file, an untracked file counted by its lines', async ($, on) => {
  const w = world(on)
  w.status = ['## main', ' M a.ts', '?? novo.txt', ''].join('\0')
  w.answer = line =>
    line.startsWith('git diff --numstat HEAD')
      ? '3\t1\ta.ts\n'
      : line.includes('--no-index --numstat')
        ? '5\t0\tnovo.txt\n'
        : undefined
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-diff' })

  expect((await ui.find({ key: 'diff:a.ts' }))?.text).toContain('a.ts +3 -1')
  expect((await ui.find({ key: 'diff:novo.txt' }))?.text).toContain('novo.txt +5 -0')
  await ui.unmount()
})

test('Diffs: added lines in success, removed in error, headers in subtle; y asks for a review', async ($, on) => {
  const w = world(on)
  w.status = ['## main', ' M src/a.ts', ''].join('\0')
  w.answer = line =>
    line.startsWith('git diff --no-color HEAD')
      ? ['diff --git a/src/a.ts b/src/a.ts', '--- a/src/a.ts', '+++ b/src/a.ts', '@@ -1,2 +1,2 @@', ' igual', '-velho', '+novo', ''].join('\n')
      : undefined
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-diff' })
  await ui.press({ key: 'diff:src/a.ts' })

  const colorOf = async (text: string) =>
    ((await ui.find({ type: 'Text', text: new RegExp(`^${text.replace(/[+@\-]/g, '\\$&')}$`) }))?.props as { color?: string } | undefined)?.color
  expect(await colorOf('+novo')).toBe('success')
  expect(await colorOf('-velho')).toBe('error')
  expect(await colorOf('@@ -1,2 +1,2 @@')).toBe('subtle')
  expect(await colorOf('+++ b/src/a.ts')).toBe('subtle')
  expect(await colorOf(' igual')).toBe('text')

  await ui.press({ key: 'key-agent' })
  expect(w.filled.map(({ text, mode }) => ({ text, mode }))).toEqual([{ text: 'Revise o diff de @src/a.ts ', mode: 'insert' }])
  expect(w.submitted).toEqual([])

  // h goes back to the list, where y asks for the file under the cursor.
  await ui.press({ key: 'key-back' })
  expect(await marked(ui)).toEqual(['diff:src/a.ts'])
  await ui.press({ key: 'silent-agent-at' })
  expect(w.filled.at(-1)?.text).toBe('Revise o diff de @src/a.ts ')
  await ui.unmount()
})

test('Git: m with nothing staged warns and asks no model', async ($, on) => {
  const w = world(on)
  w.status = ['## main', ' M a.ts', ''].join('\0')
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })

  await ui.press({ key: 'key-generate' })
  expect(w.asked).toEqual([])
  expect(w.toasts.some(one => one.includes('nada em stage'))).toBe(true)
  await ui.unmount()
})

test('Git: m on feat/add-export asks with the change and its goal; no co-author comes back', async ($, on) => {
  const w = world(on)
  w.status = ['## feat/add-export', 'M  a.ts', ''].join('\0')
  w.files.set('/repo/openspec/changes/add-export/INTENT.md', '## Objetivo\n\nExportar o relatório em CSV.\n')
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })

  await ui.press({ key: 'key-generate' })
  expect(w.asked.length).toBe(1)
  expect(w.asked[0]).toContain('Change do OpenSpec: add-export')
  expect(w.asked[0]).toContain('Objetivo da change: Exportar o relatório em CSV.')
  const field = (await ui.findAll({ type: 'Input' }))[0]
  expect(String((field?.props as { value?: string; defaultValue?: string }).defaultValue ?? (field?.props as { value?: string }).value)).toBe('feat(export): exporta o relatório em csv')
  await ui.unmount()
})

test('the Diffs filter goes by path', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-diff' })
  const rows = async () =>
    (await ui.findAll({ type: 'Button' })).map(one => one.key ?? '').filter(key => key.startsWith('diff:'))

  await ui.press({ key: 'key-filter' })
  await ui.input({ key: 'filter', text: 'src/' })
  expect(await rows()).toEqual(['diff:src/app.ts'])
  await ui.unmount()
})

test('git missing: says how to fix it', async ($, on) => {
  const w = world(on)
  w.top = 'missing'
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })
  expect(await ui.find({ type: 'Text', text: /`git` não encontrado/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /instale o git ou confira o PATH/ })).toBeDefined()
  await ui.unmount()
})

test('not a repository: suggests git init', async ($, on) => {
  const w = world(on)
  w.top = 'not-repo'
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-diff' })
  expect(await ui.find({ type: 'Text', text: /esta pasta não é um repositório git/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /git init/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /não encontrado/ })).toBeUndefined()
  await ui.unmount()
})

// ── Collapse ([-] / -) ──────────────────────────────────────────────────────

const bandOf = ($: Engine) =>
  $.ui.mount({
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
  } as never)

test('- closes the pane into a row above the prompt; the row reopens it focused', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)

  const before = await bandOf($)
  expect(await before.find({ key: 'reopen' })).toBeUndefined()
  // Open, an unseen Button keeps the chord alive for a hidden dock tab.
  expect(await before.find({ key: 'enter-hidden' })).toBeDefined()
  await before.unmount()

  expect((await ui.find({ key: 'collapse' }))?.text).toBe('[-]')
  await ui.press({ key: 'key-collapse' }) // - in CODE
  await ui.unmount()

  const band = await bandOf($)
  const row = await band.find({ key: 'reopen' })
  expect(row?.text).toBe('── ec-studio [+] ctrl+x 0 abre')
  w.opened.length = 0
  await band.press({ key: 'reopen' })
  expect(w.opened.some(one => one.focus === true)).toBe(true)
  await band.unmount()

  const after = await bandOf($)
  expect(await after.find({ key: 'reopen' })).toBeUndefined()
  await after.unmount()
})

test('collapsed and reopened, the pane comes back on the same tab and row', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })
  await ui.press({ key: 'key-down' })
  const row = (await marked(ui))[0]
  expect(row).toBeDefined()
  await ui.press({ key: 'key-collapse' })
  await ui.unmount()

  const band = await bandOf($)
  await band.press({ key: 'reopen' })
  await band.unmount()
  const back = await $.ui.mount(pane(true))
  expect((await back.find({ key: 'tabs' }))?.text).toContain('Git')
  expect(await marked(back)).toEqual([row])
  await back.unmount()
})

// ── Chrome by width, and the Specs tab's sub-tabs ───────────────────────────

test('46 columns show the short tab labels, 80 the long ones', async ($, on) => {
  const w = world(on)
  const narrow = await start($, w, false, 46)
  const short = (await narrow.find({ key: 'tabs' }))?.text ?? ''
  expect(short).toContain('1 Arq')
  expect(short).toContain('5 Prj')
  expect(short).not.toContain('Arquivos')
  await narrow.unmount()

  const wide = await $.ui.mount(pane(false, 80))
  const long = (await wide.find({ key: 'tabs' }))?.text ?? ''
  expect(long).toContain('1 Arquivos')
  expect(long).toContain('4 Specs')
  expect(long).toContain('5 Projeto')
  await wide.unmount()
})

test('the Specs tab shows its sub-tabs; [ and ] go round them, and others show none', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  expect(await ui.find({ key: 'subtabs' })).toBeUndefined()

  await ui.press({ key: 'tab-spec' })
  expect(await ui.find({ key: 'subtabs' })).toBeDefined()
  const subs = (await ui.findAll({ type: 'Button' })).filter(one => (one.key ?? '').startsWith('sub-') && !(one.key ?? '').startsWith('sub-p') && !(one.key ?? '').startsWith('sub-n'))
  expect(subs.map(one => one.text.trim())).toEqual(['Changes', 'Detalhe', 'Docs', 'Deps', 'Issues'])
  const active = async () => (await ui.findAll({ type: 'Text' })).find(one => (one.props as { backgroundColor?: string }).backgroundColor === 'claude' && /^ (Changes|Detalhe|Docs|Deps|Issues) $/.test(one.text))?.text.trim()
  expect(await active()).toBe('Changes')

  await ui.press({ key: 'key-sub-next' })
  expect(await active()).toBe('Detalhe')
  await ui.press({ key: 'key-sub-prev' })
  await ui.press({ key: 'key-sub-prev' })
  expect(await active()).toBe('Issues')
  await ui.press({ key: 'sub-docs' })
  expect(await active()).toBe('Docs')

  // The sub-tab is kept while another tab shows.
  await ui.press({ key: 'tab-git' })
  expect(await ui.find({ key: 'subtabs' })).toBeUndefined()
  await ui.press({ key: 'tab-spec' })
  expect(await active()).toBe('Docs')
  await ui.unmount()
})

// ── Projeto: read by the ide itself (project/collect.ts) ────────────────────

const lsFiles = (w: World) => w.ran.filter(argv => argv.includes('ls-files')).length

const projeto = async ($: Engine) =>
  (await $.command.run({ command: 'ec-projeto', args: '' } as Parameters<typeof $.command.run>[0])).text ?? ''

test('Projeto: the ide alone reads the project; a stale project.json is ignored', async ($, on) => {
  const w = world(on)
  w.project = JSON.stringify({ name: 'velho', root: '/old', isRepo: false, langs: [], stack: [] })
  w.entries.push({ name: 'package.json', kind: 'file' })
  const ui = await start($, w, true)

  await ui.press({ key: 'tab-project' })
  await ui.unmount()
  const tab = await $.ui.mount(pane(true))
  expect((await tab.find({ key: 'tabs' }))?.text).toContain(' Prj ') // in CODE the digit is the engine's `5: `
  expect(await tab.find({ type: 'Text', text: /repo v9\.8\.7/ })).toBeDefined()
  expect(await tab.find({ type: 'Text', text: /1 staged/ })).toBeDefined()
  expect(await tab.find({ type: 'Text', text: /TypeScript/ })).toBeDefined()
  expect(await tab.find({ type: 'Text', text: /acme\/acme/ })).toBeDefined()
  expect(await tab.find({ type: 'Text', text: /velho|project-glance/ })).toBeUndefined()
  await tab.unmount()
})

test('Projeto: the last 3 commits, ahead, staged without "limpo", the stack in chips', async ($, on) => {
  const w = world(on)
  w.log = '1111111\t1800000000\tfeat: um\n2222222\t1799990000\tfix: dois\n3333333\t1799980000\tchore: três\n'
  w.entries.push({ name: 'package.json', kind: 'file' }, { name: 'pnpm-lock.yaml', kind: 'file' })
  w.files.set('/repo/package.json', '{"version":"1.4.2","dependencies":{"react":"18"}}')
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-project' })
  await ui.unmount()
  const tab = await $.ui.mount(pane(true))

  for (const subject of ['feat: um', 'fix: dois', 'chore: três']) {
    expect(await tab.find({ type: 'Text', text: new RegExp(subject) })).toBeDefined()
  }
  expect(await tab.find({ type: 'Text', text: /↑2/ })).toBeDefined()
  expect(await tab.find({ type: 'Text', text: /1 staged/ })).toBeDefined()
  expect(await tab.find({ type: 'Text', text: /limpo/ })).toBeUndefined()
  expect(await tab.find({ type: 'Text', text: /^ React $/ })).toBeDefined()
  expect(await tab.find({ type: 'Text', text: /^ pnpm $/ })).toBeDefined()
  await tab.unmount()
})

test('Projeto: a turn that commits shows the new commit; r and every 20 s read again', async ($, on) => {
  const w = world(on)
  on('turn.complete', (_, e) => ({ text: (e as { answer: string }).answer }))
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-project' })
  await ui.unmount()

  w.log = '1234567\t1800000000\tfix: novo commit\n'
  await $.turn.complete({ turnId: 't1', answer: 'feito', durationMs: 1, isAborted: false, reason: 'answer' } as never)
  const shown = await $.ui.mount(pane(true))
  expect(await shown.find({ type: 'Text', text: /novo commit/ })).toBeDefined()

  const before = lsFiles(w)
  await shown.press({ key: 'refresh' })
  expect(lsFiles(w)).toBe(before + 1)
  await w.clock.advance(20_000)
  expect(lsFiles(w)).toBeGreaterThan(before + 1)
  await shown.unmount()
})

test('/ec-projeto: waits for the first read, with the pane collapsed too', async ($, on) => {
  const w = world(on)
  w.entries.push({ name: 'package.json', kind: 'file' })
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  expect(w.commands).toContain('ec-projeto')
  expect(w.commands).not.toContain('projeto')
  expect(w.commands).not.toContain('sidebar')

  const text = await projeto($)
  expect(text).toContain('repo v9.8.7 — /repo')
  expect(text).toContain('último commit: 96206aa feat: glance')
  expect(text).toContain('stack:')

  const ui = await $.ui.mount(pane(true))
  await ui.press({ key: 'brand' })
  await ui.press({ key: 'key-collapse' })
  await ui.unmount()
  expect(await projeto($)).toContain('repo v9.8.7')
})

test('/ec-projeto with nothing read: says it could not', async ($, on) => {
  world(on).isCwdBroken = true
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  expect(await projeto($)).toBe('Não consegui ler o projeto.')
})

// ── 5.3 – 5.8: stash, branches, merge and rebase, discard, commits ──────────

const gitTabOf = async ($: Engine, w: World) => {
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-git' })

  return ui
}

test('stash: w keeps the changes; on a clean tree w pops; an entry drops with two presses', async ($, on) => {
  const w = world(on)
  let ui = await gitTabOf($, w)
  await ui.press({ key: 'key-stash' })
  expect(w.ran).toContainEqual(['git', 'stash', 'push', '-u'])
  await ui.unmount()

  w.status = ['## main', ''].join('\0')
  w.answer = line => (line.startsWith('git stash list') ? 'stash@{0}\tWIP on main: abc feat\n' : undefined)
  ui = await gitTabOf($, w)
  expect((await ui.find({ key: 'key-stash' }))?.text).toContain('stash pop')
  await ui.press({ key: 'key-stash' })
  expect(w.ran).toContainEqual(['git', 'stash', 'pop'])

  await ui.press({ key: 'sa:stash@{0}' })
  expect(w.ran).toContainEqual(['git', 'stash', 'apply', 'stash@{0}'])
  w.ran.length = 0
  await ui.press({ key: 'sd:stash@{0}' })
  expect((await ui.find({ key: 'sd:stash@{0}' }))?.text).toContain('descartar? l de novo')
  expect(w.ran.some(argv => argv[2] === 'drop')).toBe(false)
  await ui.press({ key: 'sd:stash@{0}' })
  expect(w.ran).toContainEqual(['git', 'stash', 'drop', 'stash@{0}'])
  await ui.unmount()
})

test('branches: switch a local one, track a remote one, rename the current one', async ($, on) => {
  const w = world(on)
  w.answer = line =>
    line.startsWith('git for-each-ref')
      ? 'refs/heads/main\tmain\nrefs/heads/feature/x\tfeature/x\nrefs/remotes/origin/main\torigin/main\nrefs/remotes/origin/novo\torigin/novo\n'
      : undefined
  const ui = await gitTabOf($, w)

  // origin/main has a local copy: only origin/novo is offered as remote.
  expect(await ui.find({ key: 'br:origin/main' })).toBeUndefined()
  await ui.press({ key: 'br:feature/x' })
  expect(w.ran).toContainEqual(['git', 'switch', 'feature/x'])
  await ui.press({ key: 'br:origin/novo' })
  expect(w.ran).toContainEqual(['git', 'switch', '--track', 'origin/novo'])

  await ui.press({ key: 'br-rename' })
  expect(await ui.find({ type: 'Input' })).toBeDefined()
  expect(JSON.parse(w.writes.get(MODE_FILE) ?? '{}').mode).toBe('insert')
  await ui.unmount()
})

test('branches: d twice deletes; not merged, d twice more forces -D; the current one never', async ($, on) => {
  const w = world(on)
  w.answer = line =>
    line === 'git branch -d feature/x'
      ? ['error: the branch feature/x is not fully merged', 1]
      : line.startsWith('git merge-base --is-ancestor')
        ? ['', 1]
        : undefined
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'key-switch' })
  expect(await marked(ui)).toEqual(['br:feature/x'])

  await ui.press({ key: 'key-delete' })
  expect((await ui.find({ key: 'key-delete' }))?.text).toContain('deletar? d de novo')
  await ui.press({ key: 'key-delete' })
  expect(w.ran).toContainEqual(['git', 'branch', '-d', 'feature/x'])
  expect(w.toasts.some(one => one.includes('não está mesclado'))).toBe(true)
  expect((await ui.find({ key: 'key-delete' }))?.text).toContain('forçar? d de novo')
  await ui.press({ key: 'key-delete' })
  expect(w.ran).toContainEqual(['git', 'branch', '-D', 'feature/x'])
  // The current branch has no row to delete from.
  expect(await ui.find({ key: 'br:main' })).toBeUndefined()
  await ui.unmount()
})

test('branches: n opens the new branch field; a name makes it and switches', async ($, on) => {
  const w = world(on)
  w.answer = line => (line.startsWith('git show-ref --verify') ? ['', 1] : undefined)
  const ui = await gitTabOf($, w)

  await ui.press({ key: 'key-branch-new' })
  const field = (await ui.findAll({ type: 'Input' })).find(one => one.key === 'branch-new')
  expect(field).toBeDefined()
  await ui.input({ key: 'branch-new', text: 'feat/add-export', kind: 'submit' })
  expect(w.ran).toContainEqual(['git', 'switch', '-c', 'feat/add-export'])
  await ui.unmount()
})

test('merge --squash leaves the changes staged; a rebase that conflicts stops the operation', async ($, on) => {
  const w = world(on)
  w.answer = line => (line === 'git rebase feature/x' ? ['CONFLICT (content): Merge conflict in a.ts', 1] : undefined)
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'key-switch' })
  await ui.press({ key: 'key-merge-menu' })

  await ui.press({ key: 'mg:squash:feature/x' })
  await ui.press({ key: 'mg:squash:feature/x' })
  expect(w.ran).toContainEqual(['git', 'merge', '--squash', 'feature/x'])
  expect(w.toasts.some(one => one.includes('em stage, sem commit de merge'))).toBe(true)

  await ui.press({ key: 'br:feature/x' }) // switches; the menu closed
  w.isMerging = true
  await ui.press({ key: 'key-switch' })
  await ui.press({ key: 'key-merge-menu' })
  await ui.press({ key: 'mg:rebase:feature/x' })
  await ui.press({ key: 'mg:rebase:feature/x' })
  expect(w.ran).toContainEqual(['git', 'rebase', 'feature/x'])
  expect(w.toasts.some(one => one.includes('rebase parou em conflitos'))).toBe(true)
  await ui.unmount()
})

test('discard: x twice restores the tree only, and deletes an untracked file', async ($, on) => {
  const w = world(on)
  w.status = ['## main', 'MM a.ts', '?? solto.txt', ''].join('\0')
  const ui = await gitTabOf($, w)

  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-down' })
  expect(await marked(ui)).toEqual(['tree:a.ts'])
  await ui.press({ key: 'key-discard' })
  expect((await ui.find({ key: 'tree:a.ts' }))?.text).toContain('descartar? x de novo')
  expect(w.ran.some(argv => argv[1] === 'restore')).toBe(false)
  await ui.press({ key: 'key-discard' })
  expect(w.ran).toContainEqual(['git', 'restore', '--worktree', '--', 'a.ts'])
  // The index is never touched: no --staged, no reset.
  expect(w.ran.some(argv => argv.includes('--staged') || argv[1] === 'reset')).toBe(false)

  await ui.press({ key: 'key-down' })
  expect(await marked(ui)).toEqual(['tree:solto.txt'])
  await ui.press({ key: 'key-discard' })
  await ui.press({ key: 'key-discard' })
  expect(w.ran).toContainEqual(['git', 'clean', '-f', '--', 'solto.txt'])
  await ui.unmount()
})

test('commits: the last ones with age; one ahead of upstream is marked unpushed', async ($, on) => {
  const w = world(on)
  w.status = ['## main...origin/main [ahead 1]', ''].join('\0')
  w.answer = line =>
    line.startsWith('git log -n 10') ? 'abc1234\t2 minutos atrás\tfeat: novo\ndef5678\t3 dias atrás\tfix: velho\n' : undefined
  const ui = await gitTabOf($, w)

  expect(await ui.find({ type: 'Text', text: /^↑ abc1234 feat: novo · 2 minutos atrás$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^ {2}def5678 fix: velho · 3 dias atrás$/ })).toBeDefined()
  expect(w.ran).toContainEqual(['git', 'log', '-n', '10', '--format=%h\t%ar\t%s'])
  await ui.unmount()
})

// ── 5.7: the stopped operation and its conflicts ────────────────────────────

test('conflicts: merge has continuar and abortar; only a rebase has pular', async ($, on) => {
  const w = world(on)
  w.status = ['## main', 'UU a.ts', ''].join('\0')
  w.isMerging = true
  let ui = await gitTabOf($, w)
  expect(await ui.find({ key: 'op-continue' })).toBeDefined()
  expect(await ui.find({ key: 'op-abort' })).toBeDefined()
  expect(await ui.find({ key: 'op-skip' })).toBeUndefined()
  await ui.unmount()

  w.isMerging = false
  w.operationMark = 'rebase-merge'
  ui = await gitTabOf($, w)
  expect((await ui.find({ type: 'Text', text: /rebase em andamento/ }))).toBeDefined()
  await ui.press({ key: 'op-skip' })
  expect(w.ran).toContainEqual(['git', '-c', 'core.editor=true', 'rebase', '--skip'])
  await ui.unmount()
})

test('conflicts: resolvido refuses while markers are left, then marks it', async ($, on) => {
  const w = world(on)
  w.status = ['## main', 'UU a.ts', ''].join('\0')
  w.isMerging = true
  w.files.set('/repo/a.ts', '<<<<<<< HEAD\nnosso\n=======\ndeles\n>>>>>>> feature/x\n')
  const ui = await gitTabOf($, w)

  await ui.press({ key: 'c-done:a.ts' })
  expect(w.toasts.some(one => one.includes('a.ts ainda tem marcadores de conflito'))).toBe(true)
  expect(w.ran.some(argv => argv[1] === 'add')).toBe(false)
  w.files.set('/repo/a.ts', 'junto\n')
  await ui.press({ key: 'c-done:a.ts' })
  expect(w.ran).toContainEqual(['git', 'add', '-A', '--', 'a.ts'])
  await ui.unmount()
})

test('conflicts: agente puts the ask with the operation and both sides in the prompt, unsent', async ($, on) => {
  const w = world(on)
  w.status = ['## main', 'UU a.ts', ''].join('\0')
  w.isMerging = true
  const ui = await gitTabOf($, w)

  await ui.press({ key: 'c-agent:a.ts' })
  const asked = w.filled.at(-1)?.text ?? ''
  expect(asked.startsWith('Resolva o conflito de @a.ts deixado pelo merge.')).toBe(true)
  expect(asked).toContain('"nosso"')
  expect(asked).toContain('"deles"')
  expect(asked).toContain('<<<<<<<')
  expect(w.filled.at(-1)?.mode).toBe('insert')
  expect(w.submitted).toEqual([])
  await ui.unmount()
})

// ── 5.9: worktrees in the Git tab ───────────────────────────────────────────

test('worktrees: compact path, clean or dirty, the main one marked; z on it says why not', async ($, on) => {
  const w = world(on)
  w.trees += '\nworktree /repo-feat\nHEAD def\nbranch refs/heads/feat/x\n'
  w.treeStatus = ' M b.ts\n'
  const ui = await gitTabOf($, w)

  expect((await ui.find({ key: 'rm:/repo' }))?.text).toContain('main /repo · principal · esta sessão · suja')
  expect((await ui.find({ key: 'rm:/repo-feat' }))?.text).toContain('feat/x ../repo-feat · suja')
  w.ran.length = 0
  await ui.press({ key: 'rm:/repo' })
  expect(w.toasts.some(one => one.includes('a worktree principal não se remove'))).toBe(true)
  expect(w.ran.some(argv => argv.join(' ').includes('worktree remove'))).toBe(false)
  await ui.unmount()
})

test('worktrees: a dirty one asks forçar? after the first pair, then removes with --force', async ($, on) => {
  const w = world(on)
  w.trees += '\nworktree /repo-feat\nHEAD def\nbranch refs/heads/feat/x\n'
  w.treeStatus = '?? novo.txt\n'
  const ui = await gitTabOf($, w)

  await ui.press({ key: 'rm:/repo-feat' })
  expect((await ui.find({ key: 'rm:/repo-feat' }))?.text).toContain('remover? z de novo')
  await ui.press({ key: 'rm:/repo-feat' })
  expect(w.ran.some(argv => argv.join(' ').includes('worktree remove'))).toBe(false)
  expect((await ui.find({ key: 'rm:/repo-feat' }))?.text).toContain('forçar? z de novo')
  await ui.press({ key: 'rm:/repo-feat' })
  await ui.press({ key: 'rm:/repo-feat' })
  expect(w.ran).toContainEqual(['git', 'worktree', 'remove', '--force', '/repo-feat'])
  await ui.unmount()
})

// ── 9: the Workbench ────────────────────────────────────────────────────────

const workbench = (columns = 140, placement: 'full' | 'inline' | 'dock' = 'full') =>
  ({ ...pane(true, columns), requestId: 'ec-studio-wb', props: { ...pane(true, columns).props, title: 'ec-studio · Workbench', placement } }) as const

test('Workbench: . opens it full screen on the dock\'s tab; the cursor\'s diff at the right, j moves it', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-diff' })
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-workbench' })
  expect(w.opened.some(one => (one as { id?: string; placement?: string }).id === 'ec-studio-wb' && (one as { placement?: string }).placement === 'full')).toBe(true)
  await ui.unmount()

  const wb = await $.ui.mount(workbench())
  expect(await wb.find({ key: 'wb-list' })).toBeDefined()
  expect(await wb.find({ key: 'diff:src/app.ts' })).toBeDefined()
  expect(await wb.find({ key: 'diff-back' })).toBeDefined()
  expect(await wb.find({ type: 'Text', text: /^src\/app\.ts$/ })).toBeDefined()
  await wb.press({ key: 'key-down' })
  expect(await wb.find({ type: 'Text', text: /^novo\.md$/ })).toBeDefined()
  expect(await wb.find({ type: 'Text', text: /sem tela cheia/ })).toBeUndefined()

  // q closes it: the dock is back on Diffs, its list, the same cursor.
  await wb.press({ key: 'key-quit' })
  await wb.unmount()
  const dock = await $.ui.mount(pane(true))
  expect(await dock.find({ key: 'diff:novo.md' })).toBeDefined()
  expect(await dock.find({ key: 'diff-back' })).toBeUndefined()
  expect((await dock.find({ key: 'diff:novo.md' }))?.text).toContain('❯')
  await dock.unmount()
})

test('Workbench: each of the 5 tabs draws in it; below 100 columns list and detail stack; off full screen it says so', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await ui.press({ key: 'key-workbench' })
  await ui.unmount()

  const wb = await $.ui.mount(workbench())
  for (const tab of ['files', 'diff', 'git', 'spec', 'project']) {
    await wb.press({ key: `tab-${tab}` })
    expect(await wb.find({ type: 'Text', text: /falhou ao desenhar/ })).toBeUndefined()
  }
  await wb.press({ key: 'tab-files' })
  await wb.press({ key: 'key-down' })
  expect((await wb.find({ key: 'wb-columns' }))?.props.flexDirection).toBe('row')
  await wb.unmount()

  const narrow = await $.ui.mount(workbench(90))
  expect((await narrow.find({ key: 'wb-columns' }))?.props.flexDirection).toBe('column')
  await narrow.unmount()

  const inline = await $.ui.mount(workbench(90, 'inline'))
  expect(await inline.find({ type: 'Text', text: /sem tela cheia aqui/ })).toBeDefined()
  await inline.press({ key: 'key-workbench' })
  expect(w.closes).toBeGreaterThan(0)
  await inline.unmount()
})

test('Workbench: a key both columns offer shows once in the legend', async ($, on) => {
  const w = world(on)
  const ui = await start($, w, true)
  await ui.press({ key: 'tab-files' })
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-workbench' })
  await ui.unmount()
  const wb = await $.ui.mount(workbench())
  expect(await wb.find({ key: 'wb-detail' })).toBeDefined()
  const helix = await wb.findAll({ key: 'key-helix' })
  expect(helix.length).toBe(1)
  expect((await wb.findAll({ key: 'silent-agent-at' })).length).toBe(1)
  await wb.unmount()
})

test('Git: e opens the cursor\'s file in Helix, y asks the agent to review it', async ($, on) => {
  const w = world(on)
  w.isOutsideHerdr = true
  w.status = ['## main', 'MM a.ts', ''].join('\0')
  const ui = await gitTabOf($, w)

  await ui.press({ key: 'key-down' })
  await ui.press({ key: 'key-down' })
  expect(await marked(ui)).toEqual(['tree:a.ts'])
  await ui.press({ key: 'key-agent' })
  expect(w.filled.at(-1)?.text).toBe('Revise o diff de @a.ts ')
  await ui.press({ key: 'key-helix' })
  expect(w.spawned).toEqual([['xdg-terminal-exec', 'hx', '/repo/a.ts']])
  await ui.unmount()
})
