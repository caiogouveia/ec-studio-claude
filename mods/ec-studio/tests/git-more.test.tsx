import { expect, test } from 'claude-code/testing'

import { EMPTY_VIEW } from '../hooks/repo.js'
import { gitTabOf, marked, start, world } from './world.js'
import type { Engine, World } from './world.js'

// The Git tab's added work (change git-tab-more-features): remote branches,
// cleanup, upstream, clone, merge preview and the agent in the merge,
// revert, amend, cherry-pick, tags, history and blame.

const keysAt = async (ui: Awaited<ReturnType<typeof gitTabOf>>) =>
  (await ui.findAll({ type: 'Button' })).map(one => one.key ?? '').filter(key => key.startsWith('key-')).map(key => key.slice(4))

/** The hotkeys of the legend now, one per registered key. */
const hotkeysAt = async (ui: Awaited<ReturnType<typeof gitTabOf>>) =>
  (await ui.findAll({ type: 'Button' }))
    .filter(one => (one.key ?? '').startsWith('key-'))
    .map(one => String(one.props['hotkey'] ?? ''))
    .filter(key => key !== '')

/** j until the cursor stands on `key`; fails when a round passes without it. */
const goTo = async (ui: Awaited<ReturnType<typeof gitTabOf>>, key: string) => {
  const seen: string[] = []

  for (let step = 0; step < 120; step++) {
    const at = (await marked(ui))[0] ?? ''

    if (at === key) return
    if (seen.includes(at)) break
    seen.push(at)
    await ui.press({ key: 'key-down' })
  }
  throw new Error(`no row ${key} among ${seen.join(', ')}`)
}

const toast = (w: World, words: string) => w.toasts.some(one => one.includes(words))

/** The view as an earlier version stored it: this stand-in keeps the view's reads and writes. */
const storedView = (on: Parameters<Parameters<typeof test>[1]>[1], shape: string, value: object) => {
  let stored: unknown = { shape, value }
  let version = 1
  on('state.get', (_, e, next) => ((e as { key?: string }).key === 'view' ? ({ value: { value: stored, version } } as never) : (next() as never)))
  on('state.set', (_, e, next) => {
    if ((e as { key?: string }).key !== 'view') return next() as never
    stored = (e as { value: unknown }).value
    version++

    return { value: { isSet: true, version } } as never
  })
}

// ── 1. State, remotes and row menus ─────────────────────────────────────────

test('a view stored under the shape before this change reads as the defaults', async ($, on) => {
  const w = world(on)
  // What 0.2 stored: the Git tab on show, under view-8, without the new fields.
  storedView(on, 'view-8', { tab: 'git', mergeMenu: 'feature/x' })
  const ui = await start($, w, true)

  // The old value is declined: the pane opens on the default tab, Files.
  expect(await ui.find({ key: 'dir:src' })).toBeDefined()
  await ui.unmount()
})

test('the same view stored under the shape of now is read as stored', async ($, on) => {
  const w = world(on)
  storedView(on, 'view-13', { ...EMPTY_VIEW, tab: 'git' })
  const ui = await start($, w, true)

  expect(await ui.find({ key: 'dir:src' })).toBeUndefined()
  expect(await ui.find({ key: 'br-new' })).toBeDefined()
  await ui.unmount()
})

/** Two commits on main, the newest first. */
const LOG = 'a1b2c3d\t2 hours ago\tfeat: exporta\nb2c3d4e\t3 days ago\tfix: login\n'
const withLog = (line: string) => (line.startsWith('git log -n 10') ? LOG : undefined)

test('row menus: opening the menu of a commit, then of a branch, leaves only the last open; h closes it', async ($, on) => {
  const w = world(on)
  w.answer = withLog
  const ui = await gitTabOf($, w)

  await ui.press({ key: 'log:a1b2c3d' })
  expect(await ui.find({ key: 'cm:revert:a1b2c3d' })).toBeDefined()
  await ui.press({ key: 'key-switch' })
  await ui.press({ key: 'key-merge-menu' })
  expect(await ui.find({ key: 'mg:default:feature/x' })).toBeDefined()
  expect(await ui.find({ key: 'cm:revert:a1b2c3d' })).toBeUndefined()

  // Back on the commit: its menu closes the branch's.
  await ui.press({ key: 'log:a1b2c3d' })
  expect(await ui.find({ key: 'mg:default:feature/x' })).toBeUndefined()
  expect(await ui.find({ key: 'cm:revert:a1b2c3d' })).toBeDefined()
  // h closes it, the cursor on the commit's row.
  await ui.press({ key: 'key-back' })
  expect(await ui.find({ key: 'cm:revert:a1b2c3d' })).toBeUndefined()
  expect(await marked(ui)).toEqual(['log:a1b2c3d'])
  await ui.unmount()
})

/**
 * The world of the key-per-context test: a local and a remote branch, a
 * changed file, a merge stopped on a conflict, commits, and what each group
 * adds (tags…) as it lands.
 */
const everyPosition = (w: World) => {
  w.isMerging = true
  w.status = ['## main...origin/main', ' M src/app.ts', 'UU a.ts', ''].join('\0')
  w.answer = line =>
    line.startsWith('git for-each-ref --sort=-committerdate')
      ? 'refs/heads/main\tmain\nrefs/heads/feature/x\tfeature/x\nrefs/remotes/origin/novo\torigin/novo\n'
      : line === 'git remote'
        ? 'origin\n'
        : line.startsWith('git tag --sort')
          ? 'v1.2.0\t2 days ago\n'
          : withLog(line)
}

/** Walks j over every row, once round, and gives the cursor keys it stood on. */
const walk = async (ui: Awaited<ReturnType<typeof gitTabOf>>) => {
  const seen: string[] = []

  for (let step = 0; step < 120; step++) {
    await ui.press({ key: 'key-down' })
    const at = (await marked(ui))[0] ?? ''

    if (seen.includes(at)) break
    seen.push(at)
  }

  return seen
}

test('Sem tecla duplicada por contexto', async ($, on) => {
  const w = world(on)
  const clashes: string[] = []
  on('ui.log', (_, e, next) => {
    const text = String((e as { text?: string }).text ?? '')
    if (text.includes('disputada')) clashes.push(text)

    return next() as never
  })
  everyPosition(w)
  const ui = await gitTabOf($, w)
  const seen = await walk(ui)
  // A file's menu open: its rows are positions too.
  await goTo(ui, 'tree:src/app.ts')
  await ui.press({ key: 'key-file-menu' })
  seen.push(...(await walk(ui)))

  // Every kind of row was stood on.
  for (const prefix of ['br:feature/x', 'br:origin/novo', 'tree:src/app.ts', 'c-edit:a.ts', 'log:a1b2c3d', 'op-continue', 'op-agent-all', 'tag-push:v1.2.0', 'fh:src/app.ts']) {
    expect(seen).toContain(prefix)
  }
  expect(clashes).toEqual([])
  await ui.unmount()
})

// ── 2. Branches: remote, [gone], cleanup, upstream ──────────────────────────

