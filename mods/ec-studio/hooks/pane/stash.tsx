// pane/stash.tsx: the Stash section of the Git tab (w keeps the changes, or
// pops the newest on a clean tree; each entry applies, pops or is dropped
// with two presses) and the branch's last commits, the unpushed ones marked.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { StashEntry } from '../../types'
import * as ops from '../git.js'
import { gitIn } from '../git.js'
import { ICON } from '../icons.js'
import { confirmed } from '../confirm.js'
import { busy, fail } from '../repo.js'
import { TONE } from '../ui-kit.js'
import type { PaneCtx } from './context.js'
import { toldConflicts } from './conflicts.js'

type Engine = EngineInterface

export function stashOf($: Engine, ctx: PaneCtx): RenderChildren {
  const { chosen, state, act, sel, tabKey } = ctx
  const { Box, Text, Button } = ctx.ui
  const git = gitIn($, state.root)

  const keep = () =>
    busy($, 'guardando no stash…', async () => {
      if (!fail($, 'stash', await ops.stashPush(git))) {
        $.ui.toast(`${ICON.check} mudanças guardadas no stash`)
      }
    })
  const pop = (ref?: string) =>
    busy($, 'recuperando do stash…', async () => {
      const ran = await ops.stashPop(git, ref)

      if (!(await toldConflicts($, state.root, 'stash pop', ran))) {
        $.ui.toast(`${ICON.check} stash recuperado`)
      }
    })
  const apply = (ref: string) =>
    busy($, 'aplicando o stash…', async () => {
      const ran = await ops.stashApply(git, ref)

      if (!(await toldConflicts($, state.root, 'stash apply', ran))) {
        $.ui.toast(`${ICON.check} ${ref} aplicado (continua no stash)`)
      }
    })
  const drop = (entry: StashEntry) => async () => {
    if (!(await confirmed($, chosen, `sd:${entry.ref}`))) {
      return
    }
    await busy($, 'descartando o stash…', async () => {
      if (!fail($, 'stash drop', await ops.stashDrop(git, entry.ref))) {
        $.ui.toast(`${ICON.trash} ${entry.ref} descartado`)
      }
    })
  }

  // w: with changes, keep them; on a clean tree, pop the newest.
  const hasChanges = state.changes.length > 0
  if (hasChanges) {
    tabKey('stash', 'w', 'stash', keep)
  } else if (state.stashes.length > 0) {
    tabKey('stash', 'w', 'stash pop', () => pop())
  }
  if (state.stashes.length === 0) {
    return undefined
  }

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color={TONE.note} bold>
        {ICON.dot} Stash ({state.stashes.length})
      </Text>
      {state.stashes.map(entry => {
        const isArmed = chosen.armed === `sd:${entry.ref}`

        return (
          <Box key={`stash:${entry.ref}`} flexDirection="column">
            <Text color={TONE.fg} wrap="truncate-end">
              <Text color={TONE.dim}>{entry.ref} </Text>
              {entry.message}
            </Text>
            <Box flexDirection="row" columnGap={2} marginLeft={2}>
              <Button key={`sa:${entry.ref}`} plain onPress={act(`sa:${entry.ref}`, () => apply(entry.ref))}>
                {sel(`sa:${entry.ref}`)}
                <Text color={TONE.link}>aplicar</Text>
              </Button>
              <Button key={`sp:${entry.ref}`} plain onPress={act(`sp:${entry.ref}`, () => pop(entry.ref))}>
                {sel(`sp:${entry.ref}`)}
                <Text color={TONE.link}>pop</Text>
              </Button>
              <Button key={`sd:${entry.ref}`} plain onPress={act(`sd:${entry.ref}`, drop(entry))}>
                {sel(`sd:${entry.ref}`)}
                <Text color={isArmed ? TONE.warn : TONE.bad} bold={isArmed}>
                  {isArmed ? 'descartar? l de novo' : 'descartar'}
                </Text>
              </Button>
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}

/** The branch's last commits: hash, subject and age; the `ahead` newest are not pushed yet. */
export function commitsOf(ctx: PaneCtx): RenderChildren {
  const { state } = ctx
  const { Box, Text } = ctx.ui

  if (state.commits.length === 0) {
    return undefined
  }

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color={TONE.git} bold>
        {ICON.commit} Últimos commits
      </Text>
      {state.commits.map((commit, index) => {
        const isUnpushed = state.hasUpstream && index < state.ahead

        return (
          <Text key={`log:${commit.hash}`} wrap="truncate-end">
            <Text color={isUnpushed ? TONE.warn : TONE.dim}>{isUnpushed ? '↑ ' : '  '}</Text>
            <Text color={TONE.link}>{commit.hash} </Text>
            <Text color={TONE.fg}>{commit.subject}</Text>
            <Text color={TONE.dim}> · {commit.age}</Text>
          </Text>
        )
      })}
    </Box>
  )
}
