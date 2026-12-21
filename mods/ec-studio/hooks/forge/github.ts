// forge/github.ts: the issues on GitHub, through the person's own `gh`
// (github-issues D5): no token of the mod's, every call by argv, none while
// drawing. Moved from issues/gh.ts (change git-providers, design D1).
import type { EngineInterface } from 'claude-code'

import type { CiJob, CiRun, CiWorkflow, LinkedIssue, SecretLocation, SecurityAlert, SecurityCause, SecurityKind } from '../../types'
import { MAX_ALERTS, alertsOf, cleanText } from '../security/group.js'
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
import { HISTORY_RUNS, LOG_TIMEOUT_MS, causeOf, dateOf, inCiOrder, isTimedOut, statusOfActions } from './ci.js'
import { done, failed, ok } from './types.js'
import type { CiDone, CiFailed, CiGot, CiOps } from './types.js'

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

// ── CI (change provider-ci, design D1) ───────────────────────────────────────
// gh's own commands where they say enough; the commit's runs by `gh api`, as
// `gh run list` does not say who started them, and the artifacts by `gh api`,
// as no command lists them (1.1).

type ApiRun = {
  id?: number
  name?: string | null
  path?: string
  status?: string
  conclusion?: string | null
  event?: string
  head_branch?: string
  head_sha?: string
  triggering_actor?: { login?: string } | null
  trigger_actor?: { login?: string } | null
  actor?: { login?: string } | null
  created_at?: string
  run_started_at?: string
  started_at?: string
  updated_at?: string
  completed_at?: string
  html_url?: string
  run_attempt?: number
}

/** A run of the Actions API (GitHub's, and Gitea's, which says it the same way but for the name, 1.1). */
export const runOfApi = (one: ApiRun, names: Readonly<Record<string, string>> = {}): CiRun => {
  const file = (one.path ?? '').replace(/@.*$/, '')
  const base = file.split('/').pop() ?? ''
  const status = statusOfActions(one.status, one.conclusion)
  const end = dateOf(one.completed_at)

  return {
    id: String(one.id ?? ''),
    workflow: one.name || names[base] || names[file] || base.replace(/\.ya?ml$/, '') || '?',
    path: file,
    status,
    event: one.event ?? '',
    branch: one.head_branch ?? '',
    sha: one.head_sha ?? '',
    actor: one.triggering_actor?.login ?? one.trigger_actor?.login ?? one.actor?.login ?? '',
    createdAt: dateOf(one.created_at),
    startedAt: dateOf(one.run_started_at ?? one.started_at),
    updatedAt: end !== '' ? end : dateOf(one.updated_at),
    url: one.html_url ?? '',
    attempt: one.run_attempt ?? 1,
    earlier: 0,
  }
}

type ViewRun = {
  attempt?: number
  conclusion?: string
  createdAt?: string
  databaseId?: number
  event?: string
  headBranch?: string
  headSha?: string
  jobs?: { databaseId?: number; name?: string; status?: string; conclusion?: string; startedAt?: string; completedAt?: string; url?: string }[]
  startedAt?: string
  status?: string
  updatedAt?: string
  url?: string
  workflowName?: string
  name?: string
}

/** What `gh run view --json …` and `gh run list --json …` say of a run. */
export const runOfView = (one: ViewRun): CiRun => ({
  id: String(one.databaseId ?? ''),
  workflow: one.workflowName || one.name || '?',
  path: '',
  status: statusOfActions(one.status, one.conclusion),
  event: one.event ?? '',
  branch: one.headBranch ?? '',
  sha: one.headSha ?? '',
  actor: '',
  createdAt: dateOf(one.createdAt),
  startedAt: dateOf(one.startedAt),
  updatedAt: dateOf(one.updatedAt),
  url: one.url ?? '',
  attempt: one.attempt ?? 1,
  earlier: 0,
})

export const jobsOfView = (one: ViewRun): CiJob[] =>
  inCiOrder(
    (one.jobs ?? []).map(job => ({
      id: String(job.databaseId ?? ''),
      name: job.name ?? '?',
      status: statusOfActions(job.status, job.conclusion),
      startedAt: dateOf(job.startedAt),
      completedAt: dateOf(job.completedAt),
      url: job.url ?? '',
    })),
    job => job.name,
  )

const VIEW_FIELDS = 'attempt,conclusion,createdAt,databaseId,event,headBranch,headSha,jobs,name,startedAt,status,updatedAt,url,workflowName'
const LIST_FIELDS = 'attempt,conclusion,createdAt,databaseId,event,headBranch,headSha,name,startedAt,status,updatedAt,url,workflowName'

