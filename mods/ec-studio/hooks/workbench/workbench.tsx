// workbench/workbench.tsx: the Workbench, a second pane (`ec-studio-wb`) on
// the whole window (design D3): the list of the tab on show at the left, the
// item under the cursor at the right. It shares the dock's view (tab, cursor,
// sub-tab), so closing it gives the dock back as it was; the items it opened
// to follow the cursor are put back as they stood.
import type { EngineInterface } from 'claude-code'

import type { View } from '../../types'
import { ICON } from '../icons.js'
import { TITLE, WB_PANE, isWorkbenchOpen, setWorkbenchOpen, syncMode } from '../mode.js'
import { join } from '../paths.js'
import { patch, readView, refresh } from '../repo.js'
import { loadDoc, readSpec } from '../spec/state.js'
import { ensurePlaces } from '../security/state.js'

type Engine = EngineInterface

type Opened = Pick<View, 'previewPath' | 'diffPath' | 'specFile'>

// What the dock had open before the Workbench followed the cursor.
let saved: Opened | undefined

/** The item under the cursor, opened in the right column. */
export async function follow($: Engine, cursor: string): Promise<void> {
  if (!isWorkbenchOpen()) {
    return
  }
  const chosen = await readView($)

  if (chosen.tab === 'files' && cursor.startsWith('file:')) {
    await patch($, { previewPath: join(chosen.dir, cursor.slice('file:'.length)).replace(/^\//, '') })
    await refresh($)
  } else if (chosen.tab === 'diff' && cursor.startsWith('diff:')) {
    await patch($, { diffPath: cursor.slice('diff:'.length) })
    await refresh($)
  } else if (chosen.tab === 'spec' && chosen.subtab === 'docs' && cursor.startsWith('doc:') && !chosen.editing) {
    const spec = await readSpec($)
    const change =
      spec.changes.find(one => one.name === chosen.specSelected) ??
      [...spec.changes].sort((a, b) => b.lastModified.localeCompare(a.lastModified))[0]
    const file = cursor.slice('doc:'.length)

    if (change !== undefined && (await loadDoc($, change, file))) {
      await patch($, { specSelected: change.name, specFile: file })
    }
  } else if (chosen.tab === 'git' && chosen.gitSubtab === 'security' && cursor.startsWith('salert:secret-scanning#')) {
    // A secret's places, for the right column (change security-alerts).
    void ensurePlaces($, Number(cursor.slice('salert:secret-scanning#'.length)))
  }
}

/** Opens the Workbench on the tab and cursor of the dock, with the cursor's item at the right. */
export async function openWorkbench($: Engine): Promise<void> {
  const chosen = await readView($)
  saved = { previewPath: chosen.previewPath, diffPath: chosen.diffPath, specFile: chosen.specFile }
  setWorkbenchOpen(true)
  await follow($, chosen.cursor)
  await $.ui.open({ id: WB_PANE, title: `${TITLE} · Workbench`, placement: 'full', closeOnEscape: true, focus: true }).catch(error => {
    $.ui.toast(`${ICON.warn} Workbench: ${String(error)}`)
  })
  await syncMode($)
}

/** Once the Workbench is gone (q, esc, `.`, or a close of the engine's): the dock as it was. */
async function afterClose($: Engine): Promise<void> {
  if (!isWorkbenchOpen()) {
    return
  }
  setWorkbenchOpen(false)
  const chosen = await readView($)

  if (saved !== undefined && !chosen.editing) {
    await patch($, saved)
  }
  saved = undefined
  await refresh($)
  await syncMode($)
}

export async function closeWorkbench($: Engine): Promise<void> {
  await $.ui.close({ id: WB_PANE }).catch(() => undefined)
  await afterClose($)
}

/** On the mode's clock: an esc the engine took (closeOnEscape) closes it here too. */
export async function syncWorkbench($: Engine): Promise<void> {
  if (!isWorkbenchOpen()) {
    return
  }
  const panes = await $.ui.panes().catch(() => [])

  if (!panes.some(pane => pane.id === WB_PANE)) {
    await afterClose($)
  }
}

/** Opens or closes the Workbench; says what it did. */
export async function toggleWorkbench($: Engine): Promise<string> {
  if (isWorkbenchOpen()) {
    await closeWorkbench($)

    return 'Workbench fechado.'
  }
  await openWorkbench($)

  return 'Workbench aberto.'
}
