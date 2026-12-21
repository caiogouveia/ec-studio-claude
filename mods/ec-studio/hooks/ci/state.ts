// ci/state.ts: the CI of the repository at its provider (change provider-ci):
// the commit read (D2b), the reads of the list (spec "Leitura do CI"), the
// runs followed until they end (D4, spec "Acompanhar um run") and the
// header's summary, which only derives from what was read.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { CiRun, CiState, CiWatched, Forge, Repo } from '../../types'
import { CLI_OF } from '../forge/common.js'
import { causeOf, isDone, onePerWorkflow } from '../forge/ci.js'
import { findForge, forgetLogins } from '../forge/detect.js'
import { hasCli } from '../forge/github.js'
import { NO_API, NO_API_CI } from '../forge/gitea.js'
import { ciOf, viewRepo } from '../forge/index.js'
import type { CiOps } from '../forge/types.js'
import { git } from '../git.js'
import { ICON } from '../icons.js'
import { PANE, readClosed } from '../mode.js'
import { readRepo, readView } from '../repo.js'

type Engine = EngineInterface

/** The tick of D4: the runs followed, and the list while the sub-tab shows. */
export const CI_TICK_MS = 30_000
/** The list read again while the sub-tab shows and nothing runs. */
export const CI_IDLE_MS = 120_000
/** Runs followed at once, at most, and for how long each. */
export const MAX_WATCHED = 5
export const WATCH_MS = 6 * 3600_000
/** Reads in a row that fail before a run is let go. */
export const WATCH_ERRORS = 3

export const EMPTY_CI: CiState = {
  forge: null,
  sha: '',
  unpushed: 0,
  readSha: '',
  isRead: false,
  isLoading: false,
  failure: '',
  error: '',
  runs: [],
  view: 'list',
  run: null,
  jobs: [],
  log: null,
  history: null,
  workflows: [],
  artifacts: [],
  caches: [],
  dispatch: null,
  missing: {},
  said: '',
  watched: [],
}

const ci = atom({ plugin: 'ec-studio', key: 'ci' } as const, EMPTY_CI, { shape: 'ci-1' })

export function readCi($: Engine): Promise<CiState> {
  return read($, ci)
}

export async function patchCi($: Engine, change: Partial<CiState> | ((now: CiState) => Partial<CiState>)): Promise<void> {
  await update($, ci, (now): CiState => ({ ...now, ...(typeof change === 'function' ? change(now) : change) }))
}

// ── The commit read (D2b) ───────────────────────────────────────────────────

/** HEAD and its place against the upstream, as `git` says it now. */
export type CommitRead =
  | { kind: 'ok'; sha: string; head: string; unpushed: number; branch: string }
  | { kind: 'no-commits' }
  | { kind: 'no-upstream'; branch: string }

/**
 * The last commit of the branch that is in its upstream: HEAD when it was
 * sent; else the merge base of HEAD and the upstream, with how many commits
 * of HEAD are not there. A detached HEAD is itself.
 */
export async function commitRead($: Engine, cwd: string): Promise<CommitRead> {
  const head = (await git($, cwd, ['rev-parse', '--verify', '-q', 'HEAD^{commit}'])).stdout.trim()

  if (head === '') {
    return { kind: 'no-commits' }
  }
  const branch = (await git($, cwd, ['symbolic-ref', '-q', '--short', 'HEAD'])).stdout.trim()

  if (branch === '') {
    return { kind: 'ok', sha: head, head, unpushed: 0, branch: '' }
  }
  const upstream = (await git($, cwd, ['rev-parse', '--verify', '-q', '@{upstream}^{commit}'])).stdout.trim()

  if (upstream === '') {
    return { kind: 'no-upstream', branch }
  }
  if ((await git($, cwd, ['merge-base', '--is-ancestor', 'HEAD', '@{upstream}'])).exitCode === 0) {
    return { kind: 'ok', sha: head, head, unpushed: 0, branch }
  }
  const base = (await git($, cwd, ['merge-base', 'HEAD', '@{upstream}'])).stdout.trim()
  const count = Number((await git($, cwd, ['rev-list', '--count', '@{upstream}..HEAD'])).stdout.trim()) || 0

  return { kind: 'ok', sha: base, head, unpushed: count, branch }
}