/** Branches local and remote, remotes, and what each test adds ahead of them. */
const branches = (w: World, remotes: string, refs: string, more?: (line: string) => string | readonly [string, number] | undefined) => {
  w.answer = line =>
    more?.(line) ??
    (line.startsWith('git for-each-ref --sort=-committerdate')
      ? refs
      : line === 'git remote'
        ? remotes
        : undefined)
}

const pushes = (w: World) => w.ran.filter(argv => argv[1] === 'push').map(argv => argv.join(' '))

test('Apagar a branch remota', async ($, on) => {
  const w = world(on)
  branches(w, 'origin\n', 'refs/heads/main\tmain\nrefs/remotes/origin/feat/x\torigin/feat/x\n', line =>
    line.startsWith('git rev-parse --short refs/remotes/origin/feat/x') ? 'c0ffee1\n' : undefined,
  )
  const ui = await gitTabOf($, w)
  await goTo(ui, 'br:origin/feat/x')

  await ui.press({ key: 'key-delete' })
  expect(String((await ui.find({ key: 'br:origin/feat/x' }))?.text ?? '')).toContain('apagar feat/x no origin? d de novo')
  expect(pushes(w)).toEqual([])
  await ui.press({ key: 'key-delete' })
  expect(pushes(w)).toEqual(['git push origin --delete refs/heads/feat/x'])
  expect(toast(w, 'feat/x apagado no origin; era c0ffee1')).toBe(true)
  await ui.unmount()
})

test('Recusa do remoto', async ($, on) => {
  const w = world(on)
  branches(w, 'origin\n', 'refs/heads/main\tmain\nrefs/remotes/origin/feat/x\torigin/feat/x\n', line =>
    line.startsWith('git push origin --delete')
      ? (['remote: error: GH006: Protected branch update failed for refs/heads/feat/x.\nerror: failed to push', 1] as const)
      : undefined,
  )
  const ui = await gitTabOf($, w)
  await goTo(ui, 'br:origin/feat/x')
  await ui.press({ key: 'key-delete' })
  await ui.press({ key: 'key-delete' })

  expect(toast(w, 'remote: error: GH006: Protected branch update failed for refs/heads/feat/x.')).toBe(true)
  expect(toast(w, 'apagado')).toBe(false)
  expect(await ui.find({ key: 'br:origin/feat/x' })).toBeDefined()
  await ui.unmount()
})

test('Remoto com barra no nome', async ($, on) => {
  const w = world(on)
  branches(w, 'team\nteam/up\n', 'refs/heads/main\tmain\nrefs/remotes/team/up/feat/x\tteam/up/feat/x\n')
  const ui = await gitTabOf($, w)
  await goTo(ui, 'br:team/up/feat/x')
  await ui.press({ key: 'key-delete' })
  expect(String((await ui.find({ key: 'br:team/up/feat/x' }))?.text ?? '')).toContain('apagar feat/x no team/up? d de novo')
  await ui.press({ key: 'key-delete' })

  expect(pushes(w)).toEqual(['git push team/up --delete refs/heads/feat/x'])
  await ui.unmount()
})

test('Branch apagada no remoto', async ($, on) => {
  const w = world(on)
  let isFetched = false
  branches(w, 'origin\n', 'refs/heads/main\tmain\nrefs/heads/feat/x\tfeat/x\n', line =>
    line.startsWith('git fetch --all --prune')
      ? ((isFetched = true), '')
      : line.startsWith('git for-each-ref --format=%(refname:short)\t%(upstream:track)')
        ? `main\t\torigin/main\torigin\nfeat/x\t${isFetched ? '[gone]' : ''}\torigin/feat/x\torigin\n`
        : undefined,
  )
  const ui = await gitTabOf($, w)
  const rowText = async () => String((await ui.find({ key: 'br:feat/x' }))?.text ?? '')
  expect(await rowText()).not.toContain('[gone]')

  await ui.press({ key: 'key-fetch' })
  expect(w.ran.some(argv => argv.join(' ') === 'git fetch --all --prune')).toBe(true)
  expect(await rowText()).toContain('[gone]')
  await ui.unmount()
})

/**
 * A repository for the cleanup: local branches with their commits, which ones
 * main holds, which are [gone]; `branch -D` takes a branch away.
 */
const cleanupRepo = (w: World, on: { current?: string; main?: string; heads: Record<string, string>; merged: string[]; gone?: string[]; inMain?: string[] }) => {
  const current = on.current ?? 'main'
  const main = on.main ?? 'main'
  const heads = new Map(Object.entries(on.heads))
  const merged = new Set(on.merged)
  const gone = new Set(on.gone ?? [])
  const inMain = new Set(on.inMain ?? on.merged)
  const deleted: string[] = []
  w.status = [`## ${current}...origin/${current}`, ''].join('\0')
  w.answer = line => {
    if (line.startsWith('git for-each-ref --sort=-committerdate')) return [...heads.keys()].map(name => `refs/heads/${name}\t${name}`).join('\n')
    if (line === 'git remote') return 'origin\n'
    if (line.startsWith('git for-each-ref --format=%(refname:short)\t%(upstream:track)')) {
      return [...heads.keys()].map(name => `${name}\t${gone.has(name) ? '[gone]' : ''}\torigin/${name}\torigin`).join('\n')
    }
    if (line.startsWith(`git branch --merged ${main} `)) return [...heads.keys()].filter(name => merged.has(name) || name === main).join('\n')
    if (line.startsWith('git for-each-ref --format=%(refname:short)\t%(objectname)')) return [...heads].map(([name, hash]) => `${name}\t${hash}`).join('\n')
    if (line.startsWith('git rev-parse --verify --quiet')) return `${heads.get(main) ?? ''}\n`
    if (line.startsWith('git merge-base --is-ancestor ')) return ['', inMain.has(line.split(' ')[3] ?? '') ? 0 : 1] as const
    if (line.startsWith('git branch -D ')) {
      const name = line.slice('git branch -D '.length)
      heads.delete(name)
      deleted.push(name)

      return ''
    }

    return undefined
  }

  return { deleted, merged, gone, heads }
}

const textOf = async (ui: Awaited<ReturnType<typeof gitTabOf>>, key: string) => String((await ui.find({ key }))?.text ?? '')

test('Branch recém-criada: on main\'s commit it stays out, as the current and the main one do', async ($, on) => {
  const w = world(on)
  cleanupRepo(w, { current: 'dev', heads: { main: 'm1', dev: 'd1', 'feat/nova': 'm1', 'feat/a': 'a1' }, merged: ['dev', 'feat/nova', 'feat/a'] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'cleanup' })

  expect(await ui.find({ key: 'cl:feat/a' })).toBeDefined()
  for (const out of ['cl:feat/nova', 'cl:dev', 'cl:main']) expect(await ui.find({ key: out })).toBeUndefined()
  expect(await textOf(ui, 'cl:feat/a')).toContain('mesclada')
  await ui.unmount()
})

