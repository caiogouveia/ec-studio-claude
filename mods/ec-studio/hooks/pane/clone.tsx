// pane/clone.tsx: clonar, in the Git tab's Sincronizar section and in the
// folder with no repository (spec git-workflow, "Clonar repositório"; design
// D5). The clone goes to a new folder beside the main repository (from a
// worktree, the main one's), or in the session's folder without a repository;
// the pane never opens it.
import type { EngineInterface, RenderChildren } from 'claude-code'

import * as ops from '../git.js'
import { run } from '../git.js'
import { ICON } from '../icons.js'
import { hasGh } from '../issues/gh.js'
import { focusField } from '../mode.js'
import { dirname } from '../paths.js'
import { busy, fail, patch } from '../repo.js'
import { TONE } from '../ui-kit.js'
import type { PaneCtx } from './context.js'

type Engine = EngineInterface

/** Where a clone goes: beside the main repository, else in the session's folder. */
export async function cloneBase($: Engine, ctx: Pick<PaneCtx, 'state'>): Promise<string> {
  const { state } = ctx

  if (!state.isRepo) {
    return $.session.cwd()
  }
  const main = state.worktrees.find(tree => tree.isMain)?.path ?? state.root

  return dirname(main) || '/'
}

export function cloneOf($: Engine, ctx: PaneCtx): RenderChildren {
  const { chosen, act, sel, backToCode } = ctx
  const { Box, Text, Button, Input } = ctx.ui

  const toggle = async () => {
    await patch($, { naming: chosen.naming === 'clone' ? '' : 'clone' })
    if (chosen.naming !== 'clone') await focusField($, 'clone-target')
  }

  // A refusal or a failure keeps the field and its text.
  const clone = (typed: string) =>
    busy($, 'clonando…', async () => {
      if (typed.trim() === '') {
        await patch($, { naming: '' })
        await backToCode('clone')

        return
      }
      const base = await cloneBase($, ctx)
      const isGh = await hasGh($, base)
      const target = ops.cloneTarget(typed, base, isGh)

      if (target.kind === 'refused') {
        $.ui.toast(`${ICON.warn} ${target.why}`)

        return
      }
      if (target.kind === 'needs-gh') {
        $.ui.toast(`${ICON.warn} dono/repo precisa do gh: cole a URL do repositório`)

        return
      }
      if (await $.fs.exists(target.dest)) {
        $.ui.toast(`${ICON.warn} ${target.dest} já existe: nada foi clonado`)

        return
      }
      const ran = await run($, target.argv, base, ops.CLONE_MS)

      if (fail($, target.argv[0] === 'gh' ? 'gh repo clone' : 'git clone', ran)) {
        // git takes away the folder it made; if one is left, the person is told where.
        if (await $.fs.exists(target.dest)) $.ui.toast(`${ICON.warn} a pasta ${target.dest} ficou depois da falha`)

        return
      }
      await patch($, { naming: '', cloned: target.dest })
      await backToCode('clone')
      $.ui.toast(`${ICON.check} clonado em ${target.dest}`)
    })

  return (
    <Box flexDirection="column">
      <Button key="clone" plain onPress={act('clone', toggle)}>
        {sel('clone')}
        <Text color={TONE.link}>{ICON.pull} clonar</Text>
      </Button>
      {chosen.naming === 'clone' && (
        <Input key="clone-target" placeholder="URL ou dono/repo" submitLabel="clonar" onSubmit={value => void clone(value)} />
      )}
      {chosen.cloned !== '' && (
        <Text color={TONE.dim} wrap="truncate-end">
          clonado em {chosen.cloned}
        </Text>
      )}
    </Box>
  )
}