// What the summary was read against: HEAD, the commits not sent and the
// branch; another of them, and the summary is gone until the next read.
let readAgainst = { head: '', unpushed: 0, branch: '' }

/** Whether the repo the pane last read still has the commit the CI was read for. */
export const isSameCommit = (repo: Pick<Repo, 'branch' | 'ahead'> & { commits: { hash: string }[] }, state: Pick<CiState, 'readSha'>): boolean => {
  const hash = repo.commits[0]?.hash ?? ''

  return state.readSha !== '' && hash !== '' && readAgainst.head.startsWith(hash) && repo.ahead === readAgainst.unpushed && repo.branch === readAgainst.branch
}

/** `CI ✓ n`, `CI ✗ f/n`, `CI ⟳`, or '' (spec "Resumo do CI no cabeçalho da aba Git"). */
export const summaryOf = (state: Pick<CiState, 'runs' | 'failure' | 'readSha'>): string => {
  if (state.readSha === '' || state.failure !== '' || state.runs.length === 0) {
    return ''
  }
  if (state.runs.some(run => !isDone(run.status))) {
    return 'CI ⟳'
  }
  const failures = state.runs.filter(run => run.status === 'failed').length

  return failures > 0 ? `CI ✗ ${failures}/${state.runs.length}` : `CI ✓ ${state.runs.length}`
}

// ── Reads of the list ───────────────────────────────────────────────────────

// The CLIs found this session; `r` asks again.
const cliChecked = new Set<string>()
let reading: Promise<void> | undefined
let lastListAt = 0

/** The provider and its operations, or why there are none (the same causes as the Issues sub-tab). */
export async function opsOf($: Engine, cwd: string, isCheckAsked = false): Promise<{ forge: Forge; ops: CiOps } | { failure: CiState['failure']; error: string; forge: Forge | null }> {
  if (isCheckAsked) {
    cliChecked.clear()
    forgetLogins()
  }
  const found = await findForge($, cwd)

  if (found.kind === 'no-repo') {
    return { failure: 'no-repo', error: found.error, forge: null }
  }
  if (found.kind === 'unknown-host') {
    return { failure: 'unknown-host', error: found.host, forge: null }
  }
  const forge = found.forge
  const cli = CLI_OF[forge.kind]

  if (!cliChecked.has(cli)) {
    if (!(await hasCli($, cwd, cli))) {
      return { failure: 'no-cli', error: '', forge }
    }
    cliChecked.add(cli)
  }
  if (forge.kind === 'gitea' && forge.login === '') {
    return { failure: 'no-login', error: '', forge }
  }
  const repo = await viewRepo($, cwd, forge)

  // A tea with no `tea api` reads neither the repository nor the CI: said in the CI's words.
  if (repo.error === NO_API) {
    return { failure: 'no-api', error: NO_API_CI, forge }
  }
  if (repo.failure !== '' && repo.failure !== 'disabled') {
    return { failure: repo.failure === 'unknown-host' ? 'unknown-host' : repo.failure, error: repo.error, forge }
  }
  const read = { ...forge, repo: repo.repo || forge.repo }

  return { forge: read, ops: ciOf($, cwd, read) }
}

/** The runs on show that are queued or running join the ones followed (from a read of the sub-tab). */
const toWatch = (state: CiState, runs: readonly CiRun[], forge: Forge, now: number): CiWatched[] => {
  const fresh = runs
    .filter(run => !isDone(run.status) && !state.watched.some(one => one.id === run.id && one.forge.host === forge.host && one.forge.repo === forge.repo))
    .map(run => ({ id: run.id, workflow: run.workflow, forge, sha: run.sha, since: now, errors: 0 }))

  return [...state.watched, ...fresh].slice(0, MAX_WATCHED)
}

