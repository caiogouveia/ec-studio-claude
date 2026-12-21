// repo.ts: what the pane shows of the repository (the `repo` atom) and what
// the person chose in it (the `view` atom), read again on demand.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Entry, MergePreview, Repo, View } from '../types'
import { MAX_BRANCHES, MAX_COMMITS, defaultRemote, git, gitIn, mainBranchOf, parseAllBranches, parseCommits, parseRemoteNames, parseStashes, parseStatus, parseTags, parseTracking, parseWorktrees, readCleanup, readDiff, readOperation } from './git.js'
import type { Ran } from './git.js'
import { ICON } from './icons.js'
import { basename, firstLine, join } from './paths.js'
import { NO_PREVIEW, readPreview } from './preview.js'

type Engine = EngineInterface

export const PLUGIN = 'ec-studio'
export const REFRESH_MS = 6000
export const MAX_ENTRIES = 300
/** The untracked files counted at most per refresh (one git call each). */
export const MAX_UNTRACKED_COUNTS = 50
/** The worktrees whose clean or dirty state is asked at most per refresh. */
export const MAX_TREE_LOOKS = 10
export const EMPTY_PREVIEW: MergePreview = { branch: '', head: '', kind: '', files: [], error: '' }
export const EMPTY_VIEW: View = {
  tab: 'files',
  subtab: 'changes',
  projectSubtab: 'summary',
  testsSubtab: 'run',
  gitSubtab: 'status',
  testsFile: '',
  testsSpec: '',
  manualField: '',
  manualFieldError: '',
  specSelected: '',
  specFile: '',
  editing: false,
  editBase: '',
  editConflict: false,
  draft: '',
  reconcile: {},
  issueComment: '',
  issueCommentFor: 0,
  issueDraft: '',
  issueDraftFor: '',
  issueTodo: { change: '', number: 0 },
  issuesView: 'issues',
  problemCursor: '',
  dir: '',
  previewPath: '',
  diffPath: '',
  naming: '',
  mergeMenu: '',
  rowMenu: '',
  cleanup: false,
  cleanupList: [],
  mergePreview: EMPTY_PREVIEW,
  cherryList: [],
  cloned: '',
  messageOp: '',
  message: '',
  busy: '',
  armed: '',
  cursor: '',
  help: false,
  filter: '',
  isFiltering: false,
}

export const EMPTY_REPO: Repo = {
  root: '',
  isRepo: false,
  branch: '',
  hasUpstream: false,
  ahead: 0,
  behind: 0,
  changes: [],
  ignored: [],
  worktrees: [],
  entries: [],
  diff: '',
  preview: NO_PREVIEW,
  branches: [],
  remotes: [],
  stashes: [],
  commits: [],
  tags: [],
  gone: [],
  mainBranch: '',
  remoteNames: [],
  upstreamRemote: '',
  upstream: '',
  operation: '',
  gitError: '',
}

// Change a tag when its value's fields change: a reload keeps what was stored.
const view = atom({ plugin: 'ec-studio', key: 'view' } as const, EMPTY_VIEW, {
  shape: 'view-14',
})
const repo = atom({ plugin: 'ec-studio', key: 'repo' } as const, EMPTY_REPO, {
  shape: 'repo-7',
})

// A refresh that runs, and whether one more round was asked for meanwhile.
let refreshing: Promise<void> | undefined
let isRefreshAgain = false

async function listEntries($: Engine, folder: string): Promise<Entry[]> {
  try {
    const listed = await $.fs.list(folder)

    // .git and node_modules are listed too (spec file-browser); only the
    // person opens them.
    return listed
      .map(entry => ({ name: entry.name, isDir: entry.kind === 'dir', size: entry.size }))
      .sort((a, b) =>
        a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1,
      )
      .slice(0, MAX_ENTRIES)
  } catch {
    return []
  }
}

/**
 * Reads the disk and git again, and writes only what changed. A call while
 * one runs asks for one more round and waits for it, so whoever asked sees
 * fresh data when it settles.
 */
export function refresh($: Engine): Promise<void> {
  if (refreshing !== undefined) {
    isRefreshAgain = true

    return refreshing
  }
  refreshing = (async () => {
    do {
      isRefreshAgain = false
      await refreshOnce($)
    } while (isRefreshAgain)
  })().finally(() => {
    refreshing = undefined
  })

  return refreshing
}