test('Nada a limpar', async ($, on) => {
  const w = world(on)
  cleanupRepo(w, { heads: { main: 'm1', 'feat/a': 'a1' }, merged: [] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'cleanup' })

  expect(toast(w, 'não há branches para limpar')).toBe(true)
  expect(await ui.find({ key: 'cl-all' })).toBeUndefined()
  await ui.unmount()
})

test('limpar mescladas refuses without a main branch', async ($, on) => {
  const w = world(on)
  cleanupRepo(w, { current: 'dev', main: 'trunk', heads: { dev: 'd1', 'feat/a': 'a1' }, merged: ['feat/a'] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'cleanup' })

  expect(toast(w, 'sem branch principal')).toBe(true)
  expect(await ui.find({ key: 'cl:feat/a' })).toBeUndefined()
  await ui.unmount()
})

test('a fetch with the cleanup open reads the list again: a branch gone on the remote joins it', async ($, on) => {
  const w = world(on)
  const repo = cleanupRepo(w, { heads: { main: 'm1', 'feat/a': 'a1', 'feat/b': 'b1' }, merged: ['feat/a'], inMain: ['feat/a'] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'cleanup' })
  expect(await ui.find({ key: 'cl:feat/b' })).toBeUndefined()

  repo.gone.add('feat/b')
  await ui.press({ key: 'key-fetch' })
  expect(await textOf(ui, 'cl:feat/b')).toContain('[gone]')
  await ui.unmount()
})

test('Limpar todas', async ($, on) => {
  const w = world(on)
  const repo = cleanupRepo(w, { heads: { main: 'm1', 'feat/a': 'a1', 'feat/b': 'b1' }, merged: ['feat/a', 'feat/b'], gone: ['feat/b'] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'cleanup' })
  expect(await textOf(ui, 'cl:feat/b')).toContain('mesclada · [gone]')

  await ui.press({ key: 'cl-all' })
  expect(await textOf(ui, 'cl-all')).toContain('apagar 2 branches (feat/a, feat/b)? l de novo')
  expect(repo.deleted).toEqual([])
  await ui.press({ key: 'cl-all' })
  expect(repo.deleted).toEqual(['feat/a', 'feat/b'])
  expect(toast(w, '2 apagadas')).toBe(true)
  await ui.unmount()
})

test('Limpeza parcial', async ($, on) => {
  const w = world(on)
  const repo = cleanupRepo(w, { heads: { main: 'm1', 'feat/a': 'a1', 'feat/c': 'c1' }, merged: ['feat/a'], gone: ['feat/c'], inMain: ['feat/a'] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'cleanup' })
  await ui.press({ key: 'cl-all' })
  await ui.press({ key: 'cl-all' })

  expect(repo.deleted).toEqual(['feat/a'])
  expect(toast(w, '1 apagada, 1 recusada')).toBe(true)
  expect(await ui.find({ key: 'cl:feat/c' })).toBeDefined()

  // Its own row: the first press arms, the second is refused and arms -D, the third forces.
  await ui.press({ key: 'cl:feat/c' })
  expect(await textOf(ui, 'cl:feat/c')).toContain('apagar feat/c? l de novo')
  await ui.press({ key: 'cl:feat/c' })
  expect(repo.deleted).toEqual(['feat/a'])
  expect(await textOf(ui, 'cl:feat/c')).toContain('forçar feat/c (-D)? l de novo')
  await ui.press({ key: 'cl:feat/c' })
  expect(repo.deleted).toEqual(['feat/a', 'feat/c'])
  await ui.unmount()
})

test('Lista mudou', async ($, on) => {
  const w = world(on)
  const repo = cleanupRepo(w, { heads: { main: 'm1', 'feat/a': 'a1', 'feat/b': 'b1', 'feat/d': 'd1' }, merged: ['feat/a', 'feat/b'] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'cleanup' })
  await ui.press({ key: 'cl-all' })
  expect(await textOf(ui, 'cl-all')).toContain('apagar 2 branches')

  repo.merged.add('feat/d')
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'cl-all' })
  expect(repo.deleted).toEqual([])
  expect(toast(w, 'a lista mudou')).toBe(true)
  expect(await textOf(ui, 'cl-all')).toContain('apagar 3 branches (feat/a, feat/b, feat/d)? l de novo')
  await ui.unmount()
})

test('Limpeza fora do principal', async ($, on) => {
  const w = world(on)
  // feat/a is in main, not in the current feat/z: git's own -d would refuse it.
  const repo = cleanupRepo(w, { current: 'feat/z', heads: { main: 'm1', 'feat/z': 'z1', 'feat/a': 'a1' }, merged: ['feat/a'] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'cleanup' })
  await ui.press({ key: 'cl:feat/a' })
  await ui.press({ key: 'cl:feat/a' })

  expect(repo.deleted).toEqual(['feat/a'])
  expect(w.ran.some(argv => argv.join(' ') === 'git branch -d feat/a')).toBe(false)
  await ui.unmount()
})

/** A current branch main with an upstream, or none, and the remotes. */
const upstreamRepo = (w: World, on: { upstream?: string; remotes: string; remoteHas: string[]; lsFails?: boolean }) => {
  w.answer = line => {
    if (line === 'git remote') return on.remotes
    if (line.startsWith('git for-each-ref --format=%(refname:short)\t%(upstream:track)')) {
      return on.upstream === undefined ? 'main\t\t\t\n' : `main\t\t${on.upstream}\t${on.upstream.split('/')[0]}\n`
    }
    if (line.startsWith('git ls-remote')) {
      if (on.lsFails === true) return ["fatal: unable to access 'https://x/': Could not resolve host: x", 128] as const

      return on.remoteHas.includes(line.split(' ').at(-1) ?? '') ? 'abc\trefs/heads/x\n' : (['', 2] as const)
    }

    return undefined
  }
}

const upstreamField = async (ui: Awaited<ReturnType<typeof gitTabOf>>) =>
  (await ui.findAll({ type: 'Input' })).find(one => one.key === 'branch-upstream')

test('Trocar o upstream', async ($, on) => {
  const w = world(on)
  upstreamRepo(w, { upstream: 'origin/main', remotes: 'origin\n', remoteHas: ['refs/heads/release'] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'br-upstream' })
  expect((await upstreamField(ui))?.props['value']).toBe('origin/main')

  await ui.input({ key: 'branch-upstream', text: 'origin/release', kind: 'submit' })
  expect(w.ran.some(argv => argv.join(' ') === 'git branch --set-upstream-to=origin/release')).toBe(true)
  expect(pushes(w)).toEqual([])
  expect(toast(w, 'main agora acompanha origin/release')).toBe(true)
  await ui.unmount()
})

test('Upstream novo', async ($, on) => {
  const w = world(on)
  upstreamRepo(w, { remotes: 'origin\n', remoteHas: [] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'br-upstream' })
  // No upstream: the default remote and the branch's name.
  expect((await upstreamField(ui))?.props['value']).toBe('origin/main')

  await ui.input({ key: 'branch-upstream', text: 'origin/feat/y', kind: 'submit' })
  expect(pushes(w)).toEqual(['git push -u origin HEAD:refs/heads/feat/y'])
  expect(toast(w, 'enviado como feat/y no origin')).toBe(true)
  await ui.unmount()
})

