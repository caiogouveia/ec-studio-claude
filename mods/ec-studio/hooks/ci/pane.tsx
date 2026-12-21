// ci/pane.tsx: the Git tab's CI sub-tab (change provider-ci, capability
// ci-runs): the commit's runs, a run's jobs, a job's log, the history of a
// workflow, the dispatch with its inputs, the workflows, the artifacts and the
// cache. It draws from the `ci` state alone; the keys call ci/actions.ts.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { CiOp, CiRun, CiState, CiStatus } from '../../types'
import { failureHintOf, failureTitleOf } from '../forge/common.js'
import { LOG_LINES, durationOf, isDone } from '../forge/ci.js'
import { ICON } from '../icons.js'
import type { PaneCtx } from '../pane/context.js'
import { TONE } from '../ui-kit.js'
import {
  cancel,
  chooseDispatch,
  chooseHistory,
  deleteCache,
  download,
  editInput,
  editingField,
  fireDispatch,
  keepInput,
  openLog,
  openRun,
  openUrl,
  rerun,
  sendLog,
  sizeOf,
  startArtifacts,
  startCache,
  startDispatch,
  startHistory,
  startWorkflows,
  toggleWorkflow,
} from './actions.js'
import { MAX_WATCHED } from './state.js'

type Engine = EngineInterface

const STATUS: Record<CiStatus, { mark: string; word: string; tone: string }> = {
  failed: { mark: '✗', word: 'falhou', tone: TONE.bad },
  running: { mark: '⟳', word: 'rodando', tone: TONE.warn },
  queued: { mark: '…', word: 'na fila', tone: TONE.note },
  cancelled: { mark: '⊘', word: 'cancelado', tone: TONE.dim },
  skipped: { mark: '↷', word: 'pulado', tone: TONE.dim },
  passed: { mark: '✓', word: 'passou', tone: TONE.ok },
}

const short = (sha: string): string => sha.slice(0, 7)

/** A run's time: from its start to its last change when it ended, to now while it goes. */
const runTime = (run: CiRun): string => durationOf(run.startedAt || run.createdAt, isDone(run.status) ? run.updatedAt : '')

/** The day and hour of a date, as read where the pane draws. */
const dayOf = (iso: string): string => {
  const at = Date.parse(iso)

  if (Number.isNaN(at)) {
    return ''
  }
  const date = new Date(at)
  const two = (n: number) => String(n).padStart(2, '0')

  return `${two(date.getDate())}/${two(date.getMonth() + 1)} ${two(date.getHours())}:${two(date.getMinutes())}`
}

/** The first line and the suggestion of a failure (the Issues sub-tab's texts for the causes they share). */
export const ciFailureOf = (state: Pick<CiState, 'failure' | 'error' | 'forge'>): { title: string; hint: string } => {
  switch (state.failure) {
    case 'no-commits':
      return { title: 'o repositório ainda não tem commits', hint: 'não há CI para mostrar' }
    case 'no-upstream':
      return { title: `a branch ${state.error} não tem upstream`, hint: 'não há CI para mostrar: faça push primeiro' }
    case 'no-ci':
      return { title: 'o repositório não tem CI configurado', hint: 'nenhum workflow (ou pipeline, no GitLab) no provedor' }
    case 'no-api':
      return { title: state.error, hint: '' }
    case 'unknown-host':
      return { title: failureTitleOf({ failure: 'unknown-host', repo: '', error: state.error, forge: state.forge }), hint: 'escolha o tipo do host na sub-aba Issues da aba Specs e tecle r' }
    case '':
      return { title: '', hint: '' }
    default: {
      const like = { failure: state.failure, repo: state.forge?.repo ?? '', error: state.error, forge: state.forge }

      return { title: failureTitleOf(like), hint: failureHintOf(like) }
    }
  }
}

/** The key of an operation: unavailable, with why, where the provider lacks it. */
function opKey(ctx: PaneCtx, $: Engine, state: CiState, op: CiOp, id: string, hotkey: string, label: string, press: () => unknown): void {
  const why = state.missing[op]

  if (why === undefined) {
    ctx.tabKey(id, hotkey, label, press)
  } else {
    ctx.tabKey(id, hotkey, `${label} (indisponível)`, () => $.ui.toast(`${ICON.warn} indisponível: ${why}`))
  }
}

