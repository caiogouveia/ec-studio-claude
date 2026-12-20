// issues/draft.tsx: a new issue from the pane (change create-github-issue;
// on any provider since git-providers), from the Issues sub-tab (`repo`) or from a change
// (Changes and Detalhe). One field: the first line is the title, the rest the
// body. a opens it, filled from INTENT.md for a change; Enter keeps the text
// and arms; the next a, in CODE, publishes with the provider's CLI. An issue made from a
// change has its number added to `issues` in that change's INTENT.md.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { Forge, IssuesState, SpecChange, SpecProject, View } from '../../types'
import { confirmed, disarm, pressing } from '../confirm.js'
import { ICON } from '../icons.js'
import { focusField } from '../mode.js'
import type { PaneCtx } from '../pane/context.js'
import { patch, readView } from '../repo.js'
import { addIssue, issueFromIntent } from '../spec/parse.js'
import { refreshSpec } from '../spec/state.js'
import { TONE } from '../ui-kit.js'
import { MAX_ISSUE_BODY_CHARS, MAX_TITLE_CHARS, failureTitleOf, isLimitText, mentionsOf, splitIssueText } from '../forge/common.js'
import { cliOf, createIssue, ensureLabel, forgeOf } from '../forge/index.js'
import { MARK_ROOM, labelsOf, markOf, problemDraft } from './manual-problems.js'
import type { ManualProblemRow } from './manual-problems.js'
import { ensureIssues, linkManualIssue, readIssues, readManualIssues, refreshIssues, refreshManualIssues } from './state.js'

type Engine = EngineInterface

/** Where a draft comes from: the Issues sub-tab, or a change by its name. */
export const REPO = 'repo'
/** The title shown in the armed label, at most. */
export const LABEL_TITLE_CHARS = 40

/** A problem of the manual the issue is made from, and the issue it already has, if any. */
export type DraftProblem = { row: ManualProblemRow; linked?: { number: number; state: 'open' | 'closed' } }

/** What the new issue is made of here: the issues' state, the project and the change or the manual's problem (neither for `repo`). */
export type DraftScope = { issues: IssuesState; spec: SpecProject; change?: SpecChange; problem?: DraftProblem }

/** The origin of a draft made from a manual's problem. */
export const MANUAL_ORIGIN = 'manual:'
export const isManualOrigin = (origin: string): boolean => origin.startsWith(MANUAL_ORIGIN)

/** Why an issue of a manual's problem cannot be made now (design D7, first): '' when it can. */
export const linksBlockOf = (links: { isLoading: boolean; isRead: boolean; error: string; isPartial: boolean }): string =>
  links.isLoading || !links.isRead
    ? 'conferindo as issues já criadas…'
    : links.error !== ''
      ? 'não consegui conferir as issues já criadas: r tenta de novo'
      : links.isPartial
        ? 'mais de 500 issues com o rótulo manual-tecnico: não dá para conferir duplicadas aqui'
        : ''

// The labels this session has seen, by repository and name (design D6, step 2).
const labelled = new Set<string>()

/**
 * Makes the issue of one problem (design D6, steps 2 to 4): the label made if
 * missing, the mark at the end of the body, the link at once. The caller has
 * already checked the links.
 */
export async function createProblemIssue(
  $: Engine,
  cwd: string,
  forge: Forge,
  id: string,
  urgencia: string,
  title: string,
  body: string,
): Promise<{ kind: 'made'; number: number } | { kind: 'failed'; error: string; isLimited: boolean; isTimedOut: boolean }> {
  const labels = labelsOf(urgencia)
  const repo = `${forge.host}/${forge.repo}`

  for (const label of labels) {
    const seen = `${repo}\n${label.name}`

    if (!labelled.has(seen)) {
      const failed = await ensureLabel($, cwd, forge, label)

      if (failed !== '') {
        // ensureLabel looks again before failing: a label never needs the links read again.
        return { kind: 'failed', error: failed, isLimited: isLimitText(failed), isTimedOut: false }
      }
      labelled.add(seen)
    }
  }
  const made = await createIssue($, cwd, forge, title, `${body}\n\n${markOf(id)}`, labels.map(label => label.name))

  if (made.kind === 'failed') {
    // A label may have gone meanwhile: the next try asks again.
    for (const label of labels) {
      labelled.delete(`${repo}\n${label.name}`)
    }

    return { kind: 'failed', error: made.error, isLimited: made.isLimited, isTimedOut: made.isTimedOut }
  }
  await linkManualIssue($, id, made.number)

  return { kind: 'made', number: made.number }
}

