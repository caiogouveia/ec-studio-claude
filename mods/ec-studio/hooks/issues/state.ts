// issues/state.ts: what the Issues sub-tab shows of GitHub (the `issues`
// atom), when it is read (D5: first open, r, after a write, every 60 s only
// while the sub-tab shows; one read at a time, the old list on show
// meanwhile), and the notice of issues ready to close (D8). The atoms are
// read and written only here.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Issue, IssuesState, LinkedIssue, ManualIssuesState, SpecProject } from '../../types'
import { PANE } from '../mode.js'
import { readView } from '../repo.js'
import { readSpec } from '../spec/state.js'
import { MAX_LINKED_READS, hasGh, listIssues, listManualIssues, viewIssue, viewRepo } from './gh.js'

type Engine = EngineInterface

/** How often the open sub-tab reads the issues again. */
export const ISSUES_REFRESH_MS = 60_000

export const EMPTY_ISSUES: IssuesState = {
  isRead: false,
  isLoading: false,
  failure: '',
  error: '',
  repo: '',
  repoUrl: '',
  issues: [],
  hasMore: false,
  linked: {},
  closeErrors: {},
}

const issues = atom({ plugin: 'ec-studio', key: 'issues' } as const, EMPTY_ISSUES, { shape: 'issues-1' })
const notice = atom({ plugin: 'ec-studio', key: 'notice' } as const, [] as number[], { shape: 'notice-1' })

export function readIssues($: Engine): Promise<IssuesState> {
  return read($, issues)
}
export function readNotice($: Engine): Promise<number[]> {
  return read($, notice)
}
export async function clearNotice($: Engine): Promise<void> {
  await update($, notice, () => [])
}

/** Takes issues out of the notice: closed by the panel, or no longer open on GitHub. */
export async function dropFromNotice($: Engine, gone: (number: number) => boolean): Promise<void> {
  const shown = await read($, notice)

  if (shown.some(gone)) {
    await update($, notice, now => now.filter(number => !gone(number)))
  }
}

/** Keeps (or drops, with '') the first line of a failed close of the issue. */
export async function setCloseError($: Engine, number: number, error: string): Promise<void> {
  await update($, issues, now => {
    const closeErrors = { ...now.closeErrors }

    if (error === '') {
      delete closeErrors[String(number)]
    } else {
      closeErrors[String(number)] = error
    }

    return { ...now, closeErrors }
  })
}

/** The changes that cite each issue, active and archived (with the archive's date). */
export type IssueLink = { active: string[]; archived: { name: string; date: string }[] }

export const linkOf = (spec: SpecProject, number: number): IssueLink => ({
  active: spec.changes.filter(change => change.issues.includes(number)).map(change => change.name),
  archived: spec.archived.filter(one => one.issues.includes(number)).map(one => ({ name: one.name, date: one.date })),
})

/** The issues the changes cite, active or archived. */
const linkedNumbers = (spec: SpecProject): number[] => [
  ...new Set([...spec.changes.flatMap(change => change.issues), ...spec.archived.flatMap(one => one.issues)]),
]

/**
 * `x fechar` stands on an open issue whose changes are all archived, unless it
 * was updated after the most recent of those archives (reopened, commented).
 */
export const canClose = (issue: Pick<Issue, 'updatedAt'>, link: IssueLink): boolean => {
  if (link.active.length > 0 || link.archived.length === 0) {
    return false
  }
  const latest = link.archived.map(one => one.date).sort().pop() ?? ''

  return latest !== '' && issue.updatedAt.slice(0, 10) <= latest
}

let isGhChecked = false
let reading: Promise<void> | undefined

