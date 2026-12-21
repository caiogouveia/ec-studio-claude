// security/pane.tsx: the Git tab's Segurança sub-tab (change security-alerts,
// capability security-alerts): the open alerts of GitHub in groups, a kind
// that failed in its place, an alert's detail, and the keys n (the request
// for the fix, never sent), o (the browser) and t (the filter). It draws from
// the `security` state alone; no key changes an alert on GitHub.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { SecretPlaces, SecurityAlert, SecurityCause, SecurityKind, SecurityState, SpecProject } from '../../types'
import { toPrompt } from '../agent.js'
import { openUrl } from '../ci/actions.js'
import { confirmed } from '../confirm.js'
import { failureHintOf, failureTitleOf } from '../forge/common.js'
import { ICON } from '../icons.js'
import type { PaneCtx } from '../pane/context.js'
import { patch } from '../repo.js'
import { alertIndex } from '../spec/parse.js'
import { TONE } from '../ui-kit.js'
import { ASK_MAX_ALERTS, securityAsk } from './ask.js'
import type { AlertGroup } from './group.js'
import { KINDS, KIND_NAME, SEVERITY_WORD, filteredAlerts, groupsOf, nextFilter, pageOf } from './group.js'
import { ensurePlaces, patchSecurity, placesOf, readSecurity } from './state.js'

type Engine = EngineInterface

const SEVERITY_TONE: Readonly<Record<SecurityAlert['severity'], string>> = {
  critical: TONE.bad,
  high: TONE.bad,
  medium: TONE.warn,
  low: TONE.note,
  none: TONE.dim,
}

/** A kind's tag on a group's row. */
const KIND_TAG: Readonly<Record<SecurityKind, string>> = { dependabot: 'dep', 'code-scanning': 'code', 'secret-scanning': 'segredo' }

// ── Rows' keys ──────────────────────────────────────────────────────────────

const groupRow = (key: string): string => `sgrp:${key}`
const alertRow = (id: string): string => `salert:${id}`
const kindRow = (kind: SecurityKind): string => `skind:${kind}`

/** The web of the repository's host: `https://github.com`. */
const webOf = (state: SecurityState): string => `${state.forge?.scheme ?? 'https'}://${state.forge?.host ?? 'github.com'}`

/** What failed in one kind, and what to do (D6); never a word of what gh printed. */
export const causeSay = (kind: SecurityKind, cause: SecurityCause, status: number): { title: string; hint: string } => {
  const http = status > 0 ? ` (HTTP ${status})` : ''
  const name = KIND_NAME[kind]

  switch (cause) {
    case 'rate-limit':
      return { title: `${name}: o limite de uso da API do GitHub foi atingido${http}`, hint: 'tente mais tarde e tecle r' }
    case 'sso':
      return { title: `${name}: a organização exige SSO e o token do gh não foi autorizado${http}`, hint: 'rode `gh auth refresh` e autorize o SSO da organização' }
    case 'disabled':
      return { title: `${name} está desligado neste repositório${http}`, hint: 'ligue em Settings › Code security and analysis, no GitHub' }
    case 'no-analysis':
      return { title: `o code scanning não está configurado: nenhuma análise${http}`, hint: 'configure o CodeQL (ou outra ferramenta) em Settings › Code security and analysis' }
    case 'no-ghas':
      return { title: `o code scanning exige o GitHub Advanced Security neste repositório${http}`, hint: 'ligue o Advanced Security nas configurações do repositório' }
    case 'no-permission':
      return { title: `sem permissão para ler os alertas de ${name}${http}`, hint: 'ler alertas pede escrita no repositório: rode `gh auth refresh -s security_events` e tecle r' }
    case 'timeout':
      return { title: `${name}: a leitura passou de 60 s`, hint: 'tecle r para tentar de novo' }
    default:
      return { title: `${name}: o gh falhou${http}`, hint: 'tecle r para tentar de novo' }
  }
}

// ── Links to the changes (spec "Vínculo dos alertas com as changes") ────────

type Links = ReturnType<typeof alertIndex>

const linksOf = (spec: SpecProject): Links => alertIndex(spec.changes, spec.archived)

