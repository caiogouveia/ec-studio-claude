// pane/chrome.tsx: the frame of the pane around the tab: the header (rule,
// mode chip, refresh, collapse, the numbered tabs), the help (0) and the
// legend (one row of the keys valid here, pinned to the bottom).
import type { EngineInterface, RenderChildren } from 'claude-code'

import { ICON } from '../icons.js'
import { TITLE, closePane } from '../mode.js'
import { beforeKey } from '../confirm.js'
import { patch } from '../repo.js'
import { isSameCommit, summaryOf } from '../ci/state.js'
import { securitySummaryOf, summaryToneOf } from '../security/group.js'
import { ENTER_ACTION, ENTER_CHORD, GIT_SUBTABS, PROJECT_SUBTABS, RUN_CHORDS, SUBTABS, TABS, TAB_DIGITS, TAB_KEYS, TESTS_SUBTABS, WIDE_COLUMNS, WORKBENCH_CHORD, labelsOf } from '../tabs.js'
import { TONE, chip, rule, tabLabel } from '../ui-kit.js'
import type { Seg } from '../ui-kit.js'
import type { PaneCtx } from './context.js'
import type { KeyDef } from './cursor.js'

type Engine = EngineInterface

/** The legend's rows: a rule and one row of keys. */
export const FOOTER_ROWS = 2