test('upstream: a remote that does not exist is refused before any network', async ($, on) => {
  const w = world(on)
  upstreamRepo(w, { remotes: 'origin\n', remoteHas: [] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'br-upstream' })
  await ui.input({ key: 'branch-upstream', text: 'nope/feat/y', kind: 'submit' })

  expect(w.ran.some(argv => argv[1] === 'ls-remote' || argv[1] === 'push')).toBe(false)
  expect(toast(w, 'não é <remoto>/<branch> de um remoto que existe')).toBe(true)
  // The field stays, for a fix.
  expect(await upstreamField(ui)).toBeDefined()
  await ui.unmount()
})

test('upstream: ls-remote without network shows git\'s first line and changes nothing', async ($, on) => {
  const w = world(on)
  upstreamRepo(w, { remotes: 'origin\n', remoteHas: [], lsFails: true })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'br-upstream' })
  await ui.input({ key: 'branch-upstream', text: 'origin/feat/y', kind: 'submit' })

  expect(toast(w, "fatal: unable to access 'https://x/': Could not resolve host: x")).toBe(true)
  expect(pushes(w)).toEqual([])
  expect(w.ran.some(argv => (argv[2] ?? '').startsWith('--set-upstream-to'))).toBe(false)
  expect(await upstreamField(ui)).toBeDefined()
  await ui.unmount()
})

// ── 3. Clone ────────────────────────────────────────────────────────────────

/** The main worktree at ~/p/app and, when asked, this session in a worktree beside it. */
const cloneRepo = (w: World, on: { isWorktree?: boolean; hasGh?: boolean; fails?: string; leftover?: boolean } = {}) => {
  w.trees = [
    'worktree /home/u/p/app', 'HEAD a1', 'branch refs/heads/main', '',
    ...(on.isWorktree === true ? ['worktree /home/u/p/app-feat-x', 'HEAD b1', 'branch refs/heads/feat/x', ''] : []),
  ].join('\n')
  w.answer = line => {
    if (line === 'gh --version') return on.hasGh === false ? (['', 127] as const) : 'gh version 2.80.0\n'
    if ((line.startsWith('gh repo clone') || line.startsWith('git clone')) && on.fails !== undefined) {
      if (on.leftover === true) w.files.set('/home/u/p/lib', '')

      return [on.fails, 128] as const
    }

    return undefined
  }
}

const clones = (w: World) => w.ran.filter(argv => argv.join(' ').includes(' clone')).map(argv => argv.join(' '))

const cloneField = async (ui: Awaited<ReturnType<typeof gitTabOf>>) =>
  (await ui.findAll({ type: 'Input' })).find(one => one.key === 'clone-target')

test('Clone pelo nome curto', async ($, on) => {
  const w = world(on)
  cloneRepo(w)
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'clone' })
  await ui.input({ key: 'clone-target', text: 'acme/lib', kind: 'submit' })

  expect(clones(w)).toEqual(['gh repo clone acme/lib /home/u/p/lib'])
  expect(toast(w, 'clonado em /home/u/p/lib')).toBe(true)
  expect(String((await ui.findAll({ type: 'Text' })).map(one => one.text).join('\n'))).toContain('clonado em /home/u/p/lib')
  expect(await cloneField(ui)).toBeUndefined()
  await ui.unmount()
})

test('clone from a worktree goes beside the main repository, not the worktree', async ($, on) => {
  const w = world(on)
  cloneRepo(w, { isWorktree: true })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'clone' })
  await ui.input({ key: 'clone-target', text: 'https://gitlab.com/acme/lib.git', kind: 'submit' })

  expect(clones(w)).toEqual(['git clone -- https://gitlab.com/acme/lib.git /home/u/p/lib'])
  await ui.unmount()
})

test('Pasta já existe', async ($, on) => {
  const w = world(on)
  cloneRepo(w)
  w.files.set('/home/u/p/lib', '')
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'clone' })
  await ui.input({ key: 'clone-target', text: 'acme/lib', kind: 'submit' })

  expect(clones(w)).toEqual([])
  expect(toast(w, '/home/u/p/lib já existe')).toBe(true)
  await ui.unmount()
})

test('clone in a folder with no repository: the button is there, and the clone goes into that folder', async ($, on) => {
  const w = world(on)
  cloneRepo(w)
  w.top = 'not-repo'
  const ui = await gitTabOf($, w)
  expect(String((await ui.findAll({ type: 'Text' })).map(one => one.text).join('\n'))).toContain('não é um repositório git')
  await ui.press({ key: 'clone' })
  await ui.input({ key: 'clone-target', text: 'acme/lib', kind: 'submit' })

  expect(clones(w)).toEqual(['gh repo clone acme/lib /repo/lib'])
  await ui.unmount()
})

test('a clone that fails shows git\'s first line, keeps the field, and says where a leftover folder is', async ($, on) => {
  const w = world(on)
  cloneRepo(w, { fails: "fatal: repository 'https://gitlab.com/acme/lib.git/' not found\nmais", leftover: true })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'clone' })
  await ui.input({ key: 'clone-target', text: 'https://gitlab.com/acme/lib.git', kind: 'submit' })

  expect(toast(w, "fatal: repository 'https://gitlab.com/acme/lib.git/' not found")).toBe(true)
  expect(toast(w, 'mais')).toBe(false)
  expect(toast(w, 'a pasta /home/u/p/lib ficou depois da falha')).toBe(true)
  expect(await cloneField(ui)).toBeDefined()
  await ui.unmount()
})

// ── 4. Merge preview and merge without commit ───────────────────────────────

const allText = async (ui: Awaited<ReturnType<typeof gitTabOf>>) => (await ui.findAll({ type: 'Text' })).map(one => one.text).join('\n')

/** merge-tree answers as asked; HEAD is `head()`. */
const previewRepo = (w: World, tree: () => string | readonly [string, number], head = () => 'h1') => {
  w.answer = line =>
    line.startsWith('git merge-tree --write-tree')
      ? tree()
      : line === 'git rev-parse HEAD'
        ? `${head()}\n`
        : undefined
}

const mergeTrees = (w: World) => w.ran.filter(argv => argv[1] === 'merge-tree').length

const openMergeMenu = async (ui: Awaited<ReturnType<typeof gitTabOf>>) => {
  await goTo(ui, 'br:feature/x')
  await ui.press({ key: 'key-merge-menu' })
}

test('Conflitos previstos', async ($, on) => {
  const w = world(on)
  previewRepo(w, () => ['cc46883\na.ts\n', 1] as const)
  const ui = await gitTabOf($, w)
  await openMergeMenu(ui)

  expect(await allText(ui)).toContain('merge de feature/x: 1 conflito previsto: a.ts')
  expect(w.ran.find(argv => argv[1] === 'merge-tree')).toEqual(['git', 'merge-tree', '--write-tree', '--name-only', '--no-messages', 'HEAD', 'feature/x'])
  // The choices are there all the same.
  expect(await ui.find({ key: 'mg:default:feature/x' })).toBeDefined()
  await ui.unmount()
})