/** An alert's link: `⇐ a`, `2 changes: a, b` (amber), `⇐ a (arquivada)`, or none. */
const alertLink = (links: Links, id: string): { text: string; tone: string } | undefined => {
  const link = links.get(id)

  if (link === undefined) {
    return undefined
  }
  if (link.active.length > 1) {
    return { text: `${link.active.length} changes: ${link.active.join(', ')}`, tone: TONE.warn }
  }
  if (link.active.length === 1) {
    return { text: `⇐ ${link.active[0]}`, tone: TONE.link }
  }
  if (link.archived.length > 0) {
    return { text: `⇐ ${link.archived[link.archived.length - 1]} (arquivada)`, tone: TONE.dim }
  }

  return undefined
}

/** The active changes that cite an alert of the group, with how many they cover. */
const groupChanges = (links: Links, group: AlertGroup, which: 'active' | 'archived'): { name: string; count: number }[] => {
  const counts = new Map<string, number>()

  for (const alert of group.alerts) {
    for (const name of links.get(alert.id)?.[which] ?? []) {
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
  }

  return [...counts.entries()].map(([name, count]) => ({ name, count }))
}

/** A group's link: `⇐ fix-vitest 1/2`, the archived ones only when no active change cites it. */
const groupLink = (links: Links, group: AlertGroup): string => {
  const active = groupChanges(links, group, 'active')
  const listed = active.length > 0 ? active : groupChanges(links, group, 'archived').map(one => ({ ...one, name: `${one.name} (arquivada)` }))

  return listed.length === 0 ? '' : `⇐ ${listed.map(one => `${one.name} ${one.count}/${group.alerts.length}`).join(', ')}`
}

// ── What the cursor is on ───────────────────────────────────────────────────

type OnCursor = { group?: AlertGroup; alert?: SecurityAlert; kind?: SecurityKind }

const onCursorOf = (cursor: string, groups: readonly AlertGroup[], detail: SecurityAlert | undefined): OnCursor => {
  if (detail !== undefined) {
    return { alert: detail, group: groups.find(one => one.key === detail.group), kind: detail.kind }
  }
  if (cursor.startsWith('sgrp:')) {
    const group = groups.find(one => groupRow(one.key) === cursor)

    return { group, kind: group?.kind }
  }
  if (cursor.startsWith('salert:')) {
    const group = groups.find(one => one.alerts.some(alert => alertRow(alert.id) === cursor))

    return { group, alert: group?.alerts.find(alert => alertRow(alert.id) === cursor), kind: group?.kind }
  }
  if (cursor.startsWith('skind:')) {
    return { kind: cursor.slice('skind:'.length) as SecurityKind }
  }

  return {}
}

// ── Actions ─────────────────────────────────────────────────────────────────

/** `n`: the request for the group's fix into the prompt, never sent; twice over a draft or a change that cites the group. */
async function newChange($: Engine, ctx: PaneCtx, group: AlertGroup, links: Links): Promise<void> {
  const active = groupChanges(links, group, 'active')
  const draft = (await $.prompt.read().catch(() => ({ text: '' }))).text

  if ((active.length > 0 || draft.trim() !== '') && !(await confirmed($, ctx.chosen, `sec-new:${group.key}`))) {
    return
  }
  await patch($, { armed: '' })
  const state = await readSecurity($)
  let places = new Map<string, SecretPlaces>()

  // A secret's places go in the request: read first (spec "Locais de um segredo no pedido").
  if (group.kind === 'secret-scanning') {
    await patchSecurity($, { isAsking: true })
    try {
      places = await placesOf($, group.alerts.slice(0, ASK_MAX_ALERTS).map(one => one.number))
    } finally {
      await patchSecurity($, { isAsking: false })
    }
  }
  const asked = securityAsk(group, places, state.forge === null ? '' : pageOf(webOf(state), state.forge.repo, group.kind, group))

  if (await toPrompt($, asked, 'replace')) {
    $.ui.toast(`${ICON.bolt} pedido de ${group.name} no prompt: revise e envie`)
  }
}

/** `l` on an alert: its detail (in the dock), and a secret's places read. */
async function openAlert($: Engine, ctx: PaneCtx, alert: SecurityAlert): Promise<void> {
  await patch($, { cursor: alertRow(alert.id), armed: '' })
  if (!ctx.isWorkbench) {
    await patchSecurity($, { detail: alert.id })
  }
  if (alert.kind === 'secret-scanning') {
    void ensurePlaces($, alert.number)
  }
}

/** `l` on a group: open or close it. */
async function toggleGroup($: Engine, group: AlertGroup): Promise<void> {
  await patch($, { cursor: groupRow(group.key), armed: '' })
  await patchSecurity($, now => ({ opened: now.opened.includes(group.key) ? now.opened.filter(one => one !== group.key) : [...now.opened, group.key] }))
}

/** `t`: the next filter; a cursor whose row leaves the list goes to the first row. */
async function stepFilter($: Engine, ctx: PaneCtx, groups: readonly AlertGroup[]): Promise<void> {
  const state = await readSecurity($)
  const filter = nextFilter(state.filter)
  const on = onCursorOf(ctx.chosen.cursor, groups, undefined)

  await patchSecurity($, { filter, detail: '' })
  if (filter !== '' && on.kind !== undefined && on.kind !== filter) {
    await patch($, { cursor: '', armed: '' })
  }
}

/** `h`: out of the detail onto its alert; on an alert of an open group, the group closes onto its row. */
export async function securityBack($: Engine, cursor: string): Promise<void> {
  const state = await readSecurity($)

  if (state.detail !== '') {
    const id = state.detail

    await patchSecurity($, { detail: '' })
    await patch($, { cursor: alertRow(id), armed: '' })

    return
  }
  if (cursor.startsWith('salert:')) {
    const id = cursor.slice('salert:'.length)
    const alert = KINDS.flatMap(kind => state.kinds[kind].alerts).find(one => one.id === id)

    if (alert !== undefined) {
      await patchSecurity($, now => ({ opened: now.opened.filter(one => one !== alert.group) }))
      await patch($, { cursor: groupRow(alert.group), armed: '' })
    }
  }
}

/** Whether h has a level to go back to in the sub-tab. */
export const hasSecurityBack = (state: SecurityState, cursor: string): boolean => state.detail !== '' || cursor.startsWith('salert:')

// ── Drawing ─────────────────────────────────────────────────────────────────

/** The sub-tab: its failure, the detail of an alert, or the list (always the list in the Workbench's left column). */
export function securityTab($: Engine, ctx: PaneCtx, isListOnly = false): RenderChildren {
  const { ui, security: state, empty } = ctx
  const { Box, Text } = ui

  if (state.failure !== '') {
    const failure =
      state.failure === 'not-github'
        ? { title: 'os alertas de segurança só são lidos no GitHub', hint: `este repositório é de ${state.forge?.host ?? 'outro provedor'}` }
        : state.failure === 'failed'
          ? { title: `não consegui ler os alertas: ${state.error.split('\n')[0] ?? ''}`, hint: 'tecle r para tentar de novo' }
          : (() => {
              const like = { failure: state.failure, repo: state.forge?.repo ?? '', error: state.error, forge: state.forge }

              return { title: failureTitleOf(like), hint: failureHintOf(like) }
            })()

    return (
      <Box flexDirection="column">
        <Text color={state.failure === 'not-github' ? TONE.note : TONE.warn} bold wrap="wrap">
          {ICON.warn} {failure.title}
        </Text>
        {failure.hint !== '' && (
          <Text color={TONE.dim} wrap="wrap">
            {failure.hint}
          </Text>
        )}
      </Box>
    )
  }
  if (state.readAt === 0) {
    return empty(`${ICON.spin} lendo os alertas de segurança…`)
  }
  const links = linksOf(ctx.specProject)
  const groups = groupsOf(filteredAlerts(state))
  const all = groupsOf(KINDS.flatMap(kind => state.kinds[kind].alerts))
  const detail = isListOnly || state.detail === '' ? undefined : all.flatMap(one => one.alerts).find(one => one.id === state.detail)

  if (detail !== undefined) {
    keysOf($, ctx, state, groups, onCursorOf('', all, detail), links)

    return alertDetailOf(ctx, detail, state.places[detail.id], links, true)
  }
  // The rows first: the keys follow the row the cursor is on (a row gone, the first one, as j/k see it).
  const list = listOf($, ctx, state, groups, links)
  const cursor = ctx.chosen.cursor === '' || ctx.acts.some(([key]) => key === ctx.chosen.cursor) ? ctx.chosen.cursor : (ctx.acts[0]?.[0] ?? '')

  keysOf($, ctx, state, groups, onCursorOf(cursor, all, undefined), links)

  return list
}

/** The keys where the cursor stands: n and o on a group or an alert, o on a kind's line, t always. */
function keysOf($: Engine, ctx: PaneCtx, state: SecurityState, groups: readonly AlertGroup[], on: OnCursor, links: Links): void {
  const { tabKey, chosen } = ctx
  const forge = state.forge

  if (on.group !== undefined) {
    const group = on.group
    const active = groupChanges(links, group, 'active')
    const label = chosen.armed === `sec-new:${group.key}` ? (active.length > 0 ? `já tem change: ${active[0]?.name ?? ''}? n de novo` : 'substituir rascunho? n de novo') : 'nova change'

    tabKey('sec-new', 'n', label, () => void newChange($, ctx, group, links))
  }
  if (forge !== null) {
    const url =
      on.alert !== undefined
        ? on.alert.url
        : on.group !== undefined
          ? pageOf(webOf(state), forge.repo, on.group.kind, on.group)
          : on.kind !== undefined
            ? pageOf(webOf(state), forge.repo, on.kind)
            : ''

    if (url !== '') {
      tabKey('sec-open', 'o', 'navegador', () => void openUrl($, url))
    }
  }
  tabKey('sec-filter', 't', state.filter === '' ? 'filtro' : `filtro: ${KIND_NAME[state.filter]}`, () => void stepFilter($, ctx, groups))
}

/** The list: the filter, each kind that failed or was cut, then the groups and the alerts of the open ones. */
function listOf($: Engine, ctx: PaneCtx, state: SecurityState, groups: readonly AlertGroup[], links: Links): RenderChildren {
  const { ui, act, sel, empty } = ctx
  const { Box, Text, Button } = ui
  const kinds = KINDS.filter(kind => state.filter === '' || state.filter === kind)
  const failed = kinds.filter(kind => state.kinds[kind].cause !== '')
  const cut = kinds.filter(kind => state.kinds[kind].isCut)
  const isEmpty = groups.length === 0

  return (
    <Box flexDirection="column">
      <Box flexDirection="row" columnGap={1} flexWrap="wrap">
        {state.forge !== null && <Text color={TONE.dim}>{state.forge.repo}</Text>}
        {state.filter !== '' && (
          <Text color={TONE.brand} bold>
            {KIND_NAME[state.filter]}
          </Text>
        )}
        {state.filter !== '' && <Text color={TONE.dim}>· t troca o filtro</Text>}
        {(state.isLoading || state.isAsking) && <Text color={TONE.dim}>{ICON.spin}{state.isAsking ? ' lendo locais…' : ''}</Text>}
      </Box>
      {failed.map(kind => {
        const one = state.kinds[kind]
        const say = causeSay(kind, one.cause as SecurityCause, one.status)
        const key = kindRow(kind)

        return (
          <Button key={key} plain onPress={act(key, () => undefined)}>
            {sel(key)}
            <Text color={TONE.warn} wrap="wrap">
              {ICON.warn} {say.title}
              {one.isStale ? ' · os alertas abaixo são da leitura anterior (desatualizados)' : ''}
            </Text>
            <Text color={TONE.dim} wrap="wrap">
              {' '}
              · {say.hint}
            </Text>
          </Button>
        )
      })}
      {cut.map(kind => (
        <Text key={`cut-${kind}`} color={TONE.warn} wrap="wrap">
          {ICON.warn} {KIND_NAME[kind]}: mais de 1000 alertas abertos, a lista mostra 1000 · o num grupo abre todos no navegador
        </Text>
      ))}
      {isEmpty && failed.length === 0 && empty(state.filter === '' ? 'não há alertas de segurança abertos' : `não há alertas abertos de ${KIND_NAME[state.filter]}`)}
      {groups.flatMap(group => {
        const isOpen = state.opened.includes(group.key)
        const key = groupRow(group.key)
        const link = groupLink(links, group)
        const row = (
          <Button key={key} plain onPress={act(key, () => void toggleGroup($, group))}>
            {sel(key)}
            <Text color={TONE.dim}>{isOpen ? '▾ ' : '▸ '}</Text>
            <Text color={TONE.dim}>{KIND_TAG[group.kind]} </Text>
            <Text color={TONE.fg} bold>
              {`${group.name} · ${group.alerts.length === 1 ? '1 alerta' : `${group.alerts.length} alertas`} · `}
            </Text>
            <Text color={SEVERITY_TONE[group.severity]} bold>
              {SEVERITY_WORD[group.severity]}
            </Text>
            {link !== '' && <Text color={TONE.link}> {link}</Text>}
          </Button>
        )

        return isOpen ? [row, ...group.alerts.map(alert => alertRowOf($, ctx, alert, links))] : [row]
      })}
    </Box>
  )
}

/** One alert under its group: number, severity, place, and the change that cites it. */
function alertRowOf($: Engine, ctx: PaneCtx, alert: SecurityAlert, links: Links): RenderChildren {
  const { ui, act, sel } = ctx
  const { Text, Button } = ui
  const key = alertRow(alert.id)
  const link = alertLink(links, alert.id)

  return (
    <Button key={key} plain onPress={act(key, () => void openAlert($, ctx, alert))}>
      {sel(key)}
      <Text color={TONE.dim}>{'   '}#{alert.number} </Text>
      <Text color={SEVERITY_TONE[alert.severity]}>{SEVERITY_WORD[alert.severity]}</Text>
      {alert.place !== '' && <Text color={TONE.fg}> {alert.place}</Text>}
      {link !== undefined && <Text color={link.tone}> {link.text}</Text>}
    </Button>
  )
}

const VALIDITY: Readonly<Record<string, string>> = { active: 'ativo', inactive: 'inativo', unknown: 'desconhecida' }

/** An alert whole: the fields of its kind (spec "Detalhe do alerta" and "Detalhe de um segredo"). */
export function alertDetailOf(ctx: PaneCtx, alert: SecurityAlert, places: SecretPlaces | undefined, links: Links, hasHint: boolean): RenderChildren {
  const { Box, Text } = ctx.ui
  const field = (key: string, label: string, value: string, color: string = TONE.fg) =>
    value === '' ? null : (
      <Text key={key} wrap="wrap">
        <Text color={TONE.dim}>{label}: </Text>
        <Text color={color}>{value}</Text>
      </Text>
    )
  const link = alertLink(links, alert.id)
  const head = (
    <Box key="sec-head" flexDirection="row" columnGap={1} flexWrap="wrap">
      <Text color={TONE.fg} bold>
        {alert.id}
      </Text>
      <Text color={SEVERITY_TONE[alert.severity]} bold>
        {SEVERITY_WORD[alert.severity]}
      </Text>
      {link !== undefined && <Text color={link.tone}>{link.text}</Text>}
    </Box>
  )
  const hint = hasHint ? (
    <Text key="sec-hint" color={TONE.dim}>
      h volta · o navegador · n change de correção
    </Text>
  ) : null
  let body: RenderChildren = null

  if (alert.dependabot !== undefined) {
    const d = alert.dependabot

    body = [
      field('d-pkg', 'pacote', `${d.pkg}${d.ecosystem === '' ? '' : ` (${d.ecosystem})`}`),
      field('d-manifest', 'manifest', d.manifest),
      field('d-scope', 'escopo', d.scope),
      field('d-ids', 'advisory', [d.ghsa, d.cve].filter(Boolean).join(' · ')),
      field('d-cvss', 'CVSS', d.cvss === null ? '' : String(d.cvss)),
      field('d-range', 'faixa vulnerável', d.range),
      d.patched === '' ? field('d-patched', 'versão corrigida', 'ainda não há versão corrigida', TONE.warn) : field('d-patched', 'versão corrigida', d.patched, TONE.ok),
      field('d-summary', 'resumo', d.summary),
      d.description === '' ? null : (
        <Box key="d-desc" marginTop={1}>
          <Text color={TONE.fg} wrap="wrap">
            {d.description.length > 4000 ? `${d.description.slice(0, 4000)}… (o navegador mostra o resto)` : d.description}
          </Text>
        </Box>
      ),
    ]
  } else if (alert.code !== undefined) {
    const c = alert.code

    body = [
      field('c-rule', 'regra', c.ruleName !== '' && c.ruleName !== c.rule ? `${c.rule} (${c.ruleName})` : c.rule),
      field('c-tool', 'ferramenta', c.tool),
      field('c-place', 'local', c.line > 0 ? `${c.path}:${c.line}` : c.path),
      field('c-message', 'mensagem', c.message),
      field('c-desc', 'regra diz', c.ruleDescription),
    ]
  } else if (alert.secret !== undefined) {
    const s = alert.secret
    const where =
      places === undefined || places.isLoading ? (
        <Text key="s-loading" color={TONE.dim}>
          {ICON.spin} lendo os locais…
        </Text>
      ) : places.cause !== '' ? (
        <Text key="s-failed" color={TONE.warn} wrap="wrap">
          {ICON.warn} locais não lidos: {causeSay('secret-scanning', places.cause, places.status).title} · o abre no navegador
        </Text>
      ) : places.locations.length === 0 ? (
        <Text key="s-none" color={TONE.dim}>
          o GitHub não informou locais
        </Text>
      ) : (
        places.locations.map((one, index) => (
          <Text key={`s-loc-${index}`} color={TONE.fg} wrap="wrap">
            {'  '}
            {one.path === '' ? one.type : `${one.path}${one.line > 0 ? `:${one.line}` : ''}`}
            {one.commit === '' ? '' : <Text color={TONE.dim}> · commit {one.commit.slice(0, 7)}</Text>}
          </Text>
        ))
      )

    body = [
      field('s-type', 'tipo do segredo', s.typeName),
      field('s-validity', 'validade', VALIDITY[s.validity] ?? (s.validity || 'desconhecida')),
      field('s-bypass', 'bypass da proteção de push', s.isBypassed ? 'sim' : 'não', s.isBypassed ? TONE.warn : TONE.fg),
      <Text key="s-places" color={TONE.dim}>
        locais (até 20):
      </Text>,
      where,
    ]
  }

  return (
    <Box flexDirection="column">
      {head}
      {body}
      {hint}
    </Box>
  )
}

/** The Workbench's right column: the cursor's alert whole, or a group's alerts with severity and place. */
export function securityDetailOf(ctx: PaneCtx): RenderChildren {
  const { ui, security: state, chosen, empty } = ctx
  const { Box, Text } = ui
  const links = linksOf(ctx.specProject)
  const all = groupsOf(KINDS.flatMap(kind => state.kinds[kind].alerts))
  const on = onCursorOf(chosen.cursor, all, undefined)

  if (on.alert !== undefined) {
    return alertDetailOf(ctx, on.alert, state.places[on.alert.id], links, false)
  }
  if (on.group !== undefined) {
    const group = on.group

    return (
      <Box flexDirection="column">
        <Text color={TONE.fg} bold wrap="wrap">
          {group.name} · {KIND_NAME[group.kind]}
        </Text>
        {group.alerts.map(alert => (
          <Text key={`wb-${alert.id}`} wrap="wrap">
            <Text color={TONE.dim}>#{alert.number} </Text>
            <Text color={SEVERITY_TONE[alert.severity]}>{SEVERITY_WORD[alert.severity]}</Text>
            {alert.place !== '' && <Text color={TONE.fg}> {alert.place}</Text>}
          </Text>
        ))}
      </Box>
    )
  }

  return empty('Mova o cursor para um alerta ou um grupo: ele abre aqui.')
}