export function ciTab($: Engine, ctx: PaneCtx): RenderChildren {
  const { ui, ci: state } = ctx
  const { Box, Text } = ui
  const said = state.said === '' ? null : (
    <Text key="ci-said" color={TONE.note} wrap="wrap">
      {state.said}
    </Text>
  )
  const body =
    state.view === 'detail' && state.run !== null
      ? detailOf($, ctx, state, state.run)
      : state.view === 'log' && state.run !== null && state.log !== null
        ? logOf($, ctx, state)
        : state.view === 'history'
          ? historyOf($, ctx, state)
          : state.view === 'dispatch'
            ? dispatchViewOf($, ctx, state)
            : state.view === 'workflows'
              ? workflowsOf($, ctx, state)
              : state.view === 'artifacts' && state.run !== null
                ? artifactsOf($, ctx, state)
                : state.view === 'cache'
                  ? cacheOf($, ctx, state)
                  : listOf($, ctx, state)

  return (
    <Box flexDirection="column">
      {body}
      {said}
    </Box>
  )
}

/** The commit's runs, one per workflow, and the keys of the run under the cursor. */
function listOf($: Engine, ctx: PaneCtx, state: CiState): RenderChildren {
  const { ui, act, sel, empty, chosen, tabKey } = ctx
  const { Box, Text, Button } = ui

  if (!state.isRead || (state.isLoading && state.runs.length === 0 && state.failure === '')) {
    return empty(`${ICON.spin} lendo o CI…`)
  }
  const failure = ciFailureOf(state)

  if (failure.title !== '') {
    return (
      <Box flexDirection="column">
        <Text color={state.failure === 'no-ci' || state.failure === 'no-upstream' || state.failure === 'no-commits' ? TONE.note : TONE.warn} bold wrap="wrap">
          {ICON.warn} {failure.title}
        </Text>
        {failure.hint !== '' && (
          <Text color={TONE.dim} wrap="wrap">
            {failure.hint}
          </Text>
        )}
        {state.runs.length > 0 && runsOf(ctx, state.runs, 'run', run => void openRun($, run))}
      </Box>
    )
  }
  const onCursor = state.runs.find(run => chosen.cursor === `run:${run.id}`)

  if (onCursor !== undefined) {
    runKeys($, ctx, state, onCursor)
  }
  tabKey('ci-dispatch', 'd', 'disparar', () => void startDispatch($))
  opKey(ctx, $, state, 'history', 'ci-history', 't', 'histórico', () => void startHistory($))
  opKey(ctx, $, state, 'workflow', 'ci-workflows', 'w', 'workflows', () => void startWorkflows($))
  opKey(ctx, $, state, 'cache', 'ci-cache', 'c', 'cache', () => void startCache($))

  return (
    <Box flexDirection="column">
      <Box flexDirection="row" columnGap={1} flexWrap="wrap">
        <Text color={TONE.dim}>commit</Text>
        <Text color={TONE.fg} bold>
          {short(state.sha)}
        </Text>
        {state.forge !== null && <Text color={TONE.dim}>· {state.forge.repo}</Text>}
        {state.isLoading && <Text color={TONE.dim}>{ICON.spin}</Text>}
        {state.watched.length > 0 && (
          <Text color={TONE.note}>
            · acompanhando {state.watched.length}/{MAX_WATCHED}
          </Text>
        )}
      </Box>
      {state.unpushed > 0 && (
        <Text color={TONE.warn} wrap="wrap">
          {ICON.warn} {state.unpushed === 1 ? '1 commit não está' : `${state.unpushed} commits não estão`} no remoto: estes são os runs de {short(state.sha)}, o último do upstream
        </Text>
      )}
      {state.runs.length === 0
        ? empty(`o commit ${short(state.sha)} não tem runs · t histórico de um workflow`)
        : runsOf(ctx, state.runs, 'run', run => void openRun($, run))}
      {chosen.armed !== '' && chosen.armed.startsWith('ci-') && onCursor !== undefined && (
        <Text color={TONE.warn} bold>
          {armedSay(chosen.armed)}
        </Text>
      )}
      {onCursor === undefined && state.runs.length > 0 && <Text color={TONE.dim}>l abre um run</Text>}
    </Box>
  )

  function runsOf(c: PaneCtx, runs: readonly CiRun[], prefix: string, open: (run: CiRun) => void): RenderChildren {
    return runs.map(run => runRow(c, run, prefix, open, false))
  }
}