async function readOnce($: Engine, from: 'subtab' | 'header', isCheckAsked: boolean): Promise<void> {
  const cwd = await $.session.cwd()
  const commit = await commitRead($, cwd)

  if (commit.kind !== 'ok') {
    readAgainst = { head: '', unpushed: 0, branch: commit.kind === 'no-upstream' ? commit.branch : '' }
    await patchCi($, { isRead: true, isLoading: false, failure: commit.kind, error: commit.kind === 'no-upstream' ? commit.branch : '', runs: [], sha: '', readSha: '' })

    return
  }
  const got = await opsOf($, cwd, isCheckAsked)

  if (!('ops' in got)) {
    await patchCi($, { isRead: true, isLoading: false, failure: got.failure, error: got.error, forge: got.forge, runs: [], sha: commit.sha, unpushed: commit.unpushed, readSha: '' })

    return
  }
  const listed = await got.ops.listRuns(commit.sha)
  const now = await $.clock.now()

  lastListAt = now
  if (listed.kind !== 'ok') {
    await patchCi($, state => ({
      isRead: true,
      isLoading: false,
      forge: got.forge,
      failure: listed.kind === 'unsupported' ? 'no-api' : listed.failure,
      error: listed.kind === 'unsupported' ? listed.why : listed.error,
      // A network failure keeps the list there was, for the same commit.
      runs: listed.kind === 'failed' && listed.failure === 'failed' && state.sha === commit.sha ? state.runs : [],
      sha: commit.sha,
      unpushed: commit.unpushed,
      readSha: '',
    }))

    return
  }
  const runs = onePerWorkflow(listed.value.runs)
  const missing = await got.ops.missing()

  readAgainst = { head: commit.head, unpushed: commit.unpushed, branch: commit.branch }
  await patchCi($, state => ({
    isRead: true,
    isLoading: false,
    forge: got.forge,
    failure: listed.value.hasCi ? '' : 'no-ci',
    error: '',
    runs,
    sha: commit.sha,
    unpushed: commit.unpushed,
    readSha: commit.sha,
    missing,
    watched: from === 'subtab' ? toWatch(state, runs, got.forge, now) : state.watched,
  }))
}

/**
 * One read of the commit's runs, never two at once: one asked while one
 * runs is that one. `from` says whether the CI sub-tab asked (its queued and
 * running runs are then followed) or the opening of the Git tab.
 */
export function refreshCi($: Engine, from: 'subtab' | 'header' = 'subtab', isCheckAsked = false): Promise<void> {
  if (reading !== undefined) {
    return reading
  }
  reading = (async () => {
    try {
      await patchCi($, { isLoading: true })
      await readOnce($, from, isCheckAsked)
    } catch (error) {
      await patchCi($, { isLoading: false, failure: 'failed', error: String(error) })
    } finally {
      reading = undefined
    }
  })()

  return reading
}

/** Opening the Git tab (any sub-tab): one read for a commit not read yet (spec "Aba Git aberta em Status"). */
export async function ensureCiRead($: Engine): Promise<void> {
  const state = await readCi($)
  const repo = await readRepo($)

  if (!state.isRead || !isSameCommit(repo, state)) {
    await refreshCi($, (await readView($)).gitSubtab === 'ci' ? 'subtab' : 'header')
  }
}

/** Whether the CI sub-tab shows now. */
export async function isCiShown($: Engine): Promise<boolean> {
  const chosen = await readView($)

  if (chosen.tab !== 'git' || chosen.gitSubtab !== 'ci' || (await readClosed($))) {
    return false
  }
  const panes = await $.ui.panes().catch(() => [])

  return panes.some(pane => pane.id === PANE && pane.isPlaced !== false)
}

// ── Following runs (D4) ─────────────────────────────────────────────────────

/** Follows a run the pane started (or started again): false, with what to say, past MAX_WATCHED. */
export async function watch($: Engine, run: Pick<CiRun, 'id' | 'workflow' | 'sha'>, forge: Forge): Promise<boolean> {
  const state = await readCi($)

  if (state.watched.some(one => one.id === run.id && one.forge.host === forge.host && one.forge.repo === forge.repo)) {
    await patchCi($, { watched: state.watched.map(one => (one.id === run.id ? { ...one, errors: 0 } : one)) })

    return true
  }
  if (state.watched.length >= MAX_WATCHED) {
    $.ui.toast(`${ICON.warn} ${run.workflow} não será acompanhado: o limite de ${MAX_WATCHED} runs acompanhados foi atingido`)

    return false
  }
  const now = await $.clock.now()

  await patchCi($, { watched: [...state.watched, { id: run.id, workflow: run.workflow, forge, sha: run.sha, since: now, errors: 0 }] })

  return true
}

