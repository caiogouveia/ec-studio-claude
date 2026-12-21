// forge/gitlab.ts: the issues on GitLab (gitlab.com or the person's own),
// through `glab` and its login (change git-providers, design D1). The project
// goes as `-R <host>/<path>`, which picks the host; the number is the `iid`.
// Every argv and output here was checked in task 1.1 (tests/fixtures/forge).
import type { EngineInterface } from 'claude-code'

import type { CiArtifact, CiJob, CiRun, Forge, Issue, LinkedIssue } from '../../types'
import { run } from '../git.js'
import { MANUAL_LABEL, MANUAL_LABEL_DEF, linksOf } from '../issues/manual-problems.js'
import type { LabelDef } from '../issues/manual-problems.js'
import { MAX_ISSUES, MAX_MANUAL_ISSUES, closeComment, cutList, errorLine, isAmbiguous, issueNumberOf, madeLately, parseJson, sameLabel } from './common.js'
import type { Closed, Created, Listed, ManualLinks, Ran, RepoView } from './common.js'
import { HISTORY_RUNS, LOG_TIMEOUT_MS, causeOf, dateOf, folderName, inCiOrder, isTimedOut, statusOfGitlab } from './ci.js'
import { done, failed, ok, unsupported } from './types.js'
import type { CiDone, CiFailed, CiGot, CiOps } from './types.js'
import { failedCreate, markdownOf } from './github.js'

type Engine = EngineInterface

/** The most a GitLab page holds. */
export const GITLAB_PAGE = 100

const project = (forge: Pick<Forge, 'host' | 'repo'>): string => `${forge.host}/${forge.repo}`
const fail = (ran: Ran): string => errorLine(ran, 'glab')

type Got = { iid?: number; title?: string; description?: string | null; labels?: string[]; updated_at?: string; created_at?: string; web_url?: string; state?: string; author?: { username?: string } }

const issueOf = (one: Got): Issue => ({
  number: one.iid ?? 0,
  title: one.title ?? '',
  labels: (one.labels ?? []).filter(label => typeof label === 'string' && label !== ''),
  updatedAt: one.updated_at ?? '',
  url: one.web_url ?? '',
})

/** What `glab repo view -F json` says, or why it could not say it (D9). */
export const classifyGitlabRepo = (ran: Ran, forge: Pick<Forge, 'host' | 'repo'>): RepoView => {
  const none = { repo: '', repoUrl: '' }

  if (ran.exitCode === 0) {
    const told = parseJson(ran.stdout) as { path_with_namespace?: string; web_url?: string; issues_enabled?: boolean } | undefined
    const repo = told?.path_with_namespace ?? ''

    if (repo === '') {
      return { failure: 'failed', error: 'glab repo view: resposta inesperada', ...none }
    }

    return { failure: told?.issues_enabled === false ? 'disabled' : '', error: '', repo, repoUrl: told?.web_url ?? `https://${project(forge)}` }
  }
  const said = `${ran.stderr}\n${ran.stdout}`

  if (/\b401\b|unauthorized|glab auth login|not authenticated|no token/i.test(said)) {
    return { failure: 'no-login', error: '', ...none }
  }

  return { failure: 'failed', error: fail(ran), ...none }
}

export async function viewRepo($: Engine, cwd: string, forge: Forge): Promise<RepoView> {
  return classifyGitlabRepo(await run($, ['glab', 'repo', 'view', '-R', project(forge), '-F', 'json'], cwd, 20000), forge)
}

/** Pages of 100 until `max` issues or a page that is not full (D10). */
async function pages($: Engine, cwd: string, args: readonly string[], max: number): Promise<Got[] | string> {
  const all: Got[] = []

  for (let page = 1; all.length < max; page++) {
    const ran = await run($, ['glab', 'issue', 'list', ...args, '-O', 'json', '--per-page', String(GITLAB_PAGE), '--page', String(page)], cwd, 30000)
    const listed = ran.exitCode === 0 ? parseJson(ran.stdout) : undefined

    if (!Array.isArray(listed)) {
      return ran.exitCode === 0 ? 'glab issue list: resposta inesperada' : fail(ran)
    }
    all.push(...(listed as Got[]))

    if (listed.length < GITLAB_PAGE) {
      break
    }
  }

  return all.slice(0, max)
}

/** The open issues, the newest made first, MAX_ISSUES + 1 at most (D10). */
export async function listIssues($: Engine, cwd: string, forge: Forge): Promise<Listed | string> {
  const got = await pages($, cwd, ['-R', project(forge), '--order', 'created_at', '--sort', 'desc'], MAX_ISSUES + 1)

  return typeof got === 'string' ? got : cutList(got.map(issueOf))
}

