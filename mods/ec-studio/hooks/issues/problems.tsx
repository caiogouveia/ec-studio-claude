// issues/problems.tsx: the manual's problems inside the Issues sub-tab
// (change manual-problems-to-issues): the button that opens them, the list
// (Crítica first, the cursor's evidence, module and issue under it), and its
// keys: a the issue of the problem (draft.tsx), o the module's page, f the
// filter, r reads again, m or h back to the issues.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { Forge, IssuesState, ManualIssuesState, ManualState, SpecProject, View } from '../../types'
import { ICON } from '../icons.js'
import type { PaneCtx } from '../pane/context.js'
import { filterOf } from '../pane/filter.js'
import { openPage, readManual, refreshManual } from '../project/manual.js'
import { patch, readView } from '../repo.js'
import { TONE } from '../ui-kit.js'
import { confirmed } from '../confirm.js'
import { createProblemIssue, draftActions, draftBoxOf, draftKey, linksBlockOf } from './draft.js'
import { CLI_OF, MAX_ISSUE_BODY_CHARS, NAME_OF, isLimitText, splitIssueText } from '../forge/common.js'
import { forgeOf } from '../forge/index.js'
import type { DraftScope } from './draft.js'
import { MARK_ROOM, manualProblemsAvailable, matchesProblem, problemDraft, problemsOf } from './manual-problems.js'
import type { ManualProblemRow } from './manual-problems.js'
import { readIssues, readManualIssues, refreshIssues, refreshManualIssues, setManualProgress } from './state.js'

type Engine = EngineInterface

/** What the Issues sub-tab needs of the manual: the read, the links, and the total the button shows (0: none). */
export type ManualData = { manual: ManualState; links: ManualIssuesState; total: number }

/** The issues' cursor the list of problems was opened from: back there on m or h. */
let issuesCursor = ''

/** The path, links followed; '' when it cannot be resolved. */
async function realOf($: Engine, path: string): Promise<string> {
  if (path === '') {
    return ''
  }
  try {
    const stat = await $.fs.stat(path.replace(/\/+$/, '') || '/', { resolve: true })

    return stat.realPath ?? ''
  } catch {
    return ''
  }
}

/** The total the button shows: the manual's root and the repository's both resolved (design D2). */
export async function manualTotalOf($: Engine, manual: ManualState, issues: IssuesState, repoRoot: string): Promise<number> {
  if (manual.result?.kind !== 'ok') {
    return 0
  }
  const [manualRoot, root] = await Promise.all([realOf($, manual.result.data.raiz), realOf($, repoRoot)])

  return manualProblemsAvailable(manual, issues, manualRoot, root)
}

const rowKey = (row: ManualProblemRow): string => `prob:${row.id}`

/** Back from the problems to the issues, the cursor where it was (m, h). */
export async function leaveProblems($: Engine, chosen: View): Promise<void> {
  await patch($, { issuesView: 'issues', problemCursor: chosen.cursor, cursor: issuesCursor, filter: '', isFiltering: false, armed: '' })
}

/** m, or the button: the list of problems, read again; from it, back to the issues. */
export async function toggleProblems($: Engine, ctx: PaneCtx): Promise<void> {
  const { chosen } = ctx

  if (chosen.issuesView === 'manual') {
    await leaveProblems($, chosen)

    return
  }
  issuesCursor = chosen.cursor
  await patch($, { issuesView: 'manual', cursor: chosen.problemCursor, filter: '', isFiltering: false, armed: '' })
  await settleCursor($)
  await refreshProblems($)
}

/** The cursor on a problem of the list: where it was if it is still there, else on the first. */
async function settleCursor($: Engine): Promise<void> {
  const [view, manual] = await Promise.all([readView($), readManual($)])

  if (view.issuesView !== 'manual' || manual.result?.kind !== 'ok') {
    return
  }
  const keys = problemsOf(manual.result.data)
    .filter(row => matchesProblem(row, view.filter))
    .map(rowKey)

  if (keys.length > 0 && !keys.includes(view.cursor)) {
    await patch($, { cursor: keys[0] ?? '' })
  }
}

/** The button's words: how many problems the filter shows without an issue. */
export const bulkLabel = (count: number, isFiltered: boolean): string =>
  count === 1
    ? `criar a issue do problema sem issue${isFiltered ? ' do filtro' : ''}`
    : `criar as issues dos ${count} problemas sem issue${isFiltered ? ' do filtro' : ''}`

