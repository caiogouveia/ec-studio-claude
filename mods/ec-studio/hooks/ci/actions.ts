// ci/actions.ts: what the keys of the CI sub-tab do (change provider-ci):
// open a run and a job's log, send the log to the agent, rerun, cancel,
// dispatch, the history, the artifacts, the workflows and the cache. Every
// action that changes the CI asks two presses (D7); each is followed by a
// read of the list, and a run started is followed until it ends.
import type { EngineInterface } from 'claude-code'

import type { CiArtifact, CiCacheEntry, CiJob, CiRun, CiState, CiView, CiWorkflow, View } from '../../types'
import { toPrompt } from '../agent.js'
import { confirmed } from '../confirm.js'
import { LOG_LINES, folderName, isDone, logLinesOf } from '../forge/ci.js'
import { ciOf } from '../forge/index.js'
import type { CiDone, CiGot, CiOps } from '../forge/types.js'
import { git, run as runIt } from '../git.js'
import { ICON } from '../icons.js'
import { focusField } from '../mode.js'
import { firstLine } from '../paths.js'
import { patch } from '../repo.js'
import { ciAsk } from './ask.js'
import { dispatchOf, freeFields, invalidValue } from './inputs.js'
import { awaitDispatched, patchCi, readCi, refreshCi, watch } from './state.js'

type Engine = EngineInterface

/** An artifact past this asks two presses, with its size (spec "Artefatos"). */
export const BIG_ARTIFACT = 500 * 1024 * 1024

