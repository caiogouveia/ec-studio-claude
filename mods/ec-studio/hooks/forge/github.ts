// forge/github.ts: the issues on GitHub, through the person's own `gh`
// (github-issues D5): no token of the mod's, every call by argv, none while
// drawing. Moved from issues/gh.ts (change git-providers, design D1).
import type { EngineInterface } from 'claude-code'

import type { LinkedIssue } from '../../types'
import { run } from '../git.js'
import { firstLine } from '../paths.js'
import { MANUAL_LABEL, MANUAL_LABEL_DEF, linksOf } from '../issues/manual-problems.js'
import type { LabelDef } from '../issues/manual-problems.js'
import {
  MAX_ISSUES,
  MAX_MANUAL_ISSUES,
  closeComment,
  cutList,
  isAmbiguous,
  isLimitText,
  issueNumberOf,
  madeLately,
  parseJson,
  sameLabel,
} from './common.js'
import type { Closed, Created, Listed, ManualLinks, Ran, RepoView } from './common.js'

type Engine = EngineInterface

/**
 * What `gh repo view --json nameWithOwner,hasIssuesEnabled,url` says, as a
 * state of the spec: issues off, no login, no GitHub repository (with the
 * remote's URL), or any other failure with its first line.
 */
export const classifyRepoView = (ran: Ran, remoteUrl: string): RepoView => {
  const none = { repo: '', repoUrl: '' }

  if (ran.exitCode === 0) {
    const told = parseJson(ran.stdout) as { nameWithOwner?: string; hasIssuesEnabled?: boolean; url?: string } | undefined
    const repo = told?.nameWithOwner ?? ''
    const repoUrl = told?.url ?? ''

    if (repo === '') {
      return { failure: 'failed', error: firstLine(ran.stdout) || 'gh repo view: resposta inesperada', ...none }
    }
    if (!/^https:\/\/github\.com\//.test(repoUrl)) {
      return { failure: 'no-repo', error: remoteUrl || repoUrl, ...none }
    }

    return told?.hasIssuesEnabled === false ? { failure: 'disabled', error: '', repo, repoUrl } : { failure: '', error: '', repo, repoUrl }
  }
  const said = `${ran.stderr}\n${ran.stdout}`

  if (/gh auth login/i.test(said)) {
    return { failure: 'no-login', error: '', ...none }
  }
  if (/none of the git remotes|no git remotes|not a git repository|could not determine|unable to determine/i.test(said)) {
    return { failure: 'no-repo', error: remoteUrl, ...none }
  }
  if (remoteUrl !== '' && !/github\.com[:/]/.test(remoteUrl)) {
    return { failure: 'no-repo', error: remoteUrl, ...none }
  }

  return { failure: 'failed', error: firstLine(ran.stderr || ran.stdout) || `gh saiu com ${ran.exitCode}`, ...none }
}

type ListedOne = { number?: number; title?: string; labels?: { name?: string }[]; updatedAt?: string; url?: string }

/**
 * `gh issue list --json …`: the first MAX_ISSUES as gh gives them (the newest
 * made), and whether there were more; then by urgency, the most recently
 * updated first within one, the higher number on a tie (design D1, D2).
 */
export const parseIssueList = (stdout: string): Listed | undefined => {
  const listed = parseJson(stdout)

  if (!Array.isArray(listed)) {
    return undefined
  }

  return cutList(
    (listed as ListedOne[]).map(one => ({
      number: one.number ?? 0,
      title: one.title ?? '',
      labels: (one.labels ?? []).map(label => label.name ?? '').filter(Boolean),
      updatedAt: one.updatedAt ?? '',
      url: one.url ?? '',
    })),
  )
}

/** `<cli> --version`: false when the CLI is not there (the shell's 127, or no process at all). */
export async function hasCli($: Engine, cwd: string, cli: string): Promise<boolean> {
  const ran = await run($, [cli, '--version'], cwd, 10000)

  return ran.exitCode !== 127 && ran.exitCode !== -1
}

/** `gh --version`: false when gh is not there. */
export function hasGh($: Engine, cwd: string): Promise<boolean> {
  return hasCli($, cwd, 'gh')
}

export async function viewRepo($: Engine, cwd: string, remote = 'origin'): Promise<RepoView> {
  const [ran, url] = await Promise.all([
    run($, ['gh', 'repo', 'view', '--json', 'nameWithOwner,hasIssuesEnabled,url'], cwd, 20000),
    run($, ['git', 'remote', 'get-url', remote], cwd, 10000),
  ])

  return classifyRepoView(ran, url.exitCode === 0 ? url.stdout.trim() : '')
}

export async function listIssues($: Engine, cwd: string, repo: string): Promise<Listed | string> {
  const ran = await run(
    $,
    ['gh', 'issue', 'list', '-R', repo, '--state', 'open', '--limit', String(MAX_ISSUES + 1), '--json', 'number,title,labels,updatedAt,url'],
    cwd,
    // Ten pages of 100 at most (design D1).
    60000,
  )
  const listed = ran.exitCode === 0 ? parseIssueList(ran.stdout) : undefined

  return listed ?? (firstLine(ran.stderr || ran.stdout) || `gh saiu com ${ran.exitCode}`)
}

