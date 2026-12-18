// pane/conflicts.tsx: the part of the Git tab for an operation that stopped
// (continue, skip in a rebase, abort) and for conflicted files (helix, ours,
// theirs, agent, resolved).
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { Change } from '../../types'
import { conflictAsk, mergeReviewAsk, resolveAllAsk, toPrompt } from '../agent.js'
import { abort as abortOp, gitIn, readSides, hasConflictMarkers, keepSide, markResolved, proceed as proceedOp, readOperation, skip as skipOp } from '../git.js'
import type { Ran } from '../git.js'
import { openHelix } from '../helix.js'
import { ICON } from '../icons.js'
import { basename, join } from '../paths.js'
import { confirmed } from '../confirm.js'
import { busy, fail } from '../repo.js'
import { TONE } from '../ui-kit.js'
import type { PaneCtx } from './context.js'
import type { MessageField } from './stash.js'
import { isOnTree } from './trees.js'

type Engine = EngineInterface

/**
 * A merge that stops on a conflict is not a failure to tell: the tab shows the
 * conflicts and the way out. True when `ran` failed (told one way or the other).
 */
export async function toldConflicts($: Engine, root: string, what: string, ran: Ran): Promise<boolean> {
  if (ran.exitCode === 0) {
    return false
  }
  if ((await readOperation(gitIn($, root), path => $.fs.exists(path), root)) !== '') {
    $.ui.toast(`${ICON.warn} ${what} parou em conflitos: resolva na aba Git`)

    return true
  }
  fail($, what, ran)

  return true
}

/**
 * The band of an operation that waits (merge, rebase, cherry-pick, revert),
 * with continue (o) and abort (z, twice), and a row per conflicted file:
 * Helix, ours, theirs (two presses each) and resolved. Conflicts outside an
 * operation (a stash pop, an apply) get rows too.
 */