/** The CI of a GitHub repository through `gh` (D1). */
export function githubCi($: Engine, cwd: string, repo: string): CiOps {
  const gh = (args: readonly string[], timeoutMs = 30000) => run($, ['gh', ...args], cwd, timeoutMs)
  const fail = (ran: Ran): CiFailed => {
    const cause = causeOf(ran, 'gh')

    return failed(cause.error, cause.failure)
  }
  const wrote = async (args: readonly string[], said: string, runId = ''): Promise<CiDone> => {
    const ran = await gh(args)

    return ran.exitCode === 0 ? done(said, runId) : fail(ran)
  }
  const workflows = async (): Promise<CiGot<CiWorkflow[]>> => {
    const ran = await gh(['workflow', 'list', '-R', repo, '--all', '--json', 'id,name,path,state'])

    if (ran.exitCode !== 0) {
      return fail(ran)
    }
    // gh prints nothing (not `[]`) for a repository with no workflow (1.1).
    const listed = ran.stdout.trim() === '' ? [] : parseJson(ran.stdout)

    return Array.isArray(listed)
      ? ok(
          (listed as { id?: number; name?: string; path?: string; state?: string }[]).map(one => ({
            id: String(one.id ?? ''),
            name: one.name ?? '?',
            path: one.path ?? '',
            isEnabled: one.state === 'active',
          })),
        )
      : failed('gh workflow list: resposta inesperada')
  }

  return {
    onlyFailedWhy: '',
    missing: async () => ({}),
    async listRuns(sha) {
      const ran = await gh(['api', `repos/${repo}/actions/runs?head_sha=${sha}&per_page=100`])

      if (ran.exitCode !== 0) {
        return fail(ran)
      }
      const told = parseJson(ran.stdout) as { workflow_runs?: ApiRun[] } | undefined

      if (!Array.isArray(told?.workflow_runs)) {
        return failed('gh api: resposta inesperada')
      }
      const runs = told.workflow_runs.map(one => runOfApi(one))

      if (runs.length > 0) {
        return ok({ runs, hasCi: true })
      }
      const listed = await workflows()

      return listed.kind === 'ok' ? ok({ runs, hasCi: listed.value.length > 0 }) : listed
    },
    async viewRun(id) {
      const ran = await gh(['run', 'view', id, '-R', repo, '--json', VIEW_FIELDS])
      const told = ran.exitCode === 0 ? (parseJson(ran.stdout) as ViewRun | undefined) : undefined

      return ran.exitCode !== 0 ? fail(ran) : told === undefined ? failed('gh run view: resposta inesperada') : ok(runOfView(told))
    },
    async jobs(run) {
      const ran = await gh(['run', 'view', run.id, '-R', repo, '--json', VIEW_FIELDS])
      const told = ran.exitCode === 0 ? (parseJson(ran.stdout) as ViewRun | undefined) : undefined

      return ran.exitCode !== 0 ? fail(ran) : told === undefined ? failed('gh run view: resposta inesperada') : ok(jobsOfView(told))
    },
    async jobLog(_run, job) {
      const ran = await gh(['run', 'view', '--job', job.id, '-R', repo, '--log'], LOG_TIMEOUT_MS)

      return ran.exitCode === 0 ? ok(ran.stdout) : isTimedOut(ran) ? failed('log não lido em 60 s') : fail(ran)
    },
    rerun: (run, onlyFailed) => wrote(['run', 'rerun', run.id, '-R', repo, ...(onlyFailed ? ['--failed'] : [])], onlyFailed ? 'os jobs que falharam rodam de novo' : 'o run roda de novo', run.id),
    cancel: run => wrote(['run', 'cancel', run.id, '-R', repo], 'cancelamento pedido', run.id),
    workflows,
    async dispatch(workflow, ref, inputs) {
      const ran = await gh(['workflow', 'run', workflow.id, '-R', repo, '--ref', ref, ...inputs.flatMap(([name, value]) => ['-f', `${name}=${value}`])])
      // gh prints the new run's URL (1.1).
      const runId = /\/actions\/runs\/(\d+)\s*$/.exec(ran.stdout.trim())?.[1] ?? ''

      return ran.exitCode === 0 ? done(`${workflow.name} disparado em ${ref}`, runId) : fail(ran)
    },
    async history(workflow) {
      const ran = await gh(['run', 'list', '-R', repo, '-w', workflow.id, '-L', String(HISTORY_RUNS), '--json', LIST_FIELDS])
      const told = ran.exitCode === 0 ? parseJson(ran.stdout) : undefined

      return ran.exitCode !== 0 ? fail(ran) : Array.isArray(told) ? ok((told as ViewRun[]).map(runOfView)) : failed('gh run list: resposta inesperada')
    },
    async artifacts(run) {
      const ran = await gh(['api', `repos/${repo}/actions/runs/${run.id}/artifacts?per_page=100`])
      const told = ran.exitCode === 0 ? (parseJson(ran.stdout) as { artifacts?: { id?: number; name?: string; size_in_bytes?: number; expired?: boolean }[] } | undefined) : undefined

      return ran.exitCode !== 0
        ? fail(ran)
        : !Array.isArray(told?.artifacts)
          ? failed('gh api: resposta inesperada')
          : ok(told.artifacts.map(one => ({ id: String(one.id ?? ''), name: one.name ?? '?', size: one.size_in_bytes ?? 0, isExpired: one.expired === true })))
    },
    download: (run, artifact, dest) => wrote(['run', 'download', run.id, '-R', repo, '-n', artifact.name, '-D', dest], dest),
    setWorkflow: (workflow, on) => wrote(['workflow', on ? 'enable' : 'disable', workflow.id, '-R', repo], `${workflow.name} ${on ? 'ligado' : 'desligado'}`),
    async caches() {
      const ran = await gh(['cache', 'list', '-R', repo, '--json', 'id,key,sizeInBytes,lastAccessedAt,ref', '--limit', '100'])
      const told = ran.exitCode === 0 ? parseJson(ran.stdout) : undefined

      return ran.exitCode !== 0
        ? fail(ran)
        : Array.isArray(told)
          ? ok((told as { id?: number; key?: string; sizeInBytes?: number; lastAccessedAt?: string }[]).map(one => ({ id: String(one.id ?? ''), key: one.key ?? '?', size: one.sizeInBytes ?? 0, lastUsed: dateOf(one.lastAccessedAt) })))
          : failed('gh cache list: resposta inesperada')
    },
    deleteCache: id => wrote(id === 'all' ? ['cache', 'delete', '--all', '-R', repo] : ['cache', 'delete', id, '-R', repo], id === 'all' ? 'cache apagado' : 'entrada apagada'),
  }
}

