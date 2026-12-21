// pane/git.tsx: the Git tab: stage and unstage, the commit message (typed or
// generated), commit, push, fetch, pull and merge of another local branch.
// The operation that stopped and the conflicts are in conflicts.tsx.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { Change } from '../../types'
import * as ops from '../git.js'
import { conflictAsk, reviewAsk, toPrompt } from '../agent.js'
import { generateMergeMessage, generateMessage, gitIn, isConflict, isNewFile, isStaged, isUnstaged } from '../git.js'
import { openHelix } from '../helix.js'
import { ICON } from '../icons.js'
import { focusField } from '../mode.js'
import { firstLine } from '../paths.js'
import { confirmed } from '../confirm.js'
import { busy, fail, openRowMenu, patch } from '../repo.js'
import { TONE } from '../ui-kit.js'
import { statusColor, statusMark } from './context.js'
import { cloneOf } from './clone.js'
import type { PaneCtx } from './context.js'
import { conflictsOf, toldConflicts } from './conflicts.js'
import { worktreesOf } from './trees.js'
import { branchesOf } from './branches.js'
import { commitsOf, stashOf } from './stash.js'
import { tagsOf } from './tags.js'
import { fileMenuOf } from './history.js'
import { ciTab } from '../ci/pane.js'
import { securityTab } from '../security/pane.js'

type Engine = EngineInterface

// What the person is typing in the message field. Kept out of `$.state` so a
// key does not redraw the pane under the field; a reload falls back to the
// stored message.
let draft: string | undefined

