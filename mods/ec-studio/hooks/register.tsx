import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderChildren, RenderElement, RenderInput } from 'claude-code'

import type { ModeName, Overview, Tab } from '../types'
import { NEON_THEME, currentGeneration, loadTheme, lookOf } from './omarchy-theme.js'
import { OVERVIEW_MS, readOverview, summary } from './project/collect.js'
import { drawProjectTab } from './project/tab.js'
import { manualTab } from './project/manual-tab.js'
import { ensureManual, isManualShown, readManual, refreshManual, tickManual } from './project/manual.js'
import { readVersion } from './version.js'
import { testsTab } from './tests/tab.js'
import { readTests, refreshTests, startTests, tickTests } from './tests/state.js'
import { makeCtx } from './pane/context.js'
import { commonKeys } from './pane/cursor.js'
import { filesTab } from './pane/files.js'
import { diffTab } from './pane/diff.js'
import { gitTab } from './pane/git.js'
import { specTab } from './spec/tab.js'
import { changeOfCall } from './spec/parse.js'
import { APPLY_EXTENSION, ARCHIVE_EXTENSION, PROPOSE_EXTENSION, UPDATE_EXTENSION } from './spec/skill-ext.js'
import { manualTotalOf, refreshProblems } from './issues/problems.js'
import { ISSUES_REFRESH_MS, clearNotice, readIssues, readManualIssues, readNotice, refreshIssues, setManualProgress, tickIssues } from './issues/state.js'
import { SPEC_REFRESH_MS, noteActivity, readActivity, readDoc, readSpec, refreshSpec, tickSpec } from './spec/state.js'
import { FOOTER_ROWS, drawHeader, drawHelp, drawLegend } from './pane/chrome.js'
import type { KeyDef } from './pane/cursor.js'
import {
  MODE_POLL_MS,
  PANE,
  TITLE,
  beatMode,
  closePane,
  currentInsertField,
  endMode,
  openPane,
  readClosed,
  readMode,
  setInsertField,
  showTab,
  startMode,
  syncMode,
  WB_PANE,
} from './mode.js'
import { PLUGIN, REFRESH_MS, patch, readRepo, readView, refresh } from './repo.js'
import { ENTER_ACTION, ENTER_CHORD, TABS, WORKBENCH_ACTION } from './tabs.js'
import { syncWorkbench, toggleWorkbench } from './workbench/workbench.js'
import { watchLegacy } from './legacy.js'
import { CI_TICK_MS, readCi, refreshCi, tickCi } from './ci/state.js'
import { readSecurity, refreshSecurity } from './security/state.js'
import { workbenchBody } from './workbench/body.js'
import { MODE_BEAT_MS, TONE, chip, modeLabel } from './ui-kit.js'

type Engine = EngineInterface

// What project/collect.ts last read of the project, for the Projeto tab and /ec-projeto.
const overview = atom({ plugin: 'ec-studio', key: 'overview' } as const, null as Overview | null, {
  shape: 'overview-1',
})
const theme = atom({ plugin: 'ec-studio', key: 'theme' } as const, NEON_THEME, {
  shape: 'theme-1',
})

// How often the Omarchy theme is looked at: one tiny file, so a switch shows fast.
const THEME_MS = 2000

/**
 * Follows the Omarchy theme: on a new generation, reads its colors, repaints
 * the desktop look and redraws what reads the palette. `isForced` repaints
 * even when the generation is the one stored (a new session's first look).
 */
const followTheme = async ($: Engine, isForced = false) => {
  const generation = await currentGeneration($)
  const stored = await read($, theme)
  if (!isForced && generation === stored.generation) {
    return
  }
  const next = await loadTheme($, generation)
  await update($, theme, () => next)
  try {
    await $.theme.set(lookOf(next))
  } catch (error) {
    $.ui.log(`${PLUGIN}: ${String(error)}`, { to: 'debug' })
  }
}