export function conflictsOf(
  $: Engine,
  ctx: PaneCtx,
  conflicts: readonly Change[],
  field: MessageField,
): { operationBox: RenderChildren; looseConflicts: RenderChildren } {
  const { chosen, state, act, sel, tabKey } = ctx
  const { Box, Text, Button } = ctx.ui
  const operation = state.operation

  // Continue takes git's own message: an editor would hang the pane.
  const proceed = () =>
    busy($, `continuando ${operation}…`, async () => {
      if (conflicts.length > 0) {
        $.ui.toast(`${ICON.warn} ainda há ${conflicts.length} conflito(s)`)

        return
      }
      // The field's words only when written or made while the merge waited (D8).
      const message = field.text().trim()
      const isFieldsMessage = operation === 'merge' && chosen.messageOp === 'merge' && message !== ''
      const ran = isFieldsMessage ? await gitIn($, state.root)(['commit', '-m', message], 120000) : await proceedOp(gitIn($, state.root), operation)

      if (isFieldsMessage && ran.exitCode === 0) {
        await field.clear()
      }
      if (!(await toldConflicts($, state.root, operation, ran))) {
        $.ui.toast(`${ICON.check} ${operation} concluído`)
      }
    })

  // Skip: only a rebase has a commit to leave out.
  const skipCommit = () =>
    busy($, 'pulando o commit…', async () => {
      const ran = await skipOp(gitIn($, state.root), operation)

      if (!(await toldConflicts($, state.root, operation, ran))) {
        $.ui.toast(`${ICON.check} commit pulado`)
      }
    })

  const abort = async () => {
    if (!(await confirmed($, chosen, 'abort'))) {
      return
    }
    await busy($, `abortando ${operation}…`, async () => {

      if (!fail($, `${operation} --abort`, await abortOp(gitIn($, state.root), operation))) {
        $.ui.toast(`${ICON.stop} ${operation} abortado`)
      }
    })
  }

  // Keeps one side whole, on a second press. A side that deleted the file
  // keeps the deletion.
  const keep = (change: Change, side: 'ours' | 'theirs') => async () => {
    if (!(await confirmed($, chosen, `${side}:${change.path}`))) {
      return
    }
    await busy($, side === 'ours' ? 'mantendo o nosso…' : 'mantendo o deles…', async () => {
      const kept = await keepSide(gitIn($, state.root), change, side)

      fail($, kept.step === 'add' ? 'git add' : 'git checkout', kept.ran)
    })
  }

  // Marks it resolved only once no conflict marker is left in it.
  const resolved = (change: Change) =>
    busy($, 'marcando resolvido…', async () => {
      const file = join(state.root, change.path)
      let text = ''

      try {
        text = (await $.fs.exists(file)) ? await $.fs.read(file) : ''
      } catch {
        text = ''
      }
      if (hasConflictMarkers(text)) {
        $.ui.toast(`${ICON.warn} ${basename(change.path)} ainda tem marcadores de conflito`)

        return
      }
      fail($, 'git add', await markResolved(gitIn($, state.root), change.path))
    })

  // The agent on the whole operation (D7): its sides read by the press, with busy.
  const readGitFile = async (name: string) => {
    const at = (await gitIn($, state.root)(['rev-parse', '--git-path', name])).stdout.trim()
    const path = at.startsWith('/') ? at : join(state.root, at)

    try {
      return at !== '' && (await $.fs.exists(path)) ? await $.fs.read(path) : ''
    } catch {
      return ''
    }
  }
  const resolveAll = () =>
    busy($, 'lendo os lados…', async () => {
      const sides = await readSides(gitIn($, state.root), operation, state.branch, readGitFile)

      if (sides !== undefined) {
        await toPrompt($, resolveAllAsk(sides, conflicts.map(change => change.path)))
      }
    })
  const review = () =>
    busy($, 'lendo os lados…', async () => {
      const sides = await readSides(gitIn($, state.root), 'merge', state.branch, readGitFile)

      if (sides?.op === 'merge') {
        await toPrompt($, mergeReviewAsk(sides.ours, sides.theirs))
      }
    })
  const canResolveAll = operation !== '' && conflicts.length > 0
  const canReview = operation === 'merge' && conflicts.length === 0
  // y off the file rows (D1): every conflict, else the merge's review; a file row's y is its own.
  if (!/^(tree|staged|c-[a-z]+):/.test(chosen.cursor)) {
    if (canResolveAll) tabKey('agent', 'y', 'agente: tudo', resolveAll)
    else if (canReview) tabKey('agent', 'y', 'agente: revisar', review)
  }

  const armedLabel = (key: string, words: string) => (chosen.armed === key ? `${words}? l de novo` : words)
  const conflictRow = (change: Change) => (
    <Box key={`conflict:${change.path}`} flexDirection="column">
      <Text color={TONE.bad} bold wrap="truncate-start">
        {ICON.warn} {change.x}
        {change.y} {change.path}
      </Text>
      <Box flexDirection="row" columnGap={2} flexWrap="wrap" marginLeft={2}>
        <Button
          key={`c-edit:${change.path}`}
          plain
          onPress={act(`c-edit:${change.path}`, () => openHelix($, state.root, change.path))}
        >
          {sel(`c-edit:${change.path}`)}
          <Text color={TONE.brand}>{ICON.edit} helix</Text>
        </Button>
        <Button key={`c-ours:${change.path}`} plain onPress={act(`c-ours:${change.path}`, keep(change, 'ours'))}>
          {sel(`c-ours:${change.path}`)}
          <Text color={chosen.armed === `ours:${change.path}` ? TONE.warn : TONE.link} bold={chosen.armed === `ours:${change.path}`}>
            {armedLabel(`ours:${change.path}`, 'nosso')}
          </Text>
        </Button>
        <Button
          key={`c-theirs:${change.path}`}
          plain
          onPress={act(`c-theirs:${change.path}`, keep(change, 'theirs'))}
        >
          {sel(`c-theirs:${change.path}`)}
          <Text color={chosen.armed === `theirs:${change.path}` ? TONE.warn : TONE.git} bold={chosen.armed === `theirs:${change.path}`}>
            {armedLabel(`theirs:${change.path}`, 'deles')}
          </Text>
        </Button>
        <Button
          key={`c-agent:${change.path}`}
          plain
          onPress={act(`c-agent:${change.path}`, () => toPrompt($, conflictAsk(change.path, operation)))}
        >
          {sel(`c-agent:${change.path}`)}
          <Text color={TONE.link}>{ICON.magic} agente</Text>
        </Button>
        <Button key={`c-done:${change.path}`} plain onPress={act(`c-done:${change.path}`, () => resolved(change))}>
          {sel(`c-done:${change.path}`)}
          <Text color={TONE.ok}>{ICON.check} resolvido</Text>
        </Button>
      </Box>
    </Box>
  )

  const operationBox =
    operation === '' ? null : (
      <Box flexDirection="column" marginBottom={1}>
        <Text color={TONE.warn} bold>
          {ICON.merge} {operation} em andamento
          {conflicts.length > 0 ? ` · ${conflicts.length} conflito(s)` : ' · sem conflitos'}
        </Text>
        {conflicts.map(conflictRow)}
        <Box flexDirection="row" columnGap={2} flexWrap="wrap">
          <Button key="op-continue" plain onPress={act('op-continue', proceed)}>
            {sel('op-continue')}
            <Text color={conflicts.length > 0 ? TONE.dim : TONE.ok} bold>
              {ICON.play} continuar
            </Text>
          </Button>
          {canResolveAll && (
            <Button key="op-agent-all" plain onPress={act('op-agent-all', resolveAll)}>
              {sel('op-agent-all')}
              <Text color={TONE.link}>{ICON.magic} agente: resolver tudo</Text>
            </Button>
          )}
          {canReview && (
            <Button key="op-agent-review" plain onPress={act('op-agent-review', review)}>
              {sel('op-agent-review')}
              <Text color={TONE.link}>{ICON.magic} agente: revisar</Text>
            </Button>
          )}
          {operation === 'rebase' && (
            <Button key="op-skip" plain onPress={act('op-skip', skipCommit)}>
              {sel('op-skip')}
              <Text color={TONE.warn}>pular</Text>
            </Button>
          )}
          <Button key="op-abort" plain onPress={act('op-abort', abort)}>
            {sel('op-abort')}
            <Text color={TONE.bad} bold={chosen.armed === 'abort'}>
              {ICON.stop} {chosen.armed === 'abort' ? 'abortar? z de novo' : 'abortar'}
            </Text>
          </Button>
        </Box>
      </Box>
    )

  // Conflicts outside an operation (a stash pop, an apply) still get rows.
  const looseConflicts =
    operation === '' && conflicts.length > 0 ? (
      <Box flexDirection="column" marginBottom={1}>
        <Text color={TONE.bad} bold>
          {ICON.warn} Conflitos ({conflicts.length})
        </Text>
        {conflicts.map(conflictRow)}
      </Box>
    ) : null

  // The operation's two letters, only while one waits.
  if (operation !== '') {
    tabKey('continue', 'o', 'continuar', proceed)
    // On a worktree's row z removes it (trees.tsx); anywhere else it aborts.
    if (!isOnTree(chosen.cursor)) {
      tabKey('abort', 'z', chosen.armed === 'abort' ? 'abortar? z de novo' : 'abortar', abort)
    }
  }

  return { operationBox, looseConflicts }
}