/** Between one problem of a batch and the next (change manual-problems-bulk-pacing, D4). */
export const BULK_GAP_MS = 2000
/** The wait after the provider limits what is made, and how many times a problem is tried again. */
export const LIMIT_WAIT_MS = 60_000
export const LIMIT_RETRIES = 3

/** The batch going on: one problem per timer (design D1), so no wait counts in a hook's budget. */
type Batch = {
  rows: ManualProblemRow[]
  forge: Forge
  cwd: string
  /** The problem at hand, from 0. */
  index: number
  made: number
  /** The limited tries again of the problem at hand. */
  retries: number
  /** The last try ran out of time with no issue found: read the links before trying again (D3). */
  isReadDue: boolean
}

// One batch at a time; undefined when none.
let batch: Batch | undefined

const limitedLine = (provider: string, k: number, n: number, r: number) => `o ${provider} limitou a criação: tento ${k} de ${n} de novo em ${LIMIT_WAIT_MS / 1000} s (repetição ${r} de ${LIMIT_RETRIES})`

/**
 * i, twice: the issues of the problems the filter shows that have none, one
 * after the other, as `a` makes them, 2 s apart. The links are read again
 * first. GitHub limiting what is made waits a minute and tries the same
 * problem again; any other failure stops the rest.
 */
export async function createVisible($: Engine, ctx: PaneCtx, count: number): Promise<void> {
  if (batch !== undefined || !(await confirmed($, ctx.chosen, `manual-bulk:${count}`))) {
    return
  }
  const now: Batch = { rows: [], forge: forgeOf({ repo: '' }), cwd: '', index: 0, made: 0, retries: 0, isReadDue: false }

  batch = now
  try {
    await setManualProgress($, 'conferindo as issues já criadas…')
    await refreshManualIssues($)
    const links = await readManualIssues($)
    const why = linksBlockOf(links)

    if (why !== '') {
      $.ui.toast(`${ICON.warn} ${why}`)
      await finish($, now)

      return
    }
    const [view, manual, state] = await Promise.all([readView($), readManual($), readIssues($)])

    if (manual.result?.kind !== 'ok') {
      $.ui.toast(`${ICON.warn} o manual não está disponível`)
      await finish($, now)

      return
    }
    now.rows = problemsOf(manual.result.data).filter(row => matchesProblem(row, view.filter) && links.byId[row.id] === undefined)
    now.forge = forgeOf(state)
    now.cwd = ctx.state.root || (await $.session.cwd())
    if (now.rows.length === 0) {
      await finish($, now)

      return
    }
    await setManualProgress($, `criando 1 de ${now.rows.length}…`)
    later($, now, 0)
  } catch (error) {
    $.ui.toast(`${ICON.warn} ${String(error)}`)
    await finish($, now)
  }
}

/** The next step of this batch, in its own timer; a batch that ended (or a newer one) takes no step. */
function later($: Engine, of: Batch, ms: number): void {
  $.clock.after(ms, () => {
    if (batch === of) {
      void step($, of).catch(async (error: unknown) => {
        $.ui.toast(`${ICON.warn} ${String(error)}`)
        await finish($, of)
      })
    }
  })
}

/** One problem: made, linked by the links read again, tried again later, or the batch stopped. */
async function step($: Engine, of: Batch): Promise<void> {
  const total = of.rows.length
  const row = of.rows[of.index] as ManualProblemRow
  const at = `${of.index + 1} de ${total}`

  if (of.isReadDue) {
    await refreshManualIssues($)
    const links = await readManualIssues($)

    if (links.byId[row.id] !== undefined) {
      // The try that ran out of time made it: linked by its mark, no second one.
      await done($, of)

      return
    }
    if (links.error !== '' && isLimitText(links.error)) {
      await limited($, of)

      return
    }
    const why = linksBlockOf(links)

    if (why !== '') {
      $.ui.toast(`${ICON.warn} parou em ${at}: ${why}`)
      await finish($, of)

      return
    }
    of.isReadDue = false
  }
  await setManualProgress($, `criando ${at}…`)
  const { title, body } = splitIssueText(problemDraft(row))

  if (body.length > MAX_ISSUE_BODY_CHARS - MARK_ROOM) {
    $.ui.toast(`${ICON.warn} parou em ${at}: o corpo passa de ${MAX_ISSUE_BODY_CHARS - MARK_ROOM} caracteres`)
    await finish($, of)

    return
  }
  const made = await createProblemIssue($, of.cwd, of.forge, row.id, row.urgencia, title, body)

  if (batch !== of) {
    // Another batch took over meanwhile: the line is no longer this one's.
    return
  }
  if (made.kind === 'made') {
    await done($, of)

    return
  }
  if (!made.isLimited) {
    $.ui.toast(`${ICON.warn} parou em ${at}: ${CLI_OF[of.forge.kind]}: ${made.error}`)
    await finish($, of)

    return
  }
  of.isReadDue = made.isTimedOut
  await limited($, of)
}

