// issues/state.ts: what the Issues sub-tab shows of GitHub (the `issues`
// atom), when it is read (D5: first open, r, after a write, every 60 s only
// while the sub-tab shows; one read at a time, the old list on show
// meanwhile), and the notice of issues ready to close (D8). The atoms are
// read and written only here.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Issue, IssuesState, LinkedIssue, SpecProject } from '../../types'
import { PANE } from '../mode.js'
import { readView } from '../repo.js'
import { readSpec } from '../spec/state.js'
import { MAX_LINKED_READS, hasGh, listIssues, viewIssue, viewRepo } from './gh.js'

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
