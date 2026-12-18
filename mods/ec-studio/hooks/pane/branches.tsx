// pane/branches.tsx: the Branches section of the Git tab (spec git-workflow):
// the current branch with its rename action, the local and remote branches,
// a new one (n), switching (b, or l on a row), deleting (d, twice, -D after a
// refusal as not merged) and merge or rebase onto the current one (v).
import type { EngineInterface, RenderChildren } from 'claude-code'

import * as ops from '../git.js'
import type { MergeMode } from '../git.js'
import { gitIn } from '../git.js'
import { ICON } from '../icons.js'
import { focusField } from '../mode.js'
import { confirmed } from '../confirm.js'
import { busy, fail, patch } from '../repo.js'
import { TONE } from '../ui-kit.js'
import type { PaneCtx } from './context.js'
import { toldConflicts } from './conflicts.js'
import { isInTrees } from './trees.js'

type Engine = EngineInterface

/** The merge and rebase choices of v, in order. */
export const MERGE_CHOICES: readonly { readonly mode: MergeMode | 'rebase'; readonly label: string }[] = [
  { mode: 'default', label: 'merge' },
  { mode: 'no-ff', label: '--no-ff' },
  { mode: 'squash', label: '--squash' },
  { mode: 'ff-only', label: '--ff-only' },
  { mode: 'rebase', label: 'rebase' },
]

/** The branch under the cursor: `br:<name>` (local) or `br:<remote>/<name>`. */
export const branchOfCursor = (cursor: string): string | undefined => (cursor.startsWith('br:') ? cursor.slice(3) : undefined)

