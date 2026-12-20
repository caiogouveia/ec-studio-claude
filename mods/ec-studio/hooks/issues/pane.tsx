// issues/pane.tsx: the Issues sub-tab of the Specs tab: the open issues of
// the project's GitHub repository, each with its labels and the changes that
// cite it, and the keys on the issue under the cursor: e reads it (body and
// comments) in the editor, n a change from it (into the prompt, never sent),
// o browser, c comment (field, then c again publishes), x close (an issue of
// archived changes, twice), f filter; l presses the row, which goes to the
// linked active change; a a new issue (draft.tsx). The same actions stand as
// buttons under that issue.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { Issue, IssuesState, SpecProject } from '../../types'
import { toPrompt } from '../agent.js'
import { confirmed } from '../confirm.js'
import { ICON } from '../icons.js'
import { openHelix } from '../helix.js'
import { focusField } from '../mode.js'
import type { PaneCtx } from '../pane/context.js'
import { filterOf } from '../pane/filter.js'
import { firstLine } from '../paths.js'
import { patch } from '../repo.js'
import { TONE, modeDir } from '../ui-kit.js'
import { MAX_ISSUES, closeIssue, inUrgencyOrder, commentIssue, failureTitleOf, issueAsk, issueBody, openInBrowser, readIssue } from './gh.js'
import { NO_URGENCY, URGENCIES, urgencyOf } from './manual-problems.js'
import { REPO, draftActions, draftBoxOf, draftKey } from './draft.js'
import { SEV_COLOR, problemsButtonOf, problemsTab } from './problems.js'
import type { ManualData } from './problems.js'
import { canClose, dropFromNotice, linkOf, refreshIssues, setCloseError } from './state.js'
import type { IssueLink } from './state.js'

type Engine = EngineInterface

/** `manual`: what the button and the list of the manual's problems need (problems.tsx); none hides them. */
export type IssuesData = { issues: IssuesState; spec: SpecProject; manual?: ManualData }

// A comment being published: more c presses are let go meanwhile.
let isPosting = false

/** The number of the issue a row key, or one of its action buttons (`iact:<action>:<n>`), names, or 0. */
export const numberOf = (key: string): number => Number(/^(?:issue|iact:[a-z]+):(\d+)$/.exec(key)?.[1] ?? 0)

// Issues being fetched to read: a second press meanwhile is let go.
const reading = new Set<number>()

/** What a row says of the changes citing the issue. */
function linkLineOf(ctx: PaneCtx, link: IssueLink, key: string): RenderChildren {
  const { Text } = ctx.ui

  if (link.active.length > 1) {
    return (
      <Text key={key} color={TONE.note} wrap="truncate-end">
        {'   '}
        {ICON.warn} {link.active.length} changes: {link.active.join(', ')}
      </Text>
    )
  }
  if (link.active.length === 1) {
    return (
      <Text key={key} color={TONE.link} wrap="truncate-end">
        {'   ⇐ '}
        {link.active[0]}
      </Text>
    )
  }
  if (link.archived.length > 0) {
    return (
      <Text key={key} color={TONE.dim} wrap="truncate-end">
        {'   ⇐ '}
        {link.archived.map(one => one.name).join(', ')} (arquivada)
      </Text>
    )
  }

  return undefined
}

/** Why the issues could not be read, and what to do. */
function failureOf(ctx: PaneCtx, state: IssuesState): RenderChildren {
  const { Box, Text } = ctx.ui
  const said = (title: string, hint: string, color: string = TONE.bad) => (
    <Box key="issues-failure" flexDirection="column">
      <Text color={color} bold wrap="wrap">
        {ICON.warn} {title}
      </Text>
      <Text color={TONE.dim} wrap="wrap">
        {hint}
      </Text>
    </Box>
  )

  const title = failureTitleOf(state)

  return state.failure === 'no-gh'
    ? said(title, 'instale o GitHub CLI (https://cli.github.com) e tecle r')
    : state.failure === 'no-login'
      ? said(title, 'rode `gh auth login` e tecle r')
      : state.failure === 'no-repo'
        ? said(title, state.error === '' ? 'esta pasta não tem remoto no GitHub' : `remoto: ${state.error}`)
        : state.failure === 'disabled'
          ? said(title, 'ative as issues nas configurações do repositório', TONE.warn)
          : state.failure === 'failed'
            ? said(title, 'r tentar de novo')
            : undefined
}

