// project/manual.ts: what the Manual sub-tab shows of the project's Manual
// Técnico (the `manual` atom) and the calls to the skill's script that read
// it and rebuild its index (design D5). One call to the script at a time: a
// read asked during one runs once after it. Nothing here runs while drawing.
// The atom is read and written only here.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { ManualPanel, ManualRead, ManualState } from '../../types'
import { git } from '../git.js'
import { ICON } from '../icons.js'
import { PANE, WB_PANE } from '../mode.js'
import { firstLine } from '../paths.js'
import { readView } from '../repo.js'

type Engine = EngineInterface
type Ran = { exitCode: number; stdout: string; stderr: string }

/** How long one read of the manual (`painel --json`) may take. */
export const MANUAL_MS = 30_000
/** How long a rebuild of the index (`indice`) may take. */
export const INDEX_MS = 120_000
/** The detail under the cursor's row in the dock, at most (the Workbench has no limit). */
export const DETAIL_LINES = 10
/** The criticals listed, at most; `+N` says how many more. */
export const MAX_CRITICALS = 5
/** What a module costs the agent to analyze, roughly. */
export const MODULE_MINUTES = 15
export const MODULE_KTOKENS = 250
/** The text of the n and b fields, at most. */
export const MAX_FIELD_CHARS = 80

export const EMPTY_MANUAL: ManualState = { isRead: false, isLoading: false, result: null, at: 0, isStale: false }

const manual = atom({ plugin: 'ec-studio', key: 'manual' } as const, EMPTY_MANUAL, { shape: 'manual-1' })

export function readManual($: Engine): Promise<ManualState> {
  return read($, manual)
}

/** `~250 mil tokens`, and from a thousand thousand on `~1,5 milhão` or `~2 milhões`. */
export const tokensOf = (modules: number): string => {
  const thousands = MODULE_KTOKENS * modules

  if (thousands < 1000) {
    return `~${thousands} mil tokens`
  }
  const millions = thousands / 1000

  return `~${String(millions).replace('.', ',')} ${millions < 2 ? 'milhão' : 'milhões'} de tokens`
}

/** `(~15 min, ~250 mil tokens)` for one module, and so on for `n`. */
export const costOf = (modules: number): string => `(~${MODULE_MINUTES * modules} min, ${tokensOf(modules)})`

/** The text of a field, made safe for the prompt: one line, no leading `/`, 80 characters at most. */
export const cleanField = (typed: string): string =>
  typed
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .replace(/^\/+/, '')
    .trim()
    .slice(0, MAX_FIELD_CHARS)
    .trim()

/** A page the pane may open: a plain `.html` name, no folder, no leading `-` or `.`. */
export const isPlainHtml = (name: string): boolean => /^[A-Za-z0-9_][A-Za-z0-9_.-]*\.html$/.test(name)

/** A change's name as OpenSpec makes it: no folder, no leading `-` or `.`. */
export const isChangeName = (name: string): boolean => /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(name)

/** The skill's script, shipped with the plugin. */
function scriptOf($: Engine): string {
  return `${$.plugin.root}/skills/manual-tecnico/scripts/manual.py`
}

/** The git root of the session's folder, or the folder outside a repository. */
export async function projectRoot($: Engine): Promise<string> {
  const cwd = await $.session.cwd()
  const top = await git($, cwd, ['rev-parse', '--show-toplevel'], 10_000)
  const root = top.exitCode === 0 ? firstLine(top.stdout) : ''

  return root === '' ? cwd : root
}

/** The argv of one call to the script, always with `--raiz`. */
export const scriptArgv = (script: string, root: string, ...args: string[]): string[] => ['python3', script, ...args, '--raiz', root]

/** How a call that did not give an exit code failed: out of time, or not started. */
export const isTimeout = (error: unknown): boolean => /timed? ?out|timeout|tempo esgotado/i.test(String(error))