async function readOnce($: Engine, isCheckAsked: boolean): Promise<void> {
  const cwd = await $.session.cwd()

  if (isCheckAsked || !isGhChecked) {
    if (!(await hasGh($, cwd))) {
      await update($, issues, (now): IssuesState => ({ ...now, isRead: true, isLoading: false, failure: 'no-gh', error: '' }))

      return
    }
    isGhChecked = true
  }
  const repo = await viewRepo($, cwd)

  if (repo.failure !== '') {
    await update($, issues, (now): IssuesState => ({ ...now, ...repo, isRead: true, isLoading: false, issues: repo.failure === 'failed' ? now.issues : [] }))

    return
  }
  const listed = await listIssues($, cwd, repo.repo)

  if (typeof listed === 'string') {
    // A network or API failure keeps the list there was.
    await update($, issues, (now): IssuesState => ({ ...now, isRead: true, isLoading: false, failure: 'failed', error: listed, repo: repo.repo, repoUrl: repo.repoUrl }))

    return
  }
  const listedNumbers = new Set(listed.issues.map(issue => issue.number))
  const outside = linkedNumbers(await readSpec($)).filter(number => !listedNumbers.has(number)).slice(0, MAX_LINKED_READS)
  const linked: Record<string, LinkedIssue> = {}

  for (const one of await Promise.all(outside.map(number => viewIssue($, cwd, repo.repo, number)))) {
    linked[String(one.number)] = one
  }
  await update($, issues, (now): IssuesState => ({
    ...now,
    isRead: true,
    isLoading: false,
    failure: '',
    error: '',
    repo: repo.repo,
    repoUrl: repo.repoUrl,
    issues: listed.issues,
    hasMore: listed.hasMore,
    linked,
    // A close that failed on an issue now gone needs no line any more.
    closeErrors: Object.fromEntries(Object.entries(now.closeErrors).filter(([number]) => listedNumbers.has(Number(number)))),
  }))
  // The notice keeps only issues still open: the whole list read leaves out the
  // closed ones; past 100, only those known to be closed go.
  await dropFromNotice($, number => (listed.hasMore ? linked[String(number)]?.state === 'closed' : !listedNumbers.has(number)))
}

/** Reads the issues; a read under way is waited on, never doubled. `r` asks gh again whether it is there. */
export function refreshIssues($: Engine, isCheckAsked = false): Promise<void> {
  if (reading !== undefined) {
    return reading
  }
  reading = (async () => {
    try {
      await update($, issues, (now): IssuesState => ({ ...now, isLoading: true }))
      await readOnce($, isCheckAsked)
    } catch (error) {
      await update($, issues, (now): IssuesState => ({ ...now, isRead: true, isLoading: false, failure: 'failed', error: String(error) }))
    }
  })().finally(() => {
    reading = undefined
  })

  return reading
}

/** The first look at the sub-tab in the session reads; later ones show what was read. */
export async function ensureIssues($: Engine): Promise<void> {
  if (!(await read($, issues)).isRead) {
    await refreshIssues($)
  }
}

/** Whether the Issues sub-tab is on show now. */
export async function isIssuesShown($: Engine): Promise<boolean> {
  const chosen = await readView($)

  if (chosen.tab !== 'spec' || chosen.subtab !== 'issues') {
    return false
  }
  const panes = await $.ui.panes().catch(() => [])

  return panes.some(pane => pane.id === PANE && pane.isPlaced !== false)
}

/** The 60 s read: only while the sub-tab shows. */
export async function tickIssues($: Engine): Promise<void> {
  if (await isIssuesShown($)) {
    await refreshIssues($)
  }
}

// The issues of archived changes no active change cites, as last seen; a
// session's first read of OpenSpec only sets it.
let seenArchived: Set<number> | undefined

/**
 * After each read of OpenSpec: an issue that, during the session, comes to
 * be cited only by archived changes, and is open on GitHub, joins the notice
 * above the prompt (once). Nothing is closed.
 */
