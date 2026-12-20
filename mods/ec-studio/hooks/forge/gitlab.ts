// forge/gitlab.ts: the issues on GitLab (gitlab.com or the person's own),
// through `glab` and its login (change git-providers, design D1). The project
// goes as `-R <host>/<path>`, which picks the host; the number is the `iid`.
// Every argv and output here was checked in task 1.1 (tests/fixtures/forge).
import type { EngineInterface } from 'claude-code'

import type { Forge, Issue, LinkedIssue } from '../../types'
import { run } from '../git.js'
import { MANUAL_LABEL, MANUAL_LABEL_DEF, linksOf } from '../issues/manual-problems.js'
import type { LabelDef } from '../issues/manual-problems.js'
import { MAX_ISSUES, MAX_MANUAL_ISSUES, closeComment, cutList, errorLine, isAmbiguous, issueNumberOf, madeLately, parseJson, sameLabel } from './common.js'
import type { Closed, Created, Listed, ManualLinks, Ran, RepoView } from './common.js'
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
