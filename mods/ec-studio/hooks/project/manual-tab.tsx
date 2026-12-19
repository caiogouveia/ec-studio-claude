// project/manual-tab.tsx: the Manual sub-tab of the Projeto tab (design D7):
// the header with the counts, the criticals, the modules, the code with no
// module, the benchmarks and the validation, each a cursor row with its
// detail beneath; and the keys u n b c i o. What needs the agent goes to the
// prompt, never sent; the panel itself only rebuilds the index and opens
// pages. Drawing reads the `manual` atom and runs nothing.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { ManualMessage, ManualModule, ManualPanel, ManualState } from '../../types'
import { toPrompt } from '../agent.js'
import { confirmed } from '../confirm.js'
import { ICON } from '../icons.js'
import { focusField } from '../mode.js'
import type { PaneCtx } from '../pane/context.js'
import { patch } from '../repo.js'
import { TONE } from '../ui-kit.js'
import { DETAIL_LINES, MAX_CRITICALS, changeExists, cleanField, costOf, openPage, rebuildIndex } from './manual.js'
import { compactRoot } from './tab.js'

type Engine = EngineInterface

/** The urgencies, the most urgent first, with the short mark a row shows. */
export const URGENCIES: readonly (readonly [string, string, string])[] = [
  ['Crítica', 'C', TONE.bad],
  ['Alta', 'A', TONE.warn],
  ['Média', 'M', TONE.note],
  ['Baixa', 'B', TONE.dim],
]

/** The skill's command the prompt gets. */
export const SKILL_COMMAND = '/ec-studio:manual-tecnico'

type Line = { text: string; color?: string }

/** The row key's kind and what follows it: `mod:05` → ['mod', '05']. */
const splitKey = (key: string): [string, string] => {
  const at = key.indexOf(':')

  return at === -1 ? ['', ''] : [key.slice(0, at), key.slice(at + 1)]
}

/** The validation's messages in the order shown: errors (secrets first, as read), then warnings. */
export const messagesOf = (data: ManualPanel): { message: ManualMessage; isError: boolean }[] => [
  ...data.validacao.erros.map(message => ({ message, isError: true })),
  ...data.validacao.avisos.map(message => ({ message, isError: false })),
]

/** `4 alterados`, or `? alterados` when the analysis commit is unknown. */
export const changedOf = (module: ManualModule): string =>
  module.alteracoes === null || module.alteracoes === undefined ? '? alterados' : `${module.alteracoes} alterados`

/** The modules `u` would update from the row `key`: the module's, a critical's, or the outdated ones. */
export const updateTargetOf = (data: ManualPanel, key: string): { modules: string[]; isOutdated: boolean } => {
  const [kind, rest] = splitKey(key)

  if (kind === 'mod' && data.modulos.some(one => one.num === rest)) {
    return { modules: [rest], isOutdated: false }
  }
  const critical = kind === 'crit' ? data.criticos[Number(rest)] : undefined

  if (critical !== undefined && critical.modulos.length > 0) {
    return { modules: critical.modulos, isOutdated: false }
  }

  return { modules: data.modulos.filter(one => one.desatualizado).map(one => one.num), isOutdated: true }
}

/** The legend's words for `u` from the row `key`. */
export const updateLabelOf = (data: ManualPanel, key: string): string => {
  const { modules, isOutdated } = updateTargetOf(data, key)

  if (!isOutdated) {
    return `atualizar ${modules.join(' ')} ${costOf(modules.length)}`
  }

  return modules.length === 0
    ? 'atualizar'
    : `atualizar ${modules.length} ${modules.length === 1 ? 'módulo' : 'módulos'} ${costOf(modules.length)}`
}