/** The header: one rule with the name and version, the mode chip, refresh and [-]; then the tabs. */
export function drawHeader($: Engine, ctx: PaneCtx, version: string): RenderChildren {
  const { chosen, mode, width, hk, enter, setTab } = ctx
  const { Box, Text, Button } = ctx.ui
  // The CI's summary holds while the commit read is the one it was read for (spec "Commit novo").
  const ciSummary = chosen.tab === 'git' && isSameCommit(ctx.state, ctx.ci) ? summaryOf(ctx.ci) : ''
  const securitySummary = chosen.tab === 'git' ? securitySummaryOf(ctx.security) : ''
  const segText = (seg: Seg, key?: string) => (
    <Text key={key} color={seg.color} backgroundColor={seg.backgroundColor} bold={seg.bold === true}>
      {seg.text}
    </Text>
  )
  // ── Header: one rule, the mode chip and refresh ──
  const modeChip = mode === 'normal' ? undefined : chip(mode.toUpperCase())
  const head = rule(TITLE, version, width, 2 + (hk('r') === undefined ? 0 : 3) + 4 + (modeChip === undefined ? 0 : modeChip.text.length + 1))
  // A tab's number is the engine's `1: ` once armed (CODE), its own text otherwise.
  const tabSeg = (position: number, label: string, isActive: boolean): Seg => {
    const seg = tabLabel(position, label, isActive)

    return hk(String(position)) === undefined ? seg : { ...seg, text: seg.text.replace(`${position} `, '') }
  }
  return (
    <Box flexDirection="column">
      <Box key="header" flexDirection="row" height={1} overflow="hidden">
        {/* ctrl+x 0 borrows ENTER_ACTION: from the prompt, it enters CODE. */}
        <Button key="brand" plain action={ENTER_ACTION} onPress={enter}>
          <Text wrap="truncate-end">{head.slice(0, -1).map(seg => segText(seg))}</Text>
        </Button>
        {/* The rule gives way first: the chip and refresh stay at the right edge. */}
        <Box flexGrow={1} flexShrink={1} overflow="hidden">
          <Text wrap="clip">{segText(head[head.length - 1] ?? { text: '' })}</Text>
        </Box>
        <Box flexShrink={0} flexDirection="row">
          {modeChip !== undefined && <Text> </Text>}
          {modeChip !== undefined && segText(modeChip, 'mode-chip')}
          <Text> </Text>
          <Button
            key="refresh"
            plain
            hotkey={hk('r')}
            onPress={async () => {
              await beforeKey($, chosen, 'r')
              await ctx.refreshAll()
            }}
          >
            <Text color={TONE.brand}>{ICON.refresh}</Text>
          </Button>
          <Text> </Text>
          <Button key="collapse" plain onPress={() => closePane($)}>
            <Text color={TONE.dim}>[-]</Text>
          </Button>
        </Box>
      </Box>
      <Box key="tabs" flexDirection="row" columnGap={2} height={1} overflow="hidden">
        {TABS.map(({ tab, short, label, action }, index) => (
          <Button key={`tab-${tab}`} plain hotkey={hk(String(index + 1))} action={action} onPress={() => setTab(tab)}>
            {segText(tabSeg(index + 1, width >= WIDE_COLUMNS ? label : short, chosen.tab === tab))}
          </Button>
        ))}
      </Box>
      {chosen.tab === 'git' && (
        <Box key="subtabs" flexDirection="row" columnGap={2} height={1} overflow="hidden">
          {GIT_SUBTABS.flatMap(({ subtab, label, short }) => {
            const name = width >= WIDE_COLUMNS ? label : short
            const tab = (
              <Button key={`gsub-${subtab}`} plain onPress={() => ctx.setGitSubtab(subtab)}>
                {chosen.gitSubtab === subtab ? (
                  <Text color={TONE.onBrand} backgroundColor={TONE.brand} bold>
                    {` ${name} `}
                  </Text>
                ) : (
                  <Text color={TONE.dim}>{name}</Text>
                )}
              </Button>
            )

            // Each summary beside its own sub-tab: the CI's, and the alerts' (spec "Resumo no rótulo").
            return subtab === 'ci' && ciSummary !== ''
              ? [
                  tab,
                  <Text key="ci-summary" color={ciSummary.includes('✗') ? TONE.bad : ciSummary.includes('✓') ? TONE.ok : TONE.warn} bold>
                    {ciSummary}
                  </Text>,
                ]
              : subtab === 'security' && securitySummary !== ''
                ? [
                    tab,
                    <Text key="security-summary" color={TONE[summaryToneOf(securitySummary)]} bold>
                      {securitySummary}
                    </Text>,
                  ]
                : [tab]
          })}
        </Box>
      )}
      {chosen.tab === 'spec' && (
        <Box key="subtabs" flexDirection="row" columnGap={2} height={1} overflow="hidden">
          {SUBTABS.map(({ subtab, label }) => (
            <Button key={`sub-${subtab}`} plain onPress={() => ctx.setSubtab(subtab)}>
              {chosen.subtab === subtab ? (
                <Text color={TONE.onBrand} backgroundColor={TONE.brand} bold>
                  {` ${label} `}
                </Text>
              ) : (
                <Text color={TONE.dim}>{label}</Text>
              )}
            </Button>
          ))}
        </Box>
      )}
      {chosen.tab === 'project' && (
        <Box key="subtabs" flexDirection="row" columnGap={2} height={1} overflow="hidden">
          {PROJECT_SUBTABS.map(({ subtab, label }) => (
            <Button key={`psub-${subtab}`} plain onPress={() => ctx.setProjectSubtab(subtab)}>
              {chosen.projectSubtab === subtab ? (
                <Text color={TONE.onBrand} backgroundColor={TONE.brand} bold>
                  {` ${label} `}
                </Text>
              ) : (
                <Text color={TONE.dim}>{label}</Text>
              )}
            </Button>
          ))}
        </Box>
      )}
      {chosen.tab === 'tests' && (
        <Box key="subtabs" flexDirection="row" columnGap={2} height={1} overflow="hidden">
          {TESTS_SUBTABS.map(({ subtab, label }) => (
            <Button key={`tsub-${subtab}`} plain onPress={() => ctx.setTestsSubtab(subtab)}>
              {chosen.testsSubtab === subtab ? (
                <Text color={TONE.onBrand} backgroundColor={TONE.brand} bold>
                  {` ${label} `}
                </Text>
              ) : (
                <Text color={TONE.dim}>{label}</Text>
              )}
            </Button>
          ))}
        </Box>
      )}
      {chosen.busy !== '' && (
        <Text color={TONE.warn}>
          {ICON.spin} {chosen.busy}
        </Text>
      )}
    </Box>
  )
}

