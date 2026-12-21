// pane/context.tsx: what one drawing of the pane hands its parts. A tab
// registers its rows (what j/k/g walk and l presses) and its keys through the
// context while it draws; the legend and the help read them after.
//
// The context carries no `$`: a part gets `$` as its first argument, because
// the hooks loader follows `$` across an import only into a function
// declaration (design of split-ide-register, decision 0).
import type { ElementTable, EngineInterface, RenderChildren } from 'claude-code'

import type { Change, CiState, GitSubTab, ModeName, Overview, ProjectSubTab, Repo, SecurityState, SpecProject, SubTab, Tab, TestsSubTab, View } from '../../types'
import { ICON } from '../icons.js'
import { focusOn, openPane, setInsertField, syncMode } from '../mode.js'
import { patch, refresh } from '../repo.js'
import { ensureIssues } from '../issues/state.js'
import { EMPTY_CI, ensureCiRead, refreshCi } from '../ci/state.js'
import { EMPTY_SECURITY, ensureSecurityRead, patchSecurity, securityOnOpen } from '../security/state.js'
import { ensureManual } from '../project/manual.js'
import { EMPTY_SPEC, refreshSpec } from '../spec/state.js'
import { refreshTests } from '../tests/state.js'
import { TONE } from '../ui-kit.js'

type Engine = EngineInterface

export type Elements = Pick<ElementTable, 'Box' | 'Text' | 'Button' | 'Input' | 'Code' | 'Markdown' | 'Progress'>
export type Press = () => unknown
export type TabKey = { id: string; hotkey: string; label: string; press: Press }

export type PaneCtx = {
  ui: Elements
  chosen: View
  state: Repo
  info: Overview | null
  width: number
  mode: ModeName
  isFocused: boolean
  /** Drawn in the Workbench (the second pane), not the dock. */
  isWorkbench: boolean
  showHelp: boolean
  byPath: Map<string, Change>
  /** The rows of the tab in the order drawn, each with what a press does. */
  acts: (readonly [string, Press])[]
  /** Registers a row and hands its press back, for the Button's onPress. */
  act: <F extends Press>(key: string, press: F) => F
  /** The keys of the tab on show, valid now: each tab registers its own. */
  tabKeys: TabKey[]
  tabKey: (id: string, hotkey: string, label: string, press: Press) => void
  /** Keys armed like a tab's but left out of the legend (a second key for one action, as @ for y). */
  silentKeys: TabKey[]
  /** The key to arm on a Button: only in CODE. */
  hk: (key: string | undefined) => string | undefined
  /** The cursor mark, on the row the stored cursor names. */
  sel: (key: string) => RenderChildren
  empty: (words: string, key?: string, label?: string) => RenderChildren
  /** What failed (git missing, or not a repository) and what to do. */
  noRepo: RenderChildren
  enter: () => Promise<void>
  /** Back on a button of the pane: the keys are the map's again (CODE). */
  backToCode: (key: string) => Promise<void>
  setTab: (tab: Tab) => Promise<void>
  /** Shows a sub-tab of the Specs tab; the cursor starts over. */
  setSubtab: (subtab: SubTab) => Promise<void>
  /** Shows a sub-tab of the Projeto tab; the cursor starts over. */
  setProjectSubtab: (subtab: ProjectSubTab) => Promise<void>
  /** Shows a sub-tab of the Testes tab; the cursor and the filter start over. */
  setTestsSubtab: (subtab: TestsSubTab) => Promise<void>
  /** Shows a sub-tab of the Git tab (change provider-ci); the cursor starts over. */
  setGitSubtab: (subtab: GitSubTab) => Promise<void>
  /** The CI as last read (the Git tab's CI sub-tab and the summary of its header). */
  ci: CiState
  /** The security alerts as last read (the Git tab's Segurança sub-tab and its summary). */
  security: SecurityState
  /** The changes OpenSpec listed, active and archived: the alerts' links (change security-alerts). */
  specProject: SpecProject
  /** The refresh button: the repository and the project overview. */
  refreshAll: () => Promise<unknown>
}

export type CtxInput = {
  ui: Elements
  chosen: View
  state: Repo
  info: Overview | null
  width: number
  mode: ModeName
  isFocused: boolean
  isWorkbench: boolean
  refreshAll: () => Promise<unknown>
  ci?: CiState
  security?: SecurityState
  specProject?: SpecProject
}

export const statusColor = (change: Change): string =>
  change.x === '?'
    ? TONE.ok
    : change.x === 'D' || change.y === 'D'
      ? TONE.bad
      : change.x === 'A'
        ? TONE.ok
        : TONE.warn

export const statusMark = (change: Change): string => (change.x === '?' ? 'N' : change.y !== ' ' ? change.y : change.x)

/**
 * A quick edit in Docs holds the navigation (spec change-artifact-files):
 * moving to another tab, sub-tab, change or file would drop what was typed.
 */
export function isEditLocked($: Engine, chosen: View): boolean {
  if (!chosen.editing) {
    return false
  }
  $.ui.toast(`${ICON.warn} grave ou cancele a edição antes`)

  return true
}