/** One run's row: mark, name, state, time and who started it. */
function runRow(ctx: PaneCtx, run: CiRun, prefix: string, open: (run: CiRun) => void, isHistory: boolean): RenderChildren {
  const { ui, act, sel } = ctx
  const { Text, Button } = ui
  const status = STATUS[run.status]
  const key = `${prefix}:${run.id}`

  return (
    <Button key={key} plain onPress={act(key, () => open(run))}>
      {sel(key)}
      <Text color={status.tone} bold>
        {status.mark}{' '}
      </Text>
      {isHistory ? (
        <Text color={TONE.fg}>
          {run.branch || '—'} {short(run.sha)}
        </Text>
      ) : (
        <Text color={TONE.fg} bold>
          {run.workflow}
        </Text>
      )}
      <Text color={status.tone}> {status.word}</Text>
      {runTime(run) !== '' && <Text color={TONE.dim}> · {runTime(run)}</Text>}
      {isHistory ? <Text color={TONE.dim}> · {dayOf(run.createdAt)}</Text> : run.actor !== '' && <Text color={TONE.dim}> · {run.actor}</Text>}
      {!isHistory && run.earlier > 0 && <Text color={TONE.note}> +{run.earlier}</Text>}
      {run.attempt > 1 && <Text color={TONE.dim}> · tentativa {run.attempt}</Text>}
    </Button>
  )
}

/** What a second press of an armed CI key does. */
const armedSay = (armed: string): string =>
  armed.startsWith('ci-rerun-s')
    ? 's de novo: rodar só o que falhou'
    : armed.startsWith('ci-rerun-a')
      ? 'a de novo: rodar tudo de novo'
      : armed.startsWith('ci-cancel')
        ? 'x de novo: cancelar'
        : armed.startsWith('ci-dispatch')
          ? 'd de novo: disparar'
          : armed.startsWith('ci-wf')
            ? 'l de novo: trocar o estado do workflow'
            : armed.startsWith('ci-cache')
              ? 'l de novo: apagar do cache'
              : armed.startsWith('ci-art')
                ? 'l de novo: baixar'
                : armed.startsWith('ci-ask')
                  ? 'y de novo: trocar o texto do prompt pelo pedido'
                  : ''

/** The keys on a run: a and s (ended), x (going), o. */
function runKeys($: Engine, ctx: PaneCtx, state: CiState, run: CiRun): void {
  const { chosen, tabKey } = ctx

  if (isDone(run.status)) {
    opKey(ctx, $, state, 'rerun', 'ci-rerun-a', 'a', 'rodar tudo de novo', () => void rerun($, chosen, run, false))
    // s only where a job failed (spec "Rodar de novo").
    if (run.status === 'failed') {
      opKey(ctx, $, state, 'rerun', 'ci-rerun-s', 's', 'só o que falhou', () => void rerun($, chosen, run, true))
    }
  } else {
    opKey(ctx, $, state, 'cancel', 'ci-cancel', 'x', 'cancelar', () => void cancel($, chosen, run))
  }
  tabKey('ci-open', 'o', 'navegador', () => void openUrl($, run.url))
}

