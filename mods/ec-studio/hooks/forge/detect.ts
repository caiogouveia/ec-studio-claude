// forge/detect.ts: which provider the issues come from (change git-providers,
// design D2 and D3): the remote of the issues, its host, and the rule that
// turns a host into GitHub, GitLab or Gitea. The person's answers live in
// `$.store` (`forge-choices`), by project; the CLIs' logins are read once a
// session, off the drawing path.
import type { EngineInterface } from 'claude-code'

import type { Forge, ForgeKind } from '../../types'
import { run } from '../git.js'
import { parseJson } from './common.js'

type Engine = EngineInterface

/** A remote's URL, cut into the host (normalized, D2) and the repository's path. */
/** `scheme` is the web's: `http` only for an `http://` remote, `https` for the rest (SSH included). */
export type Where = { host: string; path: string; isSsh: boolean; scheme: 'http' | 'https' }

const DEFAULT_PORT: Record<string, string> = { https: '443', http: '80' }

/**
 * The host and path of a remote's URL: HTTPS (with its port when it is not
 * the scheme's), `ssh://` (no port) and `git@host:path`; lower case, no user,
 * no `.git` at the end. Undefined for a local path or anything else.
 */
export const whereOf = (url: string): Where | undefined => {
  const text = url.trim()
  const web = /^(https?|ssh|git):\/\/(?:[^@/]*@)?([^/:]+)(?::(\d+))?\/(.+)$/i.exec(text)
  const scp = /^(?:[^@/]+@)?([^/:]+):(?!\/)(.+)$/.exec(text)
  const clean = (path: string) => path.replace(/\/+$/, '').replace(/\.git$/i, '').replace(/^\/+/, '')

  if (web !== null) {
    const scheme = (web[1] ?? '').toLowerCase()
    const port = web[3] ?? ''
    const keepsPort = (scheme === 'https' || scheme === 'http') && port !== '' && port !== DEFAULT_PORT[scheme]
    const host = `${(web[2] ?? '').toLowerCase()}${keepsPort ? `:${port}` : ''}`

    return { host, path: clean(web[4] ?? ''), isSsh: scheme === 'ssh' || scheme === 'git', scheme: scheme === 'http' ? 'http' : 'https' }
  }
  if (scp !== null && !/^[a-z]:$/i.test(`${scp[1]}:`)) {
    return { host: (scp[1] ?? '').toLowerCase(), path: clean(scp[2] ?? ''), isSsh: true, scheme: 'https' }
  }

  return undefined
}

/** The hosts `glab auth status` says it is logged in to (`Logged in to <host> as <user>`). */
export const glabHostsOf = (said: string): string[] => [...said.matchAll(/Logged in to (\S+) as /g)].map(hit => (hit[1] ?? '').toLowerCase())

export type TeaLogin = { name: string; host: string; path: string }

/** The logins `tea login list -o json` gives: name, host (normalized) and the path the server lives under. */
export const teaLoginsOf = (stdout: string): TeaLogin[] => {
  const listed = parseJson(stdout)

  return Array.isArray(listed)
    ? (listed as { name?: string; url?: string }[]).flatMap(one => {
        const where = whereOf(`${(one.url ?? '').replace(/\/+$/, '')}/x`)

        return one.name && where !== undefined ? [{ name: one.name, host: where.host, path: where.path.replace(/\/?x$/, '') }] : []
      })
    : []
}

/** Whether a login's host is the remote's: the same host; over SSH (no web port), the same name. */
const sameHost = (login: string, where: Where): boolean => login === where.host || (where.isSsh && login.split(':')[0] === where.host)

export type Logins = { glab: string[]; tea: TeaLogin[] }

/**
 * The kind of a host (D2): github.com and gitlab.com by name; then the
 * person's answer for the host; then a login in only one of the CLIs.
 * Undefined when nothing says (no login, or in both): the sub-tab asks.
 */
export const kindOf = (where: Where, answer: ForgeKind | undefined, logins: Logins): ForgeKind | undefined => {
  if (where.host === 'github.com') {
    return 'github'
  }
  if (where.host === 'gitlab.com') {
    return 'gitlab'
  }
  if (answer !== undefined) {
    return answer
  }
  const inGlab = logins.glab.some(host => sameHost(host, where))
  const inTea = logins.tea.some(login => sameHost(login.host, where))

  return inGlab === inTea ? undefined : inGlab ? 'gitlab' : 'gitea'
}

/** The tea login for the remote (the first one tea lists on that host), and the repository under its path. */
export const teaLoginFor = (where: Where, logins: Logins): { login: string; repo: string } => {
  const login = logins.tea.find(one => sameHost(one.host, where))
  const prefix = login?.path ?? ''
  const repo = prefix !== '' && where.path.startsWith(`${prefix}/`) ? where.path.slice(prefix.length + 1) : where.path

  return { login: login?.name ?? '', repo }
}