/** Forgets the labels seen: the next publication asks the CLI again (a new session, the tests). */
export const forgetLabels = (): void => labelled.clear()

// An issue being made: every a, from any origin, is let go meanwhile.
let isCreating = false

const NO_TODO = { change: '', number: 0 }

const originOf = (scope: DraftScope): string =>
  scope.problem !== undefined ? `${MANUAL_ORIGIN}${scope.problem.row.id}` : (scope.change?.name ?? REPO)

const cut = (title: string): string => (title.length > LABEL_TITLE_CHARS ? `${title.slice(0, LABEL_TITLE_CHARS)}…` : title)

/** The armed label of publishing: the title cut at 40, the repository, the change, and who the text mentions. */
export const publishLabel = (text: string, repo: string, origin: string): string => {
  const { title, body } = splitIssueText(text)
  const people = mentionsOf(`${title}\n${body}`)

  return `publicar issue "${cut(title)}" em ${repo}${origin === REPO || isManualOrigin(origin) ? '' : ` e ligar a ${origin}`}? a de novo${people.length > 0 ? ` · menciona ${people.join(', ')}` : ''}`
}

/** What the a key and the button say now. */
export const draftLabel = (chosen: Pick<View, 'armed' | 'issueDraft'>, repo: string, origin: string): string =>
  chosen.armed === `issue-new:${origin}`
    ? publishLabel(chosen.issueDraft, repo, origin)
    : chosen.armed === `issue-replace:${origin}`
      ? 'substituir rascunho? a de novo'
      : origin === REPO
        ? 'nova issue'
        : isManualOrigin(origin)
          ? 'nova issue do problema'
          : 'nova issue da change'

/** Why a new issue cannot be made, as the Issues sub-tab says it; '' when it can. */
const blockOf = (state: IssuesState): string =>
  state.failure !== '' && !(state.failure === 'failed' && state.repo !== '')
    ? failureTitleOf(state)
    : state.repo === ''
      ? 'as issues ainda não foram lidas: tecle r'
      : ''

/** The field's text for a change: from its INTENT.md, or its name alone. */
async function textOfChange($: Engine, change: SpecChange): Promise<string> {
  const path = `${change.root}/INTENT.md`
  const intent = (await $.fs.exists(path)) ? await $.fs.read(path).catch(() => undefined) : undefined

  return issueFromIntent(change.name, intent)
}

/**
 * Adds `number` to `issues` in the change's INTENT.md, read again now. False
 * when it is not written: no number, the file open in the Docs edit, no
 * INTENT.md, a form addIssue does not know, or the write failing.
 */
async function linkToChange($: Engine, spec: SpecProject, name: string, number: number): Promise<boolean> {
  const now = await readView($)
  const change = spec.changes.find(one => one.name === name)

  if (number <= 0 || change === undefined || (now.editing && now.specSelected === name && now.specFile === 'INTENT.md')) {
    return false
  }
  try {
    const path = `${change.root}/INTENT.md`

    if (!(await $.fs.exists(path))) {
      return false
    }
    const text = await $.fs.read(path)
    const next = addIssue(text, number)

    if (next === undefined) {
      return false
    }
    if (next !== text) {
      await $.fs.write(path, next)
    }

    return true
  } catch {
    return false
  }
}