/** A run's jobs, its event, branch and sha; `v` on a job opens its log. */
function detailOf($: Engine, ctx: PaneCtx, state: CiState, run: CiRun): RenderChildren {
  const { ui, act, sel, chosen, tabKey, empty } = ctx
  const { Box, Text, Button } = ui
  const status = STATUS[run.status]
  const job = state.jobs.find(one => chosen.cursor === `job:${one.id}`)

  // On a job, v opens its log and o its page; the run's own o comes after, and gives way.
  if (job !== undefined) {
    opKey(ctx, $, state, 'log', 'ci-log', 'v', 'log do job', () => void openLog($, job))
    if (job.url !== '') {
      tabKey('ci-open', 'o', 'navegador', () => void openUrl($, job.url))
    }
  }
  runKeys($, ctx, state, run)
  if (isDone(run.status)) {
    opKey(ctx, $, state, 'artifacts', 'ci-artifacts', 'b', 'artefatos', () => void startArtifacts($, run))
  }

  return (
    <Box flexDirection="column">
      <Box flexDirection="row" columnGap={1} flexWrap="wrap">
        <Text color={status.tone} bold>
          {status.mark} {run.workflow}
        </Text>
        <Text color={status.tone}>{status.word}</Text>
        {runTime(run) !== '' && <Text color={TONE.dim}>· {runTime(run)}</Text>}
      </Box>
      <Text color={TONE.dim} wrap="wrap">
        {[run.event, run.branch, short(run.sha), run.actor].filter(Boolean).join(' · ')}
        {run.attempt > 1 ? ` · tentativa ${run.attempt}` : ''} · h volta · o navegador
      </Text>
      {state.jobs.length === 0
        ? empty(state.isLoading ? `${ICON.spin} lendo os jobs…` : 'sem jobs lidos')
        : state.jobs.map(one => {
            const mark = STATUS[one.status]
            const key = `job:${one.id}`

            return (
              <Button key={key} plain onPress={act(key, () => void openLog($, one))}>
                {sel(key)}
                <Text color={mark.tone} bold>
                  {mark.mark}{' '}
                </Text>
                <Text color={TONE.fg}>{one.name}</Text>
                <Text color={mark.tone}> {mark.word}</Text>
                {durationOf(one.startedAt, one.completedAt) !== '' && <Text color={TONE.dim}> · {durationOf(one.startedAt, one.completedAt)}</Text>}
              </Button>
            )
          })}
      {chosen.armed.startsWith('ci-') && (
        <Text color={TONE.warn} bold>
          {armedSay(chosen.armed)}
        </Text>
      )}
    </Box>
  )
}

/** The last 200 lines of a job's log, or why not; `y` sends them to the agent. */
function logOf($: Engine, ctx: PaneCtx, state: CiState): RenderChildren {
  const { ui, chosen, tabKey } = ctx
  const { Box, Text } = ui
  const log = state.log!
  const url = log.job.url || state.run?.url || ''

  tabKey('ci-open', 'o', 'navegador', () => void openUrl($, url))
  if (log.lines.length > 0) {
    tabKey('ci-ask', 'y', 'mandar ao agente', () => void sendLog($, chosen))
  }

  return (
    <Box flexDirection="column">
      <Text color={TONE.fg} bold>
        {state.run?.workflow} › {log.job.name}
      </Text>
      {log.isLoading ? (
        <Text color={TONE.dim}>{ICON.spin} lendo o log (até 60 s)…</Text>
      ) : log.error !== '' ? (
        <Text color={TONE.warn} wrap="wrap">
          {ICON.warn} {log.error} · o abrir no navegador
        </Text>
      ) : (
        <Box flexDirection="column">
          {log.total > LOG_LINES && (
            <Text color={TONE.dim}>
              últimas {LOG_LINES} de {log.total} linhas · o abrir no navegador
            </Text>
          )}
          {log.lines.map((line, at) => (
            <Text key={`ln:${at}`} color={/\b(error|fail|falhou|failed)\b/i.test(line) ? TONE.bad : TONE.fg} wrap="wrap">
              {line === '' ? ' ' : line}
            </Text>
          ))}
          <Text color={TONE.dim}>y manda ao agente (no prompt, sem enviar) · h volta</Text>
        </Box>
      )}
      {chosen.armed.startsWith('ci-ask') && (
        <Text color={TONE.warn} bold>
          {armedSay(chosen.armed)}
        </Text>
      )}
    </Box>
  )
}

/** The workflows to choose from, then the chosen one's last 20 runs, of any branch. */
function historyOf($: Engine, ctx: PaneCtx, state: CiState): RenderChildren {
  const { ui, act, sel, empty } = ctx
  const { Box, Text, Button } = ui

  if (state.history === null) {
    return (
      <Box flexDirection="column">
        <Text color={TONE.fg} bold>
          histórico de qual workflow?
        </Text>
        {state.workflows.map(workflow => {
          const key = `hwf:${workflow.id}`

          return (
            <Button key={key} plain onPress={act(key, () => void chooseHistory($, workflow))}>
              {sel(key)}
              <Text color={TONE.fg}>{workflow.name}</Text>
              {workflow.path !== '' && <Text color={TONE.dim}> · {workflow.path}</Text>}
            </Button>
          )
        })}
      </Box>
    )
  }

  return (
    <Box flexDirection="column">
      <Text color={TONE.fg} bold>
        histórico de {state.history.workflow} · do mais novo ao mais antigo
      </Text>
      {state.history.runs.length === 0
        ? empty(state.isLoading ? `${ICON.spin} lendo…` : 'nenhum run')
        : state.history.runs.map(run => runRow(ctx, run, 'hrun', one => void openRun($, one), true))}
    </Box>
  )
}