export function gitTab($: Engine, ctx: PaneCtx): RenderChildren {
  const { chosen, state, act, sel, empty, tabKey, noRepo, backToCode, width } = ctx
  const { Box, Text, Button, Input } = ctx.ui

  // The CI sub-tab (change provider-ci) draws its own; Status is the tab as it was.
  if (state.isRepo && chosen.gitSubtab === 'ci') {
    return ciTab($, ctx)
  }
  // The Segurança sub-tab (change security-alerts) draws its own too.
  if (state.isRepo && chosen.gitSubtab === 'security') {
    return securityTab($, ctx)
  }
  if (!state.isRepo) {
    // Without git, nothing to clone with; in a folder that is no repository, one can come.
    return state.gitError === 'missing' ? (
      noRepo
    ) : (
      <Box flexDirection="column">
        {noRepo}
        <Box marginTop={1}>{cloneOf($, ctx)}</Box>
      </Box>
    )
  }
  // A conflicted path is neither staged nor pending: adding it marks it
  // resolved, so it gets its own list and its own buttons.
  const conflicts = state.changes.filter(isConflict)
  const staged = state.changes.filter(change => !isConflict(change) && isStaged(change))
  const unstaged = state.changes.filter(change => !isConflict(change) && isUnstaged(change))
  const operation = state.operation

  const stage = (path: string) =>
    busy($, 'stage…', async () => {
      fail($, 'git add', await ops.stage(gitIn($, state.root), path))
    })
  const unstage = (path: string) =>
    busy($, 'unstage…', async () => {
      fail($, 'git restore', await ops.unstage(gitIn($, state.root), path))
    })
  const stageAll = () =>
    busy($, 'stage…', async () => {
      fail($, 'git add', await ops.stageAll(gitIn($, state.root)))
    })
  const unstageAll = () =>
    busy($, 'unstage…', async () => {
      fail($, 'git restore', await ops.unstageAll(gitIn($, state.root)))
    })

  // m: in a merge that waits, the merge's message (D8); else the staged diff's.
  const generate = () =>
    busy($, 'gerando mensagem…', async () => {
      if (operation === 'merge') {
        if (conflicts.length > 0) {
          $.ui.toast(`${ICON.warn} resolva os conflitos antes de gerar a mensagem do merge`)

          return
        }
        const message = await generateMergeMessage($, state.root, state.branch)

        if (message !== undefined && message !== '') {
          draft = message
          await patch($, { message, messageOp: 'merge' })
        }

        return
      }
      if (staged.length === 0) {
        $.ui.toast(`${ICON.warn} nada em stage para descrever`)

        return
      }
      const message = await generateMessage($, state.root, state.branch)

      if (message !== undefined && message !== '') {
        draft = message
        await patch($, { message })
      }
    })

  const commit = (typed?: string) =>
    busy($, 'commit…', async () => {
      const message = (typed ?? draft ?? chosen.message).trim()

      if (typed !== undefined) {
        await backToCode('commit')
      }
      // In a merge that waits, a commit with the field's words is continuar with them.
      if (operation === 'merge' && conflicts.length > 0) {
        $.ui.toast(`${ICON.warn} ainda há ${conflicts.length} conflito(s)`)

        return
      }
      if (operation === 'merge' && message !== '') {
        const done = await ops.commit(gitIn($, state.root), message)

        if (!(await toldConflicts($, state.root, 'merge', done))) {
          draft = ''
          await patch($, { message: '', messageOp: '' })
          $.ui.toast(`${ICON.merge} merge concluído: ${firstLine(message)}`)
        }

        return
      }
      if (staged.length === 0) {
        $.ui.toast(`${ICON.warn} nada em stage: marque os arquivos primeiro`)

        return
      }

      if (message === '') {
        // No words yet: write them, and leave the commit for a second press.
        const generated = await generateMessage($, state.root, state.branch)

        if (generated !== undefined && generated !== '') {
          draft = generated
          await patch($, { message: generated })
          $.ui.toast(`${ICON.magic} mensagem gerada: revise e confirme o commit`)
        }

        return
      }
      const done = await ops.commit(gitIn($, state.root), message)

      if (!fail($, 'commit', done)) {
        draft = ''
        await patch($, { message: '' })
        $.ui.toast(`${ICON.commit} ${firstLine(message)}`)
      }
    })

  const push = () =>
    busy($, 'push…', async () => {
      const pushed = await ops.push(gitIn($, state.root), state)

      if (!fail($, 'push', pushed)) {
        $.ui.toast(`${ICON.push} push de ${state.branch} feito`)
      }
    })

  const fetch = () =>
    busy($, 'fetch…', async () => {
      if (!fail($, 'fetch', await ops.fetchAll(gitIn($, state.root)))) {
        $.ui.toast(`${ICON.fetch} fetch feito`)
      }
    })

  const pull = () =>
    busy($, 'pull…', async () => {
      if (!state.hasUpstream) {
        $.ui.toast(`${ICON.warn} ${state.branch} não tem upstream: faça push primeiro`)

        return
      }
      const pulled = await ops.pull(gitIn($, state.root))

      if (!(await toldConflicts($, state.root, 'pull', pulled))) {
        $.ui.toast(`${ICON.pull} pull de ${state.branch} feito`)
      }
    })

  // x: the tree's changes of the file under the cursor go, twice; the index stays.
  const discard = (change: Change) => async () => {
    if (!(await confirmed($, chosen, `discard:${change.path}`))) {
      return
    }
    await busy($, 'descartando…', async () => {
      if (!fail($, 'descartar', await ops.discardChange(gitIn($, state.root), change))) {
        $.ui.toast(`${ICON.trash} ${change.path} ${isNewFile(change) ? 'apagado' : 'voltou ao índice'}`)
      }
    })
  }
  const discardable = unstaged.find(change => chosen.cursor === `tree:${change.path}`)
  if (discardable !== undefined) {
    // A new file is deleted, and the words say so (change discard-intent-to-add).
    const verb = isNewFile(discardable) ? 'apagar' : 'descartar'
    tabKey('discard', 'x', chosen.armed === `discard:${discardable.path}` ? `${verb}? x de novo` : verb, discard(discardable))
  }

  // e and y/@ on the file under the cursor: a change asks for its review, a conflict for its resolution.
  const filePath = /^(tree|staged|c-[a-z]+):(.+)$/.exec(chosen.cursor)
  if (filePath !== null) {
    const path = filePath[2] ?? ''
    const isConflicted = filePath[1]?.startsWith('c-') === true
    const send = () => toPrompt($, isConflicted ? conflictAsk(path, state.operation) : reviewAsk(path))
    tabKey('helix', 'e', 'helix', () => openHelix($, state.root, path))
    // v on a changed file (not a conflict): its history and blame (D11).
    if (!isConflicted) tabKey('file-menu', 'v', 'histórico/blame', () => openRowMenu($, chosen, chosen.cursor))
    tabKey('agent', 'y', 'agente', send)
    if (!ctx.silentKeys.some(one => one.id === 'agent-at')) ctx.silentKeys.push({ id: 'agent-at', hotkey: '@', label: 'agente', press: send })
  }

  const message = () => void focusField($, 'message')
  // The tab's own letters: the operation's two only while one waits.
  tabKey('commit', 'c', 'commit', () => commit())
  tabKey('generate', 'm', 'mensagem', generate)
  tabKey('push', 's', 'push', push)
  tabKey('stage-all', 'a', 'stage tudo', stageAll)
  tabKey('unstage-all', 'u', 'unstage tudo', unstageAll)
  tabKey('fetch', 't', 'fetch', fetch)
  tabKey('pull', 'p', 'pull', pull)
  tabKey('insert', 'i', 'campo', message)

  // The operation's band and the conflicts: drawn here, so their rows come first.
  const field = {
    text: () => draft ?? chosen.message,
    clear: async () => {
      draft = ''
      await patch($, { message: '', messageOp: '' })
    },
  }
  const { operationBox, looseConflicts } = conflictsOf($, ctx, conflicts, field)

  // A function, drawn in place: its rows register in the order drawn.
  const syncBox = () => (
    <Box flexDirection="column" marginTop={1}>
      <Text color={TONE.git} bold>
        {ICON.fetch} Sincronizar
      </Text>
      <Box flexDirection="row" columnGap={2} flexWrap="wrap">
        <Button key="fetch" plain onPress={act('fetch', fetch)}>
          {sel('fetch')}
          <Text color={TONE.link}>{ICON.fetch} fetch</Text>
        </Button>
        <Button key="pull" plain onPress={act('pull', pull)}>
          {sel('pull')}
          <Text color={TONE.link}>
            {ICON.pull} pull{state.behind > 0 ? ` ↓${state.behind}` : ''}
          </Text>
        </Button>
      </Box>
      {cloneOf($, ctx)}
    </Box>
  )

  const row = (change: Change, isIndex: boolean) => (
    <Box key={`filerow:${isIndex ? 'staged' : 'tree'}:${change.path}`} flexDirection="column">
    <Button
      key={`${isIndex ? 'staged' : 'tree'}:${change.path}`}
      plain
      onPress={act(`${isIndex ? 'staged' : 'tree'}:${change.path}`, () =>
        isIndex ? unstage(change.path) : stage(change.path),
      )}
    >
      {sel(`${isIndex ? 'staged' : 'tree'}:${change.path}`)}
      <Text color={isIndex ? TONE.ok : TONE.dim}>{isIndex ? ICON.check : ICON.plus} </Text>
      <Text color={statusColor(change)} bold>
        {isIndex ? change.x : statusMark(change)}{' '}
      </Text>
      <Text color={TONE.fg}>{change.path}</Text>
      {!isIndex && chosen.armed === `discard:${change.path}` && <Text color={TONE.warn} bold>{` · ${isNewFile(change) ? 'apagar' : 'descartar'}? x de novo`}</Text>}
    </Button>
    {fileMenuOf($, ctx, `${isIndex ? 'staged' : 'tree'}:${change.path}`, change)}
    </Box>
  )

  return (
    <Box flexDirection="column">
      {operationBox}
      {looseConflicts}
      <Text color={TONE.ok} bold>
        {ICON.check} Em stage ({staged.length})
      </Text>
      {staged.length === 0 && empty('Nada em stage.')}
      {staged.map(change => row(change, true))}
      <Box marginTop={1}>
        <Text color={TONE.warn} bold>
          {ICON.dot} Alterações ({unstaged.length})
        </Text>
      </Box>
      {unstaged.length === 0 && empty('Nada pendente.')}
      {unstaged.map(change => row(change, false))}
      <Box flexDirection="row" columnGap={2} marginTop={1} flexWrap="wrap">
        <Button key="stage-all" plain onPress={act('stage-all', stageAll)}>
          {sel('stage-all')}
          <Text color={TONE.ok}>{ICON.plus} tudo</Text>
        </Button>
        <Button key="unstage-all" plain onPress={act('unstage-all', unstageAll)}>
          {sel('unstage-all')}
          <Text color={TONE.note}>{ICON.minus} nada</Text>
        </Button>
        <Button key="message-focus" plain onPress={message}>
          <Text color={TONE.brand}>{ICON.edit} mensagem</Text>
        </Button>
      </Box>
      <Text color={TONE.dim} wrap="clip">
        {'─'.repeat(width)}
      </Text>
      <Input
        key="message"
        rows={4}
        placeholder="mensagem do commit (m gera uma)"
        value={draft ?? chosen.message}
        submitLabel="commit"
        onInput={value => {
          draft = value
          // Written while a merge waits: continuar takes it (D8). Told once, not at every key.
          if (operation === 'merge' && chosen.messageOp !== 'merge') void patch($, { messageOp: 'merge' })
        }}
        onSubmit={value => {
          void commit(value)
        }}
      />
      <Box flexDirection="row" columnGap={2} flexWrap="wrap">
        <Button key="generate" plain onPress={act('generate', generate)}>
          {sel('generate')}
          <Text color={TONE.git} bold>
            {ICON.magic} gerar
          </Text>
        </Button>
        <Button key="commit" plain onPress={act('commit', () => commit())}>
          {sel('commit')}
          <Text color={TONE.onBrand} backgroundColor={TONE.ok} bold>
            {` ${ICON.commit} commit `}
          </Text>
        </Button>
        <Button key="push" plain onPress={act('push', push)}>
          {sel('push')}
          <Text color={TONE.link} bold>
            {ICON.push} push{state.ahead > 0 ? ` ↑${state.ahead}` : ''}
          </Text>
        </Button>
      </Box>
      {syncBox()}
      {branchesOf($, ctx)}
      {stashOf($, ctx)}
      {commitsOf($, ctx, field)}
      {tagsOf($, ctx)}
      {worktreesOf($, ctx)}
    </Box>
  )
}
