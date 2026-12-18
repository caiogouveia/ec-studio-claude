// pane/stash.tsx: the Stash section of the Git tab (w keeps the changes, or
// pops the newest on a clean tree; each entry applies, pops or is dropped
// with two presses) and the branch's last commits, the unpushed ones marked.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { StashEntry } from '../../types'
import * as ops from '../git.js'
import { gitIn } from '../git.js'
import { ICON } from '../icons.js'
import { confirmed } from '../confirm.js'
import { CLOSED_MENUS, busy, fail, openRowMenu, patch } from '../repo.js'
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

/** What the commit menu needs of the message field, which lives in git.tsx. */
export type MessageField = { text: () => string; clear: () => Promise<void> }

/**
 * The branch's last commits: hash, subject and age; the `ahead` newest are not
 * pushed yet. Each is a row: l opens its menu (reverter, and on the newest
 * emendar), both with two presses (D9).
 */
export function commitsOf($: Engine, ctx: PaneCtx, field: MessageField): RenderChildren {
  const { chosen, state, act, sel } = ctx
  const { Box, Text, Button } = ctx.ui
  const git = gitIn($, state.root)

  if (state.commits.length === 0) {
    return undefined
  }
  const stagedCount = state.changes.filter(change => change.x !== ' ' && change.x !== '?' && !ops.isConflict(change)).length

  const revert = (hash: string) => async () => {
    if (chosen.armed !== `cm:revert:${hash}`) {
      if (state.operation !== '') {
        $.ui.toast(`${ICON.warn} ${state.operation} em andamento: termine ou aborte antes`)

        return
      }
      if (await ops.isMergeCommit(git, hash)) {
        $.ui.toast(`${ICON.warn} revert de merge não é suportado aqui`)

        return
      }
    }
    if (!(await confirmed($, chosen, `cm:revert:${hash}`))) {
      return
    }
    await busy($, `revertendo ${hash}…`, async () => {
      await patch($, CLOSED_MENUS)
      const ran = await ops.revertCommit(git, hash)

      if (!(await toldConflicts($, state.root, 'revert', ran))) {
        $.ui.toast(`${ICON.check} ${hash} revertido num commit novo`)
      }
    })
  }

  // The refusals come before arming: the label never offers what cannot run.
  const amendIt = (hash: string) => async () => {
    const message = field.text().trim()

    if (chosen.armed !== `cm:amend:${hash}`) {
      const why =
        state.operation !== ''
          ? `${state.operation} em andamento`
          : state.branch === 'HEAD solto'
            ? 'HEAD solto: não há branch para emendar'
            : stagedCount === 0 && message === ''
              ? 'nada a emendar: nada em stage e o campo da mensagem vazio'
              : (await ops.isHeadPushed(git))
                ? 'o commit já foi enviado (está num branch remoto)'
                : ''

      if (why !== '') {
        $.ui.toast(`${ICON.warn} ${why}`)

        return
      }
    }
    if (!(await confirmed($, chosen, `cm:amend:${hash}`))) {
      return
    }
    await busy($, 'emendando…', async () => {
      await patch($, CLOSED_MENUS)
      const ran = await ops.amend(git, message)

      if (!fail($, 'commit --amend', ran)) {
        if (message !== '') {
          await field.clear()
        }
        $.ui.toast(`${ICON.commit} último commit emendado${message === '' ? '' : `: ${message.split('\n')[0]}`}`)
      }
    })
  }

  const amendWords = () => (field.text().trim() === '' ? 'emendar mantendo a mensagem' : 'emendar com a mensagem do campo')

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color={TONE.git} bold>
        {ICON.commit} Últimos commits
      </Text>
      {state.commits.map((commit, index) => {
        const isUnpushed = state.hasUpstream && index < state.ahead
        const key = `log:${commit.hash}`
        const revertKey = `cm:revert:${commit.hash}`
        const amendKey = `cm:amend:${commit.hash}`

        return (
          <Box key={`logrow:${commit.hash}`} flexDirection="column">
            <Button key={key} plain onPress={act(key, () => openRowMenu($, chosen, key))}>
              {sel(key)}
              <Text wrap="truncate-end">
                <Text color={isUnpushed ? TONE.warn : TONE.dim}>{isUnpushed ? '↑ ' : '  '}</Text>
                <Text color={TONE.link}>{commit.hash} </Text>
                <Text color={TONE.fg}>{commit.subject}</Text>
                <Text color={TONE.dim}> · {commit.age}</Text>
              </Text>
            </Button>
            {chosen.rowMenu === key && (
              <Box flexDirection="row" flexWrap="wrap" columnGap={2} marginLeft={2}>
                <Button key={revertKey} plain onPress={act(revertKey, revert(commit.hash))}>
                  {sel(revertKey)}
                  <Text color={chosen.armed === revertKey ? TONE.warn : TONE.link} bold={chosen.armed === revertKey}>
                    {chosen.armed === revertKey ? `reverter ${commit.hash}? l de novo` : 'reverter'}
                  </Text>
                </Button>
                {index === 0 && (
                  <Button key={amendKey} plain onPress={act(amendKey, amendIt(commit.hash))}>
                    {sel(amendKey)}
                    <Text color={chosen.armed === amendKey ? TONE.warn : TONE.link} bold={chosen.armed === amendKey}>
                      {chosen.armed === amendKey ? `${amendWords()}? l de novo` : 'emendar'}
                    </Text>
                  </Button>
                )}
              </Box>
            )}
          </Box>
        )
      })}
    </Box>
  )
}