/** The manual workflows; the chosen one's fields, checked, and `d` to dispatch. */
function dispatchViewOf($: Engine, ctx: PaneCtx, state: CiState): RenderChildren {
  const { ui, act, sel, chosen, tabKey, backToCode } = ctx
  const { Box, Text, Button, Input } = ui
  const dispatch = state.dispatch

  if (dispatch === null) {
    return (
      <Box flexDirection="column">
        <Text color={TONE.fg} bold>
          disparar qual workflow? (na branch atual)
        </Text>
        {state.workflows.map(workflow => {
          const key = `dwf:${workflow.id}`

          return (
            <Button key={key} plain onPress={act(key, () => void chooseDispatch($, workflow))}>
              {sel(key)}
              <Text color={TONE.fg}>{workflow.name}</Text>
              <Text color={TONE.dim}> · {workflow.path}</Text>
            </Button>
          )
        })}
      </Box>
    )
  }
  const editing = editingField()
  const isFree = dispatch.fields.length === 0
  const fire = () => void fireDispatch($, chosen)

  tabKey('ci-fire', 'd', 'disparar', fire)

  return (
    <Box flexDirection="column">
      <Text color={TONE.fg} bold>
        {ICON.play} {dispatch.workflow.name} na branch atual
      </Text>
      {dispatch.warn !== '' && (
        <Text color={TONE.warn} wrap="wrap">
          {ICON.warn} {dispatch.warn}
        </Text>
      )}
      {dispatch.why !== '' && (
        <Text color={TONE.dim} wrap="wrap">
          {dispatch.why}
        </Text>
      )}
      {dispatch.fields.map((field, at) => {
        const key = `din:${at}`
        const value = dispatch.values[at] ?? ''

        return (
          <Button key={key} plain onPress={act(key, () => void editInput($, at))}>
            {sel(key)}
            <Text color={TONE.fg} bold>
              {field.name}
            </Text>
            <Text color={TONE.dim}>
              {' '}
              ({field.type === 'choice' ? field.options.join(' | ') : field.type}
              {field.required ? ', obrigatório' : ''})
            </Text>
            <Text color={value === '' ? TONE.dim : TONE.link}> = {value === '' ? '—' : value}</Text>
          </Button>
        )
      })}
      {isFree && (
        <Button key="ci-free" plain onPress={act('ci-free', () => void editInput($, -1))}>
          {sel('ci-free')}
          <Text color={TONE.fg}>variáveis (chave=valor, uma por linha):</Text>
          <Text color={TONE.link}> {dispatch.free.split('\n').filter(Boolean).length} linha(s)</Text>
        </Button>
      )}
      <Input
        key="ci-input"
        rows={editing < 0 && isFree ? 4 : 1}
        placeholder={editing >= 0 ? `valor de ${dispatch.fields[editing]?.name ?? ''}` : 'chave=valor'}
        value={editing >= 0 ? (dispatch.values[editing] ?? '') : dispatch.free}
        submitLabel="ok"
        onSubmit={value => {
          void keepInput($, backToCode, value)
        }}
      />
      {dispatch.error !== '' && (
        <Text color={TONE.bad} wrap="wrap">
          {ICON.warn} {dispatch.error}
        </Text>
      )}
      <Button key="ci-dispatch" plain onPress={act('ci-dispatch', fire)}>
        {sel('ci-dispatch')}
        <Text color={TONE.onBrand} backgroundColor={TONE.ok} bold>
          {` ${ICON.play} disparar `}
        </Text>
      </Button>
      {chosen.armed.startsWith('ci-dispatch') && (
        <Text color={TONE.warn} bold>
          {armedSay(chosen.armed)}
        </Text>
      )}
    </Box>
  )
}