/** What one exit of `painel --json` says: the panel, no manual (2), or the first line of what failed. */
export const classifyRead = (ran: Ran): ManualRead => {
  if (ran.exitCode === 2) {
    return { kind: 'none' }
  }
  if (ran.exitCode !== 0) {
    return { kind: 'failed', error: firstLine(ran.stderr || ran.stdout) || `manual.py saiu com ${ran.exitCode}` }
  }
  try {
    const data = JSON.parse(ran.stdout) as ManualPanel

    if (typeof data !== 'object' || data === null || !Array.isArray(data.modulos)) {
      return { kind: 'failed', error: 'manual.py painel: resposta inesperada' }
    }

    return { kind: 'ok', data }
  } catch {
    return { kind: 'failed', error: 'manual.py painel: resposta inesperada' }
  }
}

export type Called = { kind: 'ran'; ran: Ran } | { kind: 'timeout' } | { kind: 'no-python' } | { kind: 'error'; error: string }

// Whether `python3 --version` answered once this session: asked again only after a failure.
let hasPython = false

/** One call to the script, told apart: it ran, it ran out of time, python3 is missing, or it could not start. */
async function callScript($: Engine, root: string, args: string[], timeoutMs: number): Promise<Called> {
  return callPython($, scriptOf($), root, args, timeoutMs)
}

/** One call to a Python script of the plugin's skills (`python3 <script> ... --raiz <root>`), told apart as callScript does. */
export async function callPython($: Engine, script: string, root: string, args: string[], timeoutMs: number): Promise<Called> {
  if (!hasPython) {
    try {
      const version = await $.process.run(['python3', '--version'], { cwd: root, timeoutMs: 10_000 })

      if (version.exitCode !== 0) {
        return { kind: 'no-python' }
      }
      hasPython = true
    } catch {
      return { kind: 'no-python' }
    }
  }
  try {
    const { exitCode, stdout, stderr } = await $.process.run(scriptArgv(script, root, ...args), { cwd: root, timeoutMs })

    return { kind: 'ran', ran: { exitCode, stdout, stderr } }
  } catch (error) {
    return isTimeout(error) ? { kind: 'timeout' } : { kind: 'error', error: firstLine(String(error)) }
  }
}

async function readNow($: Engine): Promise<void> {
  await update($, manual, (now): ManualState => ({ ...now, isLoading: true }))
  try {
    const root = await projectRoot($)
    const called = await callScript($, root, ['painel', '--json'], MANUAL_MS)
    const at = await $.clock.now()

    if (called.kind === 'timeout') {
      // The last result stays, marked; with none, only the notice shows.
      await update($, manual, (now): ManualState => ({ ...now, isRead: true, isLoading: false, isStale: true }))

      return
    }
    const result: ManualRead =
      called.kind === 'ran'
        ? classifyRead(called.ran)
        : called.kind === 'no-python'
          ? { kind: 'no-python' }
          : { kind: 'failed', error: called.error }

    await update($, manual, (): ManualState => ({ isRead: true, isLoading: false, result, at, isStale: false }))
  } catch (error) {
    await update($, manual, (now): ManualState => ({
      ...now,
      isRead: true,
      isLoading: false,
      result: { kind: 'failed', error: firstLine(String(error)) },
      isStale: false,
    }))
  }
}

// The calls to the script, one after another.
let tail: Promise<void> = Promise.resolve()
// A read waiting its turn: another ask joins it.
let queuedRead: Promise<void> | undefined

const enqueue = (job: () => Promise<void>): Promise<void> => {
  const next = tail.then(job).catch(() => undefined)
  tail = next

  return next
}

/** Reads the manual again: after the call under way, if any; asks meanwhile join this one. */
export function refreshManual($: Engine): Promise<void> {
  if (queuedRead !== undefined) {
    return queuedRead
  }
  const queued = enqueue(async () => {
    queuedRead = undefined
    await readNow($)
  })
  queuedRead = queued

  return queued
}

/** The first look at the sub-tab in the session reads; later ones show what was read. */
export async function ensureManual($: Engine): Promise<void> {
  const now = await read($, manual)

  if (!now.isRead && !now.isLoading) {
    await refreshManual($)
  }
}

/** Whether the Manual sub-tab is on show now, in the dock or the Workbench. */
export async function isManualShown($: Engine): Promise<boolean> {
  const chosen = await readView($)

  if (chosen.tab !== 'project' || chosen.projectSubtab !== 'manual') {
    return false
  }
  const panes = await $.ui.panes().catch(() => [])

  return panes.some(pane => (pane.id === PANE || pane.id === WB_PANE) && pane.isPlaced !== false)
}

