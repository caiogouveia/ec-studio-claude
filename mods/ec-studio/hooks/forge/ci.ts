// forge/ci.ts: what the CI does the same on every provider (change
// provider-ci): the states and their order, one run per workflow, durations,
// a log's lines, and the cause of a failure.
import type { CiFailure, CiRun, CiStatus } from '../../types'
import { stripAnsi } from '../ci/ask.js'
import { errorLine } from './common.js'
import type { Ran } from './common.js'

/** The order of the list and of the jobs (spec "Sub-aba CI"). */
export const CI_ORDER: readonly CiStatus[] = ['failed', 'running', 'queued', 'cancelled', 'skipped', 'passed']

/** The lines of a log shown at most (spec "Log de um job"). */
export const LOG_LINES = 200
/** A log is read whole, within this (spec "Log de um job"). */
export const LOG_TIMEOUT_MS = 60_000
/** The history's runs (spec "Histórico de runs"). */
export const HISTORY_RUNS = 20

/**
 * GitHub's state and conclusion (Gitea's API says them the same way, 1.1):
 * waiting, pending or requested is queued; a failure, a timeout or a start
 * that failed is failed; neutral passes, stale is skipped.
 */
export const statusOfActions = (status: string | undefined, conclusion: string | null | undefined): CiStatus => {
  const state = (status ?? '').toLowerCase()
  const end = (conclusion ?? '').toLowerCase()

  if (state === 'in_progress' || state === 'running') {
    return 'running'
  }
  if (state !== 'completed') {
    return state === 'cancelled' ? 'cancelled' : state === 'failure' ? 'failed' : state === 'success' ? 'passed' : state === 'skipped' ? 'skipped' : 'queued'
  }

  return end === 'success' || end === 'neutral'
    ? 'passed'
    : end === 'cancelled'
      ? 'cancelled'
      : end === 'skipped' || end === 'stale'
        ? 'skipped'
        : 'failed'
}

/** Forgejo's task state (1.1: success, failure, running, waiting, cancelled, skipped, blocked). */
export const statusOfForgejo = (status: string | undefined): CiStatus => {
  const state = (status ?? '').toLowerCase()

  return state === 'success'
    ? 'passed'
    : state === 'failure'
      ? 'failed'
      : state === 'running'
        ? 'running'
        : state === 'cancelled'
          ? 'cancelled'
          : state === 'skipped'
            ? 'skipped'
            : 'queued'
}

/** GitLab's pipeline or job state; a manual job waiting for a person counts as skipped. */
export const statusOfGitlab = (status: string | undefined): CiStatus => {
  const state = (status ?? '').toLowerCase()

  return state === 'success'
    ? 'passed'
    : state === 'failed'
      ? 'failed'
      : state === 'running'
        ? 'running'
        : state === 'canceled' || state === 'canceling' || state === 'cancelled'
          ? 'cancelled'
          : state === 'skipped' || state === 'manual'
            ? 'skipped'
            : 'queued'
}

export const isDone = (status: CiStatus): boolean => status !== 'running' && status !== 'queued'

/** By state in CI_ORDER, then by name. */
export const inCiOrder = <T extends { status: CiStatus }>(items: readonly T[], nameOf: (item: T) => string): T[] =>
  [...items].sort((a, b) => CI_ORDER.indexOf(a.status) - CI_ORDER.indexOf(b.status) || nameOf(a).localeCompare(nameOf(b)))

/** One run per workflow, the most recently made, with how many came before on the commit (`+n`), in the list's order. */
export const onePerWorkflow = (runs: readonly CiRun[]): CiRun[] => {
  const by = new Map<string, CiRun[]>()

  for (const run of runs) {
    by.set(run.workflow, [...(by.get(run.workflow) ?? []), run])
  }
  const latest = [...by.values()].map(group => {
    const sorted = [...group].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || Number(b.id) - Number(a.id))

    return { ...(sorted[0] as CiRun), earlier: sorted.length - 1 }
  })

  return inCiOrder(latest, run => run.workflow)
}

/** A date the provider means as "not yet": empty, or Go's and Unix's zero. */
export const dateOf = (value: string | null | undefined): string =>
  value === undefined || value === null || value === '' || value.startsWith('0001-01-01') || value.startsWith('1970-01-01') ? '' : value

/** `1m 05s`, `42s`, `2h 03m`; '' without a start. */
export const durationOf = (from: string, to: string, now = Date.now()): string => {
  if (from === '') {
    return ''
  }
  const end = to === '' ? now : Date.parse(to)
  const seconds = Math.max(0, Math.round((end - Date.parse(from)) / 1000))

  if (!Number.isFinite(seconds)) {
    return ''
  }
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60

  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`
}

/**
 * A log as lines to show: without the BOM, the terminal's codes, the column
 * of job and step `gh run view --log` puts first, nor the runner's timestamp;
 * no empty last line.
 */
export const logLinesOf = (text: string): string[] => {
  const lines = text
    // GitLab's folding marks (`section_start:<time>:<name>\r\e[0K`) say nothing to a person.
    .replace(/section_(?:start|end):\d+:[^\r\n]*\r(?:\x1b\[0K)?/g, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    // With timestamps, GitLab puts each mark on a line of its own, then a line with only `\e[0K`.
    .filter(line => !/^(?:\d{4}-\d\d-\d\dT\S+ \d\d[OE]\+?)?section_(?:start|end):\d+:\S*$/.test(line) && line !== '\x1b[0K')
    .map(line =>
      stripAnsi(line)
        .replace(/^[^\t]*\t[^\t]*\t/, '')
        .replace(/^\uFEFF/, '')
        // The time; on GitLab, then the stream and its flags (`00O `, `01E+`).
        .replace(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z ?(?:\d\d[OE]\+? ?)?/, ''),
    )

  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop()
  }

  return lines
}

/** The CLI is not there: the shell's 127, or no process at all. */
export const isNoCli = (ran: Ran): boolean => ran.exitCode === 127 || (ran.exitCode === -1 && !/timed? ?out|timeout/i.test(ran.stderr))

export const isTimedOut = (ran: Ran): boolean => ran.exitCode === -1 && /timed? ?out|timeout/i.test(ran.stderr)

/** The cause of a failed call: no CLI, no login (by what each CLI says), or the first line of what failed. */
export const causeOf = (ran: Ran, cli: 'gh' | 'glab' | 'tea'): { failure: CiFailure; error: string } => {
  const said = `${ran.stderr}\n${ran.stdout}`

  if (isNoCli(ran)) {
    return { failure: 'no-cli', error: '' }
  }
  if (
    (cli === 'gh' && /gh auth login/i.test(said)) ||
    (cli === 'glab' && /glab auth login|401 unauthorized|not authenticated|no token/i.test(said)) ||
    (cli === 'tea' && /login name '[^']*' does not exist|no gitea login|invalid username, password or token|HTTP\/[\d.]+ 401/i.test(said))
  ) {
    return { failure: 'no-login', error: errorLine(ran, cli) }
  }

  return { failure: 'failed', error: errorLine(ran, cli) }
}

/**
 * The name of a folder the pane makes (design D6): each character out of
 * letters, digits, `.`, `_` and `-` (`/` included) becomes `_`; a name made of
 * dots only is refused ('').
 */
export const folderName = (name: string): string => {
  const safe = name.replace(/[^A-Za-z0-9._-]/g, '_')

  return safe === '' || /^\.+$/.test(safe) ? '' : safe
}