test('Sem conflitos', async ($, on) => {
  const w = world(on)
  previewRepo(w, () => 'abc\n')
  const ui = await gitTabOf($, w)
  await openMergeMenu(ui)

  expect(await allText(ui)).toContain('merge de feature/x: sem conflitos previstos')
  await ui.unmount()
})

test('Git sem merge-tree', async ($, on) => {
  const w = world(on)
  previewRepo(w, () => ['uso: git merge-tree [--write-tree] [<options>] <branch1> <branch2>', 129] as const)
  const ui = await gitTabOf($, w)
  await openMergeMenu(ui)

  expect(await allText(ui)).toContain('merge de feature/x: previsão indisponível')
  expect(await ui.find({ key: 'mg:default:feature/x' })).toBeDefined()
  await ui.unmount()
})

test('a preview out of time reads as unavailable', async ($, on) => {
  const w = world(on)
  previewRepo(w, () => {
    throw new Error('timed out after 20000 ms')
  })
  const ui = await gitTabOf($, w)
  await openMergeMenu(ui)

  expect(await allText(ui)).toContain('previsão indisponível')
  await ui.unmount()
})

test('the render runs no merge-tree; another HEAD drops the preview, closing the menu drops it too', async ($, on) => {
  const w = world(on)
  let head = 'h1'
  previewRepo(w, () => 'abc\n', () => head)
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'refresh' })
  expect(mergeTrees(w)).toBe(0)

  await openMergeMenu(ui)
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'refresh' })
  expect(mergeTrees(w)).toBe(1)
  expect(await allText(ui)).toContain('sem conflitos previstos')

  head = 'h2'
  await ui.press({ key: 'refresh' })
  expect(await allText(ui)).not.toContain('sem conflitos previstos')
  expect(mergeTrees(w)).toBe(1)

  head = 'h1'
  await ui.press({ key: 'key-merge-menu' })
  await ui.press({ key: 'key-merge-menu' })
  expect(await allText(ui)).toContain('sem conflitos previstos')
  await ui.press({ key: 'key-back' })
  expect(await allText(ui)).not.toContain('previstos')
  await ui.unmount()
})

test('Merge sem commit', async ($, on) => {
  const w = world(on)
  previewRepo(w, () => 'abc\n')
  const before = w.answer
  w.answer = line => {
    if (line.startsWith('git merge --no-commit')) {
      // git stops before the commit: MERGE_HEAD is there, the changes staged.
      w.isMerging = true
      w.status = ['## main...origin/main', 'M  src/export.ts', ''].join('\0')

      return ''
    }

    return before?.(line)
  }
  const ui = await gitTabOf($, w)
  await openMergeMenu(ui)
  await ui.press({ key: 'mg:no-commit:feature/x' })
  await ui.press({ key: 'mg:no-commit:feature/x' })

  expect(w.ran.some(argv => argv.join(' ') === 'git merge --no-commit --no-ff feature/x')).toBe(true)
  expect(w.ran.some(argv => argv[1] === 'commit')).toBe(false)
  expect(toast(w, 'à espera de continuar')).toBe(true)
  expect(await ui.find({ key: 'op-continue' })).toBeDefined()
  expect(await ui.find({ key: 'staged:src/export.ts' })).toBeDefined()
  await ui.unmount()
})

// ── 5. The agent in the merge ───────────────────────────────────────────────

/** A merge of feature/x into main, stopped: the conflicted paths, its commits on each side. */
const stoppedMerge = (w: World, conflicted: string[], staged: string[] = []) => {
  w.isMerging = true
  w.status = ['## main...origin/main', ...conflicted.map(path => `UU ${path}`), ...staged.map(path => `M  ${path}`), ''].join('\0')
  w.answer = line =>
    line === 'git name-rev --name-only --no-undefined MERGE_HEAD'
      ? 'feature/x\n'
      : line === 'git merge-base HEAD MERGE_HEAD'
        ? 'b4se\n'
        : line === 'git log --oneline -20 b4se..HEAD'
          ? 'a1b2c3d fix: login\n'
          : line === 'git log --oneline -20 b4se..MERGE_HEAD'
            ? 'e5f6a7b feat: exporta\nc8d9e0f feat: botão\n'
            : undefined
}

test('Merge com três conflitos', async ($, on) => {
  const w = world(on)
  stoppedMerge(w, ['a.ts', 'b.ts', 'c.ts'])
  const ui = await gitTabOf($, w)
  await goTo(ui, 'op-continue')
  await ui.press({ key: 'key-agent' })

  const asked = w.filled.at(-1)?.text ?? ''
  for (const words of ['merge de feature/x em main', 'a1b2c3d fix: login', 'e5f6a7b feat: exporta', '@a.ts @b.ts @c.ts', 'não faça commit']) {
    expect(asked).toContain(words)
  }
  expect(w.submitted).toEqual([])
  await ui.unmount()
})

test('Cherry-pick com conflito', async ($, on) => {
  const w = world(on)
  w.operationMark = 'CHERRY_PICK_HEAD'
  w.status = ['## main...origin/main', 'UU a.ts', ''].join('\0')
  w.answer = line => (line === 'git log -1 --format=%h %s CHERRY_PICK_HEAD' ? 'c4d5e6f fix: corrige o login\n' : undefined)
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'op-agent-all' })

  const asked = w.filled.at(-1)?.text ?? ''
  for (const words of ['c4d5e6f fix: corrige o login', 'em main', '@a.ts', 'não faça commit nem continue o cherry-pick']) expect(asked).toContain(words)
  expect(w.submitted).toEqual([])
  await ui.unmount()
})

test('y numa linha de arquivo', async ($, on) => {
  const w = world(on)
  stoppedMerge(w, ['a.ts', 'b.ts'])
  const ui = await gitTabOf($, w)
  await goTo(ui, 'c-edit:a.ts')
  await ui.press({ key: 'key-agent' })

  const asked = w.filled.at(-1)?.text ?? ''
  expect(asked).toContain('Resolva o conflito de @a.ts')
  expect(asked).not.toContain('@b.ts')
  expect(w.submitted).toEqual([])
  await ui.unmount()
})

test('Revisar antes de continuar', async ($, on) => {
  const w = world(on)
  stoppedMerge(w, [], ['src/export.ts'])
  const ui = await gitTabOf($, w)
  expect(await ui.find({ key: 'op-agent-all' })).toBeUndefined()
  await goTo(ui, 'op-continue')
  await ui.press({ key: 'key-agent' })

  const asked = w.filled.at(-1)?.text ?? ''
  for (const words of ['merge de feature/x em main', 'git diff HEAD', 'git diff MERGE_HEAD']) expect(asked).toContain(words)
  expect(w.submitted).toEqual([])
  // The merge still waits.
  expect(w.ran.some(argv => argv.join(' ').includes('--continue') || argv[1] === 'commit')).toBe(false)
  expect(await ui.find({ key: 'op-agent-review' })).toBeDefined()
  await ui.unmount()
})