async function viewOf($: Engine, cwd: string, forge: Forge, number: number, withComments = false): Promise<(Got & { Notes?: { body?: string; system?: boolean; created_at?: string; author?: { username?: string } }[] }) | string> {
  const ran = await run($, ['glab', 'issue', 'view', String(number), '-R', project(forge), '-F', 'json', ...(withComments ? ['--comments'] : [])], cwd, 30000)
  const told = ran.exitCode === 0 ? (parseJson(ran.stdout) as Got | undefined) : undefined

  return told === undefined || told === null || typeof told !== 'object' || told.iid === undefined ? fail(ran) : told
}

export async function viewIssue($: Engine, cwd: string, forge: Forge, number: number): Promise<LinkedIssue> {
  const told = await viewOf($, cwd, forge, number)

  return typeof told === 'string'
    ? { number, title: '', state: 'missing', url: '' }
    : { number, title: told.title ?? '', state: told.state === 'opened' ? 'open' : 'closed', url: told.web_url ?? '' }
}

export async function issueBody($: Engine, cwd: string, forge: Forge, number: number): Promise<string> {
  const told = await viewOf($, cwd, forge, number)

  return typeof told === 'string' ? '' : (told.description ?? '')
}

export async function readIssue($: Engine, cwd: string, forge: Forge, number: number): Promise<{ text: string } | { error: string }> {
  const told = await viewOf($, cwd, forge, number, true)

  if (typeof told === 'string') {
    return { error: told }
  }

  return {
    text: markdownOf(number, {
      title: told.title ?? '',
      body: told.description ?? '',
      url: told.web_url ?? '',
      author: told.author?.username ?? '',
      createdAt: told.created_at ?? '',
      labels: told.labels ?? [],
      // The notes GitLab writes itself (label added, closed) are not comments.
      comments: (told.Notes ?? [])
        .filter(note => note.system !== true)
        .map(note => ({ author: note.author?.username ?? '', createdAt: note.created_at ?? '', body: note.body ?? '' }))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    }),
  }
}

/** `o`: the issue in the browser, or the project with none (glab opens no list of issues). */
export function openInBrowser($: Engine, cwd: string, forge: Forge, number?: number): Promise<Ran> {
  return run($, number === undefined ? ['glab', 'repo', 'view', '-R', project(forge), '--web'] : ['glab', 'issue', 'view', String(number), '-R', project(forge), '--web'], cwd, 20000)
}

export async function commentIssue($: Engine, cwd: string, forge: Forge, number: number, body: string): Promise<Ran> {
  const ran = await run($, ['glab', 'issue', 'note', String(number), '-R', project(forge), `--message=${body}`], cwd, 30000)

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
  const ran = await run($, ['glab', 'issue', 'close', String(number), '-R', project(forge)], cwd, 30000)

  return ran.exitCode === 0 ? { kind: 'closed' } : { kind: 'failed', error: fail(ran) }
}

/**
 * `glab issue create` with every text as `--opção=valor` and `--yes`, so
 * nothing is asked. An answer that does not say whether the issue was made is
 * checked against the person's issues of the last 10 minutes.
 */
export async function createIssue($: Engine, cwd: string, forge: Forge, title: string, body: string, labels: readonly string[] = []): Promise<Created> {
  const ran = await run(
    $,
    ['glab', 'issue', 'create', '-R', project(forge), `--title=${title}`, `--description=${body}`, ...labels.map(label => `--label=${label}`), '--yes'],
    cwd,
    60000,
  )

  if (ran.exitCode === 0) {
    return { kind: 'created', number: issueNumberOf(ran.stdout) }
  }
  if (isAmbiguous(ran)) {
    const me = await run($, ['glab', 'api', '--hostname', forge.host, 'user'], cwd, 20000)
    const user = (parseJson(me.stdout) as { username?: string } | undefined)?.username ?? ''
    const found = user === '' ? [] : await pages($, cwd, ['-R', project(forge), '--author', user, '--created-after', '-10m'], 50)
    const number =
      typeof found === 'string' ? 0 : madeLately(found.map(one => ({ number: one.iid ?? 0, title: one.title ?? '', createdAt: one.created_at ?? '' })), title, await $.clock.now())

    if (number > 0) {
      return { kind: 'created', number }
    }
  }

  return failedCreate(ran, fail(ran))
}