/** Reads the project (collect.ts) and writes the atom only when it changed. */
async function refreshOverview($: Engine): Promise<void> {
  try {
    const next = await readOverview($)

    if (JSON.stringify(next) !== JSON.stringify(await read($, overview))) {
      await update($, overview, () => next)
    }
  } catch (error) {
    $.ui.log(`${PLUGIN}: overview: ${String(error)}`, { to: 'debug' })
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'ec-studio',
      description: 'Abre ou fecha o painel do ec-studio (arquivos, diffs, git, specs, projeto, testes)',
    })
    await $.command.register({
      name: 'ec-workbench',
      description: 'Abre ou fecha o Workbench do ec-studio em tela cheia',
    })
    await $.command.register({ name: 'ec-wb', description: 'Atalho de /ec-workbench' })
    await $.command.register({
      name: 'ec-projeto',
      description: 'Atualiza e resume os detalhes do projeto atual (git, linguagens, stack)',
    })

    // Desktop and mobile paint the look; the terminal gets the theme's colors
    // from the pane and the status line below.
    await followTheme($, true)
    $.clock.every(THEME_MS, () => void followTheme($))
    await patch($, { busy: '', armed: '', help: false, isFiltering: false })
    // A batch of issues cut by a reload leaves its line in $.state: gone, so i
    // can take the batch up again (change manual-problems-bulk-pacing, D6).
    await setManualProgress($, '')
    // A run of the Testes tab cut by a reload: the lock on disk tells whether it still runs (D6).
    await startTests($)
    // A new session (or a reload) starts in NORMAL; out of it, the file is
    // renewed so a pane that died stops counting after a minute.
    await startMode($)
    $.clock.every(MODE_POLL_MS, () => void syncMode($).then(() => syncWorkbench($)))
    $.clock.every(MODE_BEAT_MS, () => void beatMode($))
    // ec-ide or ec-spec still loaded here: the chords and the skill extensions double (D11).
    void watchLegacy($).catch(() => undefined)
    void refresh($)
    // An open pane keeps the background it was opened with: seat it anew.
    // Unasked, the engine seats it from 144 columns and keeps it waiting
    // below. A pane the person collapsed in this session stays collapsed
    // through a reload (the closed atom lives in the session's state).
    void (async () => {
      if (await readClosed($)) {
        return
      }
      await $.ui.close({ id: PANE }).catch(() => undefined)
      await openPane($)
    })()
    $.clock.every(REFRESH_MS, () => void refresh($))
    // OpenSpec, every 8 s only while the Specs tab shows (spec openspec-panel).
    void refreshSpec($)
    $.clock.every(SPEC_REFRESH_MS, () => void tickSpec($))
    $.clock.every(ISSUES_REFRESH_MS, () => void tickIssues($))
    // The CI: runs followed and, while the sub-tab shows, the list (change provider-ci, D4).
    $.clock.every(CI_TICK_MS, () => void tickCi($))
    void refreshOverview($)
    $.clock.every(OVERVIEW_MS, () => void refreshOverview($))
    // The Manual sub-tab left on show by the last session reads once (not on the overview's clock).
    void tickManual($)
    // So does the Testes tab: the latest run shows with nothing run.
    void tickTests($)

    return next(e)
  })

  // The OpenSpec skills, extended as they load (spec/skill-ext.ts).
  on('skill.prompt', { skill: /(^|:)openspec-propose$/ }, async ($, e, next) => {
    const told = await next(e)

    return { text: told.text + PROPOSE_EXTENSION }
  }).catch(($, e, next) => next(e))

  on('skill.prompt', { skill: /(^|:)openspec-apply-change$/ }, async ($, e, next) => {
    const told = await next(e)

    return { text: told.text + APPLY_EXTENSION }
  }).catch(($, e, next) => next(e))

  on('skill.prompt', { skill: /(^|:)openspec-update-change$/ }, async ($, e, next) => {
    const told = await next(e)

    return { text: told.text + UPDATE_EXTENSION }
  }).catch(($, e, next) => next(e))

  on('skill.prompt', { skill: /(^|:)openspec-archive-change$/ }, async ($, e, next) => {
    const told = await next(e)

    return { text: told.text + ARCHIVE_EXTENSION }
  }).catch(($, e, next) => next(e))

  // Watches which change the session works on (the commit message and the
  // running mark read it), and reads OpenSpec again once a call on one ends.
  on('tool.call', async ($, e, next) => {
    const now = changeOfCall(String(e.tool), e as unknown as Record<string, unknown>, await $.clock.now())

    if (now === undefined) {
      return next(e)
    }
    await noteActivity($, now)
    const ran = await next(e)
    void refreshSpec($)

    return ran
  }).catch(($, e, next) => next(e))

  on('session.end', async ($, e, next) => {
    await endMode($)

    return next(e)
  }).catch(($, e, next) => next(e))

  // The person moving the ring (Tab, a click) into a field or out of it.
  on('ui.focus', async ($, e, next) => {
    const moved = await next(e)

    if (e.component === 'Pane' && e.requestId === PANE) {
      setInsertField(e.element)
      await syncMode($)
      // Out of the Manual field (Esc, or the ring moved on), the field closes.
      const chosen = await readView($)
      if (chosen.manualField !== '' && e.element !== 'manual-field') {
        await patch($, { manualField: '', manualFieldError: '' })
      }
    }

    return moved
  }).catch(($, e, next) => next(e))

  // The project's overview (Projeto tab, /ec-projeto): read again at a turn's end
  // and in a new folder, besides the clock and the refresh button.
  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    await refreshOverview($)
    // What the agent changed in the manual, following the skill: only with the sub-tab on show.
    void tickManual($)
    // Tests the agent ran through the skill qualidade: only with the tab on show.
    void tickTests($)

    return done
  })

  on('classic.CwdChanged', async ($, e, next) => {
    const done = await next(e)
    await refreshOverview($)

    return done
  })

  on('command.run', { command: 'ec-projeto' }, async $ => {
    await refreshOverview($)
    const told = await read($, overview)

    return { text: told === null ? 'Não consegui ler o projeto.' : summary(told) }
  })

  on('command.run', { command: 'ec-workbench' }, async $ => ({ text: await toggleWorkbench($) }))
  on('command.run', { command: 'ec-wb' }, async $ => ({ text: await toggleWorkbench($) }))

  on('command.run', { command: 'ec-studio' }, async $ => {
    const isOpen = (await $.ui.panes()).some(pane => pane.id === PANE)

    if (isOpen) {
      await closePane($)

      return { text: 'Painel do ec-studio fechado.' }
    }
    await openPane($)
    void refresh($)

    return { text: 'Painel do ec-studio aberto.' }
  })

  // The status line shows only the mode: branch and clean/dirty live in the
  // Projeto tab, once.
  // The band carries the chord that enters the pane when the pane cannot:
  // collapsed ([-] or -), one row with the way back; open, an unseen Button.
  // The status line takes no Button, and a closed or hidden pane draws none.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.plugin !== PLUGIN || e.props.hasSurvey) {
      return next(e)
    }
    const { Box, Text, Button } = $.ui.resolve(e)
    // Issues of changes archived during the session, open on GitHub: shown
    // once, a press takes to the Issues sub-tab; nothing closes by itself.
    const ready = await readNotice($)
    const noticeRow =
      ready.length === 0 ? undefined : (
        <Button
          key="issues-notice"
          plain
          onPress={async () => {
            await clearNotice($)
            await patch($, { tab: 'spec', subtab: 'issues', issuesView: 'issues', cursor: `issue:${ready[0]}`, armed: '', filter: '', isFiltering: false, help: false })
            await openPane($, true)
            void ensureManual($)
            await refreshIssues($)
          }}
        >
          <Text color={TONE.note}>
            {ready.map(number => `#${number}`).join(' ')} {ready.length === 1 ? 'pronta' : 'prontas'} para fechar
          </Text>
          <Text color={TONE.dim}> · </Text>
          <Text color={TONE.brand}>Issues</Text>
        </Button>
      )

    // Open but on a hidden tab of the dock, the pane draws no Button: this
    // unseen one keeps its chord alive. A drawn pane's Button wins over it.
    if (!(await readClosed($))) {
      const hidden = (
        <Box width={0} height={0} overflow="hidden">
          <Button key="enter-hidden" plain action={ENTER_ACTION} onPress={() => openPane($, true)}>
            <Text> </Text>
          </Button>
          {TABS.map(({ tab, action }) => (
            <Button key={`tab-hidden-${tab}`} plain action={action} onPress={() => showTabFrom($, tab)}>
              <Text> </Text>
            </Button>
          ))}
          <Button key="workbench-hidden" plain action={WORKBENCH_ACTION} onPress={() => toggleWorkbench($)}>
            <Text> </Text>
          </Button>
        </Box>
      )

      return noticeRow === undefined ? (
        hidden
      ) : (
        <Box flexDirection="column">
          {hidden}
          {noticeRow}
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
      <Box flexDirection="row" height={1} overflow="hidden">
        <Button key="reopen" plain action={ENTER_ACTION} onPress={() => openPane($, true)}>
          <Text color={TONE.dim}>── </Text>
          <Text color={TONE.brand}>{TITLE} </Text>
          <Text color={TONE.dim}>[+] </Text>
          <Text color={TONE.brand}>{ENTER_CHORD}</Text>
          <Text color={TONE.dim}> abre</Text>
        </Button>
      </Box>
      {noticeRow}
      </Box>
    )
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const mode = await readMode($)
    const beneath = await next(e)

    if (mode === 'normal') {
      return beneath
    }
    const modeChip = chip(modeLabel(PLUGIN, mode))

    return (
      <Box flexDirection="column">
        {beneath}
        <Box flexDirection="row">
          <Text color={modeChip.color} backgroundColor={modeChip.backgroundColor} bold>
            {modeChip.text}
          </Text>
        </Box>
      </Box>
    )
  }).catch(($, e, next) => next(e))

  // The dock and the Workbench draw the same pane: the Workbench splits the
  // tab into the list and the item under the cursor (workbench/body.tsx).
  on('ui.render', { component: 'Pane', requestId: WB_PANE }, async ($, e) => drawStudio($, e, true))
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => drawStudio($, e, false))
}

