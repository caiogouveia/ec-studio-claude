// spec/state.ts: what the Specs tab shows of OpenSpec (the `spec` atom), the
// planning file open in Docs (`doc`) and the change the session works on now
// (`activity`), read again on demand. The atoms are read and written only
// here: the other files use the functions below.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Activity, ArchivedChange, Artifact, Doc, SpecChange, SpecProject } from '../../types'
import { run } from '../git.js'
import { noteArchived } from '../issues/state.js'
import { ICON } from '../icons.js'
import { PANE } from '../mode.js'
import { patch, readView } from '../repo.js'
import {
  classifyFailure,
  dateOf,
  hashText,
  isCapability,
  isPlainDir,
  parseDependsOn,
  parseIntent,
  parseAlerts,
  parseIssues,
  parseJson,
  parseReview,
  parseTasks,
  planningFiles,
  resolveFile,
  stripDate,
} from './parse.js'
import type { FsEntry } from './parse.js'
import { setRunningChange } from './running.js'

type Engine = EngineInterface

/** How often the tab reads openspec again, while it (or the Workbench on it) shows. */
export const SPEC_REFRESH_MS = 8000
/** A change the session touched this recently counts as running. */
export const RUNNING_MS = 5 * 60 * 1000

export const EMPTY_SPEC: SpecProject = { isProject: false, root: '', changes: [], archived: [], error: '', errorKind: '' }
export const EMPTY_DOC: Doc = { change: '', file: '', text: '', hash: '' }
export const EMPTY_ACTIVITY: Activity = { change: '', what: '', at: 0 }

const spec = atom({ plugin: 'ec-studio', key: 'spec' } as const, EMPTY_SPEC, { shape: 'spec-2' })
const doc = atom({ plugin: 'ec-studio', key: 'doc' } as const, EMPTY_DOC, { shape: 'doc-1' })
const activity = atom({ plugin: 'ec-studio', key: 'activity' } as const, EMPTY_ACTIVITY, { shape: 'activity-1' })

export function readSpec($: Engine): Promise<SpecProject> {
  return read($, spec)
}
export function readDoc($: Engine): Promise<Doc> {
  return read($, doc)
}
export function readActivity($: Engine): Promise<Activity> {
  return read($, activity)
}

/** Records the change a tool call works on; the commit message reads it too (D9). */
export async function noteActivity($: Engine, now: Activity): Promise<void> {
  setRunningChange(now.change)
  await update($, activity, () => now)
}

/** Whether `change` is the one the session touched in the last RUNNING_MS. */
export const isRunning = (change: string, now: Activity, at: number): boolean => now.change === change && at - now.at < RUNNING_MS

/** A file's text, or nothing when it is not there or cannot be read. */
export async function readPlanning($: Engine, path: string): Promise<string | undefined> {
  return readText($, path)
}

async function readText($: Engine, path: string): Promise<string | undefined> {
  try {
    return (await $.fs.exists(path)) ? await $.fs.read(path) : undefined
  } catch {
    return undefined
  }
}

async function listOr($: Engine, path: string): Promise<FsEntry[]> {
  try {
    return ((await $.fs.list(path)) ?? []) as FsEntry[]
  } catch {
    return []
  }
}

async function listPlanningFiles($: Engine, root: string): Promise<string[]> {
  const top = await listOr($, root)
  const hasSpecs = top.some(entry => entry.name === 'specs' && isPlainDir(entry))
  const specs = hasSpecs ? await listOr($, `${root}/specs`) : []
  const capabilities = Object.fromEntries(
    await Promise.all(
      specs
        .filter(entry => isPlainDir(entry) && isCapability(entry.name))
        .map(async entry => [entry.name, await listOr($, `${root}/specs/${entry.name}`)] as const),
    ),
  )

  return planningFiles(top, specs, capabilities)
}

// An archived change does not change: its issues and alerts are read once per folder.
const archivedLinks = new Map<string, { issues: number[]; alerts: string[] }>()

