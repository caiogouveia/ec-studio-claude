// pane/trees.tsx: the Worktrees section of the Git tab: the worktrees, a new
// one beside the main tree (n, with the cursor in the section), and removing
// one (z, twice; forçar? for a dirty one; never the main one or the session's).
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { Worktree } from '../../types'
import { addWorktree as addTree, gitIn, isDirtyRefusal, removeWorktree } from '../git.js'
import { ICON } from '../icons.js'
import { focusField } from '../mode.js'
import { confirmed } from '../confirm.js'
import { busy, fail } from '../repo.js'
import { TONE } from '../ui-kit.js'
import type { PaneCtx } from './context.js'

type Engine = EngineInterface

/** True when the cursor is on a worktree's remove row: there, z removes it (not abort). */
export const isOnTree = (cursor: string): boolean => cursor.startsWith('rm:')

/** True when the cursor is in the Worktrees section: there, n makes a worktree (not a branch). */
export const isInTrees = (cursor: string): boolean => isOnTree(cursor) || cursor === 'tree-focus'

export function worktreesOf($: Engine, ctx: PaneCtx): RenderChildren {
  const { chosen, state, act, sel, empty, tabKey, backToCode } = ctx
  const { Box, Text, Button, Input } = ctx.ui
  const addWorktree = (typed: string) =>
    busy($, 'criando worktree…', async () => {
      const branch = typed.trim()
      const main = state.worktrees.find(tree => tree.isMain)?.path ?? state.root

      if (branch === '') {
        return
      }
      await backToCode('tree-focus')
      const added = await addTree(gitIn($, state.root), { main, branch })

      if (added.kind === 'invalid') {
        $.ui.toast(`${ICON.warn} "${branch}" não é um nome de branch válido`)
      } else if (added.kind === 'failed') {
        fail($, 'worktree', added.ran)
      } else {
        $.ui.toast(`${ICON.trees} worktree criada em ${added.target}`)
      }
    })

  const newTree = () => void focusField($, 'tree-new')
  if (isInTrees(chosen.cursor)) {
    tabKey('tree-new', 'n', 'nova worktree', newTree)
  }
  // z, twice; a dirty worktree (or one git refuses as such) asks a second
  // pair (forçar?) and is then removed with --force. The main one and the
  // session's are never removed.
  const remove = (tree: Worktree) => async () => {
    if (tree.isMain || tree.isCurrent) {
      $.ui.toast(`${ICON.warn} ${tree.isMain ? 'a worktree principal não se remove' : 'a worktree desta sessão não se remove'}`)

      return
    }
    const isForce = chosen.armed === `force-tree:${tree.path}`

    if (!(await confirmed($, chosen, isForce ? `force-tree:${tree.path}` : tree.path))) {
      return
    }
    if (!isForce && tree.isDirty === true) {
      $.ui.toast(`${ICON.warn} a worktree tem mudanças: z de novo força a remoção`)
      await confirmed($, { ...chosen, armed: '' }, `force-tree:${tree.path}`)

      return
    }
    await busy($, 'removendo worktree…', async () => {
      const removed = await removeWorktree(gitIn($, state.root), tree.path, isForce)

      if (removed.exitCode === 0) {
        $.ui.toast(`${ICON.trash} worktree removida`)
      } else if (!isForce && isDirtyRefusal(removed)) {
        $.ui.toast(`${ICON.warn} a worktree tem mudanças: z de novo força a remoção`)
        await confirmed($, { ...chosen, armed: '' }, `force-tree:${tree.path}`)
      } else {
        fail($, 'worktree', removed)
      }
    })
  }
  const labelOf = (tree: Worktree): string =>
    chosen.armed === `force-tree:${tree.path}` ? 'forçar? z de novo' : chosen.armed === tree.path ? 'remover? z de novo' : 'remover'
  // z acts on the worktree under the cursor, the main one and the session's
  // included: there it says why not.
  const underCursor = state.worktrees.find(tree => chosen.cursor === `rm:${tree.path}`)
  if (underCursor !== undefined) {
    tabKey('remove', 'z', labelOf(underCursor), remove(underCursor))
  }
  const others = state.worktrees.filter(tree => !tree.isMain)
  const main = state.worktrees.find(tree => tree.isMain)?.path ?? state.root
  const parent = main.slice(0, main.lastIndexOf('/'))
  // The main tree by its path; another beside it as `../app-feat-x`, from the
  // main tree's folder; anywhere else by its whole path.
  const compact = (tree: Worktree): string =>
    !tree.isMain && tree.path.startsWith(`${parent}/`) ? `../${tree.path.slice(parent.length + 1)}` : tree.path

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color={TONE.git} bold>
        {ICON.trees} Worktrees
      </Text>
      {state.worktrees.map(tree => {
        const isArmed = chosen.armed === tree.path || chosen.armed === `force-tree:${tree.path}`

        return (
          <Button key={`rm:${tree.path}`} plain onPress={act(`rm:${tree.path}`, remove(tree))}>
            {sel(`rm:${tree.path}`)}
            <Text color={tree.isCurrent ? TONE.ok : TONE.git} bold wrap="truncate-end">
              {tree.isCurrent ? ICON.check : ICON.trees} {tree.branch}
            </Text>
            <Text color={TONE.dim} wrap="truncate-start">
              {' '}
              {compact(tree)}
              {tree.isMain ? ' · principal' : ''}
              {tree.isCurrent ? ' · esta sessão' : ''}
            </Text>
            <Text color={tree.isDirty === true ? TONE.warn : TONE.ok}>{tree.isDirty === true ? ' · suja' : ' · limpa'}</Text>
            {isArmed && (
              <Text color={TONE.bad} bold>
                {' '}
                {labelOf(tree)}
              </Text>
            )}
          </Button>
        )
      })}
      {others.length === 0 && empty('Nenhuma worktree além da principal.', 'n', 'nova worktree')}
      <Button key="tree-focus" plain onPress={act('tree-focus', newTree)}>
        {sel('tree-focus')}
        <Text color={TONE.brand}>{ICON.plus} nova worktree</Text>
      </Button>
      <Input
        key="tree-new"
        placeholder="nome do branch"
        submitLabel="criar"
        onSubmit={value => {
          void addWorktree(value)
        }}
      />
    </Box>
  )
}