// ── The person's answers (D3) ───────────────────────────────────────────────

export const CHOICES_KEY = 'forge-choices'

export type Choice = { remote?: string; hosts?: Record<string, 'gitlab' | 'gitea'> }
type Choices = Record<string, Choice>

async function choicesOf($: Engine): Promise<Choices> {
  const stored = (await $.store.get(CHOICES_KEY).catch(() => undefined)) as unknown

  return typeof stored === 'object' && stored !== null && !Array.isArray(stored) ? (stored as Choices) : {}
}

/** The project's answers: its remote and the kinds of its hosts. */
export async function choiceOf($: Engine, project: string): Promise<Choice> {
  return (await choicesOf($))[project] ?? {}
}

/** Keeps a change to the project's answers, across sessions. */
export async function setChoice($: Engine, project: string, change: (now: Choice) => Choice): Promise<void> {
  const all = await choicesOf($)

  await $.store.set(CHOICES_KEY, { ...all, [project]: change(all[project] ?? {}) })
}

/** The project of a folder: the main repository's (the worktrees share it), or the folder itself. */
export async function projectOf($: Engine, cwd: string): Promise<string> {
  const ran = await run($, ['git', 'rev-parse', '--path-format=absolute', '--git-common-dir'], cwd, 10000)
  const dir = ran.exitCode === 0 ? ran.stdout.trim() : ''

  return dir === '' ? cwd : dir.replace(/\/\.git\/?$/, '') || cwd
}

// ── The CLIs' logins, once a session ────────────────────────────────────────

let logins: Promise<Logins> | undefined

/** Forgets the logins read: `r` reads them again. */
export function forgetLogins(): void {
  logins = undefined
}

export function loginsOf($: Engine, cwd: string): Promise<Logins> {
  logins ??= (async () => {
    const [glab, tea] = await Promise.all([run($, ['glab', 'auth', 'status'], cwd, 20000), run($, ['tea', 'login', 'list', '-o', 'json'], cwd, 10000)])

    return { glab: glabHostsOf(`${glab.stderr}\n${glab.stdout}`), tea: tea.exitCode === 0 ? teaLoginsOf(tea.stdout) : [] }
  })()

  return logins
}

// ── The remote of the issues, and its provider ──────────────────────────────

export type Found =
  | { kind: 'forge'; forge: Forge; remotes: string[]; goneRemote: string }
  | { kind: 'no-repo'; error: string; remotes: string[]; goneRemote: string }
  | { kind: 'unknown-host'; host: string; remote: string; remotes: string[]; goneRemote: string }

/**
 * The remote of the issues (the person's, else `origin`, else the only one)
 * and its provider. A remote whose URL cannot be read, or none at all, is
 * left to `gh`, as before this change: it says what is missing.
 */
export async function findForge($: Engine, cwd: string): Promise<Found> {
  const project = await projectOf($, cwd)
  const [choice, listed] = await Promise.all([choiceOf($, project), run($, ['git', 'remote'], cwd, 10000)])
  const remotes = listed.exitCode === 0 ? listed.stdout.split('\n').map(line => line.trim()).filter(Boolean) : []
  const chosen = choice.remote ?? ''
  const isChosenThere = chosen !== '' && (remotes.length === 0 || remotes.includes(chosen))
  const goneRemote = chosen !== '' && !isChosenThere ? chosen : ''
  const remote = isChosenThere ? chosen : remotes.length === 0 || remotes.includes('origin') ? 'origin' : remotes.length === 1 ? (remotes[0] ?? '') : ''

  if (remote === '') {
    return { kind: 'no-repo', error: `${remotes.length} remotos e nenhum origin: tecle t para escolher`, remotes, goneRemote }
  }
  const url = await run($, ['git', 'remote', 'get-url', remote], cwd, 10000)
  const where = url.exitCode === 0 ? whereOf(url.stdout) : undefined

  if (where === undefined) {
    return { kind: 'forge', forge: { kind: 'github', host: 'github.com', remote, repo: '', login: '' }, remotes, goneRemote }
  }
  const all = where.host === 'github.com' || where.host === 'gitlab.com' || choice.hosts?.[where.host] !== undefined ? undefined : await loginsOf($, cwd)
  const kind = kindOf(where, choice.hosts?.[where.host], all ?? { glab: [], tea: [] })

  if (kind === undefined) {
    return { kind: 'unknown-host', host: where.host, remote, remotes, goneRemote }
  }
  if (kind === 'gitea') {
    const tea = teaLoginFor(where, await loginsOf($, cwd))

    return { kind: 'forge', forge: { kind, host: where.host, remote, repo: tea.repo, login: tea.login, scheme: where.scheme }, remotes, goneRemote }
  }

  return { kind: 'forge', forge: { kind, host: where.host, remote, repo: kind === 'github' ? '' : where.path, login: '', scheme: where.scheme }, remotes, goneRemote }
}