export async function listManualIssues($: Engine, cwd: string, forge: Forge): Promise<ManualLinks> {
  const got = await pages($, cwd, ['-R', project(forge), '--label', MANUAL_LABEL, '--all'], MAX_MANUAL_ISSUES + 1)

  if (typeof got === 'string') {
    return { error: got }
  }
  const issues = got
    .map(one => ({ number: one.iid ?? 0, state: one.state === 'opened' ? 'OPEN' : 'CLOSED', body: one.description ?? '' }))
    .filter(one => one.number > 0)

  return { byId: linksOf(issues), isPartial: issues.length > MAX_MANUAL_ISSUES }
}

/** Whether the project has the label, whatever its case; undefined when glab could not say. */
async function hasLabel($: Engine, cwd: string, forge: Forge, name: string): Promise<boolean | undefined> {
  for (let page = 1; page <= 10; page++) {
    const ran = await run($, ['glab', 'label', 'list', '-R', project(forge), '-F', 'json', '--per-page', String(GITLAB_PAGE), '--page', String(page)], cwd, 30000)
    const listed = ran.exitCode === 0 ? parseJson(ran.stdout) : undefined

    if (!Array.isArray(listed)) {
      return undefined
    }
    if ((listed as { name?: string }[]).some(one => sameLabel(one.name ?? '', name))) {
      return true
    }
    if (listed.length < GITLAB_PAGE) {
      return false
    }
  }

  return undefined
}

/** The label is there, made if missing and never changed if it exists: '' when it is, else what failed. */
export async function ensureLabel($: Engine, cwd: string, forge: Forge, label: LabelDef = MANUAL_LABEL_DEF): Promise<string> {
  if ((await hasLabel($, cwd, forge, label.name)) === true) {
    return ''
  }
  const made = await run(
    $,
    ['glab', 'label', 'create', '-R', project(forge), `--name=${label.name}`, `--color=#${label.color}`, `--description=${label.description}`],
    cwd,
    30000,
  )

  // 409 `Label already exists`: made meanwhile by someone else (1.1).
  if (made.exitCode === 0 || /\b409\b|already exists/i.test(`${made.stderr}\n${made.stdout}`) || (await hasLabel($, cwd, forge, label.name)) === true) {
    return ''
  }

  return fail(made)
}

// ── CI (change provider-ci, design D1) ───────────────────────────────────────

type Pipeline = {
  id?: number
  name?: string | null
  status?: string
  source?: string
  ref?: string
  sha?: string
  user?: { username?: string } | null
  created_at?: string
  started_at?: string | null
  updated_at?: string
  finished_at?: string | null
  web_url?: string
  jobs?: PipelineJob[]
}
type PipelineJob = {
  id?: number
  name?: string
  status?: string
  started_at?: string | null
  finished_at?: string | null
  web_url?: string
  artifacts_file?: { filename?: string; size?: number } | null
  artifacts?: { file_type?: string; size?: number }[]
}

/** A pipeline as a run: on GitLab the run is the pipeline, named by its `name` or `pipeline` (D1). */
export const runOfPipeline = (one: Pipeline): CiRun => ({
  id: String(one.id ?? ''),
  workflow: one.name || 'pipeline',
  path: '',
  status: statusOfGitlab(one.status),
  event: one.source ?? '',
  branch: one.ref ?? '',
  sha: one.sha ?? '',
  actor: one.user?.username ?? '',
  createdAt: dateOf(one.created_at),
  startedAt: dateOf(one.started_at),
  updatedAt: dateOf(one.finished_at) || dateOf(one.updated_at),
  url: one.web_url ?? '',
  attempt: 1,
  earlier: 0,
})

export const jobsOfPipeline = (one: Pipeline): CiJob[] =>
  inCiOrder(
    (one.jobs ?? []).map(job => ({
      id: String(job.id ?? ''),
      name: job.name ?? '?',
      status: statusOfGitlab(job.status),
      startedAt: dateOf(job.started_at),
      completedAt: dateOf(job.finished_at),
      url: job.web_url ?? '',
    })),
    job => job.name,
  )

/** The jobs that kept an archive, each one artifact (its id is the job's). */
export const artifactsOfPipeline = (one: Pipeline): CiArtifact[] =>
  (one.jobs ?? [])
    .filter(job => (job.artifacts_file?.filename ?? '') !== '')
    .map(job => ({ id: String(job.id ?? ''), name: job.name ?? '?', size: job.artifacts_file?.size ?? 0, isExpired: false }))

