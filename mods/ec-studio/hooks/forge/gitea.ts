// forge/gitea.ts: the issues on Gitea and Forgejo, through `tea` and the
// person's login in it (change git-providers, design D1). Reads go by
// `tea api -i`, whose commands lose data; writes by tea's own commands, with
// `--login <name>` (the login of the remote's host) and `--repo <owner>/<repo>`.
// `tea api` exits 0 on any HTTP answer: the status is stderr's first line (1.1).
import type { EngineInterface } from 'claude-code'

import type { Forge, Issue, LinkedIssue } from '../../types'
import { run } from '../git.js'
import { MANUAL_LABEL, MANUAL_LABEL_DEF, linksOf } from '../issues/manual-problems.js'
import type { LabelDef } from '../issues/manual-problems.js'
import { MAX_ISSUES, MAX_MANUAL_ISSUES, closeComment, cutList, errorLine, isAmbiguous, issueNumberOf, madeLately, parseJson, sameLabel, statusOf } from './common.js'
import type { Closed, Created, Listed, ManualLinks, Ran, RepoView } from './common.js'
import { failedCreate, markdownOf } from './github.js'

type Engine = EngineInterface

/** The most a Gitea or Forgejo page holds by default (`max_response_items`, 1.1). */
export const GITEA_PAGE = 50

const fail = (ran: Ran): string => errorLine(ran, 'tea')

/** tea without the subcommand: `No help topic for 'api'` (an old tea). */
export const isMissingCommand = (ran: Ran): boolean => /no help topic for|unknown command|not yet implemented/i.test(`${ran.stderr}\n${ran.stdout}`)

export const NO_API = 'o tea instalado não tem `tea api`, e sem ela o painel não lista issues nem confere duplicatas: atualize o tea (0.16 ou mais novo)'

type Api = { ok: true; json: unknown; total: number } | { ok: false; status: number; error: string }

/** One `tea api -i` call: the JSON, or the status and what failed. */
export async function api($: Engine, cwd: string, forge: Pick<Forge, 'login'>, path: string, timeoutMs = 30000): Promise<Api> {
  const ran = await run($, ['tea', 'api', '-l', forge.login, '-i', path], cwd, timeoutMs)
  const status = statusOf(ran)

  if (ran.exitCode !== 0 || status < 200 || status > 299) {
    return { ok: false, status, error: isMissingCommand(ran) ? NO_API : fail(ran) }
  }

  return { ok: true, json: parseJson(ran.stdout), total: Number(/^x-total-count: *(\d+)/im.exec(ran.stderr)?.[1] ?? -1) }
}

type Got = {
  number?: number
  title?: string
  body?: string
  labels?: { name?: string }[] | null
  updated_at?: string
  created_at?: string
  html_url?: string
  state?: string
  user?: { login?: string }
}

const issueOf = (one: Got): Issue => ({
  number: one.number ?? 0,
  title: one.title ?? '',
  labels: (one.labels ?? []).map(label => label.name ?? '').filter(Boolean),
  updatedAt: one.updated_at ?? '',
  url: one.html_url ?? '',
})

/** What `api /repos/<r>` says, or why it could not say it (D9). */
export const classifyGiteaRepo = (got: Api): RepoView => {
  const none = { repo: '', repoUrl: '' }

  if (got.ok) {
    const told = got.json as { full_name?: string; html_url?: string; has_issues?: boolean } | undefined
    const repo = told?.full_name ?? ''

    return repo === ''
      ? { failure: 'failed', error: 'tea api: resposta inesperada', ...none }
      : { failure: told?.has_issues === false ? 'disabled' : '', error: '', repo, repoUrl: told?.html_url ?? '' }
  }
  if (got.status === 401 || /no available login|login name .* does not exist/i.test(got.error)) {
    return { failure: 'no-login', error: '', ...none }
  }

  return { failure: 'failed', error: got.error, ...none }
}

export async function viewRepo($: Engine, cwd: string, forge: Forge): Promise<RepoView> {
  return classifyGiteaRepo(await api($, cwd, forge, `/repos/${forge.repo}`, 20000))
}

/**
 * Pages of 50 until `max` issues, the total the server tells, or a page with
 * fewer than asked (D10): a server that caps pages lower still gets read whole.
 */