export async function noteArchived($: Engine, spec: SpecProject): Promise<void> {
  const active = new Set(spec.changes.flatMap(change => change.issues))
  const now = new Set(spec.archived.flatMap(one => one.issues).filter(number => !active.has(number)))
  const before = seenArchived
  seenArchived = now

  if (before === undefined) {
    return
  }
  const fresh = [...now].filter(number => !before.has(number))

  if (fresh.length === 0) {
    return
  }
  const known = await read($, issues)
  let repo = known.repo
  const cwd = await $.session.cwd()

  if (repo === '') {
    const viewed = await viewRepo($, cwd)

    if (viewed.failure !== '') {
      return
    }
    repo = viewed.repo
  }
  const states = await Promise.all(
    fresh.slice(0, MAX_LINKED_READS).map(async number =>
      known.issues.some(issue => issue.number === number) ? number : (await viewIssue($, cwd, repo, number)).state === 'open' ? number : 0,
    ),
  )
  const open = states.filter(number => number > 0)

  if (open.length > 0) {
    await update($, notice, shown => [...new Set([...shown, ...open])])
  }
}

// ── Issues of the manual's problems (change manual-problems-to-issues) ──────

export const EMPTY_MANUAL_ISSUES: ManualIssuesState = { isRead: false, isLoading: false, error: '', isPartial: false, repo: '', byId: {}, progress: '' }

const manualIssues = atom({ plugin: 'ec-studio', key: 'manualIssues' } as const, EMPTY_MANUAL_ISSUES, { shape: 'manual-issues-2' })

export function readManualIssues($: Engine): Promise<ManualIssuesState> {
  return read($, manualIssues)
}

let readingLinks: Promise<void> | undefined

/**
 * Reads which problems have issues (design D4): one read at a time, an ask
 * meanwhile joins it; a failed read keeps what was linked and tells the error.
 */
// The issues this session made for a problem, by repository and problem: the
// label's search at GitHub takes a while to see a new issue, and a read in that
// gap must not drop the link (nor let a second issue in without the question).
const madeHere = new Map<string, Map<string, number>>()

/** The links read, with those made here that the read does not have yet. */
function withMadeHere(repo: string, byId: ManualIssuesState['byId']): ManualIssuesState['byId'] {
  const made = madeHere.get(repo)

  if (made === undefined) {
    return byId
  }
  const merged = { ...byId }

  for (const [id, number] of made) {
    if (byId[id] === undefined) {
      merged[id] = { number, state: 'open' }
    } else {
      made.delete(id)
    }
  }

  return merged
}

export function refreshManualIssues($: Engine): Promise<void> {
  if (readingLinks !== undefined) {
    return readingLinks
  }
  readingLinks = (async () => {
    try {
      await update($, manualIssues, (now): ManualIssuesState => ({ ...now, isLoading: true }))
      const known = await read($, issues)
      const repo = known.repo

      if (repo === '') {
        await update($, manualIssues, (now): ManualIssuesState => ({ ...now, isRead: true, isLoading: false, error: 'as issues ainda não foram lidas: tecle r' }))

        return
      }
      const cwd = await $.session.cwd()
      const listed = await listManualIssues($, cwd, repo)

      await update($, manualIssues, (now): ManualIssuesState =>
        'error' in listed
          ? { ...now, isRead: true, isLoading: false, error: listed.error, byId: now.repo === repo ? now.byId : {}, repo }
          : { ...now, isRead: true, isLoading: false, error: '', isPartial: listed.isPartial, repo, byId: withMadeHere(repo, listed.byId) },
      )
    } catch (error) {
      await update($, manualIssues, (now): ManualIssuesState => ({ ...now, isRead: true, isLoading: false, error: String(error) }))
    }
  })().finally(() => {
    readingLinks = undefined
  })

  return readingLinks
}

/** Links a problem to the issue just made, before any read says so. */
/** The line the list shows while the issues of the visible problems are made. */
export async function setManualProgress($: Engine, progress: string): Promise<void> {
  await update($, manualIssues, (now): ManualIssuesState => ({ ...now, progress }))
}

export async function linkManualIssue($: Engine, id: string, number: number): Promise<void> {
  if (number <= 0) {
    return
  }
  await update($, manualIssues, (now): ManualIssuesState => {
    if (now.repo !== '') {
      madeHere.set(now.repo, (madeHere.get(now.repo) ?? new Map<string, number>()).set(id, number))
    }

    return { ...now, byId: { ...now.byId, [id]: { number, state: 'open' } } }
  })
}