/** The workflows, on or off; `l` (twice) turns the chosen one around. */
function workflowsOf($: Engine, ctx: PaneCtx, state: CiState): RenderChildren {
  const { ui, act, sel, chosen } = ctx
  const { Box, Text, Button } = ui

  return (
    <Box flexDirection="column">
      <Text color={TONE.fg} bold>
        workflows · l liga ou desliga (dois toques)
      </Text>
      {state.workflows.map(workflow => {
        const key = `wfs:${workflow.id}`

        return (
          <Button key={key} plain onPress={act(key, () => void toggleWorkflow($, chosen, workflow))}>
            {sel(key)}
            <Text color={workflow.isEnabled ? TONE.ok : TONE.dim} bold>
              {workflow.isEnabled ? '● ' : '○ '}
            </Text>
            <Text color={TONE.fg}>{workflow.name}</Text>
            <Text color={TONE.dim}> · {workflow.isEnabled ? 'ligado' : 'desligado'}</Text>
            {chosen.armed === `ci-wf:${workflow.id}` && <Text color={TONE.warn} bold>{` · ${armedSay(chosen.armed)}`}</Text>}
          </Button>
        )
      })}
    </Box>
  )
}

/** A finished run's artifacts, with their sizes; `l` downloads one. */
function artifactsOf($: Engine, ctx: PaneCtx, state: CiState): RenderChildren {
  const { ui, act, sel, chosen, empty } = ctx
  const { Box, Text, Button } = ui

  return (
    <Box flexDirection="column">
      <Text color={TONE.fg} bold>
        artefatos de {state.run?.workflow} · baixa em ~/Downloads/ci-artifacts
      </Text>
      {state.artifacts.length === 0
        ? empty('o run não tem artefatos')
        : state.artifacts.map(artifact => {
            const key = `art:${artifact.id}`

            return (
              <Button key={key} plain onPress={act(key, () => (artifact.isExpired ? $.ui.toast(`${ICON.warn} ${artifact.name} expirou no provedor`) : void download($, chosen, artifact)))}>
                {sel(key)}
                <Text color={artifact.isExpired ? TONE.dim : TONE.fg}>{artifact.name}</Text>
                <Text color={TONE.dim}> · {sizeOf(artifact.size)}{artifact.isExpired ? ' · expirado' : ''}</Text>
                {chosen.armed === `ci-art:${artifact.id}` && <Text color={TONE.warn} bold>{` · ${armedSay(chosen.armed)}`}</Text>}
              </Button>
            )
          })}
    </Box>
  )
}

/** The cache's entries (or, where only all goes at once, that alone). */
function cacheOf($: Engine, ctx: PaneCtx, state: CiState): RenderChildren {
  const { ui, act, sel, chosen, empty } = ctx
  const { Box, Text, Button } = ui
  const entries = state.caches

  return (
    <Box flexDirection="column">
      <Text color={TONE.fg} bold>
        cache do CI · l apaga (dois toques)
      </Text>
      {entries === null ? (
        <Text color={TONE.dim} wrap="wrap">
          o GitLab não lista as entradas: só limpa todo o cache de runners do projeto
        </Text>
      ) : entries.length === 0 ? (
        empty('o cache está vazio')
      ) : (
        entries.map(entry => {
          const key = `cache:${entry.id}`

          return (
            <Button key={key} plain onPress={act(key, () => void deleteCache($, chosen, entry))}>
              {sel(key)}
              <Text color={TONE.fg}>{entry.key}</Text>
              <Text color={TONE.dim}>
                {' '}
                · {sizeOf(entry.size)}
                {entry.lastUsed !== '' ? ` · ${dayOf(entry.lastUsed)}` : ''}
              </Text>
              {chosen.armed === `ci-cache:${entry.id}` && <Text color={TONE.warn} bold>{` · ${armedSay(chosen.armed)}`}</Text>}
            </Button>
          )
        })
      )}
      {(entries === null || entries.length > 0) && (
        <Button key="cache-all" plain onPress={act('cache-all', () => void deleteCache($, chosen, 'all'))}>
          {sel('cache-all')}
          <Text color={TONE.bad} bold>
            {ICON.trash} apagar todas
          </Text>
          {chosen.armed === 'ci-cache:all' && <Text color={TONE.warn} bold>{` · ${armedSay(chosen.armed)}`}</Text>}
        </Button>
      )}
    </Box>
  )
}