// ── Security alerts (change security-alerts, D2, D3 and D6) ──────────────────

/**
 * The projection of each kind, run inside gh (`--jq`): only these fields
 * reach the pane. The secret scanning one is a closed list without the
 * secret's value (D3). tests/fixtures/forge/record-security-github.sh records
 * with the same text, and the tests hold the argv to it.
 */
export const SECURITY_JQ: Readonly<Record<SecurityKind, string>> = {
  dependabot:
    '.[] | {number, html_url, severity: .security_advisory.severity, ecosystem: .dependency.package.ecosystem, package: .dependency.package.name, manifest: .dependency.manifest_path, scope: .dependency.scope, ghsa: .security_advisory.ghsa_id, cve: .security_advisory.cve_id, cvss: .security_advisory.cvss.score, range: .security_vulnerability.vulnerable_version_range, patched: .security_vulnerability.first_patched_version.identifier, summary: .security_advisory.summary, description: .security_advisory.description}',
  'code-scanning':
    '.[] | {number, html_url, rule: .rule.id, rule_name: .rule.name, rule_description: .rule.description, security_severity: .rule.security_severity_level, tool: .tool.name, path: .most_recent_instance.location.path, line: .most_recent_instance.location.start_line, message: .most_recent_instance.message.text}',
  'secret-scanning': '.[] | {number, html_url, secret_type, secret_type_display_name, validity, push_protection_bypassed, created_at}',
}

/** The places of a secret alert: the type, and a commit's file, line and sha. Never the secret. */
export const LOCATIONS_JQ = '.[] | {type, path: .details.path, line: .details.start_line, commit: .details.commit_sha}'

/** How long one kind's read (every page) may take. */
export const SECURITY_TIMEOUT_MS = 60_000
/** The places read for one secret alert, at most. */
export const MAX_LOCATIONS = 20

const ACCEPT = ['-H', 'Accept: application/vnd.github+json']

/** gh pointed at the remote's host: github.com needs no `--hostname`. */
const ghApi = (host: string): string[] => (host === '' || host === 'github.com' ? ['gh', 'api'] : ['gh', 'api', '--hostname', host])