async function refreshOnce($: Engine): Promise<void> {
  try {
    const cwd = await $.session.cwd()
    const top = await git($, cwd, ['rev-parse', '--show-toplevel'])
    const isRepo = top.exitCode === 0 && top.stdout.trim() !== ''
    const root = isRepo ? top.stdout.trim() : cwd
    const chosen = await read($, view)
    const fresh: Repo = { ...EMPTY_REPO, root, isRepo }
    // -1: the process never started (run() caught it); 127: the shell's "not found".
    fresh.gitError = isRepo ? '' : top.exitCode === -1 || top.exitCode === 127 ? 'missing' : 'not-repo'

    if (isRepo) {
      const [status, numstat, trees, heads, operation, stashes, log, remoteNames, tracking, tags, symrefs] = await Promise.all([
        git($, root, ['status', '--porcelain=v1', '-b', '-z', '-uall', '--ignored=matching']),
        git($, root, ['diff', '--numstat', 'HEAD']),
        git($, root, ['worktree', 'list', '--porcelain']),
        git($, root, ['for-each-ref', '--sort=-committerdate', '--format=%(refname)\t%(refname:short)', 'refs/heads', 'refs/remotes']),
        readOperation(gitIn($, root), path => $.fs.exists(path), root),
        git($, root, ['stash', 'list', '--format=%gd\t%gs']),
        git($, root, ['log', '-n', String(MAX_COMMITS), '--format=%h\t%ar\t%s']),
        git($, root, ['remote']),
        git($, root, ['for-each-ref', '--format=%(refname:short)\t%(upstream:track)\t%(upstream:short)\t%(upstream:remotename)', 'refs/heads']),
        git($, root, ['tag', '--sort=-creatordate', '--format=%(refname:short)\t%(creatordate:relative)']),
        git($, root, ['for-each-ref', '--format=%(refname)\t%(symref:short)', 'refs/remotes']),
      ])
      Object.assign(fresh, parseStatus(status.stdout))
      fresh.operation = operation
      const all = parseAllBranches(heads.stdout, fresh.branch)
      fresh.branches = all.local.slice(0, MAX_BRANCHES)
      fresh.remotes = all.remote.slice(0, MAX_BRANCHES)
      fresh.stashes = stashes.exitCode === 0 ? parseStashes(stashes.stdout) : []
      fresh.commits = log.exitCode === 0 ? parseCommits(log.stdout) : []
      fresh.remoteNames = remoteNames.exitCode === 0 ? parseRemoteNames(remoteNames.stdout) : []
      Object.assign(fresh, tracking.exitCode === 0 ? parseTracking(tracking.stdout, fresh.branch) : {})
      fresh.tags = tags.exitCode === 0 ? parseTags(tags.stdout) : []
      fresh.mainBranch = mainBranchOf(symrefs.exitCode === 0 ? symrefs.stdout : '', defaultRemote(fresh), all.local, fresh.branch)
      const counts = new Map<string, readonly [number, number]>()

      for (const line of numstat.stdout.split('\n')) {
        const [added, removed, path] = line.split('\t')

        if (path !== undefined) {
          counts.set(path, [Number(added) || 0, Number(removed) || 0])
        }
      }
      // An untracked file is not in `diff HEAD`: its count is its lines,
      // asked of git against nothing (a binary one stays at 0).
      const untracked = fresh.changes.filter(change => change.x === '?').slice(0, MAX_UNTRACKED_COUNTS)
      const fresh0 = await Promise.all(
        untracked.map(change => git($, root, ['diff', '--no-index', '--numstat', '--', '/dev/null', change.path])),
      )
      untracked.forEach((change, index) => {
        const [added] = (fresh0[index]?.stdout ?? '').split('\t')
        counts.set(change.path, [Number(added) || 0, 0])
      })
      fresh.changes = fresh.changes.map(change => {
        const [added, removed] = counts.get(change.path) ?? [0, 0]

        return { ...change, added, removed }
      })
      fresh.worktrees = parseWorktrees(trees.stdout, root)
      // Clean or dirty: the session's from its status, each other's asked of git there.
      const looks = await Promise.all(
        fresh.worktrees.slice(0, MAX_TREE_LOOKS).map(tree =>
          tree.isCurrent ? undefined : git($, tree.path, ['status', '--porcelain', '--untracked-files=normal']),
        ),
      )
      fresh.worktrees = fresh.worktrees.map((tree, index) => {
        const look = looks[index]

        return {
          ...tree,
          isDirty: tree.isCurrent ? fresh.changes.length > 0 : look !== undefined && look.exitCode === 0 && look.stdout.trim() !== '',
        }
      })
      fresh.diff = await readDiff(
        gitIn($, root),
        fresh.changes.find(change => change.path === chosen.diffPath),
        chosen.diffPath,
      )
    }
    fresh.entries = await listEntries($, join(root, chosen.dir))
    if (chosen.tab === 'files' && chosen.previewPath !== '') {
      const name = basename(chosen.previewPath)
      const size = fresh.entries.find(entry => entry.name === name && !entry.isDir)?.size ?? 0
      fresh.preview = await readPreview($, chosen.previewPath, join(root, chosen.previewPath), size)
    }
    const before = JSON.stringify(await read($, repo))

    if (JSON.stringify(fresh) !== before) {
      await update($, repo, () => fresh)
    }
    // The field's words are the merge's only while a merge waits (D8).
    if (isRepo && fresh.operation !== 'merge' && chosen.messageOp !== '') {
      await patch($, { messageOp: '' })
    }
    // A preview is of one HEAD: another HEAD drops it (D6).
    if (isRepo && chosen.mergePreview.kind !== '' && chosen.mergePreview.kind !== 'running') {
      const head = (await git($, root, ['rev-parse', 'HEAD'])).stdout.trim()

      if (head !== chosen.mergePreview.head) {
        await patch($, { mergePreview: EMPTY_PREVIEW })
      }
    }
    // The cleanup list is read again at every look while it is open (D3).
    if (isRepo && chosen.cleanup) {
      const list = (await readCleanup(gitIn($, root), fresh)) ?? []
      const now = await read($, view)

      if (now.cleanup && JSON.stringify(list) !== JSON.stringify(now.cleanupList)) {
        await patch($, { cleanupList: list })
      }
    }
  } catch (error) {
    $.ui.log(`${PLUGIN}: ${String(error)}`, { to: 'debug' })
  }
}