export function makeCtx($: Engine, input: CtxInput): PaneCtx {
  const { ui, chosen, state, mode, isFocused } = input
  const { Box, Text } = ui
  const acts: (readonly [string, Press])[] = []
  const tabKeys: TabKey[] = []
  const silentKeys: TabKey[] = []

  const enter = async () => {
    await openPane($, true)
    await syncMode($)
  }
  const backToCode = async (key: string) => {
    setInsertField('')
    await focusOn($, key)
    await syncMode($)
  }
  // The chord of a hidden tab switches and keeps the mode; of the tab on
  // show, it enters CODE (tabs.ts).
  const setTab = async (tab: Tab) => {
    if (isEditLocked($, chosen)) {
      return
    }
    if (chosen.tab === tab && !isFocused) {
      await enter()
    }
    await patch(
      $,
      chosen.tab === tab ? { armed: '' } : { tab, armed: '', cursor: '', filter: '', isFiltering: false, help: false },
    )
    await refresh($)
    if (tab === 'spec') {
      void refreshSpec($)
      if (chosen.subtab === 'issues') {
        void ensureIssues($)
        void ensureManual($)
      }
    }
    if (tab === 'project' && chosen.projectSubtab === 'manual') {
      void ensureManual($)
    }
    // The Git tab reads the CI once for each commit read, in any sub-tab (provider-ci).
    if (tab === 'git') {
      void ensureCiRead($)
      // The alerts once in the session, for the Segurança summary (change security-alerts).
      void ensureSecurityRead($)
    }
    // The Testes tab reads qualidade/ each time it opens (spec test-management).
    if (tab === 'tests' && chosen.tab !== 'tests') {
      void refreshTests($)
    }
  }

  const setGitSubtab = async (subtab: GitSubTab) => {
    await patch($, { gitSubtab: subtab, armed: '', cursor: '', filter: '', isFiltering: false, help: false })
    // Opening the CI sub-tab reads it (spec "Leitura do CI").
    if (subtab === 'ci') {
      void refreshCi($, 'subtab')
    }
    // Opening Segurança: the groups closed, the list again past 5 minutes (spec security-alerts).
    if (subtab === 'security' && chosen.gitSubtab !== 'security') {
      await patchSecurity($, { opened: [], detail: '' })
      void securityOnOpen($)
    }
  }

  const setTestsSubtab = async (subtab: TestsSubTab) => {
    await patch($, { testsSubtab: subtab, armed: '', cursor: '', filter: '', isFiltering: false, help: false })
  }

  const setProjectSubtab = async (subtab: ProjectSubTab) => {
    await patch($, { projectSubtab: subtab, manualField: '', manualFieldError: '', armed: '', cursor: '', help: false })
    if (subtab === 'manual') {
      void ensureManual($)
    }
  }

  const setSubtab = async (subtab: SubTab) => {
    if (isEditLocked($, chosen)) {
      return
    }
    // The change under the Changes cursor is the one the other sub-tabs show.
    const picked = chosen.subtab === 'changes' && chosen.cursor.startsWith('change:') ? { specSelected: chosen.cursor.slice('change:'.length) } : {}
    await patch($, { ...picked, subtab, issuesView: 'issues', armed: '', cursor: '', filter: '', isFiltering: false, help: false })
    if (subtab === 'issues') {
      // The manual too: its problems' button shows here (change manual-problems-to-issues).
      void ensureManual($)
      await ensureIssues($)
    }
  }

  const empty = (words: string, key?: string, label?: string) => (
    <Box flexDirection="column">
      <Text color={TONE.dim} italic>
        {words}
      </Text>
      {key !== undefined && (
        <Text>
          <Text color={TONE.brand}>{key}</Text>
          <Text color={TONE.dim}> {label}</Text>
        </Text>
      )}
    </Box>
  )

  // What failed, the likely cause, and what to do about it.
  const noRepo =
    state.gitError === 'missing' ? (
      <Box key="no-repo" flexDirection="column">
        <Text color={TONE.bad} bold>
          {ICON.warn} `git` não encontrado
        </Text>
        <Text color={TONE.dim} wrap="wrap">
          instale o git ou confira o PATH, e tecle r para tentar de novo
        </Text>
      </Box>
    ) : (
      <Box key="no-repo" flexDirection="column">
        <Text color={TONE.fg}>esta pasta não é um repositório git</Text>
        <Text color={TONE.dim} wrap="wrap">
          rode `git init` para começar
        </Text>
      </Box>
    )

  return {
    ...input,
    // In a field, letters belong to it: no key of the map is armed. An armed
    // Button gets the engine's `<key>: ` drawn before it, so its own text
    // leaves the key out.
    hk: key => (mode === 'code' ? key : undefined),
    showHelp: chosen.help && isFocused,
    byPath: new Map(state.changes.map(change => [change.path, change])),
    acts,
    // In the Workbench both columns draw: a row or a key registered twice
    // counts once, the first (the list's), so j/k and the legend stay whole.
    act: (key, press) => {
      if (!acts.some(([one]) => one === key)) {
        acts.push([key, press])
      }

      return press
    },
    tabKeys,
    silentKeys,
    tabKey: (id, hotkey, label, press) => {
      const taken = tabKeys.find(one => one.id === id || one.hotkey === hotkey)

      if (taken === undefined) {
        tabKeys.push({ id, hotkey, label, press })
      } else if (taken.id !== id) {
        // Two actions on one key where the cursor is: the first keeps it. Told
        // for the tests (spec git-workflow, "Sem tecla duplicada por contexto").
        $.ui.log(`ec-studio: tecla ${hotkey} disputada por ${taken.id} e ${id}`, { to: 'debug' })
      }
    },
    // Drawn while the rows still register: the stored cursor, as it is.
    sel: key =>
      chosen.cursor === key ? (
        <Text color={TONE.brand} bold>
          {'❯ '}
        </Text>
      ) : (
        ''
      ),
    empty,
    noRepo,
    enter,
    backToCode,
    setTab,
    setSubtab,
    setProjectSubtab,
    setTestsSubtab,
    setGitSubtab,
    ci: input.ci ?? EMPTY_CI,
    security: input.security ?? EMPTY_SECURITY,
    specProject: input.specProject ?? EMPTY_SPEC,
  }
}
