// spec/detail.tsx: the Detalhe sub-tab: the selected change's goal, what it
// waits for, its issues and branch, its progress, its artifacts (each with a
// file opens it in Docs), its review and its tasks (finished sections folded).
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { Task } from '../../types'
import { ICON } from '../icons.js'
import { draftBoxOf, draftKey, todoLineOf } from '../issues/draft.js'
import { forgeOf, openInBrowser } from '../forge/index.js'
import { patch } from '../repo.js'
import type { PaneCtx } from '../pane/context.js'
import { ensureManual } from '../project/manual.js'
import { TONE } from '../ui-kit.js'
import { blockersOf, branchOfChange } from './actions.js'
import { isRunning } from './state.js'
import type { SpecView } from './tab.js'
import { actionsOf, artifactColor, artifactMark, changeKeys, draftScopeOf, filesOf, reconcileButtonOf, reconcileKey } from './tab.js'

type Engine = EngineInterface

/** The task rows drawn at most; the rest are counted. */
export const MAX_TASK_ROWS = 40

type TaskRow = { key: string; text: string; color: string; bold?: boolean }

/** The tasks as rows, a section with every box ticked folded into its heading. */
export const taskRowsOf = (tasks: readonly Task[]): TaskRow[] => {
  const rows: TaskRow[] = []
  const sections: { heading: Task | undefined; items: Task[] }[] = []

  for (const task of tasks) {
    if (task.isHeading || sections.length === 0) {
      sections.push({ heading: task.isHeading ? task : undefined, items: [] })
    }
    if (!task.isHeading) {
      sections[sections.length - 1]?.items.push(task)
    }
  }
  for (const [index, part] of sections.entries()) {
    const finished = part.items.filter(item => item.isDone).length
    const isFinished = part.items.length > 0 && finished === part.items.length

    if (part.heading !== undefined) {
      rows.push({
        key: `h${index}`,
        text: `${isFinished ? ICON.check : ICON.dot} ${part.heading.text}  ${finished}/${part.items.length}`,
        color: isFinished ? TONE.ok : TONE.fg,
        bold: !isFinished,
      })
    }
    if (!isFinished) {
      for (const [at, item] of part.items.entries()) {
        rows.push({
          key: `t${index}.${at}`,
          text: `  ${item.isDone ? ICON.check : ICON.open} ${item.text}`,
          color: item.isDone ? TONE.dim : TONE.fg,
        })
      }
    }
  }

  return rows
}