// ── 6. The merge commit's message ───────────────────────────────────────────

/** A merge of feat/add-export into main waiting for continuar, nothing in conflict. */
const waitingMerge = (w: World) => {
  stoppedMerge(w, [], ['src/export.ts'])
  const before = w.answer
  w.files.set('/repo/openspec/changes/add-export/INTENT.md', '## Objetivo\n\nExportar o relatório em CSV.\n')
  w.answer = line =>
    line === 'git name-rev --name-only --no-undefined MERGE_HEAD'
      ? 'feat/add-export\n'
      : line === 'git log --format=%s -30 HEAD..MERGE_HEAD'
        ? 'feat: exporta csv\nfeat: botão de exportar\n'
        : line === 'git diff --cached --stat'
          ? ' src/export.ts | 40 +\n'
          : before?.(line)
}

const messageField = async (ui: Awaited<ReturnType<typeof gitTabOf>>) =>
  String((await ui.findAll({ type: 'Input' })).find(one => one.key === 'message')?.props['value'] ?? '')

const commitsRun = (w: World) => w.ran.filter(argv => argv[1] === 'commit').map(argv => argv.slice(1).join(' '))

test('Merge da branch de uma change', async ($, on) => {
  const w = world(on)
  waitingMerge(w)
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'key-generate' })

  const asked = w.asked.at(-1) ?? ''
  for (const words of ['Merge de feat/add-export em main', 'feat: exporta csv', 'src/export.ts | 40 +', 'Exportar o relatório em CSV.']) expect(asked).toContain(words)
  expect(await messageField(ui)).toBe('feat(export): exporta o relatório em csv')
  expect(await messageField(ui)).not.toContain('Co-Authored-By')
  await ui.unmount()
})

test('m com conflitos abertos', async ($, on) => {
  const w = world(on)
  stoppedMerge(w, ['a.ts'])
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'key-generate' })

  expect(toast(w, 'resolva os conflitos antes')).toBe(true)
  expect(w.asked).toEqual([])
  await ui.unmount()
})

test('Continuar com a mensagem do campo', async ($, on) => {
  const w = world(on)
  waitingMerge(w)
  const ui = await gitTabOf($, w)
  await ui.input({ key: 'message', text: 'feat: junta o export', kind: 'change' })
  await ui.press({ key: 'op-continue' })

  expect(commitsRun(w)).toEqual(['commit -m feat: junta o export'])
  expect(await messageField(ui)).toBe('')
  await ui.unmount()
})

test('Mensagem esquecida no campo', async ($, on) => {
  const w = world(on)
  // wip was written before the merge began.
  const ui0 = await gitTabOf($, w)
  await ui0.input({ key: 'message', text: 'wip', kind: 'change' })
  await ui0.unmount()
  waitingMerge(w)
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'op-continue' })

  expect(commitsRun(w)).toEqual(['commit --no-edit'])
  expect(await messageField(ui)).toBe('wip')
  await ui.unmount()
})

test('Enter in the field while a merge waits makes the merge commit with those words', async ($, on) => {
  const w = world(on)
  waitingMerge(w)
  const ui = await gitTabOf($, w)
  await ui.input({ key: 'message', text: 'feat: junta o export', kind: 'submit' })

  expect(commitsRun(w)).toEqual(['commit -m feat: junta o export'])
  expect(toast(w, 'merge concluído')).toBe(true)
  await ui.unmount()
})

test('after a --squash, m writes the message of the staged diff', async ($, on) => {
  const w = world(on)
  // A squash leaves no MERGE_HEAD: the changes staged, no operation.
  w.status = ['## main...origin/main', 'M  src/export.ts', ''].join('\0')
  w.answer = line => (line === 'git diff --cached --stat' ? ' src/export.ts | 40 +\n' : undefined)
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'key-generate' })

  expect(w.asked.at(-1) ?? '').toContain('Diff staged:')
  expect(w.asked.at(-1) ?? '').not.toContain('Merge de')
  await ui.unmount()
})

// ── 7. Commits: revert, amend, cherry-pick ──────────────────────────────────

/** Two commits on main, and what each test adds ahead of them. */
const withCommits = (w: World, more?: (line: string) => string | readonly [string, number] | undefined) => {
  w.answer = line => more?.(line) ?? withLog(line)
}

test('Menu do commit', async ($, on) => {
  const w = world(on)
  withCommits(w)
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'log:b2c3d4e' })
  expect(await ui.find({ key: 'cm:revert:b2c3d4e' })).toBeDefined()
  expect(await ui.find({ key: 'cm:amend:b2c3d4e' })).toBeUndefined()

  await ui.press({ key: 'log:a1b2c3d' })
  expect(await ui.find({ key: 'cm:revert:b2c3d4e' })).toBeUndefined()
  expect(await ui.find({ key: 'cm:revert:a1b2c3d' })).toBeDefined()
  expect(await ui.find({ key: 'cm:amend:a1b2c3d' })).toBeDefined()
  await ui.unmount()
})

test('Reverter', async ($, on) => {
  const w = world(on)
  withCommits(w, line => (line === 'git rev-list --parents -n 1 a1b2c3d' ? 'a1b2c3d p0\n' : undefined))
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'log:a1b2c3d' })
  await ui.press({ key: 'cm:revert:a1b2c3d' })
  expect(await textOf(ui, 'cm:revert:a1b2c3d')).toContain('reverter a1b2c3d? l de novo')
  expect(w.ran.some(argv => argv[1] === 'revert')).toBe(false)
  await ui.press({ key: 'cm:revert:a1b2c3d' })

  expect(w.ran.some(argv => argv.join(' ') === 'git revert --no-edit a1b2c3d')).toBe(true)
  expect(toast(w, 'a1b2c3d revertido num commit novo')).toBe(true)
  await ui.unmount()
})

test('reverter refuses a merge commit, before arming', async ($, on) => {
  const w = world(on)
  withCommits(w, line => (line === 'git rev-list --parents -n 1 a1b2c3d' ? 'a1b2c3d p0 p1\n' : undefined))
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'log:a1b2c3d' })
  await ui.press({ key: 'cm:revert:a1b2c3d' })

  expect(toast(w, 'revert de merge não é suportado aqui')).toBe(true)
  expect(await textOf(ui, 'cm:revert:a1b2c3d')).not.toContain('de novo')
  await ui.unmount()
})

test('a revert that conflicts opens the band of the revert', async ($, on) => {
  const w = world(on)
  withCommits(w, line => {
    if (line === 'git rev-list --parents -n 1 a1b2c3d') return 'a1b2c3d p0\n'
    if (line === 'git revert --no-edit a1b2c3d') {
      w.operationMark = 'REVERT_HEAD'
      w.status = ['## main...origin/main', 'UU a.ts', ''].join('\0')

      return ['CONFLICT (content): Merge conflict in a.ts', 1] as const
    }

    return undefined
  })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'log:a1b2c3d' })
  await ui.press({ key: 'cm:revert:a1b2c3d' })
  await ui.press({ key: 'cm:revert:a1b2c3d' })

  expect(toast(w, 'revert parou em conflitos')).toBe(true)
  expect(await allText(ui)).toContain('revert em andamento')
  expect(await ui.find({ key: 'op-agent-all' })).toBeDefined()
  await ui.unmount()
})

