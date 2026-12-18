// pane/diff.tsx: the Diffs tab: the changed paths with their counts, and one
// diff at a time, colored, with the way back and Helix.
import type { EngineInterface, RenderChildren } from 'claude-code'

import { reviewAsk, toPrompt } from '../agent.js'
import { openHelix } from '../helix.js'
import { ICON } from '../icons.js'
import { patch, refresh } from '../repo.js'
import { TONE } from '../ui-kit.js'
import { statusColor, statusMark } from './context.js'
import type { PaneCtx } from './context.js'
import { cursorFile } from './cursor.js'
import { filterOf } from './filter.js'

type Engine = EngineInterface

/** The color of one diff line: added, removed, or a hunk or file header. */
export const diffLineColor = (line: string): string =>
  line.startsWith('+++') || line.startsWith('---') || line.startsWith('@@') || line.startsWith('diff ') || line.startsWith('index ') || line.startsWith('new file') || line.startsWith('deleted file') || line.startsWith('\\')
    ? TONE.dim
    : line.startsWith('+')
      ? TONE.ok
      : line.startsWith('-')
        ? TONE.bad
        : TONE.fg

/** y and @: the review ask for the file in the prompt, nothing submitted (D10). */
function reviewKeys($: Engine, ctx: PaneCtx, path: string): void {
  const send = () => toPrompt($, reviewAsk(path))
  ctx.tabKey('agent', 'y', 'agente', send)
  if (!ctx.silentKeys.some(one => one.id === 'agent-at')) ctx.silentKeys.push({ id: 'agent-at', hotkey: '@', label: 'agente', press: send })
}

export function diffTab($: Engine, ctx: PaneCtx): RenderChildren {
  const { chosen, state, act, sel, empty, tabKey, noRepo } = ctx
  const { Box, Text, Button } = ctx.ui
  const { holds, openFilter, line: filterLine } = filterOf($, ctx)

  if (!state.isRepo) {
    return noRepo
  }

  if (chosen.diffPath !== '') {
    tabKey('helix', 'e', 'helix', () => openHelix($, state.root, chosen.diffPath))
    reviewKeys($, ctx, chosen.diffPath)
    const lines = state.diff.replace(/\n$/, '').split('\n')

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" columnGap={2}>
          <Button
            key="diff-back"
            plain
            onPress={act('diff-back', async () => {
              await patch($, { diffPath: '' })
              await refresh($)
            })}
          >
            {sel('diff-back')}
            <Text color={TONE.dim}>{ICON.back} voltar</Text>
          </Button>
          <Button
            key="diff-edit"
            plain
            onPress={act('diff-edit', () => openHelix($, state.root, chosen.diffPath))}
          >
            {sel('diff-edit')}
            <Text color={TONE.brand}>{ICON.edit} abrir no helix</Text>
          </Button>
        </Box>
        <Text color={TONE.warn} bold wrap="truncate-start">
          {chosen.diffPath}
        </Text>
        {state.diff.trim() === '' ? (
          empty('Sem diferenças para mostrar.')
        ) : (
          <Box flexDirection="column">
            {lines.map((line, index) => (
              <Text key={`d-${index}`} color={diffLineColor(line)} wrap="truncate-end">
                {line === '' ? ' ' : line}
              </Text>
            ))}
          </Box>
        )}
      </Box>
    )
  }
  const changes = state.changes.filter(change => holds(change.path))
  if (state.changes.length > 0) {
    tabKey('filter', 'f', 'filtro', openFilter)
  }
  if (cursorFile(ctx) !== undefined) {
    tabKey('helix', 'e', 'helix', () => openHelix($, state.root, cursorFile(ctx) ?? ''))
    reviewKeys($, ctx, cursorFile(ctx) ?? '')
  }

  return (
    <Box flexDirection="column">
      {filterLine}
      {state.changes.length === 0 && (
        <Text color={TONE.ok}>{ICON.check} Árvore limpa, nenhum diff para ver.</Text>
      )}
      {state.changes.length > 0 && changes.length === 0 && empty(`nada com «${chosen.filter.trim()}»`)}
      {changes.map(change => (
        <Button
          key={`diff:${change.path}`}
          plain
          onPress={act(`diff:${change.path}`, async () => {
            await patch($, { diffPath: change.path })
            await refresh($)
          })}
        >
          {sel(`diff:${change.path}`)}
          <Text color={statusColor(change)} bold>
            {statusMark(change)}{' '}
          </Text>
          <Text color={TONE.fg}>{change.path}</Text>
          <Text color={TONE.ok}> +{change.added}</Text>
          <Text color={TONE.bad}> -{change.removed}</Text>
        </Button>
      ))}
    </Box>
  )
}