/** The archived changes, from openspec/changes/archive/, with the issues their INTENT.md named (D8). */
async function readArchive($: Engine, root: string): Promise<ArchivedChange[]> {
  const folder = `${root}/openspec/changes/archive`
  const entries = (await listOr($, folder)).filter(isPlainDir)

  return Promise.all(
    entries.map(async entry => {
      let links = archivedLinks.get(entry.name)

      if (links === undefined) {
        const intent = await readText($, `${folder}/${entry.name}/INTENT.md`)
        links = intent === undefined ? { issues: [], alerts: [] } : { issues: parseIssues(intent).issues, alerts: parseAlerts(intent).alerts }
        archivedLinks.set(entry.name, links)
      }

      return { folder: entry.name, name: stripDate(entry.name), date: dateOf(entry.name), ...links }
    }),
  )
}

type Listed = { name?: string; completedTasks?: number; totalTasks?: number; lastModified?: string; status?: string }
type Status = {
  changeName?: string
  schemaName?: string
  changeRoot?: string
  isPlanningComplete?: boolean
  artifacts?: { id?: string; status?: string; requires?: string[] }[]
  artifactPaths?: Record<string, { existingOutputPaths?: string[] }>
}

async function readChange($: Engine, projectRoot: string, one: Listed, told: Status | undefined): Promise<SpecChange> {
  const name = one.name ?? ''
  const root = told?.changeRoot ?? `${projectRoot}/openspec/changes/${name}`
  const [intent, review, tasks, files] = await Promise.all([
    readText($, `${root}/INTENT.md`),
    readText($, `${root}/REVIEW.md`),
    readText($, `${root}/tasks.md`),
    listPlanningFiles($, root),
  ])
  const artifacts: Artifact[] = (told?.artifacts ?? []).map(artifact => ({
    id: artifact.id ?? '',
    status: artifact.status ?? '',
    requires: artifact.requires ?? [],
  }))
  const capabilities = (told?.artifactPaths?.specs?.existingOutputPaths ?? [])
    .map(path => /\/specs\/(.+)\/spec\.md$/.exec(path)?.[1] ?? '')
    .filter(Boolean)
  const linked = intent === undefined ? { issues: [], bad: [] } : parseIssues(intent)
  const alerted = intent === undefined ? { alerts: [], bad: [] } : parseAlerts(intent)

  return {
    name,
    completedTasks: one.completedTasks ?? 0,
    totalTasks: one.totalTasks ?? 0,
    lastModified: one.lastModified ?? '',
    status: one.status ?? '',
    schema: told?.schemaName ?? '',
    root,
    isPlanningComplete: told?.isPlanningComplete ?? false,
    artifacts,
    capabilities,
    hasIntent: intent !== undefined,
    intent: intent === undefined ? '' : parseIntent(intent),
    dependsOn: intent === undefined ? [] : parseDependsOn(intent),
    issues: linked.issues,
    badIssues: linked.bad,
    alerts: alerted.alerts,
    badAlerts: alerted.bad,
    review: parseReview(review),
    tasks: parseTasks(tasks),
    files,
  }
}

async function refreshOnce($: Engine): Promise<void> {
  try {
    const cwd = await $.session.cwd()
    const ranList = await run($, ['openspec', 'list', '--json'], cwd, 20000)
    const listed = parseJson(ranList.stdout) as { changes?: Listed[]; root?: { path?: string } | null } | undefined
    const fresh: SpecProject = { ...EMPTY_SPEC }

    if (listed === undefined) {
      const told = classifyFailure(ranList)
      fresh.errorKind = told.kind
      fresh.error = told.detail
    } else if (listed.root !== null && listed.root !== undefined) {
      fresh.isProject = true
      fresh.root = listed.root.path ?? cwd
      const [status, archived] = await Promise.all([
        run($, ['openspec', 'status', '--all', '--json'], fresh.root, 20000),
        readArchive($, fresh.root),
      ])
      const statuses = new Map(
        ((parseJson(status.stdout) as { changes?: Status[] } | undefined)?.changes ?? []).map(one => [one.changeName ?? '', one]),
      )
      fresh.archived = archived
      fresh.changes = await Promise.all((listed.changes ?? []).map(one => readChange($, fresh.root, one, statuses.get(one.name ?? ''))))
    } else {
      fresh.root = cwd
    }
    if (JSON.stringify(fresh) !== JSON.stringify(await read($, spec))) {
      await update($, spec, () => fresh)
    }
    if (fresh.isProject) {
      await syncDoc($, fresh)
      await noteArchived($, fresh)
    }
  } catch (error) {
    $.ui.log(`ec-studio: ${String(error)}`, { to: 'debug' })
  }
}

