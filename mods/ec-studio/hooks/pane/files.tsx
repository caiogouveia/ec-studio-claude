// pane/files.tsx: the Files tab: the folder's entries, a dot on a folder
// with changes, the git status of each file; a file opens in Helix.
import type { EngineInterface, RenderChildren } from 'claude-code'

import { referenceOf, toPrompt } from '../agent.js'
import { fileBadge, folderBadge } from '../badges.js'
import { openHelix } from '../helix.js'
import { FILE_ICONS, ICON } from '../icons.js'
import { dirname, join } from '../paths.js'
import { MAX_PREVIEW_LINES, sizeText } from '../preview.js'
import { patch, refresh } from '../repo.js'
import { TONE } from '../ui-kit.js'
import type { PaneCtx } from './context.js'
import { cursorFile } from './cursor.js'
import { filterOf } from './filter.js'

type Engine = EngineInterface

/** y and @: the file or folder in the prompt, as `@<path> ` (D10). */
function agentKeys($: Engine, ctx: PaneCtx, path: string, isDir: boolean): void {
  const send = () => toPrompt($, referenceOf(path, isDir))
  ctx.tabKey('agent', 'y', 'agente', send)
  if (!ctx.silentKeys.some(one => one.id === 'agent-at')) ctx.silentKeys.push({ id: 'agent-at', hotkey: '@', label: 'agente', press: send })
}

/** The numbered preview of one file, in place of the list (the dock). */
function previewOf($: Engine, ctx: PaneCtx): RenderChildren {
  const { chosen, state, act, sel, empty, tabKey } = ctx
  const { Box, Text, Button } = ctx.ui
  const path = chosen.previewPath
  const shown = state.preview.path === path ? state.preview : undefined
  const helix = () => openHelix($, state.root, path)
  tabKey('helix', 'e', 'helix', helix)
  agentKeys($, ctx, path, false)

  const lines = shown?.kind === 'text' ? shown.text.replace(/\n$/, '').split('\n') : []
  const width = String(Math.min(lines.length, MAX_PREVIEW_LINES)).length

  return (
    <Box flexDirection="column">
      <Text color={TONE.link} wrap="truncate-start">
        {ICON.file} {path}
      </Text>
      <Button key="preview-helix" plain onPress={act('preview-helix', helix)}>
        {sel('preview-helix')}
        <Text color={TONE.brand}>helix</Text>
        <Text color={TONE.dim}>{shown === undefined ? '' : ` · ${sizeText(shown.size)}`}</Text>
      </Button>
      {shown === undefined && empty('lendo…')}
      {shown?.kind === 'binary' && empty(`Arquivo binário (${sizeText(shown.size)}): sem preview.`)}
      {shown?.kind === 'large' && empty(`Arquivo grande demais para o preview (${sizeText(shown.size)}; o limite é 1 MiB).`)}
      {shown?.kind === 'missing' && empty('O arquivo não pôde ser lido.')}
      {shown?.kind === 'text' && lines.length === 0 && empty('Arquivo vazio.')}
      {lines.slice(0, MAX_PREVIEW_LINES).map((line, index) => (
        <Text key={`line-${index + 1}`} wrap="truncate-end">
          <Text color={TONE.dim}>{`${String(index + 1).padStart(width)} `}</Text>
          <Text color={TONE.fg}>{line === '' ? ' ' : line}</Text>
        </Text>
      ))}
      {lines.length > MAX_PREVIEW_LINES && empty(`… mais ${lines.length - MAX_PREVIEW_LINES} linhas: abra no Helix (e).`)}
    </Box>
  )
}

export function filesTab($: Engine, ctx: PaneCtx): RenderChildren {
  const { chosen, state, act, sel, empty, tabKey } = ctx
  if (chosen.previewPath !== '') {
    return previewOf($, ctx)
  }
  const { Box, Text, Button } = ctx.ui
  const { holds, openFilter, line: filterLine } = filterOf($, ctx)

  const entries = state.entries.filter(entry => holds(entry.name))
  tabKey('filter', 'f', 'filtro', openFilter)
  if (cursorFile(ctx) !== undefined) {
    tabKey('helix', 'e', 'helix', () => openHelix($, state.root, cursorFile(ctx) ?? ''))
    agentKeys($, ctx, cursorFile(ctx) ?? '', false)
  } else if (chosen.cursor.startsWith('dir:')) {
    agentKeys($, ctx, join(chosen.dir, chosen.cursor.slice('dir:'.length)).replace(/^\//, ''), true)
  }

  return (
    <Box flexDirection="column">
      <Text color={TONE.link} wrap="truncate-start">
        {ICON.home} /{chosen.dir}
      </Text>
      {filterLine}
      {chosen.dir !== '' && (
        <Button
          key="dir-up"
          plain
          onPress={act('dir-up', async () => {
            await patch($, { dir: dirname(chosen.dir), filter: '', isFiltering: false })
            await refresh($)
          })}
        >
          {sel('dir-up')}
          <Text color={TONE.dim}>{ICON.up} ..</Text>
        </Button>
      )}
      {state.entries.length === 0 && empty('Pasta vazia.')}
      {state.entries.length > 0 && entries.length === 0 && empty(`nada com «${chosen.filter.trim()}»`)}
      {entries.map(entry => {
        const path = join(chosen.dir, entry.name).replace(/^\//, '')

        if (entry.isDir) {
          const badge = folderBadge(path, state.changes, state.ignored)

          return (
            <Button
              key={`dir:${entry.name}`}
              plain
              onPress={act(`dir:${entry.name}`, async () => {
                await patch($, { dir: path, filter: '', isFiltering: false, cursor: '' })
                await refresh($)
              })}
            >
              {sel(`dir:${entry.name}`)}
              <Text color={TONE.brand}>{ICON.folder} </Text>
              <Text color={TONE.fg} bold>
                {entry.name}
              </Text>
              {badge === undefined ? '' : <Text color={badge.color}> {badge.mark}</Text>}
            </Button>
          )
        }
        const badge = fileBadge(path, state.changes, state.ignored)
        const extension = entry.name.includes('.') ? (entry.name.split('.').pop() ?? '') : ''
        const [icon, color] = FILE_ICONS[extension.toLowerCase()] ?? [ICON.file, TONE.dim]

        return (
          <Button
            key={`file:${entry.name}`}
            plain
            onPress={act(`file:${entry.name}`, async () => {
              await patch($, { previewPath: path, armed: '' })
              await refresh($)
            })}
          >
            {sel(`file:${entry.name}`)}
            <Text color={color}>{icon} </Text>
            <Text color={badge === undefined || badge.kind === 'ignored' ? (badge === undefined ? TONE.fg : TONE.dim) : badge.color}>{entry.name}</Text>
            {badge === undefined ? '' : <Text color={badge.color}> {badge.mark}</Text>}
          </Button>
        )
      })}
    </Box>
  )
}