/** The toast of a run that ended. */
export const endedSay = (workflow: string, status: CiRun['status']): string =>
  status === 'failed'
    ? `${ICON.cross} ${workflow} falhou · aba Git › CI`
    : status === 'passed'
      ? `${ICON.check} ${workflow} passou`
      : status === 'cancelled'
        ? `${ICON.warn} ${workflow} cancelado`
        : `${ICON.warn} ${workflow} terminou (${status === 'skipped' ? 'pulado' : status})`

let ticking = false
// Dispatches waiting for their run to show (Gitea gives no id back): workflow, ref and since when.
const waitingRuns: { workflow: string; workflowId: string; forge: Forge; since: number }[] = []

/** A dispatch whose run is followed once it shows in the history of its workflow. */
export function awaitDispatched(workflow: { name: string; id: string }, forge: Forge, since: number): void {
  waitingRuns.push({ workflow: workflow.name, workflowId: workflow.id, forge, since })
}

/**
 * The tick of D4: each followed run read by its id (one call each), let go
 * when it ends (toast), after three failed reads in a row, when it is gone,
 * or past 6 hours; the list read again when the sub-tab shows (30 s while a
 * run goes, 120 s else), and once when a followed run of the commit ends.
 */
export async function tickCi($: Engine): Promise<void> {
  if (ticking) {
    return
  }
  ticking = true

  try {
    const now = await $.clock.now()
    const cwd = await $.session.cwd()
    const state = await readCi($)
    let isListStale = false

    for (const wait of [...waitingRuns]) {
      const ops = ciOf($, cwd, wait.forge)
      const listed = await ops.history({ id: wait.workflowId, name: wait.workflow, path: '', isEnabled: true })
      const fresh = listed.kind === 'ok' ? listed.value.find(run => run.createdAt !== '' && Date.parse(run.createdAt) >= wait.since - 60_000) : undefined

      if (fresh !== undefined || now - wait.since > 5 * 60_000) {
        waitingRuns.splice(waitingRuns.indexOf(wait), 1)
      }
      if (fresh !== undefined) {
        await watch($, fresh, wait.forge)
      }
    }
    for (const one of (await readCi($)).watched) {
      const left = async (say: string) => {
        await patchCi($, now2 => ({ watched: now2.watched.filter(other => !(other.id === one.id && other.forge.host === one.forge.host && other.forge.repo === one.forge.repo)) }))
        $.ui.toast(say)
      }

      if (now - one.since > WATCH_MS) {
        await left(`${ICON.warn} parei de acompanhar ${one.workflow}: passou de 6 h`)
        continue
      }
      const got = await ciOf($, cwd, one.forge).viewRun(one.id)

      if (got.kind === 'ok') {
        if (isDone(got.value.status)) {
          await left(endedSay(one.workflow, got.value.status))
          isListStale ||= one.sha === state.sha
        } else if (one.errors > 0) {
          await patchCi($, now2 => ({ watched: now2.watched.map(other => (other === one || (other.id === one.id && other.forge.host === one.forge.host) ? { ...other, errors: 0 } : other)) }))
        }
        continue
      }
      const why = got.kind === 'unsupported' ? got.why : got.error
      const isGone = got.kind === 'failed' && /not found|404|não existe|does not exist/i.test(why)

      if (isGone || got.kind === 'unsupported' || one.errors + 1 >= WATCH_ERRORS) {
        await left(`${ICON.warn} parei de acompanhar ${one.workflow}: ${isGone ? 'o run sumiu do provedor' : why}`)
      } else {
        await patchCi($, now2 => ({ watched: now2.watched.map(other => (other.id === one.id && other.forge.host === one.forge.host ? { ...other, errors: other.errors + 1 } : other)) }))
      }
    }
    if (isListStale) {
      await refreshCi($, (await isCiShown($)) ? 'subtab' : 'header')

      return
    }
    if (await isCiShown($)) {
      const after = (await readCi($)).runs.some(run => !isDone(run.status)) ? CI_TICK_MS : CI_IDLE_MS

      if (now - lastListAt >= after - 1000) {
        await refreshCi($, 'subtab')
      }
    }
  } finally {
    ticking = false
  }
}

/** The cause of a failure, worded for a toast. */
export const sayOf = (ran: Parameters<typeof causeOf>[0], cli: 'gh' | 'glab' | 'tea'): string => causeOf(ran, cli).error
