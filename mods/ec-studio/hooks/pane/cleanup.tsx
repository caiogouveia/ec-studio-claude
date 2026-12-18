// pane/cleanup.tsx: limpar mescladas, in the Branches section (spec
// git-workflow, "Limpar branches mescladas" and "Apagar da lista de limpeza";
// design D3). The list holds the local branches merged into the main one and
// the [gone] ones; each row deletes its branch twice when the main one holds
// it, else arms a forced -D; `todas` deletes the list as it was armed.
import type { EngineInterface, RenderChildren } from 'claude-code'

import * as ops from '../git.js'
import { gitIn } from '../git.js'
import { ICON } from '../icons.js'
import { confirmed, disarm } from '../confirm.js'
import { busy, fail, patch, readView } from '../repo.js'
import { TONE } from '../ui-kit.js'
import type { PaneCtx } from './context.js'

type Engine = EngineInterface

export function cleanupOf($: Engine, ctx: PaneCtx): RenderChildren {
  const { chosen, state, act, sel } = ctx
  const { Box, Text, Button } = ctx.ui
  const git = gitIn($, state.root)
  const main = state.mainBranch

  const toggle = async () => {
    if (chosen.cleanup) {
      await patch($, { cleanup: false, cleanupList: [], armed: '' })

      return
    }
    const list = await ops.readCleanup(git, state)

    if (list === undefined) {
      $.ui.toast(`${ICON.warn} sem branch principal: não há com o que comparar`)
    } else if (list.length === 0) {
      $.ui.toast(`${ICON.check} não há branches para limpar`)
    } else {
      await patch($, { cleanup: true, cleanupList: list, armed: '' })
    }
  }

  // One row: deleted when the main branch holds it, else a forced -D armed.
  const removeOne = (branch: string) => async () => {
    const isForce = chosen.armed === `clforce:${branch}`

    if (!(await confirmed($, chosen, isForce ? `clforce:${branch}` : `cldel:${branch}`))) {
      return
    }
    if (!isForce && !(await ops.isContainedIn(git, branch, main))) {
      $.ui.toast(`${ICON.warn} ${branch} não está no ${main}`)
      await confirmed($, await readView($), `clforce:${branch}`)

      return
    }
    await busy($, `apagando ${branch}…`, async () => {
      if (!fail($, 'branch -D', await git(['branch', '-D', branch], 60000))) {
        $.ui.toast(`${ICON.trash} ${branch} apagada`)
      }
    })
  }

  // todas: the second press compares the list with the one armed.
  const removeAll = async () => {
    const key = ops.cleanupAllKey(chosen.cleanupList)

    if (chosen.armed.startsWith('clall:') && chosen.armed !== key) {
      await disarm($)
      $.ui.toast(`${ICON.warn} a lista mudou: confira e acione de novo`)
      await confirmed($, await readView($), key)

      return
    }
    if (!(await confirmed($, chosen, key))) {
      return
    }
    await busy($, 'limpando branches…', async () => {
      let deleted = 0
      let refused = 0

      for (const { branch } of chosen.cleanupList) {
        const isIn = await ops.isContainedIn(git, branch, main)
        const ran = isIn ? await git(['branch', '-D', branch], 60000) : undefined

        if (ran !== undefined && ran.exitCode === 0) deleted++
        else refused++
      }
      $.ui.toast(`${ICON.trash} ${ops.cleanupTally(deleted, refused)}`)
    })
  }

  const allKey = ops.cleanupAllKey(chosen.cleanupList)
  const isAllArmed = chosen.armed === allKey

  return (
    <Box flexDirection="column">
      <Button key="cleanup" plain onPress={act('cleanup', toggle)}>
        {sel('cleanup')}
        <Text color={TONE.brand}>
          {ICON.trash} {chosen.cleanup ? 'fechar a limpeza' : 'limpar mescladas'}
        </Text>
      </Button>
      {chosen.cleanup && (
        <Box flexDirection="column" marginLeft={2}>
          {chosen.cleanupList.length === 0 && <Text color={TONE.dim}>não há branches para limpar</Text>}
          {chosen.cleanupList.map(({ branch, reason }) => {
            const key = `cl:${branch}`
            const words =
              chosen.armed === `clforce:${branch}`
                ? `forçar ${branch} (-D)? l de novo`
                : chosen.armed === `cldel:${branch}`
                  ? `apagar ${branch}? l de novo`
                  : ''

            return (
              <Button key={key} plain onPress={act(key, removeOne(branch))}>
                {sel(key)}
                <Text color={words !== '' ? TONE.warn : TONE.fg} bold={words !== ''} wrap="truncate-end">
                  {words !== '' ? words : branch}
                  {words === '' && <Text color={TONE.dim}> · {reason}</Text>}
                </Text>
              </Button>
            )
          })}
          {chosen.cleanupList.length > 0 && (
            <Button key="cl-all" plain onPress={act('cl-all', removeAll)}>
              {sel('cl-all')}
              <Text color={isAllArmed ? TONE.warn : TONE.link} bold={isAllArmed}>
                {isAllArmed ? `${ops.cleanupAllWords(chosen.cleanupList)}? l de novo` : 'todas'}
              </Text>
            </Button>
          )}
        </Box>
      )}
    </Box>
  )
}
