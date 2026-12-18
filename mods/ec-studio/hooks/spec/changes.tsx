// spec/changes.tsx: the Changes sub-tab: the active changes, the running one
// first, each with its task bar, artifact chips, review state, lock and
// linked issues; the filter (f) and the field of a new change (n).
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { SpecChange } from '../../types'
import { ICON } from '../icons.js'
import type { PaneCtx } from '../pane/context.js'
import { TONE } from '../ui-kit.js'
import { blockersOf } from './actions.js'
import { isRunning } from './state.js'
import type { SpecView } from './tab.js'
import { actionsOf, artifactColor, bar, changeKeys, reconcileKey } from './tab.js'

type Engine = EngineInterface

/** `I P S D T`: INTENT.md, then each artifact by its first letter, colored by its state. */
export function chipsOf(ctx: PaneCtx, change: SpecChange): RenderChildren {
  const { Text } = ctx.ui

  return (
    <Text>
      <Text color={change.hasIntent ? TONE.ok : TONE.bad}>I</Text>
      {change.artifacts.map(artifact => (
        <Text color={artifactColor(artifact.status)}>{(artifact.id[0] ?? '?').toUpperCase()}</Text>
      ))}
    </Text>
  )
}

/** `?N` open questions, `?✓` reviewed, `?–` not reviewed. */
export function reviewChipOf(ctx: PaneCtx, change: SpecChange): RenderChildren {
  const { Text } = ctx.ui

  return !change.review.exists ? (
    <Text color={TONE.dim}> {ICON.review}–</Text>
  ) : change.review.open > 0 ? (
    <Text color={TONE.note} bold>
      {' '}
      {ICON.review}
      {change.review.open}
    </Text>
  ) : (
    <Text color={TONE.ok}>
      {' '}
      {ICON.review}
      {ICON.check}
    </Text>
  )
}

/** The issues INTENT.md links, as `#12 #15`. */
export const issuesText = (change: SpecChange): string => change.issues.map(issue => `#${issue}`).join(' ')

export function changesOf($: Engine, ctx: PaneCtx, view: SpecView): RenderChildren {
  const { Box, Text, Button, Input } = ctx.ui
  const { act, sel, empty, width, tabKey, chosen } = ctx
  const { changes, visible, current, now, at, spec, filter } = view

  changeKeys(ctx, view)
  if (current !== undefined) {
    tabKey('archive', 'z', view.isArmed('archive') ? 'arquivar? z de novo' : 'arquivar', view.archive)
  }
  reconcileKey(ctx, view)
  if (changes.length > 0) {
    tabKey('filter', 'f', 'filtro', filter.openFilter)
  }
  tabKey('insert', 'i', 'campo', view.newChange)

  return (
    <Box flexDirection="column">
      {filter.line}
      {changes.length === 0 && empty('Nenhuma change ativa.', 'n', 'nova change')}
      {changes.length > 0 && visible.length === 0 && empty(`nada com «${chosen.filter.trim()}»`)}
      {visible.map(change => {
        const isOn = isRunning(change.name, now, at)
        const blockers = blockersOf(change, spec)
        const key = `change:${change.name}`

        return (
          <Box key={`row:${change.name}`} flexDirection="column" marginBottom={1}>
            <Button key={key} plain onPress={act(key, () => view.choose(change.name))}>
              {sel(key)}
              <Text color={isOn ? TONE.ok : change.name === current?.name ? TONE.brand : TONE.fg} bold>
                {change.name}
              </Text>
              {isOn ? <Text color={TONE.ok}> {ICON.dot}</Text> : ''}
              {blockers.length > 0 ? <Text color={TONE.bad}> {ICON.lock}</Text> : ''}
              {change.issues.length > 0 ? (
                <Text color={TONE.link}>
                  {' '}
                  {ICON.issue} {issuesText(change)}
                </Text>
              ) : (
                ''
              )}
            </Button>
            <Box flexDirection="row" columnGap={1} marginLeft={2}>
              <Text color={change.totalTasks > 0 && change.completedTasks === change.totalTasks ? TONE.ok : TONE.warn}>
                {bar(change.completedTasks, change.totalTasks)}
              </Text>
              <Text color={TONE.dim}>
                {change.completedTasks}/{change.totalTasks}
              </Text>
              {chipsOf(ctx, change)}
              {reviewChipOf(ctx, change)}
            </Box>
            {isOn && (
              <Text color={TONE.ok} wrap="truncate-end">
                {'  '}
                {ICON.bolt} {now.what}
              </Text>
            )}
          </Box>
        )
      })}
      {current !== undefined && actionsOf(ctx, view)}
      <Text color={TONE.dim} wrap="clip">
        {'─'.repeat(width)}
      </Text>
      <Button key="new-focus" plain onPress={act('new-focus', view.newChange)}>
        {sel('new-focus')}
        <Text color={TONE.brand}>{ICON.plus} nova change (INTENT.md + proposta)</Text>
      </Button>
      <Input
        key="new-change"
        rows={3}
        placeholder="o que você quer construir?"
        submitLabel="propor"
        onSubmit={value => {
          void view.propose(value)
        }}
      />
    </Box>
  )
}