async function pages($: Engine, cwd: string, forge: Forge, query: string, max: number): Promise<Got[] | string> {
  const all: Got[] = []

  for (let page = 1; all.length < max; page++) {
    const got = await api($, cwd, forge, `/repos/${forge.repo}/issues?${query}&limit=${GITEA_PAGE}&page=${page}`)

    if (!got.ok) {
      return got.error
    }
    if (!Array.isArray(got.json)) {
      return 'tea api: resposta inesperada'
    }
    all.push(...(got.json as Got[]))

    if (got.json.length === 0 || (got.total >= 0 ? all.length >= got.total : got.json.length < GITEA_PAGE)) {
      break
    }
  }

  return all.slice(0, max)
}

export async function listIssues($: Engine, cwd: string, forge: Forge): Promise<Listed | string> {
  const got = await pages($, cwd, forge, 'state=open&type=issues', MAX_ISSUES + 1)

  return typeof got === 'string' ? got : cutList(got.map(issueOf))
}

async function viewOf($: Engine, cwd: string, forge: Forge, number: number): Promise<Got | string> {
  const got = await api($, cwd, forge, `/repos/${forge.repo}/issues/${number}`, 20000)

  return got.ok && typeof got.json === 'object' && got.json !== null ? (got.json as Got) : got.ok ? 'tea api: resposta inesperada' : got.error
}

export async function viewIssue($: Engine, cwd: string, forge: Forge, number: number): Promise<LinkedIssue> {
  const told = await viewOf($, cwd, forge, number)

  return typeof told === 'string'
    ? { number, title: '', state: 'missing', url: '' }
    : { number, title: told.title ?? '', state: told.state === 'open' ? 'open' : 'closed', url: told.html_url ?? '' }
}

export async function issueBody($: Engine, cwd: string, forge: Forge, number: number): Promise<string> {
  const told = await viewOf($, cwd, forge, number)

  return typeof told === 'string' ? '' : (told.body ?? '')
}

export async function readIssue($: Engine, cwd: string, forge: Forge, number: number): Promise<{ text: string } | { error: string }> {
  const [told, comments] = await Promise.all([viewOf($, cwd, forge, number), api($, cwd, forge, `/repos/${forge.repo}/issues/${number}/comments`)])

  if (typeof told === 'string') {
    return { error: told }
  }
  const said = comments.ok && Array.isArray(comments.json) ? (comments.json as { body?: string; created_at?: string; user?: { login?: string } }[]) : []

  return {
    text: markdownOf(number, {
      title: told.title ?? '',
      body: told.body ?? '',
      url: told.html_url ?? '',
      author: told.user?.login ?? '',
      createdAt: told.created_at ?? '',
      labels: (told.labels ?? []).map(label => label.name ?? '').filter(Boolean),
      comments: said.map(one => ({ author: one.user?.login ?? '', createdAt: one.created_at ?? '', body: one.body ?? '' })),
    }),
  }
}

/** `o`: the issue in the browser, or the repository's issues with none. */
export function openInBrowser($: Engine, cwd: string, forge: Forge, number?: number): Promise<Ran> {
  return run($, ['tea', 'open', '--login', forge.login, '--repo', forge.repo, number === undefined ? 'issues' : String(number)], cwd, 20000)
}

/** The comment as `--description=`, so a text starting with `-` stays a text (1.1). */
export async function commentIssue($: Engine, cwd: string, forge: Forge, number: number, body: string): Promise<Ran> {
  const ran = await run($, ['tea', 'comment', '--login', forge.login, '--repo', forge.repo, String(number), `--description=${body}`], cwd, 30000)

  return ran.exitCode === 0 ? ran : { ...ran, stderr: fail(ran) }
}

/** Comments and closes; one somebody already closed is skipped. */
export async function closeIssue($: Engine, cwd: string, forge: Forge, number: number, change: string): Promise<Closed> {
  const told = await viewOf($, cwd, forge, number)

  if (typeof told !== 'string' && told.state === 'closed') {
    return { kind: 'skipped' }
  }
  const noted = await commentIssue($, cwd, forge, number, closeComment(change))

  if (noted.exitCode !== 0) {
    return { kind: 'failed', error: noted.stderr }
  }
  const ran = await run($, ['tea', 'issues', 'close', '--login', forge.login, '--repo', forge.repo, String(number)], cwd, 30000)

  return ran.exitCode === 0 ? { kind: 'closed' } : { kind: 'failed', error: fail(ran) }
}