/** The id `glab ci run` prints: `Created pipeline (id: 813), …`. */
export const createdIdOf = (stdout: string): string => /\bid:\s*(\d+)/.exec(stdout)?.[1] ?? ''

/** A variable's name as GitLab takes it. */
const VARIABLE = /^[A-Za-z_][A-Za-z0-9_]*$/

const NO_TOGGLE = 'o GitLab não liga nem desliga workflows'
const ONLY_ALL = 'o GitLab só limpa todo o cache de runners do projeto'

/** The CI of a GitLab project through `glab` and its `api` (D1). */
export function gitlabCi($: Engine, cwd: string, forge: Forge): CiOps {
  const repo = project(forge)
  const api = `projects/${encodeURIComponent(forge.repo)}`
  const glab = (args: readonly string[], timeoutMs = 30000) => run($, ['glab', ...args], cwd, timeoutMs)
  const glabApi = (args: readonly string[], timeoutMs = 30000) => glab(['api', '--hostname', forge.host, ...args], timeoutMs)
  const fail = (ran: Ran): CiFailed => {
    const cause = causeOf(ran, 'glab')

    return failed(cause.error, cause.failure)
  }
  const view = async (id: string): Promise<CiGot<Pipeline>> => {
    const ran = await glab(['ci', 'get', '-R', repo, '-p', id, '-F', 'json'])
    const told = ran.exitCode === 0 ? (parseJson(ran.stdout) as Pipeline | undefined) : undefined

    return ran.exitCode !== 0 ? fail(ran) : told === undefined || told.id === undefined ? failed('glab ci get: resposta inesperada') : ok(told)
  }
  const list = async (args: readonly string[]): Promise<CiGot<CiRun[]>> => {
    const ran = await glab(['ci', 'list', '-R', repo, ...args, '-F', 'json'])
    const told = ran.exitCode === 0 ? parseJson(ran.stdout) : undefined

    return ran.exitCode !== 0 ? fail(ran) : Array.isArray(told) ? ok((told as Pipeline[]).map(runOfPipeline)) : failed('glab ci list: resposta inesperada')
  }
  /** Whether the project has a CI file: its config path (or .gitlab-ci.yml) on the default branch. */
  const hasCiFile = async (): Promise<CiGot<boolean>> => {
    const ran = await glabApi([api])
    const told = ran.exitCode === 0 ? (parseJson(ran.stdout) as { ci_config_path?: string | null; default_branch?: string } | undefined) : undefined

    if (told === undefined) {
      return ran.exitCode !== 0 ? fail(ran) : failed('glab api: resposta inesperada')
    }
    const path = told.ci_config_path || '.gitlab-ci.yml'

    // A config in another project (`file@group/project`) or at a URL is not read here: taken as there.
    if (path.includes('@') || /^https?:/.test(path)) {
      return ok(true)
    }
    const file = await glabApi([`${api}/repository/files/${encodeURIComponent(path)}?ref=${encodeURIComponent(told.default_branch ?? 'main')}`])

    return file.exitCode === 0 ? ok(true) : /404/.test(`${file.stderr}\n${file.stdout}`) ? ok(false) : fail(file)
  }
  const created = (ran: Ran, said: string): CiDone => {
    const id = createdIdOf(ran.stdout)

    return ran.exitCode === 0 ? done(said, id) : fail(ran)
  }

  return {
    onlyFailedWhy: '',
    missing: async () => ({ workflow: NO_TOGGLE }),
    async listRuns(sha) {
      const listed = await list(['--sha', sha, '-P', '100'])

      if (listed.kind !== 'ok') {
        return listed
      }
      if (listed.value.length === 0) {
        const has = await hasCiFile()

        return has.kind === 'ok' ? ok({ runs: [], hasCi: has.value }) : has
      }
      // The list has no author nor start: the newest pipeline, read whole, has them.
      const newest = [...listed.value].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || Number(b.id) - Number(a.id))[0] as CiRun
      const whole = await view(newest.id)
      const runs = listed.value.map(one => (one.id === newest.id && whole.kind === 'ok' ? runOfPipeline(whole.value) : one))

      return ok({ runs, hasCi: true })
    },
    async viewRun(id) {
      const got = await view(id)

      return got.kind === 'ok' ? ok(runOfPipeline(got.value)) : got
    },
    async jobs(run) {
      const got = await view(run.id)

      return got.kind === 'ok' ? ok(jobsOfPipeline(got.value)) : got
    },
    async jobLog(_run, job) {
      const ran = await glabApi([`${api}/jobs/${job.id}/trace`], LOG_TIMEOUT_MS)

      return ran.exitCode === 0 ? ok(ran.stdout) : isTimedOut(ran) ? failed('log não lido em 60 s') : fail(ran)
    },
    async rerun(run, onlyFailed) {
      if (onlyFailed) {
        const ran = await glabApi(['-X', 'POST', `${api}/pipelines/${run.id}/retry`])

        return ran.exitCode === 0 ? done('os jobs que falharam rodam de novo', run.id) : fail(ran)
      }
      // a: a new pipeline on the same commit, which GitLab makes from a ref: only while the branch is still there.
      const head = await glabApi([`${api}/repository/branches/${encodeURIComponent(run.branch)}`])
      const at = head.exitCode === 0 ? (parseJson(head.stdout) as { commit?: { id?: string } } | undefined)?.commit?.id ?? '' : ''

      if (head.exitCode !== 0) {
        return fail(head)
      }
      if (at !== run.sha) {
        return failed(`${run.branch} já está em ${at.slice(0, 7)}: a pipeline nova não seria do commit ${run.sha.slice(0, 7)}`)
      }

      return created(await glab(['ci', 'run', '-R', repo, '-b', run.branch]), 'pipeline nova')
    },
    async cancel(run) {
      const ran = await glab(['ci', 'cancel', 'pipeline', run.id, '-R', repo])

      return ran.exitCode === 0 ? done('cancelamento pedido', run.id) : fail(ran)
    },
    workflows: async () => ok([{ id: 'pipeline', name: 'pipeline', path: '.gitlab-ci.yml', isEnabled: true }]),
    async dispatch(_workflow, ref, inputs) {
      const wrong = inputs.find(([name]) => !VARIABLE.test(name))

      if (wrong !== undefined) {
        return failed(`nome de variável inválido: ${wrong[0]} (letras, números e _, sem começar por número)`)
      }

      // `glab ci run --variables` cuts a value at its commas: the API takes them as JSON, one argument (1.1).
      const variables = inputs.map(([key, value]) => ({ key, value }))
      const ran = await glabApi(['-X', 'POST', `${api}/pipeline`, '-f', `ref=${ref}`, ...(variables.length > 0 ? ['-F', `variables=${JSON.stringify(variables)}`] : [])])
      const id = ran.exitCode === 0 ? String((parseJson(ran.stdout) as { id?: number } | undefined)?.id ?? '') : ''

      return ran.exitCode === 0 ? done(`pipeline disparada em ${ref}`, id) : fail(ran)
    },
    history: async () => list(['-P', String(HISTORY_RUNS)]),
    async artifacts(run) {
      const got = await view(run.id)

      return got.kind === 'ok' ? ok(artifactsOfPipeline(got.value)) : got
    },
    async download(_run, artifact, dest) {
      // glab api writes the archive to its output: into the folder, as `<job>.zip`, never through a shell's words.
      const ran = await run(
        $,
        ['sh', '-c', 'mkdir -p -- "$3" && exec glab api --hostname "$2" "$1" > "$3/$4"', 'sh', `${api}/jobs/${artifact.id}/artifacts`, forge.host, dest, `${folderName(artifact.name) || 'artefato'}.zip`],
        cwd,
        LOG_TIMEOUT_MS * 10,
      )

      return ran.exitCode === 0 ? done(dest) : fail(ran)
    },
    setWorkflow: async () => unsupported(NO_TOGGLE),
    caches: async () => ok(null),
    async deleteCache(id) {
      if (id !== 'all') {
        return unsupported(ONLY_ALL)
      }
      const about = await glabApi([api])
      const projectId = about.exitCode === 0 ? (parseJson(about.stdout) as { id?: number } | undefined)?.id : undefined

      if (projectId === undefined) {
        return about.exitCode !== 0 ? fail(about) : failed('glab api: resposta inesperada')
      }
      const ran = await glabApi(['graphql', '-f', `query=mutation { runnerCacheClear(input: {projectId: "gid://gitlab/Project/${projectId}"}) { errors } }`])
      const errors = ran.exitCode === 0 ? (parseJson(ran.stdout) as { data?: { runnerCacheClear?: { errors?: string[] } } } | undefined)?.data?.runnerCacheClear?.errors : undefined

      return ran.exitCode !== 0 ? fail(ran) : errors === undefined ? failed('glab api graphql: resposta inesperada') : errors.length > 0 ? failed(errors[0] ?? '') : done('cache de runners do projeto limpo')
    },
  }
}