export function issuesTab($: Engine, ctx: PaneCtx, data: IssuesData): RenderChildren {
  const { Box, Text, Button, Input } = ctx.ui
  const { act, sel, empty, chosen, tabKey, width } = ctx
  const { issues: state, spec } = data

  if (ctx.chosen.issuesView === 'manual' && data.manual !== undefined) {
    return problemsTab($, ctx, state, spec, data.manual)
  }
  const cwd = state.repo === '' ? '' : spec.root || ctx.state.root
  const needle = chosen.filter.trim().toLowerCase()
  const holds = (issue: Issue, typed: string) => {
    const lower = typed.trim().toLowerCase().replace(/^#/, '')

    return lower === '' || issue.title.toLowerCase().includes(lower) || String(issue.number) === lower
  }
  const ordered = inUrgencyOrder(state.issues)
  const visible = ordered.filter(issue => holds(issue, needle))
  const filter = filterOf($, ctx, typed => ordered.filter(issue => holds(issue, typed)).map(issue => `issue:${issue.number}`), 'filtrar por título ou número')
  const current = visible.find(issue => issue.number === numberOf(chosen.cursor))
  // The urgency groups of what shows (design D3): a title before the first
  // issue of each, none at all when nothing shown has an urgency.
  const urgencies = visible.map(issue => urgencyOf(issue.labels))
  const isGrouped = urgencies.some(urgency => urgency !== NO_URGENCY)
  const groupSize = (urgency: number) => urgencies.filter(one => one === urgency).length
  const groupTitle = (urgency: number) => {
    const name = URGENCIES[urgency] ?? 'sem urgência'

    return (
      <Text key={`igroup:${urgency}`} wrap="truncate-end">
        <Text color={urgency === NO_URGENCY ? TONE.dim : (SEV_COLOR[name] ?? TONE.fg)} bold>
          {name}
        </Text>
        <Text color={TONE.dim}> · {groupSize(urgency)}</Text>
      </Text>
    )
  }
  const where = async (): Promise<string> => cwd || (await $.session.cwd())

  const open = async () => {
    const ran = await openInBrowser($, await where(), state.repo, current?.number)

    if (ran.exitCode !== 0) {
      $.ui.toast(`${ICON.warn} gh: ${firstLine(ran.stderr || ran.stdout) || `saiu com ${ran.exitCode}`}`)
    }
  }
  const newChange = async (issue: Issue) => {
    const link = linkOf(spec, issue.number)
    const draft = (await $.prompt.read().catch(() => ({ text: '' }))).text

    if ((link.active.length > 0 || draft.trim() !== '') && !(await confirmed($, chosen, `new-issue:${issue.number}`))) {
      return
    }
    await patch($, { armed: '' })
    const body = await issueBody($, await where(), state.repo, issue.number)

    if (await toPrompt($, issueAsk(issue, body), 'replace')) {
      $.ui.toast(`${ICON.bolt} pedido da #${issue.number} no prompt: revise e envie`)
    }
  }
  const comment = async (issue: Issue) => {
    const isReady = chosen.armed === `comment:${issue.number}` && chosen.issueCommentFor === issue.number && chosen.issueComment.trim() !== ''

    if (!isReady) {
      await patch($, { issueCommentFor: issue.number, issueComment: chosen.issueCommentFor === issue.number ? chosen.issueComment : '' })
      await focusField($, 'comment')

      return
    }
    if (isPosting) {
      return
    }
    isPosting = true

    try {
      const ran = await commentIssue($, await where(), state.repo, issue.number, chosen.issueComment)

      if (ran.exitCode === 0) {
        await patch($, { armed: '', issueComment: '', issueCommentFor: 0 })
        $.ui.toast(`${ICON.check} comentário publicado em #${issue.number}`)
        await refreshIssues($)
      } else {
        await patch($, { armed: '' })
        $.ui.toast(`${ICON.warn} gh: ${firstLine(ran.stderr || ran.stdout) || `saiu com ${ran.exitCode}`}`)
      }
    } finally {
      isPosting = false
    }
  }
  // Enter keeps the text and arms publishing: only the next c, in CODE, sends it.
  const keepComment = async (typed: string) => {
    const number = chosen.issueCommentFor

    await patch($, { issueComment: typed })
    await ctx.backToCode(`issue:${number}`)
    if (typed.trim() !== '') {
      await confirmed($, { ...chosen, armed: '' }, `comment:${number}`)
    }
  }
  const close = async (issue: Issue, link: IssueLink) => {
    if (!canClose(issue, link) || !(await confirmed($, chosen, `close:${issue.number}`))) {
      return
    }
    const change = [...link.archived].sort((a, b) => a.date.localeCompare(b.date)).pop()?.name ?? ''
    const closed = await closeIssue($, await where(), state.repo, issue.number, change)

    if (closed.kind === 'failed') {
      await setCloseError($, issue.number, closed.error)
      $.ui.toast(`${ICON.warn} #${issue.number}: ${closed.error}`)

      return
    }
    await setCloseError($, issue.number, '')
    await dropFromNotice($, number => number === issue.number)
    $.ui.toast(`${ICON.check} #${issue.number} ${closed.kind === 'skipped' ? 'já estava fechada' : 'fechada'}`)
    await refreshIssues($)
  }
  // e: the issue and its comments as Markdown, in a file of the session, opened in the editor.
  const readInEditor = async (issue: Issue) => {
    if (reading.has(issue.number)) {
      return
    }
    reading.add(issue.number)

    try {
      $.ui.toast(`${ICON.spin} lendo #${issue.number}…`)
      const got = await readIssue($, await where(), state.repo, issue.number)

      if ('error' in got) {
        $.ui.toast(`${ICON.warn} gh: ${got.error}`)

        return
      }
      const dir = `${modeDir(await $.env.get('XDG_RUNTIME_DIR'), await $.session.id())}/issues`
      const name = `issue-${issue.number}.md`

      await $.fs.write(`${dir}/${name}`, got.text)
      await openHelix($, dir, name)
    } catch (error) {
      $.ui.toast(`${ICON.warn} #${issue.number}: ${String(error)}`)
    } finally {
      reading.delete(issue.number)
    }
  }
  const toChange = async (link: IssueLink) => {
    const name = link.active[0]

    if (name === undefined) {
      $.ui.toast(`${ICON.warn} nenhuma change ativa cita esta issue`)

      return
    }
    await patch($, { subtab: 'detail', issuesView: 'issues', specSelected: name, cursor: '', armed: '', filter: '', isFiltering: false })
  }

  // The buttons under the issue on the cursor (the first one, with the cursor
  // off the list): the same actions as its keys,
  // each with its key; out of j/k, so the cursor still walks issue by issue.
  const actionsOf = (issue: Issue, link: IssueLink): RenderChildren => {
    const n = issue.number
    const armed = (what: string) => chosen.armed === `${what}:${n}`
    const button = (action: string, hotkey: string, color: string, icon: string, label: string, press: () => unknown) => (
      <Button key={`iact:${action}:${n}`} plain onPress={press}>
        <Text color={TONE.dim}>{hotkey} </Text>
        <Text color={color}>
          {icon} {label}
        </Text>
      </Button>
    )

    return (
      <Box key={`iacts:${n}`} flexDirection="row" columnGap={2} flexWrap="wrap" paddingLeft={3}>
        {button('read', 'e', TONE.brand, ICON.read, 'ler', () => readInEditor(issue))}
        {button('new', 'n', TONE.ok, ICON.plus, armed('new-issue') ? 'confirmar change' : 'nova change', () => newChange(issue))}
        {link.active.length > 0 && button('change', 'l', TONE.link, ICON.link, 'ir à change', () => toChange(link))}
        {button('comment', 'c', TONE.note, ICON.edit, armed('comment') ? 'publicar' : 'comentar', () => comment(issue))}
        {button('browse', 'o', TONE.link, ICON.web, 'navegador', open)}
        {canClose(issue, link) && button('close', 'x', TONE.warn, ICON.cross, armed('close') ? 'confirmar fechar' : 'fechar', () => close(issue, link))}
      </Box>
    )
  }

  const failure = failureOf(ctx, state)
  const isListUsable = state.failure === '' || (state.failure === 'failed' && state.issues.length > 0)

  if (state.repo !== '' && (state.failure === '' || state.failure === 'failed')) {
    tabKey('browse', 'o', 'abrir', open)
  }
  if (current !== undefined && isListUsable) {
    const link = linkOf(spec, current.number)
    tabKey('read', 'e', 'ler', () => readInEditor(current))
    tabKey('new', 'n', chosen.armed === `new-issue:${current.number}` ? (link.active.length > 0 ? 'nova change? n de novo' : 'substituir rascunho? n de novo') : 'nova change', () => newChange(current))
    tabKey('comment', 'c', chosen.armed === `comment:${current.number}` ? 'publicar? c de novo' : 'comentar', () => comment(current))
    if (canClose(current, link)) {
      tabKey('close', 'x', chosen.armed === `close:${current.number}` ? 'fechar? x de novo' : 'fechar', () => close(current, link))
    }
  }
  if (isListUsable && state.issues.length > 0) {
    tabKey('filter', 'f', 'filtro', filter.openFilter)
  }
  draftKey($, ctx, { issues: state, spec })
  const draft = draftActions($, ctx, { issues: state, spec })

  return (
    <Box flexDirection="column">
      <Text color={TONE.link} bold wrap="truncate-end">
        {ICON.issue} {state.repo || 'GitHub'}
        {state.isLoading ? <Text color={TONE.warn}> {ICON.spin}</Text> : ''}
      </Text>
      {!state.isRead && state.isLoading && empty('lendo as issues…')}
      {failure}
      {isListUsable && filter.line}
      {state.isRead && state.failure === '' && state.issues.length === 0 && empty(`Nenhuma issue aberta no ${state.repo}.`, 'o', 'abrir no navegador')}
      {isListUsable && state.issues.length > 0 && visible.length === 0 && empty(`nada com «${chosen.filter.trim()}»`)}
      {isListUsable &&
        visible.map((issue, at) => {
          const key = `issue:${issue.number}`
          const urgency = urgencies[at] ?? NO_URGENCY
          const isFirstOfGroup = isGrouped && (at === 0 || urgencies[at - 1] !== urgency)
          const link = linkOf(spec, issue.number)
          const error = state.closeErrors[String(issue.number)]
          const title = `#${issue.number} ${issue.title}`

          return (
            <Box key={`irow:${issue.number}`} flexDirection="column">
              {isFirstOfGroup && groupTitle(urgency)}
              <Button key={key} plain onPress={act(key, () => toChange(link))}>
                {sel(key)}
                <Text color={TONE.fg} wrap="truncate-end">
                  {title.length > width - 2 ? `${title.slice(0, Math.max(1, width - 3))}…` : title}
                </Text>
              </Button>
              {issue.labels.length > 0 && (
                <Text key={`labels:${issue.number}`} color={TONE.dim} wrap="truncate-end">
                  {'   '}
                  {issue.labels.join(' · ')}
                </Text>
              )}
              {linkLineOf(ctx, link, `link:${issue.number}`)}
              {issue.number === (current ?? visible[0])?.number && actionsOf(issue, link)}
              {error !== undefined && (
                <Text key={`close-error:${issue.number}`} color={TONE.bad} wrap="wrap">
                  {'   '}
                  {ICON.warn} {error}
                </Text>
              )}
            </Box>
          )
        })}
      {isListUsable && state.hasMore && (
        <Text key="issues-more" color={TONE.dim}>
          mostrando {MAX_ISSUES} de mais de {MAX_ISSUES} · o abrir no navegador
        </Text>
      )}
      {state.repo !== '' && (state.failure === '' || state.failure === 'failed') && chosen.issueDraftFor !== REPO && (
        <Button key="inew" plain onPress={draft.press}>
          <Text color={chosen.armed.endsWith(`:${REPO}`) ? TONE.warn : TONE.ok}>
            {ICON.plus} {draft.label}
          </Text>
        </Button>
      )}
      {data.manual !== undefined && problemsButtonOf($, ctx, data.manual)}
      {draftBoxOf($, ctx, { issues: state, spec }, 'repo')}
      {chosen.issueCommentFor > 0 && (
        <Box key="comment-box" flexDirection="column" marginTop={1}>
          <Text color={TONE.dim}>comentário em #{chosen.issueCommentFor}</Text>
          <Input
            key="comment"
            rows={3}
            value={chosen.issueComment}
            placeholder="o que dizer na issue?"
            submitLabel="guardar"
            onSubmit={value => {
              void keepComment(value)
            }}
          />
        </Box>
      )}
    </Box>
  )
}

/** The Workbench's right column on an issue: title, labels, link, the changes citing it. */
export function issueDetailOf(ctx: PaneCtx, data: IssuesData, number: number): RenderChildren {
  const { Box, Text } = ctx.ui
  const issue = data.issues.issues.find(one => one.number === number)

  if (issue === undefined) {
    return ctx.empty(`#${number} não está na lista.`)
  }
  const link = linkOf(data.spec, number)
  const error = data.issues.closeErrors[String(number)]

  return (
    <Box key="issue-detail" flexDirection="column">
      <Text color={TONE.brand} bold wrap="wrap">
        {ICON.issue} #{issue.number} {issue.title}
      </Text>
      <Text color={TONE.dim} wrap="truncate-end">
        {issue.url}
      </Text>
      <Text color={TONE.dim}>atualizada em {issue.updatedAt.slice(0, 10)}</Text>
      {issue.labels.length > 0 && (
        <Text key="issue-labels" color={TONE.note} wrap="wrap">
          {issue.labels.join(' · ')}
        </Text>
      )}
      {linkLineOf(ctx, link, 'issue-link')}
      {link.active.length === 0 && link.archived.length === 0 && <Text color={TONE.dim}>nenhuma change cita esta issue · n nova change</Text>}
      {canClose(issue, link) && <Text color={TONE.warn}>x fecha a issue (as changes estão arquivadas)</Text>}
      {error !== undefined && (
        <Text key="issue-error" color={TONE.bad} wrap="wrap">
          {ICON.warn} {error}
        </Text>
      )}
    </Box>
  )
}