/** A chord from the prompt: shows the tab; the Testes tab reads qualidade/ as it opens. */
async function showTabFrom($: Engine, tab: Tab): Promise<void> {
  const before = (await readView($)).tab

  await showTab($, tab)
  if (tab === 'tests' && before !== 'tests') {
    void refreshTests($)
  }
}

async function drawStudio($: Engine, e: RenderInput<'Pane'>, isWorkbench: boolean): Promise<RenderElement> {
  {
    const { Box, Text, Button, Input, Code, Markdown, Progress } = $.ui.resolve(e)
    const chosen = await readView($)
    const state = await readRepo($)
    const info = await read($, overview)
    const manual = await readManual($)
    const testsState = await readTests($)
    const version = await readVersion($)
    const width = Math.max(20, e.props.bodyColumns)

    // ── Mode ──
    // CODE while the pane holds the keyboard, INSERT while a field of it does.
    // Drawing only reads: syncMode records it, from the clock and the pane's own moves.
    const isFocused = e.props.isFocused === true
    // Read so that a move into or out of a field (syncMode) draws again.
    await readMode($)
    const mode: ModeName = !isFocused ? 'normal' : currentInsertField() !== '' ? 'insert' : 'code'
    const ctx = makeCtx($, {
      ui: { Box, Text, Button, Input, Code, Markdown, Progress },
      chosen,
      state,
      info,
      width,
      mode,
      isFocused,
      isWorkbench,
      refreshAll: () =>
        Promise.all([
          refresh($),
          refreshOverview($),
          refreshSpec($),
          chosen.tab === 'spec' && chosen.subtab === 'issues' ? refreshIssues($, true) : undefined,
          chosen.tab === 'spec' && chosen.subtab === 'issues' && chosen.issuesView === 'manual' ? refreshProblems($) : undefined,
          isManualShown($).then(isShown => (isShown ? refreshManual($) : undefined)),
          chosen.tab === 'tests' ? refreshTests($) : undefined,
          chosen.tab === 'git' && chosen.gitSubtab === 'ci' ? refreshCi($, 'subtab', true) : undefined,
          // r on Segurança reads the alerts again; one under way is that one (spec "Leitura dos alertas").
          chosen.tab === 'git' && chosen.gitSubtab === 'security' ? refreshSecurity($, true) : undefined,
        ]),
      ci: await readCi($),
      security: await readSecurity($),
      specProject: await readSpec($),
    })
    const { tabKeys, empty, showHelp } = ctx

    // The order is the contract: the tab registers its rows and keys while it
    // draws, and the keymap, the help and the legend read them after. Draw the
    // tab first.
    // A tab that fails to draw says so in its place: the header, the other
    // tabs and the legend keep working (studio-pane-layout).
    // The Specs tab draws from what OpenSpec said at the last read.
    const issuesNow = await readIssues($)
    const isIssuesOn = chosen.tab === 'spec' && chosen.subtab === 'issues'
    const specData = {
      spec: await readSpec($),
      doc: await readDoc($),
      now: await readActivity($),
      issues: issuesNow,
      manual: isIssuesOn ? { manual, links: await readManualIssues($), total: await manualTotalOf($, manual, issuesNow, state.root) } : undefined,
      at: await $.clock.now(),
      paneRows: e.props.placement === 'inline' ? 24 : e.props.scroll.bodyRows,
    }
    let tabBody: RenderChildren
    try {
      tabBody =
        isWorkbench && !(chosen.tab === 'project' && chosen.projectSubtab !== 'manual')
          ? workbenchBody($, ctx, specData, manual, testsState, width)
          : chosen.tab === 'files'
          ? filesTab($, ctx)
          : chosen.tab === 'diff'
            ? diffTab($, ctx)
            : chosen.tab === 'spec'
              ? specTab($, ctx, specData)
              : chosen.tab === 'project'
                ? chosen.projectSubtab === 'manual'
                  ? manualTab($, ctx, manual, true)
                  : drawProjectTab({ Box, Text, empty }, info, width)
                : chosen.tab === 'tests'
                  ? testsTab($, ctx, testsState, true)
                  : gitTab($, ctx)
    } catch (error) {
      ctx.tabKeys.length = 0
      ctx.acts.length = 0
      ctx.silentKeys.length = 0
      tabBody = empty(`Esta aba falhou ao desenhar: ${String(error instanceof Error ? error.message : error)}`)
    }

    // ── Keymap ──
    // The tab's keys first, then the common ones; the legend's Buttons hold
    // the hotkeys, so only what acts here is armed.
    const legendEntries: KeyDef[] = showHelp ? [] : [...tabKeys, ...commonKeys($, ctx)]

    const header = drawHeader($, ctx, version)
    const legend = drawLegend($, ctx, legendEntries)
    const footerRows = FOOTER_ROWS
    // Without the whole window (the engine seats it inline, or in the dock's
    // place), the Workbench draws in the room it got, and says so.
    const wbNotice =
      isWorkbench && e.props.placement !== 'full' ? (
        <Text key="wb-fallback" color={TONE.warn} wrap="wrap">
          {'\uf071'} sem tela cheia aqui: o Workbench usa o espaço que recebeu
        </Text>
      ) : undefined
    const body = showHelp ? (
      drawHelp(ctx)
    ) : wbNotice === undefined ? (
      tabBody
    ) : (
      <Box flexDirection="column">
        {wbNotice}
        {tabBody}
      </Box>
    )

    // Inline the frame fits the tree: the legend closes it, in the flow.
    if (e.props.placement === 'inline') {
      return (
        <Box flexDirection="column">
          {header}
          {body}
          {legend}
        </Box>
      )
    }
    const { offset, bodyRows } = e.props.scroll

    return (
      // Docked, the legend is pinned to the last rows of the pane's window: out
      // of the flow, placed where the window ends, so the tab scrolls beneath
      // it. The padding keeps the tab's last rows clear of it.
      <Box flexDirection="column" minHeight={Math.max(0, bodyRows)} paddingBottom={footerRows}>
        {header}
        {body}
        <Box
          position="absolute"
          top={Math.max(0, offset + bodyRows - footerRows)}
          left={0}
          width={width}
          height={footerRows}
          flexDirection="column"
        >
          {/* The engine only redraws the cells a Text writes: the tab scrolling
              beneath would show through the gaps between the keys and after the
              last one. A layer of spaces fills both rows; the legend lies over it. */}
          <Box key="footer-clear" width={width} height={footerRows} flexDirection="column">
            {Array.from({ length: footerRows }, (_, row) => (
              <Text key={`footer-clear-${row}`} wrap="clip">
                {' '.repeat(width)}
              </Text>
            ))}
          </Box>
          <Box position="absolute" top={0} left={0} width={width} height={footerRows} flexDirection="column">
            {legend}
          </Box>
        </Box>
      </Box>
    )
  }
}