/** The problem at hand has its issue: on to the next, 2 s later, or the end. */
async function done($: Engine, of: Batch): Promise<void> {
  of.made++
  of.index++
  of.retries = 0
  of.isReadDue = false
  if (of.index >= of.rows.length) {
    $.ui.toast(`${ICON.check} ${of.made} ${of.made === 1 ? 'issue criada' : 'issues criadas'}`)
    await finish($, of)

    return
  }
  await setManualProgress($, `criando ${of.index + 1} de ${of.rows.length}…`)
  later($, of, BULK_GAP_MS)
}

/** The provider limited the problem at hand: wait and try again, or stop after the last try. */
async function limited($: Engine, of: Batch): Promise<void> {
  const total = of.rows.length

  if (of.retries >= LIMIT_RETRIES) {
    $.ui.toast(`${ICON.warn} parou em ${of.index + 1} de ${total}: o ${NAME_OF[of.forge.kind]} limitou a criação; i de novo em alguns minutos continua de onde parou`)
    await finish($, of)

    return
  }
  of.retries++
  await setManualProgress($, limitedLine(NAME_OF[of.forge.kind], of.index + 1, total, of.retries))
  later($, of, LIMIT_WAIT_MS)
}

/** The batch is over: the line gone, and the issues and links read again if any was made. */
async function finish($: Engine, of: Batch): Promise<void> {
  if (batch === of) {
    batch = undefined
  }
  await setManualProgress($, '')
  if (of.made > 0) {
    await Promise.all([refreshIssues($), refreshManualIssues($)])
  }
}

/** r in the list: the manual and the links again. */
export async function refreshProblems($: Engine): Promise<void> {
  await Promise.all([refreshManual($), refreshManualIssues($)])
  await settleCursor($)
}

/** The button under the issues that opens the list, with m; nothing when the manual cannot give problems. */
export function problemsButtonOf($: Engine, ctx: PaneCtx, data: ManualData): RenderChildren {
  const { Button, Text } = ctx.ui

  if (data.total <= 0) {
    return undefined
  }
  ctx.tabKey('manual', 'm', 'problemas do manual', () => toggleProblems($, ctx))

  return (
    <Button key="iproblems" plain onPress={() => toggleProblems($, ctx)}>
      <Text color={TONE.link}>
        {ICON.read} problemas do manual ({data.total})
      </Text>
    </Button>
  )
}

export const SEV_COLOR: Record<string, string> = { Crítica: TONE.bad, Alta: TONE.warn, Média: TONE.note, Baixa: TONE.dim }