/**
 * `tea issues create`, its texts as `--opção=valor`; its last line is the new
 * issue's URL. An answer that does not say whether the issue was made is
 * checked against the person's issues of the last 10 minutes, by author and
 * date (the `q` search waits for the indexer, which in Forgejo lags; 1.1).
 */
export async function createIssue($: Engine, cwd: string, forge: Forge, title: string, body: string, labels: readonly string[] = []): Promise<Created> {
  const ran = await run(
    $,
    ['tea', 'issues', 'create', '--login', forge.login, '--repo', forge.repo, `--title=${title}`, `--description=${body}`, ...(labels.length > 0 ? [`--labels=${labels.join(',')}`] : [])],
    cwd,
    60000,
  )

  if (ran.exitCode === 0) {
    return { kind: 'created', number: issueNumberOf(ran.stdout) }
  }
  if (isAmbiguous(ran)) {
    const me = await api($, cwd, forge, '/user', 20000)
    const user = me.ok ? ((me.json as { login?: string } | undefined)?.login ?? '') : ''
    const now = await $.clock.now()
    const since = new Date(now - 10 * 60_000).toISOString().replace(/\.\d{3}Z$/, 'Z')
    const found = user === '' ? [] : await pages($, cwd, forge, `state=open&type=issues&created_by=${encodeURIComponent(user)}&since=${since}`, 50)
    const number = typeof found === 'string' ? 0 : madeLately(found.map(one => ({ number: one.number ?? 0, title: one.title ?? '', createdAt: one.created_at ?? '' })), title, now)

    if (number > 0) {
      return { kind: 'created', number }
    }
  }

  return failedCreate(ran, fail(ran))
}

export async function listManualIssues($: Engine, cwd: string, forge: Forge): Promise<ManualLinks> {
  const got = await pages($, cwd, forge, `state=all&type=issues&labels=${encodeURIComponent(MANUAL_LABEL)}`, MAX_MANUAL_ISSUES + 1)

  if (typeof got === 'string') {
    return { error: got }
  }
  const issues = got.map(one => ({ number: one.number ?? 0, state: one.state ?? '', body: one.body ?? '' })).filter(one => one.number > 0)

  return { byId: linksOf(issues), isPartial: issues.length > MAX_MANUAL_ISSUES }
}

/** Whether the repository has the label, whatever its case; undefined when tea could not say. */
async function hasLabel($: Engine, cwd: string, forge: Forge, name: string): Promise<boolean | undefined> {
  for (let page = 1; page <= 20; page++) {
    const got = await api($, cwd, forge, `/repos/${forge.repo}/labels?limit=${GITEA_PAGE}&page=${page}`)

    if (!got.ok || !Array.isArray(got.json)) {
      return undefined
    }
    if ((got.json as { name?: string }[]).some(one => sameLabel(one.name ?? '', name))) {
      return true
    }
    if (got.json.length === 0 || got.json.length < GITEA_PAGE) {
      return false
    }
  }

  return undefined
}

/**
 * The label is there, made if missing and never changed if it exists: '' when
 * it is, else what failed. Gitea and Forgejo take a second label of the same
 * name (1.1), so the look before making is what keeps it single. A tea with
 * no `labels create` makes it by `tea api`; with neither, it says so.
 */
export async function ensureLabel($: Engine, cwd: string, forge: Forge, label: LabelDef = MANUAL_LABEL_DEF): Promise<string> {
  const has = await hasLabel($, cwd, forge, label.name)

  if (has === true) {
    return ''
  }
  const made = await run(
    $,
    ['tea', 'labels', 'create', '--login', forge.login, '--repo', forge.repo, `--name=${label.name}`, `--color=#${label.color}`, `--description=${label.description}`],
    cwd,
    30000,
  )

  if (made.exitCode === 0) {
    return ''
  }
  if (isMissingCommand(made)) {
    const byApi = await run(
      $,
      ['tea', 'api', '-l', forge.login, '-i', '-X', 'POST', `/repos/${forge.repo}/labels`, '-f', `name=${label.name}`, '-f', `color=#${label.color}`, '-f', `description=${label.description}`],
      cwd,
      30000,
    )
    const status = statusOf(byApi)

    if (byApi.exitCode === 0 && status >= 200 && status <= 299) {
      return ''
    }

    return isMissingCommand(byApi) ? `o tea instalado não cria rótulos: crie o rótulo ${label.name} na página do repositório` : fail(byApi)
  }

  return (await hasLabel($, cwd, forge, label.name)) === true ? '' : fail(made)
}