/** The new issue's actions for one origin: press (a and the buttons) and keep (Enter in the field). */
export function draftActions($: Engine, ctx: PaneCtx, scope: DraftScope) {
  const { chosen } = ctx
  const origin = originOf(scope)

  const open = async () => {
    await ensureIssues($)
    const state = await readIssues($)
    const block = blockOf(state)

    if (block !== '') {
      $.ui.toast(`${ICON.warn} ${block}`)

      return
    }
    const problem = scope.problem

    if (problem !== undefined) {
      const why = linksBlockOf(await readManualIssues($))

      if (why !== '') {
        $.ui.toast(`${ICON.warn} ${why}`)

        return
      }
      if (problem.linked !== undefined && !(await confirmed($, chosen, `manual-dup:${problem.row.id}`))) {
        return
      }
    }
    const hasOther = chosen.issueDraft.trim() !== '' && chosen.issueDraftFor !== '' && chosen.issueDraftFor !== origin

    if (hasOther && !(await confirmed($, chosen, `issue-replace:${origin}`))) {
      return
    }
    const isSame = chosen.issueDraftFor === origin && chosen.issueDraft.trim() !== ''
    const text = isSame
      ? chosen.issueDraft
      : problem !== undefined
        ? problemDraft(problem.row)
        : scope.change === undefined
          ? ''
          : await textOfChange($, scope.change)

    await patch($, { issueDraft: text, issueDraftFor: origin, armed: '' })
    await focusField($, 'issue-draft')
  }

  const publish = async () => {
    const { title, body } = splitIssueText(chosen.issueDraft)

    if (title === '') {
      $.ui.toast(`${ICON.warn} falta o título`)

      return
    }
    if (isManualOrigin(origin)) {
      const id = origin.slice(MANUAL_ORIGIN.length)

      await publishProblem(id, scope.problem?.row.id === id ? scope.problem.row.urgencia : '', title, body)

      return
    }
    try {
      const state = await readIssues($)
      const cwd = scope.spec.root || ctx.state.root || (await $.session.cwd())
      const made = await createIssue($, cwd, forgeOf(state), title, body)

      if (made.kind === 'failed') {
        await patch($, { armed: '' })
        $.ui.toast(`${ICON.warn} ${cliOf(state)}: ${made.error}`)

        return
      }
      const number = made.number
      const isLinked = origin !== REPO && (await linkToChange($, scope.spec, origin, number))

      await patch($, {
        armed: '',
        issueDraft: '',
        issueDraftFor: '',
        ...(origin === REPO ? {} : { issueTodo: isLinked ? NO_TODO : { change: origin, number } }),
      })
      $.ui.toast(number > 0 ? `${ICON.check} issue #${number} criada` : `${ICON.check} issue criada (o ${cliOf(state)} não disse o número)`)
      if (isLinked) {
        await refreshSpec($)
      }
      await refreshIssues($)
      const now = await readView($)

      if (origin === REPO && number > 0 && now.tab === 'spec' && now.subtab === 'issues') {
        await patch($, { cursor: `issue:${number}`, filter: '', isFiltering: false })
      }
    } catch (error) {
      $.ui.toast(`${ICON.warn} ${String(error)}`)
    }
  }

  // An issue of a manual's problem (design D6): the links read again, the
  // label made if missing, the mark at the end of the body.
  const publishProblem = async (id: string, urgencia: string, title: string, body: string) => {
    try {
      await refreshManualIssues($)
      const links = await readManualIssues($)
      const why = linksBlockOf(links)
      const had = links.byId[id]

      if (why !== '' || had !== undefined) {
        await patch($, { armed: '' })
        $.ui.toast(`${ICON.warn} ${had !== undefined ? `já tem #${had.number}` : why}`)

        return
      }
      const state = await readIssues($)
      const cwd = scope.spec.root || ctx.state.root || (await $.session.cwd())
      const made = await createProblemIssue($, cwd, forgeOf(state), id, urgencia, title, body)

      if (made.kind === 'failed') {
        await patch($, { armed: '' })
        $.ui.toast(`${ICON.warn} ${cliOf(state)}: ${made.error}`)

        return
      }
      await patch($, { armed: '', issueDraft: '', issueDraftFor: '' })
      $.ui.toast(made.number > 0 ? `${ICON.check} issue #${made.number} criada` : `${ICON.check} issue criada (o ${cliOf(state)} não disse o número)`)
      await Promise.all([refreshIssues($), refreshManualIssues($)])
    } catch (error) {
      $.ui.toast(`${ICON.warn} ${String(error)}`)
    }
  }

  const press = async () => {
    if (isCreating) {
      return
    }
    if (chosen.armed === `issue-new:${origin}` && chosen.issueDraftFor === origin) {
      // Taken before the first await, so a press meanwhile finds it.
      isCreating = true

      try {
        await disarm($)
        await publish()
      } finally {
        isCreating = false
      }

      return
    }
    await open()
  }

  // Enter keeps the text and arms publishing: only the next a, in CODE, sends it.
  const keep = async (typed: string) => {
    const bodyLimit = MAX_ISSUE_BODY_CHARS - (isManualOrigin(chosen.issueDraftFor || origin) ? MARK_ROOM : 0)

    await patch($, { issueDraft: typed })
    await ctx.backToCode('idraft')
    const { title, body } = splitIssueText(typed)

    if (title === '') {
      $.ui.toast(`${ICON.warn} falta o título`)
    } else if (title.length > MAX_TITLE_CHARS) {
      $.ui.toast(`${ICON.warn} o título passa de ${MAX_TITLE_CHARS} caracteres (${title.length})`)
    } else if (body.length > bodyLimit) {
      $.ui.toast(`${ICON.warn} o corpo passa de ${bodyLimit} caracteres (${body.length})`)
    } else {
      pressing('a')
      await confirmed($, { ...chosen, armed: '' }, `issue-new:${chosen.issueDraftFor || origin}`)
    }
  }

  const dup = scope.problem?.linked
  const label = dup !== undefined && chosen.armed === `manual-dup:${scope.problem?.row.id}` ? `já tem #${dup.number}: nova issue? a de novo` : draftLabel(chosen, scope.issues.repo, origin)

  return { origin, press, keep, label }
}

/** The a key of the new issue, for this origin. */
export function draftKey($: Engine, ctx: PaneCtx, scope: DraftScope): void {
  const actions = draftActions($, ctx, scope)

  ctx.tabKey('issue-new', 'a', actions.label, actions.press)
}

/**
 * The field of the draft, where it was opened: the Issues sub-tab for `repo`,
 * Changes and Detalhe for a change. Its head is a button that presses a,
 * out of j/k like the buttons of an issue.
 */
export function draftBoxOf($: Engine, ctx: PaneCtx, scope: DraftScope, where: 'repo' | 'change' | 'manual'): RenderChildren {
  const { Box, Button, Text, Input } = ctx.ui
  const { chosen } = ctx
  const owner = chosen.issueDraftFor
  const isManual = isManualOrigin(owner)
  const change = owner === REPO || isManual ? undefined : scope.spec.changes.find(one => one.name === owner)

  // The field of a problem shows in the manual's list, under the problem it is for.
  if (owner === '' || (where === 'repo') !== (owner === REPO) || (where === 'manual') !== isManual || (where === 'change' && change === undefined)) {
    return undefined
  }
  if (where === 'manual' && scope.problem?.row.id !== owner.slice(MANUAL_ORIGIN.length)) {
    return undefined
  }
  const own: DraftScope = { ...scope, change }
  const actions = draftActions($, ctx, own)
  const isArmed = chosen.armed === `issue-new:${owner}`

  return (
    <Box key="idraft-box" flexDirection="column" marginTop={1}>
      <Button key="idraft" plain onPress={actions.press}>
        <Text color={isArmed ? TONE.warn : TONE.dim} bold={isArmed} wrap="wrap">
          {ICON.issue} {isArmed ? actions.label : owner === REPO ? `issue nova em ${scope.issues.repo}` : isManual ? `issue nova do problema em ${scope.issues.repo}` : `issue nova de ${owner}`}
        </Text>
      </Button>
      <Input
        key="issue-draft"
        rows={6}
        value={chosen.issueDraft}
        placeholder="título na primeira linha, depois o corpo"
        submitLabel="guardar"
        onSubmit={value => {
          void actions.keep(value)
        }}
      />
    </Box>
  )
}

/** The fixed line of an issue made from `change` whose number INTENT.md still lacks. */
export function todoLineOf(ctx: PaneCtx, change: SpecChange): RenderChildren {
  const { Text } = ctx.ui
  const { change: name, number } = ctx.chosen.issueTodo

  if (name !== change.name || (number > 0 && change.issues.includes(number))) {
    return undefined
  }

  return (
    <Text key={`itodo:${name}`} color={TONE.warn} wrap="wrap">
      {ICON.warn} {number > 0 ? `#${number} criada: acrescente ${number} em issues do INTENT.md` : 'issue criada sem número: confira issues do INTENT.md'}
    </Text>
  )
}