export function branchesOf($: Engine, ctx: PaneCtx): RenderChildren {
  const { chosen, state, act, sel, tabKey, backToCode } = ctx
  const { Box, Text, Button, Input } = ctx.ui
  const git = gitIn($, state.root)
  const current = state.branch
  const canRename = current !== '' && current !== 'HEAD solto'

  const switchTo = (branch: string) =>
    busy($, `trocando para ${branch}…`, async () => {
      const isRemote = state.remotes.includes(branch)
      const ran = isRemote ? await ops.trackBranch(git, branch) : await ops.switchBranch(git, branch)

      if (!fail($, 'switch', ran)) {
        await patch($, { mergeMenu: '', cursor: '' })
        $.ui.toast(`${ICON.branch} agora em ${isRemote ? branch.slice(branch.indexOf('/') + 1) : branch}`)
      }
    })

  const create = (typed: string) =>
    busy($, 'criando branch…', async () => {
      const name = typed.trim()
      await patch($, { naming: '' })
      await backToCode('br-new')

      if (name === '') return
      const made = await ops.createBranch(git, name)

      if (made.kind === 'invalid') $.ui.toast(`${ICON.warn} "${name}" não é um nome de branch válido`)
      else if (made.kind === 'exists') $.ui.toast(`${ICON.warn} o branch ${name} já existe: troque com b`)
      else if (made.kind === 'failed') fail($, 'switch -c', made.ran)
      else $.ui.toast(`${ICON.branch} branch ${name} criado`)
    })

  const rename = (typed: string) =>
    busy($, 'renomeando…', async () => {
      const name = typed.trim()
      await patch($, { naming: '' })
      await backToCode('br-rename')

      if (name === '' || name === current) return
      const renamed = await ops.renameBranch(git, current, name)

      if (renamed.kind === 'invalid') $.ui.toast(`${ICON.warn} "${name}" não é um nome de branch válido`)
      else if (renamed.kind === 'failed') fail($, 'branch -m', renamed.ran)
      else $.ui.toast(`${ICON.branch} ${current} agora é ${name}`)
    })

  // d, twice; git refusing it as not merged arms a forced -D, twice again.
  const remove = (branch: string) => async () => {
    if (branch === current) {
      $.ui.toast(`${ICON.warn} não dá para deletar o branch atual`)

      return
    }
    const isForce = chosen.armed === `force:${branch}`

    if (!(await confirmed($, chosen, isForce ? `force:${branch}` : `del:${branch}`))) {
      return
    }
    await busy($, `deletando ${branch}…`, async () => {
      const deleted = await ops.deleteBranch(git, branch, isForce)

      if (deleted.kind === 'done') {
        $.ui.toast(`${ICON.trash} branch ${branch} deletado`)
      } else if (deleted.kind === 'unmerged') {
        $.ui.toast(`${ICON.warn} ${branch} não está mesclado: d de novo força (-D)`)
        await confirmed($, { ...chosen, armed: '' }, `force:${branch}`)
      } else {
        fail($, 'branch -d', deleted.ran)
      }
    })
  }

  const runChoice = (branch: string, mode: MergeMode | 'rebase') => async () => {
    if (!(await confirmed($, chosen, `mg:${mode}:${branch}`))) {
      return
    }
    await busy($, mode === 'rebase' ? `rebase sobre ${branch}…` : `merge de ${branch}…`, async () => {
      await patch($, { mergeMenu: '' })
      const ran = mode === 'rebase' ? await ops.rebase(git, branch) : await ops.merge(git, branch, mode)

      if (!(await toldConflicts($, state.root, mode === 'rebase' ? 'rebase' : 'merge', ran))) {
        $.ui.toast(
          mode === 'rebase'
            ? `${ICON.merge} ${current} reaplicado sobre ${branch}`
            : mode === 'squash'
              ? `${ICON.merge} mudanças de ${branch} em stage, sem commit de merge`
              : `${ICON.merge} ${branch} entrou em ${current}`,
        )
      }
    })
  }

  const newBranch = async () => {
    await patch($, { naming: 'branch' })
    await focusField($, 'branch-new')
  }
  const startRename = async () => {
    await patch($, { naming: 'rename' })
    await focusField($, 'branch-rename')
  }
  if (!isInTrees(chosen.cursor)) {
    tabKey('branch-new', 'n', 'nova branch', newBranch)
  }
  const underCursor = branchOfCursor(chosen.cursor)
  const isLocal = underCursor !== undefined && state.branches.includes(underCursor)
  if (underCursor !== undefined) {
    tabKey('switch', 'b', 'trocar', () => switchTo(underCursor))
  } else {
    // Off a branch row, b goes to the first branch.
    const first = state.branches[0] ?? state.remotes[0]
    if (first !== undefined) tabKey('switch', 'b', 'branches', () => patch($, { cursor: `br:${first}`, armed: '' }))
  }
  if (isLocal && underCursor !== undefined) {
    const armedForce = chosen.armed === `force:${underCursor}`
    const armedDel = chosen.armed === `del:${underCursor}`
    tabKey('delete', 'd', armedForce ? 'forçar? d de novo' : armedDel ? 'deletar? d de novo' : 'deletar', remove(underCursor))
  }
  if (underCursor !== undefined && state.operation === '') {
    tabKey('merge-menu', 'v', 'merge/rebase', () => patch($, { mergeMenu: chosen.mergeMenu === underCursor ? '' : underCursor }))
  }

  const branchRow = (branch: string, isRemote: boolean) => {
    const key = `br:${branch}`
    const armedWords =
      chosen.armed === `force:${branch}` ? ' · forçar? d de novo' : chosen.armed === `del:${branch}` ? ' · deletar? d de novo' : ''

    return (
      <Box key={`brow:${branch}`} flexDirection="column">
        <Button key={key} plain onPress={act(key, () => switchTo(branch))}>
          {sel(key)}
          <Text color={armedWords !== '' ? TONE.warn : isRemote ? TONE.link : TONE.git} bold={armedWords !== ''} wrap="truncate-end">
            {isRemote ? ICON.fetch : ICON.branch} {branch}
            {armedWords}
          </Text>
        </Button>
        {chosen.mergeMenu === branch && (
          <Box flexDirection="row" flexWrap="wrap" columnGap={2} marginLeft={2}>
            {MERGE_CHOICES.map(({ mode, label }) => {
              const choiceKey = `mg:${mode}:${branch}`
              const isArmed = chosen.armed === choiceKey

              return (
                <Button key={choiceKey} plain onPress={act(choiceKey, runChoice(branch, mode))}>
                  {sel(choiceKey)}
                  <Text color={isArmed ? TONE.warn : TONE.link} bold={isArmed}>
                    {isArmed ? `${label}? l de novo` : label}
                  </Text>
                </Button>
              )
            })}
          </Box>
        )}
      </Box>
    )
  }

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color={TONE.git} bold>
        {ICON.branch} Branches
      </Text>
      <Box flexDirection="row" columnGap={1}>
        <Text color={TONE.ok} bold wrap="truncate-end">
          {ICON.check} {current === '' ? 'sem branch' : current}
        </Text>
        {canRename && (
          <Button key="br-rename" plain onPress={act('br-rename', startRename)}>
            {sel('br-rename')}
            <Text color={TONE.brand}>{ICON.edit} renomear</Text>
          </Button>
        )}
      </Box>
      {chosen.naming === 'rename' && (
        <Input key="branch-rename" placeholder={`novo nome de ${current}`} submitLabel="renomear" onSubmit={value => void rename(value)} />
      )}
      {state.branches.map(branch => branchRow(branch, false))}
      {state.remotes.map(branch => branchRow(branch, true))}
      <Button key="br-new" plain onPress={act('br-new', newBranch)}>
        {sel('br-new')}
        <Text color={TONE.brand}>{ICON.plus} nova branch</Text>
      </Button>
      {chosen.naming === 'branch' && (
        <Input key="branch-new" placeholder="nome do novo branch" submitLabel="criar" onSubmit={value => void create(value)} />
      )}
    </Box>
  )
}