/** The help (0): every key of the mod, grouped, in place of the tab. Drawn after the tab, whose keys it lists. */
export function drawHelp(ctx: PaneCtx): RenderChildren {
  const { tabKeys, empty, chosen } = ctx
  const { Box, Text } = ctx.ui
  // The help words keys as the map does (the legend's labels are short); the tab's keys that
  // act elsewhere than where the cursor stands now come after, under their own heading.
  // The Projeto keys are the Manual sub-tab's: the Resumo has none.
  const map =
    chosen.tab === 'project' && chosen.projectSubtab !== 'manual'
      ? []
      : (TAB_KEYS[chosen.tab === 'spec' && chosen.subtab === 'issues' ? 'issues' : chosen.tab === 'git' && chosen.gitSubtab !== 'status' ? chosen.gitSubtab : chosen.tab] ?? [])
  const elsewhere = map.filter(one => !tabKeys.some(own => own.hotkey === one.key))
  // ── Help (0): every key of the mod, grouped, in place of the body ──
  const helpLine = (key: string, words: string, id: string) => (
    <Text key={id} wrap="truncate-end">
      <Text color={TONE.brand}>{`${key} `.padEnd(8)}</Text>
      <Text color={TONE.fg}>{words}</Text>
    </Text>
  )
  return (
    <Box key="help" flexDirection="column">
      <Text color={TONE.dim} bold>
        Comum
      </Text>
      {helpLine('j / k', 'desce / sobe o cursor', 'h-jk')}
      {helpLine('l', 'aciona a linha do cursor', 'h-l')}
      {helpLine('h', 'volta um nível (pasta acima, sai do diff)', 'h-h')}
      {helpLine('g', 'alterna entre a primeira e a última linha', 'h-g')}
      {helpLine(TAB_DIGITS, labelsOf(TABS), 'h-tabs')}
      {helpLine('[ / ]', `sub-aba das abas Git (${GIT_SUBTABS.map(one => one.label).join(' · ')}), Specs (${SUBTABS.map(one => one.label).join(' · ')}), Projeto (${PROJECT_SUBTABS.map(one => one.label).join(' · ')}) e Testes (${TESTS_SUBTABS.map(one => one.label).join(' · ')})`, 'h-subtabs')}
      {helpLine('.', 'abre ou fecha o Workbench', 'h-dot')}
      {helpLine('r', 'atualiza', 'h-r')}
      {helpLine('0', 'abre e fecha esta ajuda', 'h-0')}
      {helpLine('-', 'recolhe o painel numa linha acima do prompt', 'h-collapse')}
      {helpLine('esc', 'volta ao prompt (NORMAL)', 'h-esc')}
      <Box marginTop={1}>
        <Text color={TONE.dim} bold>
          Esta aba
        </Text>
      </Box>
      {tabKeys.length === 0 && empty('nenhuma tecla própria')}
      {tabKeys.map(one => helpLine(one.hotkey, map.find(entry => entry.key === one.hotkey)?.words ?? one.label, `h-${one.id}`))}
      {elsewhere.length > 0 && (
        <Box marginTop={1}>
          <Text color={TONE.dim} bold>
            Noutras linhas
          </Text>
        </Box>
      )}
      {elsewhere.map(one => helpLine(one.key, one.words, `h-map-${one.key}`))}
      <Box marginTop={1}>
        <Text color={TONE.dim} bold>
          Pelo prompt
        </Text>
      </Box>
      {helpLine(ENTER_CHORD, 'entra no CODE', 'h-enter')}
      {helpLine(RUN_CHORDS, `${labelsOf(TABS)} (a aba à mostra entra no CODE)`, 'h-chords')}
      {helpLine(WORKBENCH_CHORD, 'abre ou fecha o Workbench', 'h-workbench')}
    </Box>
  )
}