export function detailOf($: Engine, ctx: PaneCtx, view: SpecView): RenderChildren {
  const { Box, Text, Button, Progress } = ctx.ui
  const { act, sel, empty, state } = ctx
  const { current, spec, now, at } = view

  changeKeys(ctx, view)
  reconcileKey(ctx, view)
  if (current === undefined) {
    return empty('Nenhuma change ativa.', 'n', 'nova change')
  }
  draftKey($, ctx, draftScopeOf(view))
  const blockers = blockersOf(current, spec)
  const isOn = isRunning(current.name, now, at)
  const done = current.totalTasks > 0 && current.completedTasks === current.totalTasks
  const taskRows = taskRowsOf(current.tasks)
  const branch = branchOfChange(current.name)
  const hasBranch = state.branch === branch || state.branches.includes(branch)
  const section = (title: string) => (
    <Box marginTop={1}>
      <Text color={TONE.dim} bold>
        {title}
      </Text>
    </Box>
  )
  // An artifact row with a file opens it in Docs.
  const artifactRow = (id: string, row: RenderChildren) =>
    filesOf(current, id).length > 0 ? (
      <Button key={`artifact:${id}`} plain onPress={act(`artifact:${id}`, () => view.openArtifact(id))}>
        {sel(`artifact:${id}`)}
        {row}
      </Button>
    ) : (
      <Box key={`artifact-row:${id}`} flexDirection="row">
        {'  '}
        {row}
      </Box>
    )
  return (
    <Box flexDirection="column">
      <Text color={isOn ? TONE.ok : TONE.brand} bold wrap="truncate-end">
        {ICON.changes} {current.name}
      </Text>
      <Text color={TONE.dim} wrap="truncate-end">
        {current.schema} · {current.status}
        {isOn ? ` · ${ICON.dot} ${now.what}` : ''}
      </Text>
      {current.hasIntent ? (
        <Text key="intent-line" color={TONE.fg} wrap="wrap">
          {ICON.intent} {current.intent || 'INTENT.md sem objetivo'}
        </Text>
      ) : (
        <Text color={TONE.bad}>{ICON.intent} sem INTENT.md (rode /ec-studio:intent)</Text>
      )}
      {current.dependsOn.length > 0 && (
        <Text color={blockers.length > 0 ? TONE.bad : TONE.link} wrap="wrap">
          {blockers.length > 0 ? ICON.lock : ICON.link} depende de {current.dependsOn.join(', ')}
        </Text>
      )}
      {current.issues.map(number => {
        const open = view.issues.issues.find(issue => issue.number === number)
        const alone = view.issues.linked[String(number)]
        const state = open !== undefined ? 'open' : (alone?.state ?? '')
        const title = open?.title ?? alone?.title ?? ''
        const key = `dissue:${number}`
        const words = state === 'closed' ? ' fechada' : state === 'missing' ? ' não encontrada' : ''

        return (
          <Button
            key={key}
            plain
            onPress={act(key, async () => {
              if (state === 'open') {
                await patch($, { subtab: 'issues', issuesView: 'issues', cursor: `issue:${number}`, armed: '', filter: '', isFiltering: false })
                void ensureManual($)
              } else if (state === 'closed' && view.issues.repo !== '') {
                // Not waited on: the CLI may wait on the browser it starts.
                void openInBrowser($, view.spec.root, forgeOf(view.issues), number)
              }
            })}
          >
            {sel(key)}
            <Text color={state === 'open' ? TONE.link : state === '' ? TONE.fg : TONE.dim} wrap="truncate-end">
              {ICON.issue} #{number}
              {title === '' ? '' : ` ${title}`}
              {words}
            </Text>
          </Button>
        )
      })}
      {current.badIssues.length > 0 && (
        <Text key="bad-issues" color={TONE.warn} wrap="wrap">
          {ICON.warn} `issues` do INTENT.md ignorou: {current.badIssues.join(', ')} (só números de issue)
        </Text>
      )}
      {(current.badAlerts ?? []).length > 0 && (
        <Text key="bad-alerts" color={TONE.warn} wrap="wrap">
          {ICON.warn} `alerts` do INTENT.md ignorou: {current.badAlerts.join(', ')} (só dependabot#n, code-scanning#n ou secret-scanning#n)
        </Text>
      )}
      {todoLineOf(ctx, current)}
      {hasBranch && (
        <Text key="branch-line" color={TONE.git} wrap="truncate-end">
          {ICON.branch} {branch}
          {state.branch === branch ? ' · atual' : ''}
        </Text>
      )}
      <Box marginTop={1}>
        <Progress
          label="tarefas"
          value={current.completedTasks}
          max={Math.max(1, current.totalTasks)}
          valueText={`${current.completedTasks}/${current.totalTasks}`}
        />
      </Box>

      {section('Artefatos')}
      {artifactRow(
        'intent',
        <Text color={current.hasIntent ? TONE.ok : TONE.bad}>
          {current.hasIntent ? ICON.check : ICON.cross} intent
        </Text>,
      )}
      {current.artifacts.map(artifact =>
        artifactRow(
          artifact.id,
          <Text key={`artifact-line:${artifact.id}`} color={artifactColor(artifact.status)} wrap="truncate-end">
            {artifactMark(artifact.status)} {artifact.id}
            {artifact.requires.length > 0 ? <Text color={TONE.dim}> ⇐ {artifact.requires.join(', ')}</Text> : ''}
          </Text>,
        ),
      )}
      {artifactRow(
        'review',
        <Text color={!current.review.exists ? TONE.dim : current.review.open > 0 ? TONE.note : TONE.ok}>
          {current.review.exists ? (current.review.open > 0 ? ICON.review : ICON.check) : ICON.open} review
          {current.review.exists
            ? ` ${current.review.answered} respondida(s), ${current.review.open} aberta(s)`
            : ' ainda não revisada'}
        </Text>,
      )}
      {current.review.openQuestions.map((question, index) => (
        <Text key={`q${index}`} color={TONE.note} wrap="wrap">
          {'    '}? {question}
        </Text>
      ))}

      {actionsOf(ctx, view)}
      {reconcileButtonOf(ctx, view)}
      {draftBoxOf($, ctx, draftScopeOf(view), 'change')}

      {section(`Tarefas ${done ? ICON.check : ''}`)}
      {taskRows.length === 0 && empty('tasks.md ainda não existe.')}
      {taskRows.slice(0, MAX_TASK_ROWS).map(row => (
        <Text key={row.key} color={row.color} bold={row.bold === true} wrap="truncate-end">
          {row.text}
        </Text>
      ))}
      {taskRows.length > MAX_TASK_ROWS && <Text color={TONE.dim}>… mais {taskRows.length - MAX_TASK_ROWS} linha(s)</Text>}
    </Box>
  )
}
