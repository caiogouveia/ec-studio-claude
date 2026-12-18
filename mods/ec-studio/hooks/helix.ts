// helix.ts: opens a file in Helix, as a modal over the tab when herdr is
// there, in a terminal window of its own when it is not.
import type { EngineInterface } from 'claude-code'

import { fail, refresh } from './repo.js'
import { run } from './git.js'
import { ICON } from './icons.js'
import { join, shellQuote } from './paths.js'

type Engine = EngineInterface

// The files open in Helix now: the same file never opens twice (spec file-browser).
const openNow = new Set<string>()
// Whether `hx` answered once: asked again only while it has not.
let hasHelix = false

/** Whether `hx` is installed; says so once when it is not. */
async function findHelix($: Engine): Promise<boolean> {
  if (hasHelix) {
    return true
  }
  const ran = await run($, ['hx', '--version'], undefined, 5000)
  hasHelix = ran.exitCode !== -1 && ran.exitCode !== 127

  if (!hasHelix) {
    $.ui.toast(`${ICON.warn} Helix não encontrado: instale o hx para abrir arquivos.`)
  }

  return hasHelix
}

/** Whether `path` (absolute) is open in Helix now. */
export const isOpenInHelix = (file: string): boolean => openNow.has(file)

/**
 * Opens the file in Helix as a modal: a herdr pane, zoomed over the whole
 * tab, that closes itself when Helix exits and gives the screen back.
 */
export async function openHelix($: Engine, root: string, path: string, onClose?: () => Promise<void>): Promise<void> {
  const file = join(root, path)

  if (openNow.has(file)) {
    $.ui.toast(`${ICON.warn} ${path} já está aberto no Helix.`)

    return
  }
  if (!(await findHelix($))) {
    return
  }
  openNow.add(file)
  const herdrPane = await $.env.get('HERDR_PANE_ID')

  if (herdrPane === undefined || herdrPane === '') {
    // No herdr: the desktop's default terminal, in a window of its own.
    void (async () => {
      try {
        for await (const _ of $.process.spawn({ argv: ['xdg-terminal-exec', 'hx', file], cwd: root })) {
          // The window's life is the loop's; nothing to read.
        }
      } catch (error) {
        $.ui.toast(`${ICON.warn} Helix: ${String(error)}`)
      }
      openNow.delete(file)
      await refresh($)
      await onClose?.()
    })()

    return
  }
  const split = await run($, [
    'herdr', 'pane', 'split', herdrPane, '--direction', 'right', '--cwd', root, '--focus',
  ])

  if (fail($, 'herdr', split)) {
    openNow.delete(file)

    return
  }
  const id = /"pane_id":"([^"]+)"/.exec(split.stdout)?.[1]

  if (id === undefined) {
    openNow.delete(file)
    $.ui.toast(`${ICON.warn} herdr não disse qual pane abriu`)

    return
  }
  await run($, ['herdr', 'pane', 'zoom', id, '--on'])
  const started = await run($, ['herdr', 'pane', 'run', id, `hx ${shellQuote(file)}; exit`])

  if (fail($, 'herdr', started)) {
    openNow.delete(file)
    await run($, ['herdr', 'pane', 'close', id])

    return
  }
  // Read git again once the editor's pane is gone.
  const watch = $.clock.every(1500, () => {
    void (async () => {
      const alive = await run($, ['herdr', 'pane', 'get', id])

      if (alive.exitCode !== 0) {
        watch.cancel()
        openNow.delete(file)
        await refresh($)
        await onClose?.()
      }
    })()
  })
}