/** Every row menu of the Git tab shut, with what each had read for itself. */
export const CLOSED_MENUS: Pick<View, 'mergeMenu' | 'rowMenu' | 'mergePreview' | 'cherryList'> = {
  mergeMenu: '',
  rowMenu: '',
  mergePreview: EMPTY_PREVIEW,
  cherryList: [],
}

/**
 * The row a menu hangs from, as a cursor key: the branch's (merge menu,
 * cherry-pick list), else the row the menu was opened on (`log:<hash>`,
 * `tree:<path>`, `staged:<path>`).
 */
export const menuOwner = (chosen: Pick<View, 'mergeMenu' | 'rowMenu' | 'cursor'>): string =>
  chosen.mergeMenu !== ''
    ? `br:${chosen.mergeMenu}`
    : chosen.rowMenu.startsWith('cherry:')
      ? `br:${chosen.rowMenu.slice('cherry:'.length)}`
      : chosen.rowMenu !== ''
        ? chosen.rowMenu
        : chosen.cursor

/** Opens the menu of one row (D2), closing any other, the merge menu too; again on the same row, it closes. */
export function openRowMenu($: Engine, chosen: Pick<View, 'rowMenu'>, key: string): Promise<View> {
  return patch($, chosen.rowMenu === key ? { ...CLOSED_MENUS, armed: '' } : { ...CLOSED_MENUS, rowMenu: key, armed: '' })
}

export function patch($: Engine, change: Partial<View>): Promise<View> {
  return update($, view, current => ({ ...current, ...change }))
}

/** Runs one action under a busy line, tells a failure, then reads again. */
export async function busy($: Engine, line: string, action: () => Promise<void>): Promise<void> {
  await patch($, { busy: line })

  try {
    await action()
  } catch (error) {
    $.ui.toast(`${ICON.warn} ${String(error)}`)
  }
  await patch($, { busy: '' })
  await refresh($)
}

export function fail($: Engine, what: string, ran: Ran): boolean {
  if (ran.exitCode === 0) {
    return false
  }
  $.ui.toast(`${ICON.warn} ${what}: ${firstLine(ran.stderr || ran.stdout) || `saiu com ${ran.exitCode}`}`)

  return true
}

// The atoms are read and written only in this file (the loader lists what a
// module reads and writes from the atoms of its own file): others go through
// these.

/** The view, read (a drawing that calls it draws again when it changes). */
export function readView($: Engine): Promise<View> {
  return read($, view)
}

/** The repository as last read (a drawing that calls it draws again when it changes). */
export function readRepo($: Engine): Promise<Repo> {
  return read($, repo)
}