/** One issue on its own: its state, or `missing` when gh cannot find it. */
export async function viewIssue($: Engine, cwd: string, repo: string, number: number): Promise<LinkedIssue> {
  const ran = await run($, ['gh', 'issue', 'view', String(number), '-R', repo, '--json', 'number,title,state,url'], cwd, 20000)
  const told = ran.exitCode === 0 ? (parseJson(ran.stdout) as { title?: string; state?: string; url?: string } | undefined) : undefined

  if (told === undefined) {
    return { number, title: '', state: 'missing', url: '' }
  }

  return { number, title: told.title ?? '', state: told.state === 'OPEN' ? 'open' : 'closed', url: told.url ?? '' }
}

/** The issue's body, for a new change from it; '' when it cannot be read. */
export async function issueBody($: Engine, cwd: string, repo: string, number: number): Promise<string> {
  const ran = await run($, ['gh', 'issue', 'view', String(number), '-R', repo, '--json', 'body'], cwd, 20000)
  const told = ran.exitCode === 0 ? (parseJson(ran.stdout) as { body?: string } | undefined) : undefined

  return told?.body ?? ''
}

/** An issue and its comments, the same on every provider, for `issueMarkdown`. */
export type Readable = {
  title: string
  body: string
  url: string
  author: string
  createdAt: string
  labels: string[]
  comments: { author: string; createdAt: string; body: string }[]
}

/** The issue with its comments as Markdown to read. */
export const markdownOf = (number: number, told: Readable): string => {
  const lines = [
    `# #${number} ${told.title}`,
    '',
    told.url,
    `por @${told.author || '?'} em ${told.createdAt.slice(0, 10)}${told.labels.length > 0 ? ` · ${told.labels.join(' · ')}` : ''}`,
    '',
    told.body.trim() || '_(sem descrição)_',
  ]

  for (const one of told.comments) {
    lines.push('', '---', '', `## @${one.author || '?'} em ${one.createdAt.slice(0, 10)}`, '', one.body.trim())
  }

  return `${lines.join('\n')}\n`
}

type Viewed = {
  title?: string
  body?: string
  url?: string
  author?: { login?: string }
  createdAt?: string
  labels?: { name?: string }[]
  comments?: { author?: { login?: string }; createdAt?: string; body?: string }[]
}

/** What `gh issue view --json title,body,url,author,createdAt,labels,comments` says, as Markdown to read. */
export const issueMarkdown = (number: number, stdout: string): string | undefined => {
  const told = parseJson(stdout) as Viewed | undefined

  if (told === undefined || told === null || typeof told !== 'object') {
    return undefined
  }

  return markdownOf(number, {
    title: told.title ?? '',
    body: told.body ?? '',
    url: told.url ?? '',
    author: told.author?.login ?? '',
    createdAt: told.createdAt ?? '',
    labels: (told.labels ?? []).map(label => label.name ?? '').filter(Boolean),
    comments: (told.comments ?? []).map(one => ({ author: one.author?.login ?? '', createdAt: one.createdAt ?? '', body: one.body ?? '' })),
  })
}

/** The issue with its comments as Markdown, or the first line of what failed. */
export async function readIssue($: Engine, cwd: string, repo: string, number: number): Promise<{ text: string } | { error: string }> {
  const ran = await run($, ['gh', 'issue', 'view', String(number), '-R', repo, '--json', 'title,body,url,author,createdAt,labels,comments'], cwd, 30000)
  const text = ran.exitCode === 0 ? issueMarkdown(number, ran.stdout) : undefined

  return text === undefined ? { error: firstLine(ran.stderr || ran.stdout) || `gh saiu com ${ran.exitCode}` } : { text }
}

/** `o`: the issue in the browser, or the repository's issues with none. */
export async function openInBrowser($: Engine, cwd: string, repo: string, number?: number): Promise<Ran> {
  return run($, number === undefined ? ['gh', 'issue', 'list', '-R', repo, '--web'] : ['gh', 'issue', 'view', String(number), '-R', repo, '--web'], cwd, 20000)
}

export async function commentIssue($: Engine, cwd: string, repo: string, number: number, body: string): Promise<Ran> {
  return run($, ['gh', 'issue', 'comment', String(number), '-R', repo, '--body', body], cwd, 30000)
}