/** The argv of one kind's read: every page of the open alerts, through the projection. */
export const securityArgv = (repo: string, host: string, kind: SecurityKind): string[] => [
  ...ghApi(host),
  '--paginate',
  ...ACCEPT,
  `repos/${repo}/${kind}/alerts?state=open&per_page=100`,
  '--jq',
  SECURITY_JQ[kind],
]

/** The argv of a secret alert's places: only the first page of 20, the most the detail and the request use (no --paginate). */
export const locationsArgv = (repo: string, host: string, number: number): string[] => [
  ...ghApi(host),
  ...ACCEPT,
  `repos/${repo}/secret-scanning/alerts/${number}/locations?per_page=${MAX_LOCATIONS}`,
  '--jq',
  LOCATIONS_JQ,
]

/**
 * Why a read failed (D6): gh exits 1 and prints `gh: <message> (HTTP <n>)`
 * on stderr, the error's body on stdout. Only the status and these words
 * are taken from them; nothing of either is kept or drawn.
 */
export const securityCauseOf = (ran: Ran, kind: SecurityKind): { cause: SecurityCause; status: number } => {
  const said = `${ran.stderr}\n${ran.stdout}`
  const status = Number(/\(HTTP (\d{3})\)/.exec(ran.stderr)?.[1] ?? /"status"\s*:\s*"?(\d{3})/.exec(ran.stdout)?.[1] ?? 0)

  if (status === 429 || (status === 403 && /rate limit/i.test(said))) {
    return { cause: 'rate-limit', status }
  }
  if (status === 403 && /\bSAML\b|\bSSO\b/i.test(said)) {
    return { cause: 'sso', status }
  }
  if (/\bdisabled\b/i.test(said)) {
    return { cause: 'disabled', status }
  }
  if (kind === 'code-scanning' && status === 404 && /no analysis found/i.test(said)) {
    return { cause: 'no-analysis', status }
  }
  if (kind === 'code-scanning' && status === 403 && /Advanced Security/i.test(said)) {
    return { cause: 'no-ghas', status }
  }
  if (status === 403 || (status === 404 && /Resource not accessible|Not Found/i.test(said))) {
    return { cause: 'no-permission', status }
  }
  if (isTimedOut(ran)) {
    return { cause: 'timeout', status: 0 }
  }

  return { cause: 'failed', status }
}

export type SecurityRead = { kind: 'ok'; alerts: SecurityAlert[]; isCut: boolean } | { kind: 'failed'; cause: SecurityCause; status: number }

/** One kind's open alerts, every page, the first MAX_ALERTS kept (D2); a failure on any page fails the kind whole. */
export async function listSecurityAlerts($: Engine, cwd: string, repo: string, host: string, kind: SecurityKind): Promise<SecurityRead> {
  const ran = await run($, securityArgv(repo, host, kind), cwd, SECURITY_TIMEOUT_MS)

  if (ran.exitCode !== 0) {
    return { kind: 'failed', ...securityCauseOf(ran, kind) }
  }
  const alerts = alertsOf(kind, ran.stdout)

  return { kind: 'ok', alerts: alerts.slice(0, MAX_ALERTS), isCut: alerts.length > MAX_ALERTS }
}

/** A secret alert's places (D3): the projection's four fields, cleaned; or why they were not read. */
export async function secretLocations($: Engine, cwd: string, repo: string, host: string, number: number): Promise<{ kind: 'ok'; locations: SecretLocation[] } | { kind: 'failed'; cause: SecurityCause; status: number }> {
  const ran = await run($, locationsArgv(repo, host, number), cwd, SECURITY_TIMEOUT_MS)

  if (ran.exitCode !== 0) {
    return { kind: 'failed', ...securityCauseOf(ran, 'secret-scanning') }
  }
  const locations = ran.stdout
    .split('\n')
    .filter(line => line.trim() !== '')
    .flatMap((line): SecretLocation[] => {
      try {
        const raw = JSON.parse(line) as Record<string, unknown>
        const lineNo = typeof raw.line === 'number' && Number.isFinite(raw.line) ? raw.line : 0

        return [{ type: cleanText(raw.type), path: cleanText(raw.path), line: lineNo, commit: cleanText(raw.commit) }]
      } catch {
        return []
      }
    })

  return { kind: 'ok', locations: locations.slice(0, MAX_LOCATIONS) }
}