/** The legend: in NORMAL the chords from the prompt; in CODE the keys given, then - and 0. */
export function drawLegend($: Engine, ctx: PaneCtx, legendEntries: readonly KeyDef[]): RenderChildren {
  const { chosen, mode, width, hk, enter, showHelp } = ctx
  const { Box, Text, Button } = ctx.ui
  // ── Footer: a rule and one row of keys, cut at the end ──
  const keyText = (key: string, words: string) =>
    hk(key) === undefined ? (
      <Text wrap="truncate-end">
        <Text color={TONE.brand}>{key}</Text>
        <Text color={TONE.dim}> {words}</Text>
      </Text>
    ) : (
      <Text color={TONE.dim} wrap="truncate-end">
        {words}
      </Text>
    )
  // The keys the pane itself arms in CODE: header (r, a digit per tab), legend, help (0).
  const armedKeys = new Set(['r', '0', ...TABS.map((_, index) => String(index + 1)), ...legendEntries.map(one => one.hotkey)])
  return (
    <Box flexDirection="column">
      <Text color={TONE.dim} wrap="clip">
        {'─'.repeat(width)}
      </Text>
      {/* In CODE every other letter and digit is armed to do nothing: the engine
          gives an unarmed key to the prompt and takes the keyboard back there. */}
      {mode === 'code' && (
        <Box key="traps" width={0} height={0} overflow="hidden">
          {ctx.silentKeys.map(one => (
            <Button
              key={`silent-${one.id}`}
              plain
              hotkey={hk(one.hotkey)}
              onPress={async () => {
                await beforeKey($, chosen, one.hotkey)
                await one.press()
              }}
            >
              <Text> </Text>
            </Button>
          ))}
          {[...'abcdefghijklmnopqrstuvwxyz0123456789']
            .filter(key => !armedKeys.has(key))
            .map(key => (
              <Button key={`trap-${key}`} plain hotkey={key} onPress={() => beforeKey($, chosen, key)}>
                <Text> </Text>
              </Button>
            ))}
        </Box>
      )}
      {mode === 'normal' ? (
        <Box key="keys" flexDirection="row" height={1} overflow="hidden">
          <Button key="key-enter" plain onPress={enter}>
            <Text wrap="truncate-end">
              <Text color={TONE.brand}>{ENTER_CHORD}</Text>
              <Text color={TONE.dim}> entrar · </Text>
              <Text color={TONE.brand}>{RUN_CHORDS}</Text>
              <Text color={TONE.dim}> abas</Text>
            </Text>
          </Button>
        </Box>
      ) : (
        <Box key="keys" flexDirection="row" height={1} overflow="hidden">
          {/* A key that does not fit wraps to a hidden row: whole keys or none. */}
          <Box flexDirection="row" flexWrap="wrap" columnGap={2} flexGrow={1} flexShrink={1} height={1} overflow="hidden">
            {legendEntries.map(one => (
              <Button
                key={`key-${one.id}`}
                plain
                hotkey={hk(one.hotkey)}
                onPress={async () => {
                  await beforeKey($, chosen, one.hotkey)
                  await one.press()
                }}
              >
                {keyText(one.hotkey, one.label)}
              </Button>
            ))}
            <Button
              key="key-collapse"
              plain
              hotkey={hk('-')}
              onPress={async () => {
                await beforeKey($, chosen, '-')
                await closePane($)
              }}
            >
              {keyText('-', 'recolher')}
            </Button>
          </Box>
          <Box flexShrink={0} marginLeft={1}>
            <Button
              key="key-help"
              plain
              hotkey={hk('0')}
              onPress={async () => {
                await beforeKey($, chosen, '0')
                await patch($, { help: !chosen.help })
              }}
            >
              {keyText('0', showHelp ? 'fechar' : 'ajuda')}
            </Button>
          </Box>
        </Box>
      )}
    </Box>
  )
}
