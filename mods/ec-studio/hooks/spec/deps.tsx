// spec/deps.tsx: the Deps sub-tab: what each change waits for (⇐) and what
// it holds up (⇒), the order to run them in (with a cycle warned), the
// capabilities two changes touch, and the selected change's artifact graph.
import type { RenderChildren } from 'claude-code'

import { ICON } from '../icons.js'
import type { PaneCtx } from '../pane/context.js'
import { TONE } from '../ui-kit.js'
import { blockersOf, depState } from './actions.js'
import type { DepState } from './actions.js'
import { buildOrder } from './parse.js'
import type { SpecView } from './tab.js'
import { artifactColor, artifactMark } from './tab.js'

const DEP_LOOK: Readonly<Record<DepState, readonly [string, string, string]>> = {
  archived: [ICON.check, TONE.ok, 'arquivada'],
  done: [ICON.check, TONE.link, 'tarefas prontas'],
  pending: [ICON.lock, TONE.warn, 'em andamento'],
  missing: [ICON.cross, TONE.bad, 'não encontrada'],
}

export function depsOf(ctx: PaneCtx, view: SpecView): RenderChildren {
  const { Box, Text } = ctx.ui
  const { empty } = ctx
  const { changes, current, spec } = view
  const { order, cycle } = buildOrder(changes)
  const blocks = (name: string) => changes.filter(change => change.dependsOn.includes(name)).map(change => change.name)
  const byCapability = new Map<string, string[]>()

  for (const change of changes) {
    for (const capability of change.capabilities) {
      byCapability.set(capability, [...(byCapability.get(capability) ?? []), change.name])
    }
  }
  const shared = [...byCapability].filter(([, names]) => names.length > 1)
  const section = (title: string) => (
    <Box marginTop={1}>
      <Text color={TONE.dim} bold>
        {title}
      </Text>
    </Box>
  )

  return (
    <Box flexDirection="column">
      <Text color={TONE.dim} bold>
        {ICON.link} Entre changes
      </Text>
      {changes.length === 0 && empty('Nenhuma change ativa.', 'n', 'nova change (sub-aba Changes)')}
      {changes.map(change => {
        const blocked = blocks(change.name)
        const isLocked = blockersOf(change, spec).length > 0

        return (
          <Box key={`dep:${change.name}`} flexDirection="column">
            <Text color={isLocked ? TONE.bad : TONE.fg} bold wrap="truncate-end">
              {isLocked ? ICON.lock : ICON.dot} {change.name}
            </Text>
            {change.dependsOn.length === 0 && blocked.length === 0 && <Text color={TONE.dim}>{'   '}sem dependências</Text>}
            {change.dependsOn.map(dep => {
              const [icon, color, words] = DEP_LOOK[depState(dep, spec)]

              return (
                <Text key={`${change.name}<${dep}`} color={color} wrap="truncate-end">
                  {'   ⇐ '}
                  {icon} {dep} <Text color={TONE.dim}>({words})</Text>
                </Text>
              )
            })}
            {blocked.length > 0 && (
              <Text color={TONE.link} wrap="truncate-end">
                {'   ⇒ '}bloqueia {blocked.join(', ')}
              </Text>
            )}
          </Box>
        )
      })}

      {section(`${ICON.play} Ordem sugerida`)}
      {order.map((name, index) => (
        <Text key={`order:${name}`} color={TONE.fg} wrap="truncate-end">
          {String(index + 1).padStart(2)}. {name}
        </Text>
      ))}
      {cycle.length > 0 && (
        <Text key="cycle" color={TONE.bad} wrap="wrap">
          {ICON.warn} ciclo em depends_on: {cycle.join(' ⇄ ')}
        </Text>
      )}

      {section(`${ICON.warn} Capabilities em comum`)}
      {shared.length === 0 && empty('Nenhuma capability tocada por duas changes.')}
      {shared.map(([capability, names]) => (
        <Text key={`cap:${capability}`} color={TONE.note} wrap="wrap">
          {capability}: <Text color={TONE.fg}>{names.join(', ')}</Text>
        </Text>
      ))}

      {current !== undefined && current.artifacts.length > 0 && (
        <Box flexDirection="column" marginTop={1}>
          <Text color={TONE.dim} bold>
            {ICON.deps} Artefatos de {current.name}
          </Text>
          {current.artifacts.map(artifact => (
            <Text key={`dag:${artifact.id}`} color={artifactColor(artifact.status)} wrap="truncate-end">
              {artifactMark(artifact.status)} {artifact.id}
              <Text color={TONE.dim}>{artifact.requires.length > 0 ? ` ⇐ ${artifact.requires.join(' + ')}` : ' (raiz)'}</Text>
            </Text>
          ))}
        </Box>
      )}
    </Box>
  )
}