/** What the row `key` holds, as lines: all of them (the Workbench) or the first `limit` and a `…`. */
export const detailLinesOf = (data: ManualPanel, key: string): Line[] => {
  const [kind, rest] = splitKey(key)
  const lines: Line[] = []

  if (kind === 'mod') {
    const module = data.modulos.find(one => one.num === rest)

    if (module === undefined) {
      return []
    }
    if (module.pendente === true) {
      lines.push({ text: 'ainda não analisado: u gera a página', color: TONE.dim })
    }
    for (const [urgency, mark, color] of URGENCIES) {
      for (const problem of module.problemas[urgency] ?? []) {
        lines.push({ text: `${mark} ${problem.txt}${problem.evid === '' ? '' : ` · ${problem.evid}`}`, color })
      }
    }
    for (const warning of module.avisos) {
      lines.push({ text: `! ${warning}`, color: TONE.warn })
    }
    if (module.alterados.length > 0) {
      lines.push({ text: `alterados desde a análise (${module.alterados.length}):`, color: TONE.dim })
      for (const one of module.alterados) {
        lines.push({ text: `  ${one.lado}/${one.arquivo}`, color: TONE.fg })
      }
    }
    if (lines.length === 0) {
      lines.push({ text: 'nenhum problema e nada alterado desde a análise', color: TONE.ok })
    }
  } else if (kind === 'cob') {
    const group = data.cobertura.grupos.find(one => one.grupo === rest)

    for (const file of group?.arquivos ?? []) {
      lines.push({ text: file, color: TONE.fg })
    }
  } else if (kind === 'bench') {
    const bench = data.benchmarks.find(one => one.arquivo === rest)

    if (bench !== undefined) {
      lines.push({ text: bench.resumo, color: TONE.fg })
      for (const highlight of bench.destaques) {
        lines.push({ text: `● ${highlight}`, color: TONE.ok })
      }
    }
  } else if (kind === 'crit') {
    const critical = data.criticos[Number(rest)]

    if (critical !== undefined) {
      lines.push({ text: critical.txt, color: TONE.fg })
      lines.push({ text: `evidência: ${critical.evid || '—'}`, color: TONE.dim })
      lines.push({ text: `módulos: ${critical.modulos.join(', ')}`, color: TONE.dim })
    }
  } else if (kind === 'val') {
    const shown = messagesOf(data)[Number(rest)]

    if (shown !== undefined) {
      lines.push({ text: shown.message.txt, color: shown.isError ? TONE.bad : TONE.warn })
      if (shown.message.arquivo !== undefined && shown.message.arquivo !== null && shown.message.arquivo !== '') {
        lines.push({ text: `${shown.message.arquivo}${shown.message.linha ? `:${shown.message.linha}` : ''}`, color: TONE.dim })
      }
    }
  }

  return lines
}

/** The detail of the row `key`, `limit` lines at most (the dock) or all (the Workbench). */
export function manualDetailOf(ctx: PaneCtx, state: ManualState, key: string, limit?: number): RenderChildren {
  const { Box, Text } = ctx.ui
  const data = state.result?.kind === 'ok' ? state.result.data : undefined

  if (data === undefined) {
    return ctx.empty('Nada a mostrar: o manual não foi lido.')
  }
  const all = detailLinesOf(data, key)

  if (all.length === 0) {
    return ctx.empty('Mova o cursor para um item: ele abre aqui.')
  }
  const shown = limit === undefined || all.length <= limit ? all : all.slice(0, limit - 1)
  const more = all.length - shown.length

  return (
    <Box key={`mdetail:${key}`} flexDirection="column" paddingLeft={limit === undefined ? 0 : 3}>
      {shown.map((line, at) => (
        <Text key={`mdl:${at}`} color={line.color ?? TONE.fg} wrap={limit === undefined ? 'wrap' : 'truncate-end'}>
          {line.text}
        </Text>
      ))}
      {more > 0 && (
        <Text key="mdl-more" color={TONE.dim}>
          … +{more} (no Workbench, tudo)
        </Text>
      )}
    </Box>
  )
}