const amendRepo = (w: World, on: { staged?: string[]; pushed?: boolean; branch?: string } = {}) => {
  w.status = [`## ${on.branch ?? 'main...origin/main'}`, ...(on.staged ?? []).map(path => `M  ${path}`), ''].join('\0')
  withCommits(w, line => (line === 'git branch -r --contains HEAD' ? (on.pushed === true ? '  origin/main\n' : '') : undefined))
}

test('Emendar com mensagem nova', async ($, on) => {
  const w = world(on)
  amendRepo(w, { staged: ['b.ts'] })
  const ui = await gitTabOf($, w)
  await ui.input({ key: 'message', text: 'fix: corrige o export', kind: 'change' })
  await ui.press({ key: 'log:a1b2c3d' })
  await ui.press({ key: 'cm:amend:a1b2c3d' })
  expect(await textOf(ui, 'cm:amend:a1b2c3d')).toContain('emendar com a mensagem do campo? l de novo')
  await ui.press({ key: 'cm:amend:a1b2c3d' })

  expect(commitsRun(w)).toEqual(['commit --amend -m fix: corrige o export'])
  expect(await messageField(ui)).toBe('')
  await ui.unmount()
})

test('emendar with the field empty keeps the message: --no-edit', async ($, on) => {
  const w = world(on)
  amendRepo(w, { staged: ['b.ts'] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'log:a1b2c3d' })
  await ui.press({ key: 'cm:amend:a1b2c3d' })
  expect(await textOf(ui, 'cm:amend:a1b2c3d')).toContain('emendar mantendo a mensagem? l de novo')
  await ui.press({ key: 'cm:amend:a1b2c3d' })

  expect(commitsRun(w)).toEqual(['commit --amend --no-edit'])
  await ui.unmount()
})

test('Commit já enviado', async ($, on) => {
  const w = world(on)
  amendRepo(w, { staged: ['b.ts'], pushed: true })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'log:a1b2c3d' })
  await ui.press({ key: 'cm:amend:a1b2c3d' })

  expect(toast(w, 'o commit já foi enviado')).toBe(true)
  expect(await textOf(ui, 'cm:amend:a1b2c3d')).not.toContain('de novo')
  await ui.unmount()
})

test('Nada a emendar', async ($, on) => {
  const w = world(on)
  amendRepo(w)
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'log:a1b2c3d' })
  await ui.press({ key: 'cm:amend:a1b2c3d' })

  expect(toast(w, 'nada a emendar')).toBe(true)
  expect(await textOf(ui, 'cm:amend:a1b2c3d')).not.toContain('de novo')
  expect(commitsRun(w)).toEqual([])
  await ui.unmount()
})

test('emendar refuses during an operation', async ($, on) => {
  const w = world(on)
  amendRepo(w, { staged: ['b.ts'] })
  w.isMerging = true
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'log:a1b2c3d' })
  await ui.press({ key: 'cm:amend:a1b2c3d' })
  expect(toast(w, 'merge em andamento')).toBe(true)
  expect(commitsRun(w)).toEqual([])
  await ui.unmount()
})

test('emendar refuses with a detached HEAD', async ($, on) => {
  const w = world(on)
  amendRepo(w, { staged: ['b.ts'], branch: 'HEAD (no branch)' })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'log:a1b2c3d' })
  await ui.press({ key: 'cm:amend:a1b2c3d' })
  expect(toast(w, 'HEAD solto')).toBe(true)
  expect(commitsRun(w)).toEqual([])
  await ui.unmount()
})

/** feature/x has commits main lacks, as `log HEAD..feature/x` gives them. */
const cherryRepo = (w: World, commits: string, more?: (line: string) => string | readonly [string, number] | undefined) => {
  previewRepo(w, () => 'abc\n')
  const before = w.answer
  w.answer = line =>
    more?.(line) ?? (line === 'git log --format=%h\t%ar\t%s -20 HEAD..feature/x --' ? commits : before?.(line))
}

test('Cherry-pick de um commit', async ($, on) => {
  const w = world(on)
  cherryRepo(w, 'c4d5e6f\t1 day ago\tfeat: exporta\nd5e6f7a\t2 days ago\tfeat: botão\n')
  const ui = await gitTabOf($, w)
  await openMergeMenu(ui)
  await ui.press({ key: 'mg:cherry:feature/x' })
  expect(await textOf(ui, 'ck:c4d5e6f')).toContain('c4d5e6f feat: exporta')
  expect(await marked(ui)).toEqual(['ck:c4d5e6f'])

  await ui.press({ key: 'ck:c4d5e6f' })
  expect(await textOf(ui, 'ck:c4d5e6f')).toContain('cherry-pick c4d5e6f? l de novo')
  expect(w.ran.some(argv => argv[1] === 'cherry-pick')).toBe(false)
  await ui.press({ key: 'ck:c4d5e6f' })
  expect(w.ran.some(argv => argv.join(' ') === 'git cherry-pick c4d5e6f')).toBe(true)
  expect(toast(w, 'c4d5e6f trazido para main')).toBe(true)
  await ui.unmount()
})

test('cherry-pick with nothing to bring says so', async ($, on) => {
  const w = world(on)
  cherryRepo(w, '')
  const ui = await gitTabOf($, w)
  await openMergeMenu(ui)
  await ui.press({ key: 'mg:cherry:feature/x' })

  expect(toast(w, 'nada a trazer')).toBe(true)
  expect(await ui.find({ key: 'ck:c4d5e6f' })).toBeUndefined()
  await ui.unmount()
})

test('a cherry-pick that conflicts opens the band of the cherry-pick', async ($, on) => {
  const w = world(on)
  cherryRepo(w, 'c4d5e6f\t1 day ago\tfeat: exporta\n', line => {
    if (line !== 'git cherry-pick c4d5e6f') return undefined
    w.operationMark = 'CHERRY_PICK_HEAD'
    w.status = ['## main...origin/main', 'UU a.ts', ''].join('\0')

    return ['CONFLICT (content): Merge conflict in a.ts', 1] as const
  })
  const ui = await gitTabOf($, w)
  await openMergeMenu(ui)
  await ui.press({ key: 'mg:cherry:feature/x' })
  await ui.press({ key: 'ck:c4d5e6f' })
  await ui.press({ key: 'ck:c4d5e6f' })

  expect(toast(w, 'cherry-pick parou em conflitos')).toBe(true)
  expect(await allText(ui)).toContain('cherry-pick em andamento')
  await ui.unmount()
})

// ── 8. Tags ─────────────────────────────────────────────────────────────────