/** The list of the manual's problems, in place of the issues. */
export function problemsTab($: Engine, ctx: PaneCtx, issues: IssuesState, spec: SpecProject, data: ManualData): RenderChildren {
  const { Box, Text, Button } = ctx.ui
  const { act, chosen, empty, tabKey, width } = ctx
  const back = () => toggleProblems($, ctx)

  tabKey('manual', 'm', 'voltar às issues', back)

  const result = data.manual.result

  if (data.total <= 0 || result?.kind !== 'ok') {
    return (
      <Box flexDirection="column">
        {empty('o manual não está disponível', 'h', 'voltar às issues')}
      </Box>
    )
  }
  const rows = problemsOf(result.data)
  const visible = rows.filter(row => matchesProblem(row, chosen.filter))
  const filter = filterOf($, ctx, typed => rows.filter(row => matchesProblem(row, typed)).map(rowKey), 'filtrar por texto, evidência, módulo ou urgência')
  const keys = visible.map(rowKey)
  // A problem gone from the manual (or the filter): the cursor goes to the first one.
  const cursor = keys.includes(chosen.cursor) ? chosen.cursor : (keys[0] ?? '')
  const current = visible.find(row => rowKey(row) === cursor)
  const scopeOf = (row: ManualProblemRow): DraftScope => ({ issues, spec, problem: { row, linked: data.links.byId[row.id] } })
  const raiz = result.data.raiz

  if (current !== undefined) {
    draftKey($, { ...ctx, chosen: { ...chosen, cursor } }, scopeOf(current))
    tabKey('browse', 'o', 'página do módulo', () => openPage($, raiz, 'modulos', current.arquivo))
  }
  tabKey('filter', 'f', 'filtro', filter.openFilter)

  // The visible problems with no issue yet: i makes them all, twice.
  const missing = visible.filter(row => data.links.byId[row.id] === undefined).length
  const canMake = missing > 0 && linksBlockOf(data.links) === '' && data.links.progress === ''
  const bulk = () => createVisible($, ctx, missing)
  const isBulkArmed = chosen.armed === `manual-bulk:${missing}`

  if (canMake) {
    tabKey('bulk', 'i', 'criar as issues dos visíveis sem issue', bulk)
  }

  const owner = chosen.issueDraftFor.startsWith('manual:') ? rows.find(row => `manual:${row.id}` === chosen.issueDraftFor) : undefined
  const linkOfRow = (row: ManualProblemRow) => data.links.byId[row.id]
  const why = data.links.error !== '' ? data.links.error : data.links.isPartial ? 'mais de 500 issues com o rótulo manual-tecnico: não dá para conferir duplicadas aqui' : ''

  return (
    <Box flexDirection="column">
      <Text color={TONE.link} bold wrap="truncate-end">
        {ICON.read} problemas do manual ({rows.length}) · {issues.repo}
        {data.links.isLoading ? <Text color={TONE.warn}> {ICON.spin}</Text> : ''}
      </Text>
      {why !== '' && (
        <Text key="problems-links-error" color={TONE.bad} wrap="wrap">
          {ICON.warn} {why}
        </Text>
      )}
      {data.links.progress !== '' && (
        <Text key="problems-progress" color={TONE.warn}>
          {ICON.spin} {data.links.progress}
        </Text>
      )}
      {canMake && (
        <Button key="iproblems-bulk" plain onPress={bulk}>
          <Text color={isBulkArmed ? TONE.warn : TONE.link}>
            {ICON.issue}{' '}
            {isBulkArmed
              ? `criar ${missing} ${missing === 1 ? 'issue' : 'issues'} em ${issues.repo}? i de novo`
              : bulkLabel(missing, chosen.filter.trim() !== '')}
          </Text>
        </Button>
      )}
      {filter.line}
      {visible.length === 0 && empty(`nada com «${chosen.filter.trim()}»`)}
      {visible.map(row => {
        const key = rowKey(row)
        const linked = linkOfRow(row)
        const head = `${row.urgencia} · ${row.modulo} · `
        const room = Math.max(1, width - head.length - 2 - (linked === undefined ? 0 : String(linked.number).length + 3))
        const text = row.txt.length > room ? `${row.txt.slice(0, Math.max(1, room - 1))}…` : row.txt

        return (
          <Box key={`prow:${row.id}`} flexDirection="column">
            <Button key={key} plain onPress={act(key, () => patch($, { cursor: key, armed: '' }))}>
              {ctx.sel(key)}
              <Text color={SEV_COLOR[row.urgencia] ?? TONE.fg}>{row.urgencia}</Text>
              <Text color={TONE.dim}> · {row.modulo} · </Text>
              <Text color={TONE.fg} wrap="truncate-end">
                {text}
              </Text>
              {linked !== undefined && <Text color={TONE.link}> #{linked.number}</Text>}
            </Button>
            {row === current && (
              <Box key={`pdetail:${row.id}`} flexDirection="column" paddingLeft={3}>
                <Text color={TONE.dim} wrap="wrap">
                  {row.evid}
                </Text>
                <Text color={TONE.dim} wrap="truncate-end">
                  {row.modulo} · {row.titulo}
                </Text>
                <Text color={linked === undefined ? TONE.dim : TONE.link}>
                  {linked === undefined ? 'sem issue · a nova issue do problema' : `#${linked.number} ${linked.state === 'open' ? 'aberta' : 'fechada'}`}
                </Text>
                {chosen.armed === `manual-dup:${row.id}` && <Text color={TONE.warn}>{draftActions($, ctx, scopeOf(row)).label}</Text>}
              </Box>
            )}
          </Box>
        )
      })}
      {owner !== undefined && draftBoxOf($, ctx, scopeOf(owner), 'manual')}
    </Box>
  )
}