/** At a turn's end (and on r): reads again only while the sub-tab shows. */
export async function tickManual($: Engine): Promise<void> {
  if (await isManualShown($)) {
    await refreshManual($)
  }
}

/** `i`: rebuilds index.html in the queue, then reads the manual again (which validates). */
export function rebuildIndex($: Engine): Promise<void> {
  const built = enqueue(async () => {
    const root = await projectRoot($)
    const called = await callScript($, root, ['indice'], INDEX_MS)

    if (called.kind === 'ran' && called.ran.exitCode === 0) {
      $.ui.toast(`${ICON.check} índice regenerado`)
    } else {
      const why =
        called.kind === 'ran'
          ? firstLine(called.ran.stderr || called.ran.stdout) || `manual.py saiu com ${called.ran.exitCode}`
          : called.kind === 'timeout'
            ? 'o índice não terminou em 120 s'
            : called.kind === 'no-python'
              ? 'o manual precisa do python3'
              : called.error
      $.ui.toast(`${ICON.warn} índice: ${why}`)
    }
  })

  return built.then(() => refreshManual($))
}

/**
 * xdg-open only returns when the browser it had to start is closed, so it runs in a session of its own with no
 * pipes held. What fails within 3 s still gives its exit code; after that the browser is taken as open.
 */
const OPEN_DETACHED =
  'setsid xdg-open "$1" </dev/null >/dev/null 2>&1 & p=$!; i=0; ' +
  'while [ $i -lt 30 ] && kill -0 $p 2>/dev/null; do sleep 0.1; i=$((i+1)); done; ' +
  'kill -0 $p 2>/dev/null || wait $p'

/**
 * `o`: opens a page of the manual in the browser, by its absolute path. Only
 * a plain `.html` name under `modulos/` or `docs/`, or `index.html`, whose real
 * path (links followed) stays inside `manual_tecnico/`.
 */
export async function openPage($: Engine, raiz: string, where: 'modulos' | 'docs' | 'index', name: string): Promise<void> {
  if (where !== 'index' && !isPlainHtml(name)) {
    $.ui.toast(`${ICON.warn} arquivo inválido no manifesto`)

    return
  }
  const base = `${raiz.replace(/\/+$/, '')}/manual_tecnico`
  const path = where === 'index' ? `${base}/index.html` : `${base}/${where}/${name}`
  const [real, realBase] = await Promise.all([
    $.fs.stat(path, { resolve: true }).then(stat => stat.realPath, () => undefined),
    $.fs.stat(base, { resolve: true }).then(stat => stat.realPath, () => undefined),
  ])

  if (real === undefined || realBase === undefined) {
    $.ui.toast(`${ICON.warn} ${where === 'index' ? 'index.html' : name} não existe`)

    return
  }
  if (!real.startsWith(`${realBase}/`)) {
    $.ui.toast(`${ICON.warn} arquivo inválido no manifesto`)

    return
  }
  try {
    const ran = await $.process.run(['sh', '-c', OPEN_DETACHED, 'sh', real], { timeoutMs: 20_000 })

    if (ran.exitCode !== 0) {
      $.ui.toast(`${ICON.warn} xdg-open: ${firstLine(ran.stderr || ran.stdout) || `saiu com ${ran.exitCode}`}`)
    }
  } catch (error) {
    $.ui.toast(`${ICON.warn} xdg-open: ${firstLine(String(error))}`)
  }
}

/** Whether `name` is a change of the project: a folder of openspec/changes/ or an archived `<data>-<name>`. */
export async function changeExists($: Engine, roots: readonly string[], name: string): Promise<boolean> {
  if (!isChangeName(name)) {
    return false
  }
  for (const root of new Set(roots.filter(one => one !== ''))) {
    const changes = `${root}/openspec/changes`

    if (name !== 'archive' && (await $.fs.exists(`${changes}/${name}`).catch(() => false))) {
      return true
    }
    const archived = await $.fs.list(`${changes}/archive`).catch(() => [])

    if (archived.some(entry => entry.kind === 'dir' && /^\d{4}-\d{2}-\d{2}-/.test(entry.name) && entry.name.slice(11) === name)) {
      return true
    }
  }

  return false
}