/** Where `o` goes from the row `key`: a module's page, a benchmark, or the index. */
const pageOf = (data: ManualPanel, key: string): ['modulos' | 'docs' | 'index', string] => {
  const [kind, rest] = splitKey(key)

  if (kind === 'mod') {
    return ['modulos', data.modulos.find(one => one.num === rest)?.arquivo ?? '']
  }
  if (kind === 'bench') {
    return ['docs', rest]
  }
  if (kind === 'crit') {
    const first = data.criticos[Number(rest)]?.modulos[0]
    const module = data.modulos.find(one => one.num === first)

    return module === undefined ? ['index', ''] : ['modulos', module.arquivo]
  }
  if (kind === 'val') {
    const file = messagesOf(data)[Number(rest)]?.message.arquivo ?? ''
    const hit = /^(modulos|docs)\/([^/]+)$/.exec(file ?? '')

    if (hit !== null) {
      return [hit[1] as 'modulos' | 'docs', hit[2] ?? '']
    }
  }

  return ['index', '']
}

/**
 * The Manual sub-tab, `ctx.width` columns wide. `hasDetail`: the detail of the
 * cursor's row under it (the dock); the Workbench draws it on the right.
 */
export function manualTab($: Engine, ctx: PaneCtx, state: ManualState, hasDetail: boolean): RenderChildren {
  const { Box, Text, Button, Input } = ctx.ui
  const { act, sel, empty, chosen, tabKey, width } = ctx
  const result = state.result
  const data = result?.kind === 'ok' ? result.data : undefined

  // Puts a request in an empty prompt, never sent; a draft there is the person's: it stays.
  const askAgent = async (text: string): Promise<boolean> => {
    const draft = (await $.prompt.read().catch(() => ({ text: '' }))).text

    if (draft.trim() !== '') {
      $.ui.toast(`${ICON.warn} o prompt tem um rascunho: envie ou apague antes`)

      return false
    }
    if (await toPrompt($, text, 'replace')) {
      $.ui.toast(`${ICON.bolt} pedido no prompt: revise e envie`)

      return true
    }

    return false
  }
  const openField = async (field: 'module' | 'bench') => {
    await patch($, { manualField: field, manualFieldError: '', armed: '' })
    await focusField($, 'manual-field')
  }
  const closeField = async () => {
    await patch($, { manualField: '', manualFieldError: '' })
    await ctx.backToCode(chosen.cursor === '' ? 'refresh' : chosen.cursor)
  }
  const submitField = async (typed: string) => {
    const field = chosen.manualField
    const text = cleanField(typed)

    if (field === '' || text === '') {
      await closeField()

      return
    }
    if (field === 'bench' && !(await changeExists($, [ctx.state.root, data?.raiz ?? ''], text))) {
      await patch($, { manualFieldError: 'change não encontrada' })
      await focusField($, 'manual-field')

      return
    }
    await closeField()
    await askAgent(`${SKILL_COMMAND} ${field === 'module' ? 'novo-modulo' : 'benchmark'} ${text}`)
  }

  const header = (
    <Box key="m-head" flexDirection="column">
      <Text color={TONE.brand} bold wrap="truncate-end">
        {ICON.read} Manual Técnico
        {data !== undefined && <Text color={TONE.dim}>{` · ${compactRoot(data.raiz, ctx.info?.home)}/manual_tecnico`}</Text>}
        {state.isLoading ? <Text color={TONE.warn}> {ICON.spin}</Text> : ''}
      </Text>
      {state.isStale && (
        <Text key="m-stale" color={TONE.warn} wrap="wrap">
          {ICON.warn} a leitura não terminou · r tenta de novo
        </Text>
      )}
    </Box>
  )

  if (result === null || result === undefined) {
    return (
      <Box flexDirection="column">
        {header}
        {!state.isStale && empty('lendo o manual…')}
      </Box>
    )
  }
  if (result.kind === 'none') {
    tabKey('manual-create', 'c', `criar manual · cada módulo ${costOf(1)}`, () => askAgent(`${SKILL_COMMAND} criar`))

    return (
      <Box flexDirection="column">
        {header}
        {empty('Este projeto não tem Manual Técnico', 'c', 'criar manual')}
        <Text color={TONE.dim} wrap="wrap">
          o criar propõe a configuração e os módulos; cada página de módulo custa ~15 min e ~250 mil tokens, e só é gerada depois
        </Text>
      </Box>
    )
  }
  if (result.kind === 'no-python') {
    return (
      <Box flexDirection="column">
        {header}
        <Text color={TONE.bad} bold wrap="wrap">
          {ICON.warn} o manual precisa do python3
        </Text>
        <Text color={TONE.dim} wrap="wrap">
          instale o python3 (3.9 ou mais novo) e tecle r
        </Text>
      </Box>
    )
  }
  if (result.kind === 'failed') {
    return (
      <Box flexDirection="column">
        {header}
        <Text color={TONE.bad} wrap="wrap">
          {ICON.warn} {result.error}
        </Text>
        <Text color={TONE.dim}>r tentar de novo</Text>
      </Box>
    )
  }
  const panel = result.data
  const cursor = chosen.cursor
  const openCursor = (key: string) => () => {
    const [where, name] = pageOf(panel, key)

    return openPage($, panel.raiz, where, name)
  }
  const updateModules = async () => {
    const { modules, isOutdated } = updateTargetOf(panel, cursor)

    if (modules.length === 0) {
      $.ui.toast(`${ICON.check} nada desatualizado`)

      return
    }
    await askAgent(`${SKILL_COMMAND} atualizar ${isOutdated ? 'alterados' : modules.join(' ')}`)
  }
  const rebuild = async () => {
    if (await confirmed($, chosen, 'manual-index')) {
      await rebuildIndex($)
    }
  }

  tabKey('manual-update', 'u', updateLabelOf(panel, cursor), updateModules)
  tabKey('manual-new', 'n', `novo módulo ${costOf(1)}`, () => openField('module'))
  tabKey('manual-bench', 'b', 'benchmark', () => openField('bench'))
  tabKey('manual-index', 'i', chosen.armed === 'manual-index' ? 'i de novo regenera o índice' : 'índice', rebuild)
  tabKey('manual-open', 'o', 'abrir', openCursor(cursor))

  const section = (label: string) => (
    <Box key={`ms-${label}`} marginTop={1} height={1} overflow="hidden">
      <Text color={TONE.dim} wrap="clip">{`── ${label} ${'─'.repeat(Math.max(0, width - label.length - 4))}`}</Text>
    </Box>
  )
  const row = (key: string, content: RenderChildren) => (
    <Box key={`mrow:${key}`} flexDirection="column">
      <Button key={key} plain onPress={act(key, openCursor(key))}>
        {sel(key)}
        <Text wrap="truncate-end">{content as never}</Text>
      </Button>
      {hasDetail && cursor === key && manualDetailOf(ctx, state, key, DETAIL_LINES)}
    </Box>
  )
  const criticals = panel.criticos
  const count = (urgency: string) => panel.contagem[urgency] ?? 0
  const messages = messagesOf(panel)
  const lines: RenderChildren[] = [header]

  lines.push(
    <Text key="m-counts" wrap="truncate-end">
      <Text color={criticals.length > 0 ? TONE.bad : TONE.dim} bold={criticals.length > 0}>
        {`${criticals.length} ${criticals.length === 1 ? 'crítico' : 'críticos'}`}
      </Text>
      <Text color={TONE.dim}>{` · ${count('Alta')} alta · ${count('Média')} média · ${count('Baixa')} baixa`}</Text>
    </Text>,
  )
  if (chosen.manualField !== '') {
    lines.push(
      <Box key="m-field-box" flexDirection="column" marginTop={1}>
        <Text color={TONE.dim}>
          {chosen.manualField === 'module' ? `nome do módulo novo ${costOf(1)}` : 'change do benchmark (openspec/changes ou o arquivo)'}
        </Text>
        <Input
          key="manual-field"
          placeholder={chosen.manualField === 'module' ? 'ex.: Notificações' : 'nome-da-change'}
          submitLabel="ao prompt"
          onSubmit={value => {
            void submitField(value)
          }}
        />
        {chosen.manualFieldError !== '' && (
          <Text key="m-field-error" color={TONE.bad}>
            {ICON.warn} {chosen.manualFieldError}
          </Text>
        )}
      </Box>,
    )
  }
  if (criticals.length > 0) {
    lines.push(section('Críticos'))
    criticals.slice(0, MAX_CRITICALS).forEach((critical, at) => {
      lines.push(
        row(`crit:${at}`, (
          <Text>
            <Text color={TONE.bad}>● </Text>
            {critical.txt}
            <Text color={TONE.dim}>{` · ${critical.modulos.join(', ')}`}</Text>
          </Text>
        )),
      )
    })
    if (criticals.length > MAX_CRITICALS) {
      lines.push(
        <Text key="m-crit-more" color={TONE.dim}>
          {`  +${criticals.length - MAX_CRITICALS}`}
        </Text>,
      )
    }
  }
  lines.push(section('Módulos'))
  if (panel.modulos.length === 0) {
    lines.push(<Box key="m-nomods">{empty('nenhum módulo no manifesto', 'n', 'novo módulo')}</Box>)
  }
  for (const module of panel.modulos) {
    const badges = URGENCIES.map(([urgency, mark, color]) => [module.problemas[urgency]?.length ?? 0, mark, color] as const).filter(([n]) => n > 0)

    lines.push(
      row(`mod:${module.num}`, (
        <Text>
          <Text color={TONE.brand}>{module.num} </Text>
          {module.titulo}
          {module.pendente === true ? (
            <Text color={TONE.dim}> · ainda não analisado</Text>
          ) : (
            <Text color={TONE.dim}>{` · ${changedOf(module)}`}</Text>
          )}
          {module.desatualizado && <Text color={TONE.warn}> · DESATUALIZADO</Text>}
          {badges.length > 0 && <Text color={TONE.dim}> ·</Text>}
          {badges.map(([n, mark, color]) => (
            <Text key={`b-${mark}`} color={color}>{` ${n}${mark}`}</Text>
          ))}
        </Text>
      )),
    )
  }
  if (panel.cobertura.grupos.length > 0) {
    lines.push(section(`Sem módulo (${panel.cobertura.total})`))
    for (const group of panel.cobertura.grupos) {
      lines.push(
        row(`cob:${group.grupo}`, (
          <Text>
            {group.grupo}
            <Text color={TONE.dim}>{` · ${group.arquivos.length} ${group.arquivos.length === 1 ? 'arquivo' : 'arquivos'}`}</Text>
          </Text>
        )),
      )
    }
  }
  if (panel.benchmarks.length > 0) {
    lines.push(section('Benchmarks'))
    for (const bench of panel.benchmarks) {
      lines.push(
        row(`bench:${bench.arquivo}`, (
          <Text>
            <Text color={TONE.dim}>{bench.data} </Text>
            {bench.titulo}
          </Text>
        )),
      )
    }
  }
  const errors = panel.validacao.erros.length
  const warnings = panel.validacao.avisos.length

  lines.push(section(`Validação · ${errors} ${errors === 1 ? 'erro' : 'erros'} · ${warnings} ${warnings === 1 ? 'aviso' : 'avisos'}`))
  if (messages.length === 0) {
    lines.push(
      <Text key="m-valid" color={TONE.ok}>
        {ICON.check} sem erros nem avisos
      </Text>,
    )
  }
  messages.forEach(({ message, isError }, at) => {
    lines.push(
      row(`val:${at}`, (
        <Text color={isError ? TONE.bad : TONE.warn}>
          {isError ? '✕ ' : '! '}
          {message.txt}
        </Text>
      )),
    )
  })

  return <Box flexDirection="column">{lines as never}</Box>
}
