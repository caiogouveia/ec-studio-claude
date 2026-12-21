// forge/gitea.ts: the issues on Gitea and Forgejo, through `tea` and the
// person's login in it (change git-providers, design D1). Reads go by
// `tea api -i`, whose commands lose data; writes by tea's own commands, with
// `--login <name>` (the login of the remote's host) and `--repo <owner>/<repo>`.
// `tea api` exits 0 on any HTTP answer: the status is stderr's first line (1.1).
import type { EngineInterface } from 'claude-code'

import type { CiJob, CiRun, CiStatus, CiWorkflow, Forge, Issue, LinkedIssue } from '../../types'
import { run } from '../git.js'
import { MANUAL_LABEL, MANUAL_LABEL_DEF, linksOf } from '../issues/manual-problems.js'
import type { LabelDef } from '../issues/manual-problems.js'
import { MAX_ISSUES, MAX_MANUAL_ISSUES, closeComment, cutList, errorLine, isAmbiguous, issueNumberOf, madeLately, parseJson, sameLabel, statusOf } from './common.js'
import type { Closed, Created, Listed, ManualLinks, Ran, RepoView } from './common.js'
import { failedCreate, markdownOf, runOfApi } from './github.js'
import { HISTORY_RUNS, LOG_TIMEOUT_MS, causeOf, dateOf, folderName, inCiOrder, isDone, isTimedOut, statusOfActions, statusOfForgejo } from './ci.js'
import { done, failed, ok, unsupported } from './types.js'
import type { CiDone, CiFailed, CiGot, CiOps } from './types.js'
import { firstLine } from '../paths.js'

type Engine = EngineInterface

/** The most a Gitea or Forgejo page holds by default (`max_response_items`, 1.1). */
export const GITEA_PAGE = 50

const fail = (ran: Ran): string => errorLine(ran, 'tea')

/** tea without the subcommand: `No help topic for 'api'` (an old tea). */
export const isMissingCommand = (ran: Ran): boolean => /no help topic for|unknown command|not yet implemented/i.test(`${ran.stderr}\n${ran.stdout}`)

/** The CI's own words for a tea with no `tea api` (spec ci-runs, "tea sem api"). */
export const NO_API_CI = 'o `tea` desta versão não lê o CI (não tem `tea api`): atualize o tea (0.16 ou mais novo)'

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

// ── CI (change provider-ci, design D1) ───────────────────────────────────────
// All by `tea api -i`, in the repository's folder (tea fails outside one, even
// with the full path, 1.1). Gitea has the Actions API in GitHub's mould but
// for the cache; Forgejo (11) only `actions/tasks` (each a job, `run_number`
// the run) and the dispatch: the rest is unsupported there.

/** Hosts known to be a Forgejo without the runs API (by host, for the session). */
const FORGEJO_HOSTS = new Map<string, boolean>()

const NO_LOG_FORGEJO = 'o Forgejo não entrega o log pela API: o abre no navegador'
const ONLY_GITEA = (what: string) => `o Forgejo não expõe ${what} pela API (só a lista de jobs e o disparo)`

type CiApi = { ok: true; status: number; json: unknown; text: string } | { ok: false; status: number; ran: Ran; isNoRoute: boolean }

type Task = { id?: number; name?: string; head_branch?: string; head_sha?: string; run_number?: number; event?: string; status?: string; workflow_id?: string; url?: string; created_at?: string; updated_at?: string; run_started_at?: string }

/** The jobs of a Forgejo run (its tasks) as one run: the worst state while all are done, else running or queued. */
export const runOfTasks = (tasks: readonly Task[]): CiRun => {
  const first = tasks[0] ?? {}
  const states = tasks.map(task => statusOfForgejo(task.status))
  const status: CiStatus = states.includes('running')
    ? 'running'
    : states.includes('queued')
      ? 'queued'
      : states.includes('failed')
        ? 'failed'
        : states.includes('cancelled')
          ? 'cancelled'
          : states.length > 0 && states.every(one => one === 'skipped')
            ? 'skipped'
            : 'passed'
  const dates = (pick: (task: Task) => string | undefined) => tasks.map(task => dateOf(pick(task))).filter(Boolean).sort()

  return {
    id: String(first.run_number ?? ''),
    workflow: (first.workflow_id ?? '?').replace(/\.ya?ml$/, ''),
    path: first.workflow_id ?? '',
    status,
    event: first.event ?? '',
    branch: first.head_branch ?? '',
    sha: first.head_sha ?? '',
    actor: '',
    createdAt: dates(task => task.created_at)[0] ?? '',
    startedAt: dates(task => task.run_started_at)[0] ?? '',
    updatedAt: dates(task => task.updated_at).pop() ?? '',
    url: first.url ?? '',
    attempt: 1,
    earlier: 0,
  }
}