/** A size as people read it. */
export const sizeOf = (bytes: number): string =>
  bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)} GB` : bytes >= 1024 ** 2 ? `${(bytes / 1024 ** 2).toFixed(1)} MB` : bytes >= 1024 ? `${Math.round(bytes / 1024)} KB` : `${bytes} B`

/** The operations of the provider last read, in the session's folder; undefined before a read. */
async function opsNow($: Engine, state: CiState): Promise<{ ops: CiOps; cwd: string } | undefined> {
  if (state.forge === null) {
    $.ui.toast(`${ICON.warn} o CI ainda não foi lido: tecle r`)

    return undefined
  }
  const cwd = await $.session.cwd()

  return { ops: ciOf($, cwd, state.forge), cwd }
}

/** What a failed or unsupported answer says, under the list and as a toast. */
async function say($: Engine, text: string): Promise<void> {
  await patchCi($, { said: text })
  $.ui.toast(text)
}

const whyOf = (got: Exclude<CiGot<unknown>, { kind: 'ok' }> | Exclude<CiDone, { kind: 'done' }>): string =>
  got.kind === 'unsupported' ? `indisponível: ${got.why}` : got.error

/** Shows a view of the sub-tab: the cursor starts on its first row. */
async function show($: Engine, view: CiView, extra: Partial<CiState> = {}, cursor = ''): Promise<void> {
  await patchCi($, { view, said: '', ...extra })
  await patch($, { cursor, armed: '' })
}

// ── Detail and log ──────────────────────────────────────────────────────────

export async function openRun($: Engine, run: CiRun): Promise<void> {
  const state = await readCi($)
  const got = await opsNow($, state)

  await show($, 'detail', { run, jobs: [], log: null, artifacts: [] })
  if (got === undefined) {
    return
  }
  const jobs = await got.ops.jobs(run)

  if (jobs.kind === 'ok') {
    await patchCi($, { jobs: jobs.value })
  } else {
    await say($, `${ICON.warn} ${whyOf(jobs)}`)
  }
}

/** `v`: the last 200 lines of a finished job's log; of a job still going, why not. */
export async function openLog($: Engine, job: CiJob): Promise<void> {
  const state = await readCi($)

  if (state.run === null) {
    return
  }
  if (!isDone(job.status)) {
    await show($, 'log', { log: { job, lines: [], total: 0, error: `${job.name} ainda não terminou`, isLoading: false } })

    return
  }
  const got = await opsNow($, state)

  if (got === undefined) {
    return
  }
  await show($, 'log', { log: { job, lines: [], total: 0, error: '', isLoading: true } })
  const text = await got.ops.jobLog(state.run, job)

  if (text.kind !== 'ok') {
    await patchCi($, { log: { job, lines: [], total: 0, error: text.kind === 'unsupported' ? text.why : firstLine(text.error) || 'log não lido', isLoading: false } })

    return
  }
  const lines = logLinesOf(text.value)

  await patchCi($, { log: { job, lines: lines.slice(-LOG_LINES), total: lines.length, error: '', isLoading: false } })
}

/** `y`: the request to fix the failure, with the lines shown, into the prompt, never sent. */
export async function sendLog($: Engine, chosen: View): Promise<void> {
  const state = await readCi($)
  const log = state.log

  if (state.run === null || log === null || log.lines.length === 0) {
    return
  }
  const draft = (await $.prompt.read().catch(() => ({ text: '' }))).text

  if (draft.trim() !== '' && !(await confirmed($, chosen, `ci-ask:${log.job.id}`))) {
    return
  }
  await patch($, { armed: '' })
  const asked = ciAsk({ workflow: state.run.workflow, job: log.job.name, sha: state.run.sha, url: log.job.url || state.run.url }, log.lines)

  if (await toPrompt($, asked, 'replace')) {
    $.ui.toast(`${ICON.bolt} log de ${log.job.name} no prompt: revise e envie`)
  }
}

// ── Actions on a run ────────────────────────────────────────────────────────

/** After an action: the list read again, and the run (or the new pipeline) followed. */
async function afterAction($: Engine, state: CiState, runId: string, workflow: string, sha: string): Promise<void> {
  if (runId !== '' && state.forge !== null) {
    await watch($, { id: runId, workflow, sha }, state.forge)
  }
  await refreshCi($, 'subtab')
}

/** `a` (all) or `s` (only the failed), twice (spec "Rodar de novo"). */
export async function rerun($: Engine, chosen: View, run: CiRun, onlyFailed: boolean): Promise<void> {
  if (!isDone(run.status) || !(await confirmed($, chosen, `ci-rerun-${onlyFailed ? 's' : 'a'}:${run.id}`))) {
    return
  }
  const state = await readCi($)
  const got = await opsNow($, state)

  if (got === undefined) {
    return
  }
  const told = await got.ops.rerun(run, onlyFailed)

  if (told.kind !== 'done') {
    await say($, `${ICON.warn} ${whyOf(told)}`)

    return
  }
  // GitLab makes a new pipeline for `a`: its id comes back (D1).
  const isNew = told.runId !== '' && told.runId !== run.id
  await say($, `${ICON.sync} ${run.workflow}: ${isNew ? `pipeline nova #${told.runId}` : told.said}`)
  await afterAction($, state, told.runId || run.id, run.workflow, run.sha)
}

/** `x` on a run queued or running, twice. */
export async function cancel($: Engine, chosen: View, run: CiRun): Promise<void> {
  if (isDone(run.status) || !(await confirmed($, chosen, `ci-cancel:${run.id}`))) {
    return
  }
  const state = await readCi($)
  const got = await opsNow($, state)

  if (got === undefined) {
    return
  }
  const told = await got.ops.cancel(run)

  await say($, told.kind === 'done' ? `${ICON.stop} ${run.workflow}: ${told.said}` : `${ICON.warn} ${whyOf(told)}`)
  await refreshCi($, 'subtab')
}

/** `o`: the page of the run, the job or the repository, in the browser, not waited on. */
export async function openUrl($: Engine, url: string): Promise<void> {
  if (!/^https?:\/\//.test(url)) {
    $.ui.toast(`${ICON.warn} o provedor não deu o endereço`)

    return
  }
  // xdg-open waits on the browser it starts: in a session of its own (as the manual's pages, project/manual.ts).
  void $.process
    .run(['sh', '-c', 'setsid xdg-open "$1" </dev/null >/dev/null 2>&1 & p=$!; i=0; while [ $i -lt 30 ] && kill -0 $p 2>/dev/null; do sleep 0.1; i=$((i+1)); done; kill -0 $p 2>/dev/null || wait $p', 'sh', url], { timeoutMs: 20_000 })
    .then(
      ran => (ran.exitCode !== 0 ? $.ui.toast(`${ICON.warn} xdg-open: ${firstLine(ran.stderr || ran.stdout) || `saiu com ${ran.exitCode}`}`) : undefined),
      error => $.ui.toast(`${ICON.warn} xdg-open: ${firstLine(String(error))}`),
    )
}

// ── Workflows: dispatch, history, on and off ────────────────────────────────

/** The workflows of the repository, kept in the state, or why not (said). */
async function loadWorkflows($: Engine, state: CiState, ops: CiOps): Promise<CiWorkflow[] | undefined> {
  const got = await ops.workflows()

  if (got.kind !== 'ok') {
    await say($, `${ICON.warn} ${whyOf(got)}`)

    return undefined
  }
  await patchCi($, { workflows: got.value })

  return got.value
}

/** The file of a workflow as the upstream has it (the version the provider runs, D3b), and whether the local one differs. */
async function fileAtUpstream($: Engine, cwd: string, path: string): Promise<{ text: string; differs: boolean } | undefined> {
  const shown = await git($, cwd, ['show', `@{upstream}:${path}`])

  if (shown.exitCode !== 0) {
    return undefined
  }
  const local = await git($, cwd, ['diff', '--quiet', '@{upstream}', '--', path])

  return { text: shown.stdout, differs: local.exitCode === 1 }
}

/** `d`: the workflows that take a manual dispatch (GitLab: a new pipeline, with free fields). */
export async function startDispatch($: Engine): Promise<void> {
  const state = await readCi($)
  const got = await opsNow($, state)

  if (got === undefined || state.forge === null) {
    return
  }
  if (state.forge.kind === 'gitlab') {
    const pipeline: CiWorkflow = { id: 'pipeline', name: 'pipeline', path: '.gitlab-ci.yml', isEnabled: true }

    await show($, 'dispatch', { dispatch: { workflow: pipeline, fields: [], values: [], free: '', why: 'no GitLab, qualquer branch aceita uma pipeline nova: variáveis em chave=valor, uma por linha', warn: '', error: '' } })

    return
  }
  const workflows = await loadWorkflows($, state, got.ops)

  if (workflows === undefined) {
    return
  }
  const manual: CiWorkflow[] = []

  for (const workflow of workflows.filter(one => one.isEnabled)) {
    const file = workflow.path === '' ? undefined : await fileAtUpstream($, got.cwd, workflow.path)

    if (file !== undefined && dispatchOf(file.text).kind !== 'none') {
      manual.push(workflow)
    }
  }
  if (manual.length === 0) {
    await say($, `${ICON.warn} nenhum workflow do repositório aceita disparo manual`)

    return
  }
  await show($, 'dispatch', { workflows: manual, dispatch: null }, `dwf:${manual[0]?.id ?? ''}`)
}

/** A workflow chosen for the dispatch: its inputs from the upstream's file, with their defaults. */
export async function chooseDispatch($: Engine, workflow: CiWorkflow): Promise<void> {
  const cwd = await $.session.cwd()
  const file = await fileAtUpstream($, cwd, workflow.path)
  const read = file === undefined ? ({ kind: 'free', why: `não li ${workflow.path} no upstream` } as const) : dispatchOf(file.text)
  const warn = file?.differs === true ? 'o arquivo local difere do remoto: os inputs são os do remoto' : ''

  if (read.kind === 'inputs') {
    await show($, 'dispatch', { dispatch: { workflow, fields: read.inputs, values: read.inputs.map(one => one.default), free: '', why: '', warn, error: '' } }, read.inputs.length > 0 ? 'din:0' : 'ci-dispatch')
  } else {
    await show($, 'dispatch', { dispatch: { workflow, fields: [], values: [], free: '', why: read.kind === 'free' ? `inputs em campos livres: ${read.why}` : '', warn, error: '' } }, 'ci-dispatch')
  }
}

/** The field being typed in: which input (or -1, the free fields). */
let editing = -1

export const editingField = (): number => editing

/** `l` on an input: its field, in INSERT. */
export async function editInput($: Engine, at: number): Promise<void> {
  editing = at
  await focusField($, 'ci-input')
}

/** Enter in the field: the value kept, checked against the input (choice, boolean). */
export async function keepInput($: Engine, ctxBack: (key: string) => Promise<void>, typed: string): Promise<void> {
  const state = await readCi($)
  const dispatch = state.dispatch

  if (dispatch === null) {
    return
  }
  if (editing < 0) {
    await patchCi($, { dispatch: { ...dispatch, free: typed, error: '' } })
    await ctxBack('ci-dispatch')

    return
  }
  const field = dispatch.fields[editing]
  const values = dispatch.values.map((one, at) => (at === editing ? typed.trim() : one))

  await patchCi($, { dispatch: { ...dispatch, values, error: field === undefined ? '' : invalidValue(field, typed.trim()) } })
  await ctxBack(`din:${editing}`)
}

/** `d` again (twice): the dispatch on the current branch, the values checked, each as its own argument. */
export async function fireDispatch($: Engine, chosen: View): Promise<void> {
  const state = await readCi($)
  const dispatch = state.dispatch

  if (dispatch === null || state.forge === null) {
    return
  }
  const wrong = dispatch.fields.map((field, at) => invalidValue(field, dispatch.values[at] ?? '')).filter(Boolean)
  const free = freeFields(dispatch.free)

  if (wrong.length > 0 || free.bad.length > 0) {
    await patchCi($, { dispatch: { ...dispatch, error: wrong[0] ?? `linha sem chave=valor: ${free.bad[0]}` } })
    $.ui.toast(`${ICON.warn} ${wrong[0] ?? 'use chave=valor, uma por linha'}`)

    return
  }
  if (!(await confirmed($, chosen, `ci-dispatch:${dispatch.workflow.id}`))) {
    return
  }
  const cwd = await $.session.cwd()
  const branch = (await git($, cwd, ['symbolic-ref', '-q', '--short', 'HEAD'])).stdout.trim()

  if (branch === '') {
    await say($, `${ICON.warn} sem branch atual (HEAD destacado): não há ref para disparar`)

    return
  }
  const pairs: [string, string][] = [...dispatch.fields.map((field, at): [string, string] => [field.name, dispatch.values[at] ?? '']), ...free.pairs]
  const since = await $.clock.now()
  const told = await ciOf($, cwd, state.forge).dispatch(dispatch.workflow, branch, pairs)

  if (told.kind !== 'done') {
    await say($, `${ICON.warn} ${whyOf(told)}`)

    return
  }
  await show($, 'list', { dispatch: null })
  await say($, `${ICON.play} ${told.said}${told.runId !== '' && state.forge.kind === 'gitlab' ? `: pipeline nova #${told.runId}` : ''}`)
  if (told.runId !== '') {
    const sha = (await git($, cwd, ['rev-parse', 'HEAD'])).stdout.trim()

    await watch($, { id: told.runId, workflow: dispatch.workflow.name, sha }, state.forge)
  } else {
    // Gitea answers without the run: it is followed once it shows.
    awaitDispatched(dispatch.workflow, state.forge, since)
  }
  await refreshCi($, 'subtab')
}

/** `t`: the workflows, to choose one's history. */
export async function startHistory($: Engine): Promise<void> {
  const state = await readCi($)
  const got = await opsNow($, state)

  if (got === undefined) {
    return
  }
  if (state.forge?.kind === 'gitlab') {
    await chooseHistory($, { id: 'pipeline', name: 'pipeline', path: '.gitlab-ci.yml', isEnabled: true })

    return
  }
  const workflows = await loadWorkflows($, state, got.ops)

  if (workflows !== undefined) {
    await show($, 'history', { history: null }, `hwf:${workflows[0]?.id ?? ''}`)
  }
}

export async function chooseHistory($: Engine, workflow: CiWorkflow): Promise<void> {
  const state = await readCi($)
  const got = await opsNow($, state)

  if (got === undefined) {
    return
  }
  await show($, 'history', { history: { workflow: workflow.name, runs: [] } })
  const runs = await got.ops.history(workflow)

  if (runs.kind === 'ok') {
    await patchCi($, { history: { workflow: workflow.name, runs: runs.value } })
    await patch($, { cursor: `hrun:${runs.value[0]?.id ?? ''}` })
  } else {
    await say($, `${ICON.warn} ${whyOf(runs)}`)
  }
}

/** `w`: the workflows with their state; GitLab has none to turn on or off. */
export async function startWorkflows($: Engine): Promise<void> {
  const state = await readCi($)
  const got = await opsNow($, state)

  if (got === undefined) {
    return
  }
  if (state.forge?.kind === 'gitlab') {
    await say($, `${ICON.warn} o GitLab não liga nem desliga workflows`)

    return
  }
  const workflows = await loadWorkflows($, state, got.ops)

  if (workflows !== undefined) {
    await show($, 'workflows', {}, `wfs:${workflows[0]?.id ?? ''}`)
  }
}

/** `l` on a workflow, twice: turned off, or on. */
export async function toggleWorkflow($: Engine, chosen: View, workflow: CiWorkflow): Promise<void> {
  if (!(await confirmed($, chosen, `ci-wf:${workflow.id}`))) {
    return
  }
  const state = await readCi($)
  const got = await opsNow($, state)

  if (got === undefined) {
    return
  }
  const told = await got.ops.setWorkflow(workflow, !workflow.isEnabled)

  await say($, told.kind === 'done' ? `${ICON.check} ${told.said}` : `${ICON.warn} ${whyOf(told)}`)
  await loadWorkflows($, await readCi($), got.ops)
}

// ── Artifacts ───────────────────────────────────────────────────────────────

/** `b` in the detail of a finished run: its artifacts. */
export async function startArtifacts($: Engine, run: CiRun): Promise<void> {
  if (!isDone(run.status)) {
    await say($, `${ICON.warn} ${run.workflow} ainda não terminou`)

    return
  }
  const state = await readCi($)
  const got = await opsNow($, state)

  if (got === undefined) {
    return
  }
  const listed = await got.ops.artifacts(run)

  if (listed.kind !== 'ok') {
    await say($, `${ICON.warn} ${whyOf(listed)}`)

    return
  }
  await show($, 'artifacts', { artifacts: listed.value }, `art:${listed.value[0]?.id ?? ''}`)
}

/**
 * The folder of an artifact (design D6): ~/Downloads/ci-artifacts/<host>/<repo>/<run>/<artifact>/,
 * each part one folder name; undefined when a part is refused (dots only).
 */
export const artifactDir = (home: string, host: string, repo: string, runId: string, name: string): { runDir: string; final: string } | undefined => {
  const parts = [host, repo, runId].map(folderName)
  const leaf = folderName(name)

  if (home === '' || parts.some(one => one === '') || leaf === '') {
    return undefined
  }
  const runDir = `${home.replace(/\/+$/, '')}/Downloads/ci-artifacts/${parts.join('/')}`

  return { runDir, final: `${runDir}/${leaf}` }
}

/** `l` on an artifact: downloaded into its folder (D6), never over one that is there. */
export async function download($: Engine, chosen: View, artifact: CiArtifact): Promise<void> {
  const state = await readCi($)
  const run = state.run

  if (run === null || state.forge === null) {
    return
  }
  if (artifact.size > BIG_ARTIFACT && !(await confirmed($, chosen, `ci-art:${artifact.id}`))) {
    $.ui.toast(`${ICON.warn} ${artifact.name} tem ${sizeOf(artifact.size)}: l de novo para baixar`)

    return
  }
  const home = (await $.env.get('HOME')) ?? ''
  const where = artifactDir(home, state.forge.host, state.forge.repo, run.id, artifact.name)

  if (where === undefined || !where.final.startsWith(`${where.runDir}/`)) {
    await say($, `${ICON.warn} nome de artefato recusado: ${artifact.name}`)

    return
  }
  if (await $.fs.exists(where.final)) {
    await say($, `${ICON.warn} ${artifact.name} já está em ${where.final}`)

    return
  }
  const partial = `${where.final}.parcial`
  const cwd = await $.session.cwd()

  // What a failed download left is taken away first.
  if (await $.fs.exists(partial)) {
    await runIt($, ['rm', '-rf', '--', partial], cwd)
  }
  await runIt($, ['mkdir', '-p', '--', where.runDir], cwd)
  $.ui.toast(`${ICON.spin} baixando ${artifact.name}…`)
  const told = await ciOf($, cwd, state.forge).download(run, artifact, partial)

  if (told.kind !== 'done') {
    await say($, `${ICON.warn} ${whyOf(told)}`)

    return
  }
  const moved = await runIt($, ['mv', '-T', '--', partial, where.final], cwd)

  await say($, moved.exitCode === 0 ? `${ICON.check} ${artifact.name} em ${where.final}` : `${ICON.warn} ${firstLine(moved.stderr) || 'não renomeei a pasta .parcial'}`)
}

// ── Cache ───────────────────────────────────────────────────────────────────

/** `c`: the cache's entries; on GitLab, only clearing all of it. */
export async function startCache($: Engine): Promise<void> {
  const state = await readCi($)
  const got = await opsNow($, state)

  if (got === undefined) {
    return
  }
  const listed = await got.ops.caches()

  if (listed.kind !== 'ok') {
    await say($, `${ICON.warn} ${whyOf(listed)}`)

    return
  }
  await show($, 'cache', { caches: listed.value }, listed.value === null || listed.value.length === 0 ? 'cache-all' : `cache:${listed.value[0]?.id ?? ''}`)
}

/** `l` on an entry, or on "apagar todas", twice. */
export async function deleteCache($: Engine, chosen: View, entry: CiCacheEntry | 'all'): Promise<void> {
  const id = entry === 'all' ? 'all' : entry.id

  if (!(await confirmed($, chosen, `ci-cache:${id}`))) {
    return
  }
  const state = await readCi($)
  const got = await opsNow($, state)

  if (got === undefined) {
    return
  }
  const told = await got.ops.deleteCache(id)
  const isGitlab = state.forge?.kind === 'gitlab'

  await say($, told.kind === 'done' ? `${ICON.trash} ${told.said}${isGitlab ? ' (o GitLab não lista as entradas)' : ''}` : `${ICON.warn} ${whyOf(told)}`)
  if (!isGitlab && told.kind === 'done') {
    const listed = await got.ops.caches()

    if (listed.kind === 'ok') {
      await patchCi($, { caches: listed.value })
    }
  }
}

// ── Back ────────────────────────────────────────────────────────────────────

/** `h`: the log to the detail, the history's runs to its workflows, anything else to the list. */
export async function ciBack($: Engine): Promise<void> {
  const state = await readCi($)

  if (state.view === 'log' && state.run !== null) {
    await show($, 'detail', { log: null }, `job:${state.log?.job.id ?? ''}`)
  } else if (state.view === 'history' && state.history !== null && state.workflows.length > 0) {
    await show($, 'history', { history: null }, `hwf:${state.workflows[0]?.id ?? ''}`)
  } else if (state.view === 'dispatch' && state.dispatch !== null && state.workflows.length > 0 && state.forge?.kind !== 'gitlab') {
    await show($, 'dispatch', { dispatch: null }, `dwf:${state.dispatch.workflow.id}`)
  } else {
    await show($, 'list', { run: null, jobs: [], log: null, dispatch: null, history: null }, state.run === null ? '' : `run:${state.run.id}`)
  }
}