/** Tags that exist, the remotes, and git's answer to a push. */
const tagRepo = (w: World, on: { tags: string[]; remotes: string; push?: readonly [string, number] }) => {
  const tags = [...on.tags]
  w.answer = line => {
    if (line === 'git remote') return on.remotes
    if (line.startsWith('git tag --sort')) return tags.map(name => `${name}\t2 days ago`).join('\n')
    if (line.startsWith('git check-ref-format refs/tags/')) return ['', /\s|\.\.|~|\^|:/.test(line.slice('git check-ref-format refs/tags/'.length)) ? 1 : 0] as const
    if (line.startsWith('git rev-parse -q --verify refs/tags/')) return ['', tags.includes(line.slice('git rev-parse -q --verify refs/tags/'.length)) ? 0 : 1] as const
    if (line.startsWith('git tag ')) {
      tags.unshift(line.slice('git tag '.length))

      return ''
    }
    if (line.startsWith('git push ') && on.push !== undefined) return on.push

    return undefined
  }
}

test('Criar e enviar', async ($, on) => {
  const w = world(on)
  tagRepo(w, { tags: [], remotes: 'origin\n' })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'tag-new' })
  await ui.input({ key: 'tag-name', text: 'v1.2.0', kind: 'submit' })
  expect(w.ran.some(argv => argv.join(' ') === 'git tag v1.2.0')).toBe(true)
  expect(toast(w, 'tag v1.2.0 no HEAD')).toBe(true)

  await ui.press({ key: 'tag-push:v1.2.0' })
  expect(pushes(w)).toEqual(['git push origin refs/tags/v1.2.0'])
  expect(toast(w, 'v1.2.0 enviada ao origin')).toBe(true)
  await ui.unmount()
})

test('Tag repetida', async ($, on) => {
  const w = world(on)
  tagRepo(w, { tags: ['v1.2.0'], remotes: 'origin\n' })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'tag-new' })
  await ui.input({ key: 'tag-name', text: 'v1.2.0', kind: 'submit' })

  expect(toast(w, 'a tag v1.2.0 já existe')).toBe(true)
  expect(w.ran.some(argv => argv.join(' ') === 'git tag v1.2.0')).toBe(false)
  expect((await ui.findAll({ type: 'Input' })).some(one => one.key === 'tag-name')).toBe(true)
  await ui.unmount()
})

test('a tag name git refuses is refused, and so is one that reads as an option', async ($, on) => {
  const w = world(on)
  tagRepo(w, { tags: [], remotes: 'origin\n' })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'tag-new' })
  await ui.input({ key: 'tag-name', text: 'v1..2', kind: 'submit' })
  await ui.input({ key: 'tag-name', text: '--delete', kind: 'submit' })

  expect(w.toasts.filter(one => one.includes('não é um nome de tag válido'))).toHaveLength(2)
  expect(w.ran.some(argv => argv[1] === 'tag' && argv.length === 3)).toBe(false)
  await ui.unmount()
})

test('Falha de rede ao enviar uma tag', async ($, on) => {
  const w = world(on)
  tagRepo(w, { tags: ['v1.2.0'], remotes: 'origin\n', push: ["fatal: unable to access 'https://…': Could not resolve host", 128] })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'tag-push:v1.2.0' })

  expect(toast(w, "fatal: unable to access 'https://…': Could not resolve host")).toBe(true)
  expect(await ui.find({ key: 'tag-push:v1.2.0' })).toBeDefined()
  await ui.unmount()
})

test('Repositório sem remoto', async ($, on) => {
  const w = world(on)
  tagRepo(w, { tags: ['v1.2.0'], remotes: '' })
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'tag-push:v1.2.0' })

  expect(toast(w, 'não há remoto definido')).toBe(true)
  expect(pushes(w)).toEqual([])
  await ui.unmount()
})

test('with no tags the section has only nova tag', async ($, on) => {
  const w = world(on)
  tagRepo(w, { tags: [], remotes: 'origin\n' })
  const ui = await gitTabOf($, w)

  expect(await ui.find({ key: 'tag-new' })).toBeDefined()
  expect((await ui.findAll({ type: 'Button' })).some(one => (one.key ?? '').startsWith('tag-push:'))).toBe(false)
  await ui.unmount()
})

// ── 9. History and blame ────────────────────────────────────────────────────

const historyRepo = (w: World) => {
  w.status = ['## main...origin/main', ' M src/a.ts', '?? novo.ts', ''].join('\0')
  w.answer = line =>
    line === 'git log -1 --format=%h -- src/a.ts'
      ? 'a1b2c3d\n'
      : line.startsWith('git log --follow')
        ? 'commit a1b2c3d  2026-12-01  ana\n    feat: a\n\ndiff --git a/src/a.ts b/src/a.ts\n'
        : line.startsWith('git blame')
          ? 'a1b2c3d (ana 2026-12-01 1) x\n'
          : undefined
}

test('Histórico', async ($, on) => {
  const w = world(on)
  historyRepo(w)
  const ui = await gitTabOf($, w)
  await goTo(ui, 'tree:src/a.ts')
  await ui.press({ key: 'key-file-menu' })
  await ui.press({ key: 'fh:src/a.ts' })

  const path = '/run/user/1000/claude-mods/sess-1/git/src__a.ts.history.diff'
  expect(w.writes.get(path)).toContain('commit a1b2c3d  2026-12-01  ana')
  // In herdr: a pane that runs hx on the file.
  expect(w.ran.some(argv => argv[0] === 'herdr' && argv[2] === 'run' && (argv[4] ?? '').startsWith('hx ') && (argv[4] ?? '').includes('src__a.ts.history.diff'))).toBe(true)

  await ui.press({ key: 'fb:src/a.ts' })
  expect(w.writes.get('/run/user/1000/claude-mods/sess-1/git/src__a.ts.blame.txt')).toContain('(ana 2026-12-01 1)')
  // h closes the menu, back on the file.
  await ui.press({ key: 'key-back' })
  expect(await ui.find({ key: 'fh:src/a.ts' })).toBeUndefined()
  expect(await marked(ui)).toEqual(['tree:src/a.ts'])
  await ui.unmount()
})

test('blame on an untracked file: no commits yet, nothing run', async ($, on) => {
  const w = world(on)
  historyRepo(w)
  const ui = await gitTabOf($, w)
  await goTo(ui, 'tree:novo.ts')
  await ui.press({ key: 'key-file-menu' })
  await ui.press({ key: 'fb:novo.ts' })

  expect(toast(w, 'novo.ts ainda não tem commits')).toBe(true)
  expect(w.ran.some(argv => argv[1] === 'blame')).toBe(false)
  await ui.unmount()
})

test('Ajuda da aba Git', async ($, on) => {
  const w = world(on)
  const ui = await gitTabOf($, w)
  await ui.press({ key: 'key-help' })

  const help = await allText(ui)
  expect(help).toContain('deletar branch (no remoto, numa remota)')
  expect(help).toContain('merge, rebase ou cherry-pick (num branch); histórico ou blame (num arquivo)')
  expect(help).toContain('todos os conflitos ou a revisão do merge')
  expect(help).toContain('a do merge, com um merge à espera')
  await ui.unmount()
})

export type { Engine }
export { keysAt, hotkeysAt, marked, toast }