/** Forgejo's tasks as runs, by run number, the newest first. */
export const runsOfTasks = (tasks: readonly Task[]): CiRun[] => {
  const by = new Map<number, Task[]>()

  for (const task of tasks) {
    by.set(task.run_number ?? 0, [...(by.get(task.run_number ?? 0) ?? []), task])
  }

  return [...by.entries()].sort((a, b) => b[0] - a[0]).map(([, group]) => runOfTasks(group))
}

type ApiJob = { id?: number; name?: string; status?: string; conclusion?: string | null; started_at?: string; completed_at?: string; html_url?: string }

export const jobOfApi = (one: ApiJob): CiJob => ({
  id: String(one.id ?? ''),
  name: one.name ?? '?',
  status: statusOfActions(one.status, one.conclusion),
  startedAt: dateOf(one.started_at),
  completedAt: dateOf(one.completed_at),
  url: one.html_url ?? '',
})

/** The CI of a Gitea or Forgejo repository through `tea api` (D1). */
export function giteaCi($: Engine, cwd: string, forge: Forge): CiOps {
  const base = `repos/${forge.repo}/actions`
  const call = async (path: string, opts: { method?: string; body?: unknown; out?: string; timeoutMs?: number } = {}): Promise<CiApi> => {
    const argv = [
      'tea', 'api', '-l', forge.login, '-i',
      ...(opts.method ? ['-X', opts.method] : []),
      ...(opts.body !== undefined ? ['-d', JSON.stringify(opts.body)] : []),
      ...(opts.out ? ['-o', opts.out] : []),
      `${base}${path}`,
    ]
    const ran = await run($, argv, cwd, opts.timeoutMs ?? 30000)
    const status = statusOf(ran)

    if (ran.exitCode !== 0 || status < 200 || status > 299) {
      return { ok: false, status, ran, isNoRoute: status === 404 && /^404 page not found/.test(ran.stdout.trim()) }
    }

    return { ok: true, status, json: parseJson(ran.stdout), text: ran.stdout }
  }
  const fail = (got: Extract<CiApi, { ok: false }>): CiFailed => {
    if (isMissingCommand(got.ran)) {
      return failed(NO_API_CI, 'no-api')
    }
    const cause = causeOf(got.ran, 'tea')

    return failed(cause.error, cause.failure)
  }
  // Forgejo answers the routes it lacks with a bare 404 (1.1): known once per host, kept.
  let isForgejo = FORGEJO_HOSTS.get(forge.host)
  const learn = (is: boolean) => {
    isForgejo = is
    FORGEJO_HOSTS.set(forge.host, is)
  }
  /** Whether the host is a Forgejo, asked once when not known (a run read before any list, after a reload). */
  const known = async (): Promise<boolean> => {
    if (isForgejo === undefined) {
      const got = await call('/runs?limit=1')

      learn(!got.ok && got.isNoRoute)
    }

    return isForgejo === true
  }
  const tasks = async (): Promise<CiGot<Task[]>> => {
    const got = await call('/tasks?limit=50')

    if (!got.ok) {
      return fail(got)
    }
    const told = got.json as { workflow_runs?: Task[] } | undefined

    return Array.isArray(told?.workflow_runs) ? ok(told.workflow_runs) : failed('tea api: resposta inesperada')
  }
  const names = async (): Promise<Record<string, string>> => {
    const got = await call('/workflows')
    const told = got.ok ? (got.json as { workflows?: { id?: string; name?: string; path?: string }[] } | undefined) : undefined

    return Object.fromEntries((told?.workflows ?? []).map(one => [one.id ?? '', one.name ?? '']))
  }
  const onForgejo = <T>(what: string): CiGot<T> => unsupported(ONLY_GITEA(what))
  const wrote = async (path: string, method: string, said: string, runId = '', body?: unknown): Promise<CiDone> => {
    const got = await call(path, { method, body })

    return got.ok ? done(said, runId) : got.isNoRoute ? unsupported(ONLY_GITEA('isso')) : fail(got)
  }
  /** Forgejo's workflows: the files of the first of its folders (.forgejo, .gitea, .github) in the upstream. */
  const forgejoWorkflows = async (): Promise<CiGot<CiWorkflow[]>> => {
    for (const dir of ['.forgejo/workflows', '.gitea/workflows', '.github/workflows']) {
      const ran = await run($, ['git', 'ls-tree', '--name-only', '@{upstream}', `${dir}/`], cwd)
      const files = ran.exitCode === 0 ? ran.stdout.split('\n').filter(one => /\.ya?ml$/.test(one)) : []

      if (files.length > 0) {
        return ok(files.map(path => ({ id: path.split('/').pop() ?? path, name: (path.split('/').pop() ?? path).replace(/\.ya?ml$/, ''), path, isEnabled: true })))
      }
    }

    return ok([])
  }

  return {
    onlyFailedWhy: '',
    missing: async () =>
      (await known())
        ? {
            log: NO_LOG_FORGEJO,
            rerun: ONLY_GITEA('rodar de novo'),
            cancel: ONLY_GITEA('cancelar'),
            artifacts: ONLY_GITEA('os artefatos'),
            workflow: ONLY_GITEA('ligar e desligar workflows'),
            cache: 'o Forgejo não expõe o cache do CI',
          }
        : { cache: 'o Gitea não expõe o cache do CI' },
    async listRuns(sha) {
      const got = isForgejo === true ? undefined : await call(`/runs?head_sha=${sha}&limit=50`)

      if (got !== undefined && !got.ok && !got.isNoRoute) {
        return fail(got)
      }
      if (got === undefined || (!got.ok && got.isNoRoute)) {
        learn(true)
        const listed = await tasks()

        return listed.kind === 'ok' ? ok({ runs: runsOfTasks(listed.value.filter(task => task.head_sha === sha)), hasCi: listed.value.length > 0 }) : listed
      }
      learn(false)
      if (!got.ok) {
        return fail(got)
      }
      const told = got.json as { workflow_runs?: Parameters<typeof runOfApi>[0][] } | undefined

      if (!Array.isArray(told?.workflow_runs)) {
        return failed('tea api: resposta inesperada')
      }
      const named = await names()
      const runs = told.workflow_runs.map(one => runOfApi(one, named))

      return ok({ runs, hasCi: runs.length > 0 || Object.keys(named).length > 0 })
    },
    async viewRun(id) {
      if (await known()) {
        const listed = await tasks()
        const mine = listed.kind === 'ok' ? listed.value.filter(task => String(task.run_number) === id) : []

        return listed.kind !== 'ok' ? listed : mine.length === 0 ? failed(`run ${id} não existe mais`) : ok(runOfTasks(mine))
      }
      const got = await call(`/runs/${id}`)

      return got.ok ? ok(runOfApi(got.json as Parameters<typeof runOfApi>[0], await names())) : fail(got)
    },
    async jobs(run) {
      if (await known()) {
        const listed = await tasks()

        return listed.kind !== 'ok'
          ? listed
          : ok(
              inCiOrder(
                listed.value
                  .filter(task => String(task.run_number) === run.id)
                  .map(task => ({ id: String(task.id ?? ''), name: task.name ?? '?', status: statusOfForgejo(task.status), startedAt: dateOf(task.run_started_at), completedAt: isDone(statusOfForgejo(task.status)) ? dateOf(task.updated_at) : '', url: task.url ?? '' })),
                job => job.name,
              ),
            )
      }
      const got = await call(`/runs/${run.id}/jobs`)
      const told = got.ok ? (got.json as { jobs?: ApiJob[] } | undefined) : undefined

      return !got.ok ? fail(got) : Array.isArray(told?.jobs) ? ok(inCiOrder(told.jobs.map(jobOfApi), job => job.name)) : failed('tea api: resposta inesperada')
    },
    async jobLog(_run, job) {
      if (await known()) {
        return unsupported(NO_LOG_FORGEJO)
      }
      const got = await call(`/jobs/${job.id}/logs`, { timeoutMs: LOG_TIMEOUT_MS })

      return got.ok ? ok(got.text) : isTimedOut(got.ran) ? failed('log não lido em 60 s') : fail(got)
    },
    rerun: async (run, onlyFailed) =>
      (await known())
        ? unsupported(ONLY_GITEA('rodar de novo'))
        : wrote(`/runs/${run.id}/${onlyFailed ? 'rerun-failed-jobs' : 'rerun'}`, 'POST', onlyFailed ? 'os jobs que falharam rodam de novo' : 'o run roda de novo', run.id),
    cancel: async run => ((await known()) ? unsupported(ONLY_GITEA('cancelar')) : wrote(`/runs/${run.id}/cancel`, 'POST', 'cancelamento pedido', run.id)),
    async workflows() {
      if (await known()) {
        return forgejoWorkflows()
      }
      const got = await call('/workflows')

      if (!got.ok) {
        if (got.isNoRoute) {
          learn(true)

          return forgejoWorkflows()
        }

        return fail(got)
      }
      const told = got.json as { workflows?: { id?: string; name?: string; path?: string; state?: string }[] } | undefined

      return ok((told?.workflows ?? []).map(one => ({ id: one.id ?? '', name: one.name ?? '?', path: one.path ?? '', isEnabled: one.state === 'active' })))
    },
    async dispatch(workflow, ref, inputs) {
      // Forgejo gives the run's number back when asked; Gitea answers 204 (1.1).
      const got = await call(`/workflows/${workflow.id}/dispatches`, { method: 'POST', body: { ref, inputs: Object.fromEntries(inputs), ...((await known()) ? { return_run_info: true } : {}) } })
      const runId = got.ok ? String((got.json as { run_number?: number } | undefined)?.run_number ?? '') : ''

      return got.ok ? done(`${workflow.name} disparado em ${ref}`, runId) : fail(got)
    },
    async history(workflow) {
      if (await known()) {
        const listed = await tasks()

        return listed.kind === 'ok' ? ok(runsOfTasks(listed.value.filter(task => task.workflow_id === workflow.id)).slice(0, HISTORY_RUNS)) : listed
      }
      const got = await call(`/workflows/${workflow.id}/runs?limit=${HISTORY_RUNS}`)
      const told = got.ok ? (got.json as { workflow_runs?: Parameters<typeof runOfApi>[0][] } | undefined) : undefined

      return !got.ok ? fail(got) : Array.isArray(told?.workflow_runs) ? ok(told.workflow_runs.map(one => runOfApi(one, { [workflow.id]: workflow.name }))) : failed('tea api: resposta inesperada')
    },
    async artifacts(run) {
      if (await known()) {
        return onForgejo('os artefatos')
      }
      const got = await call(`/runs/${run.id}/artifacts`)
      const told = got.ok ? (got.json as { artifacts?: { id?: number; name?: string; size_in_bytes?: number; expired?: boolean }[] } | undefined) : undefined

      return !got.ok
        ? fail(got)
        : Array.isArray(told?.artifacts)
          ? ok(told.artifacts.map(one => ({ id: String(one.id ?? ''), name: one.name ?? '?', size: one.size_in_bytes ?? 0, isExpired: one.expired === true })))
          : failed('tea api: resposta inesperada')
    },
    async download(_run, artifact, dest) {
      // Gitea gives the zip as it is: it goes into the folder, whole (1.1).
      const made = await run($, ['mkdir', '-p', '--', dest], cwd)

      if (made.exitCode !== 0) {
        return failed(firstLine(made.stderr) || 'não criei a pasta')
      }
      const got = await call(`/artifacts/${artifact.id}/zip`, { out: `${dest}/${folderName(artifact.name) || 'artefato'}.zip`, timeoutMs: 300_000 })

      return got.ok ? done(dest) : fail(got)
    },
    setWorkflow: async (workflow, on) =>
      (await known())
        ? unsupported(ONLY_GITEA('ligar e desligar workflows'))
        : wrote(`/workflows/${workflow.id}/${on ? 'enable' : 'disable'}`, 'PUT', `${workflow.name} ${on ? 'ligado' : 'desligado'}`),
    caches: async () => unsupported('o Gitea não expõe o cache do CI'),
    deleteCache: async () => unsupported('o Gitea não expõe o cache do CI'),
  }
}