/** Closes one issue with its comment; one somebody already closed is skipped. */
export async function closeIssue($: Engine, cwd: string, repo: string, number: number, change: string): Promise<Closed> {
  const state = await run($, ['gh', 'issue', 'view', String(number), '-R', repo, '--json', 'state'], cwd, 20000)

  if (state.exitCode === 0 && (parseJson(state.stdout) as { state?: string } | undefined)?.state === 'CLOSED') {
    return { kind: 'skipped' }
  }
  const ran = await run($, ['gh', 'issue', 'close', String(number), '-R', repo, '--comment', closeComment(change)], cwd, 30000)

  return ran.exitCode === 0 ? { kind: 'closed' } : { kind: 'failed', error: firstLine(ran.stderr || ran.stdout) || `gh saiu com ${ran.exitCode}` }
}

type Found = { number?: number; title?: string; createdAt?: string }

/** The result of a create that failed, the same on every provider. */
export const failedCreate = (ran: Ran, error: string): Created => {
  const isTimedOut = ran.exitCode === -1 && /timed? ?out|timeout/i.test(ran.stderr)

  return { kind: 'failed', error, isLimited: isTimedOut || isLimitText(error), isTimedOut }
}

/**
 * `gh issue create` with the title and the body as `--opção=valor`, so a text
 * starting with `-` stays a value, and gh asks nothing. An answer that does
 * not say whether it made the issue is checked against the person's issues
 * of the last 10 minutes, so a second try never doubles it. A made issue
 * whose number gh did not print is `created` with 0.
 */
export async function createIssue($: Engine, cwd: string, repo: string, title: string, body: string, labels: readonly string[] = []): Promise<Created> {
  const ran = await run($, ['gh', 'issue', 'create', '-R', repo, `--title=${title}`, `--body=${body}`, ...labels.map(label => `--label=${label}`)], cwd, 60000)

  if (ran.exitCode === 0) {
    return { kind: 'created', number: issueNumberOf(ran.stdout) }
  }
  if (isAmbiguous(ran)) {
    const found = await run(
      $,
      ['gh', 'issue', 'list', '-R', repo, '--author', '@me', '--state', 'open', '--search', `${title} in:title`, '--limit', '10', '--json', 'number,title,createdAt'],
      cwd,
      30000,
    )
    const listed = found.exitCode === 0 ? parseJson(found.stdout) : undefined
    const number = Array.isArray(listed)
      ? madeLately(
          (listed as Found[]).map(one => ({ number: one.number ?? 0, title: one.title ?? '', createdAt: one.createdAt ?? '' })),
          title,
          await $.clock.now(),
        )
      : 0

    if (number > 0) {
      return { kind: 'created', number }
    }
  }

  return failedCreate(ran, firstLine(ran.stderr || ran.stdout) || `gh saiu com ${ran.exitCode}`)
}

// ── Issues of manual problems (change manual-problems-to-issues) ────────────

/** The issues with the label, open and closed, and the problems their marks name (design D4). */
export async function listManualIssues($: Engine, cwd: string, repo: string): Promise<ManualLinks> {
  const ran = await run(
    $,
    ['gh', 'issue', 'list', '-R', repo, '--label', MANUAL_LABEL, '--state', 'all', '--limit', String(MAX_MANUAL_ISSUES + 1), '--json', 'number,state,body'],
    cwd,
    30000,
  )

  if (ran.exitCode !== 0) {
    return { error: firstLine(ran.stderr || ran.stdout) || `gh saiu com ${ran.exitCode}` }
  }
  const listed = parseJson(ran.stdout)

  if (!Array.isArray(listed)) {
    return { error: 'gh issue list: resposta inesperada' }
  }
  const issues = (listed as { number?: number; state?: string; body?: string }[])
    .map(one => ({ number: one.number ?? 0, state: one.state ?? '', body: one.body ?? '' }))
    .filter(one => one.number > 0)

  return { byId: linksOf(issues), isPartial: issues.length > MAX_MANUAL_ISSUES }
}

/** Whether the repository has the label, whatever its case; undefined when gh could not say. */
async function hasLabel($: Engine, cwd: string, repo: string, name: string): Promise<boolean | undefined> {
  const ran = await run($, ['gh', 'label', 'list', '-R', repo, '--search', name, '--json', 'name', '--limit', '100'], cwd, 30000)
  const listed = ran.exitCode === 0 ? parseJson(ran.stdout) : undefined

  return Array.isArray(listed) ? (listed as { name?: string }[]).some(one => sameLabel(one.name ?? '', name)) : undefined
}

/**
 * The label is there, made if missing and never changed if it exists (no
 * --force): '' when it is, else the first line of what failed (design D6).
 */
export async function ensureLabel($: Engine, cwd: string, repo: string, label: LabelDef = MANUAL_LABEL_DEF): Promise<string> {
  if ((await hasLabel($, cwd, repo, label.name)) === true) {
    return ''
  }
  const made = await run($, ['gh', 'label', 'create', label.name, '-R', repo, '--color', label.color, '--description', label.description], cwd, 30000)

  if (made.exitCode === 0 || (await hasLabel($, cwd, repo, label.name)) === true) {
    return ''
  }

  return firstLine(made.stderr || made.stdout) || `gh saiu com ${made.exitCode}`
}