let refreshing: Promise<void> | undefined
let isRefreshAgain = false

/** Reads openspec again; a call while one runs asks for one more round and waits for it. */
export function refreshSpec($: Engine): Promise<void> {
  if (refreshing !== undefined) {
    isRefreshAgain = true

    return refreshing
  }
  refreshing = (async () => {
    do {
      isRefreshAgain = false
      await refreshOnce($)
    } while (isRefreshAgain)
  })().finally(() => {
    refreshing = undefined
  })

  return refreshing
}

/** Reads a planning file of a change into `doc`; false (and a toast) when it is not one. */
export async function loadDoc($: Engine, change: SpecChange, file: string): Promise<boolean> {
  const path = resolveFile(change, file)
  const text = path === undefined ? undefined : await readText($, path)

  if (text === undefined) {
    $.ui.toast(`${ICON.warn} ${file} não existe mais`)

    return false
  }
  await update($, doc, () => ({ change: change.name, file, text, hash: hashText(text) }))

  return true
}

/** Forgets the open file. */
export async function clearDoc($: Engine): Promise<void> {
  await update($, doc, () => EMPTY_DOC)
}

/**
 * Keeps the open file in step with the disk, and drops the reconcile marks of
 * changes no longer active. A file that is gone sends Docs back to its list.
 */
async function syncDoc($: Engine, state: SpecProject): Promise<void> {
  const names = new Set(state.changes.map(change => change.name))
  const chosen = await readView($)

  if (Object.keys(chosen.reconcile).some(name => !names.has(name))) {
    await patch($, { reconcile: Object.fromEntries(Object.entries(chosen.reconcile).filter(([name]) => names.has(name))) })
  }
  const shown = await read($, doc)

  if (shown.file === '') {
    return
  }
  const change = state.changes.find(one => one.name === shown.change)
  const path = change === undefined ? undefined : resolveFile(change, shown.file)
  const text = path === undefined ? undefined : await readText($, path)

  if (text === undefined) {
    await update($, doc, () => EMPTY_DOC)
    if ((await readView($)).specFile === shown.file) {
      await patch($, { specFile: '', editing: false, editConflict: false, editBase: '', draft: '' })
    }
    $.ui.toast(`${ICON.warn} ${shown.file} não existe mais`)

    return
  }
  const hash = hashText(text)

  if (hash !== shown.hash) {
    await update($, doc, () => ({ ...shown, text, hash }))
  }
}

/** Marks a file of a change as edited from the pane, once. */
export async function addReconcile($: Engine, change: string, file: string): Promise<void> {
  const chosen = await readView($)
  const files = chosen.reconcile[change] ?? []

  if (!files.includes(file)) {
    await patch($, { reconcile: { ...chosen.reconcile, [change]: [...files, file] } })
  }
}

/** The 8 s read: only while the pane is on show, on the Specs tab. */
export async function tickSpec($: Engine): Promise<void> {
  if ((await readView($)).tab !== 'spec') {
    return
  }
  const panes = await $.ui.panes().catch(() => [])

  if (panes.some(pane => pane.id === PANE && pane.isPlaced !== false)) {
    await refreshSpec($)
  }
}
