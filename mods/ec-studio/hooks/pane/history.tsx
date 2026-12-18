// pane/history.tsx: v on a file row of the Git tab opens its menu, histórico
// and blame (spec git-workflow, "Histórico e blame do arquivo"; design D11).
// Each writes a file of the session and opens it in Helix.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { Change } from '../../types'
import * as ops from '../git.js'
import { gitIn } from '../git.js'
import { openHelix } from '../helix.js'
import { ICON } from '../icons.js'
import { basename } from '../paths.js'
import { busy, fail } from '../repo.js'
import { TONE, modeDir } from '../ui-kit.js'
import type { PaneCtx } from './context.js'

type Engine = EngineInterface

/** The menu under a file row, when it is the open one. */
export function fileMenuOf($: Engine, ctx: PaneCtx, rowKey: string, change: Change): RenderChildren {
  const { chosen, state, act, sel } = ctx
  const { Box, Text, Button } = ctx.ui

  if (chosen.rowMenu !== rowKey) {
    return null
  }
  const look = (which: 'history' | 'blame') => () =>
    busy($, which === 'history' ? 'lendo o histórico…' : 'lendo o blame…', async () => {
      if (change.x === '?') {
        $.ui.toast(`${ICON.warn} ${basename(change.path)} ainda não tem commits`)

        return
      }
      const git = gitIn($, state.root)
      const got = which === 'history' ? await ops.fileHistory(git, change.path) : await ops.fileBlame(git, change.path)

      if (got.kind === 'no-commits') {
        $.ui.toast(`${ICON.warn} ${basename(change.path)} ainda não tem commits`)

        return
      }
      if (got.kind === 'failed') {
        fail($, which === 'history' ? 'log --follow' : 'blame', got.ran)

        return
      }
      const dir = `${modeDir(await $.env.get('XDG_RUNTIME_DIR'), await $.session.id())}/git`
      const name = `${ops.lookSlug(change.path)}${which === 'history' ? '.history.diff' : '.blame.txt'}`

      await $.fs.write(`${dir}/${name}`, got.text)
      await openHelix($, dir, name)
    })

  return (
    <Box flexDirection="row" columnGap={2} marginLeft={2}>
      <Button key={`fh:${change.path}`} plain onPress={act(`fh:${change.path}`, look('history'))}>
        {sel(`fh:${change.path}`)}
        <Text color={TONE.link}>histórico</Text>
      </Button>
      <Button key={`fb:${change.path}`} plain onPress={act(`fb:${change.path}`, look('blame'))}>
        {sel(`fb:${change.path}`)}
        <Text color={TONE.link}>blame</Text>
      </Button>
    </Box>
  )
}
