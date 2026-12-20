// workbench/body.tsx: the Workbench's two columns, drawn by the tabs' own
// parts: the left one is the tab as a list (nothing open), the right one the
// item the cursor opened (a file's preview, a diff, a change's detail, a
// document, an issue, a module of the manual). Below 100 columns they stack.
// Git and the Projeto Resumo have one column. Both sides register on the same context, so j/k, the legend
// and the help cover the two.
import type { EngineInterface, RenderChildren } from 'claude-code'

import type { ManualState, View } from '../../types'
import { issueDetailOf, numberOf as issueNumberOf } from '../issues/pane.js'
import type { PaneCtx } from '../pane/context.js'
import { diffTab } from '../pane/diff.js'
import { filesTab } from '../pane/files.js'
import { gitTab } from '../pane/git.js'
import { manualDetailOf, manualTab } from '../project/manual-tab.js'
import { specTab } from '../spec/tab.js'
import type { SpecData } from '../spec/tab.js'

type Engine = EngineInterface

/** Below this many columns the list and the detail stack. */
export const WB_STACK_COLUMNS = 100

/** The list's width beside the detail: 40% of the window, 48 columns at most. */
export const listColumns = (width: number): number => Math.min(48, Math.floor(width * 0.4))

type Sides = { list: RenderChildren; detail?: RenderChildren }

function sidesOf($: Engine, ctx: PaneCtx, data: SpecData, manual: ManualState, listWidth: number, detailWidth: number): Sides {
  const { chosen, empty } = ctx
  const side = (change: Partial<View>, width: number): PaneCtx => ({ ...ctx, chosen: { ...chosen, ...change }, width })
  const hint = empty('Mova o cursor para um item: ele abre aqui.')

  if (chosen.tab === 'files') {
    return {
      list: filesTab($, side({ previewPath: '' }, listWidth)),
      detail: chosen.previewPath === '' ? hint : filesTab($, side({}, detailWidth)),
    }
  }
  if (chosen.tab === 'diff') {
    return {
      list: diffTab($, side({ diffPath: '' }, listWidth)),
      detail: chosen.diffPath === '' ? hint : diffTab($, side({}, detailWidth)),
    }
  }
  if (chosen.tab === 'spec') {
    if (chosen.subtab === 'changes' || chosen.subtab === 'detail') {
      const picked = chosen.cursor.startsWith('change:') ? chosen.cursor.slice('change:'.length) : chosen.specSelected

      return {
        list: specTab($, side({ subtab: 'changes' }, listWidth), data),
        detail: specTab($, side({ subtab: 'detail', specSelected: picked, cursor: '' }, detailWidth), data),
      }
    }
    if (chosen.subtab === 'docs') {
      return {
        list: specTab($, side({ specFile: '' }, listWidth), data),
        detail: chosen.specFile === '' ? hint : specTab($, side({}, detailWidth), data),
      }
    }
    if (chosen.subtab === 'issues' && chosen.issuesView === 'manual') {
      // The manual's problems: the list alone, each detail under its row.
      return { list: specTab($, side({}, listWidth), data) }
    }
    if (chosen.subtab === 'issues') {
      const number = issueNumberOf(chosen.cursor)

      return {
        list: specTab($, side({}, listWidth), data),
        detail: number === 0 ? hint : issueDetailOf(side({}, detailWidth), { issues: data.issues, spec: data.spec }, number),
      }
    }

    return { list: specTab($, ctx, data) }
  }

  if (chosen.tab === 'project') {
    // The Manual sub-tab: the list on the left, the cursor's item whole on the right.
    const isOnRow = /^(mod|cob|bench|crit|val):/.test(chosen.cursor)

    return {
      list: manualTab($, side({}, listWidth), manual, false),
      detail: isOnRow ? manualDetailOf(side({}, detailWidth), manual, chosen.cursor) : hint,
    }
  }

  // Git has no item to open beside its sections: one column.
  return { list: gitTab($, ctx) }
}

/** The body of the Workbench, `width` columns wide (Projeto is drawn by the caller, as in the dock). */
export function workbenchBody($: Engine, ctx: PaneCtx, data: SpecData, manual: ManualState, width: number): RenderChildren {
  const { Box } = ctx.ui
  const isStacked = width < WB_STACK_COLUMNS
  const listWidth = isStacked ? width : listColumns(width)
  const detailWidth = isStacked ? width : Math.max(20, width - listWidth - 2)
  const { list, detail } = sidesOf($, ctx, data, manual, listWidth, detailWidth)

  if (detail === undefined) {
    return list
  }

  return (
    <Box key="wb-columns" flexDirection={isStacked ? 'column' : 'row'} columnGap={2}>
      <Box key="wb-list" flexDirection="column" width={listWidth} flexShrink={0}>
        {list}
      </Box>
      <Box key="wb-detail" flexDirection="column" flexGrow={1} width={detailWidth} marginTop={isStacked ? 1 : 0}>
        {detail}
      </Box>
    </Box>
  )
}
