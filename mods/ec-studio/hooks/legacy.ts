// legacy.ts: the notice that ec-ide or ec-spec still run in this session
// (design D11). They keep a mode file in the session's folder, written as
// they start and renewed out of NORMAL; a file written since a minute before
// this session started says the old mod loaded here. Once per session.
import type { EngineInterface } from 'claude-code'

import { atom, read, update } from 'claude-code'

import { ICON } from './icons.js'
import { LEGACY_MODS, MODE_STALE_MS, modeDir } from './ui-kit.js'

type Engine = EngineInterface
type Legacy = (typeof LEGACY_MODS)[number]

const warned = atom({ plugin: 'ec-studio', key: 'legacy' } as const, false, { shape: 'legacy-1' })

/** How long after the start the files are looked at: the old mods may start after this one. */
export const LEGACY_LOOK_MS = 10_000
const LEGACY_LOOKS = 6

/** What each old mod and ec-studio both do in one session. */
const DOUBLED: Readonly<Record<Legacy, string>> = {
  'ec-ide': 'os acordes ctrl+x 0 a 4 abrem o painel dele e o do ec-studio',
  'ec-spec': 'os acordes ctrl+x 5 e 6 abrem o painel dele e o do ec-studio, e as extensões das skills openspec-* saem duplicadas',
}

/** The notice's text for the old mods found. */
export const legacyNotice = (found: readonly Legacy[]): string =>
  `${ICON.warn} ${found.join(' e ')} ${found.length > 1 ? 'ainda estão ativos' : 'ainda está ativo'} nesta sessão: ` +
  `${found.map(mod => DOUBLED[mod]).join('; ')}. O ec-studio substitui os dois: rode scripts/update.sh --migrate.`

/** The old mods whose mode file was written in this session. */
export async function findLegacy($: Engine, startedAt: number): Promise<Legacy[]> {
  const dir = modeDir(await $.env.get('XDG_RUNTIME_DIR'), await $.session.id())
  const found: Legacy[] = []

  for (const mod of LEGACY_MODS) {
    const path = `${dir}/${mod}.mode`
    try {
      if (!(await $.fs.exists(path))) {
        continue
      }
      const at = (JSON.parse(await $.fs.read(path)) as { at?: unknown }).at

      if (typeof at === 'number' && at >= startedAt - MODE_STALE_MS) {
        found.push(mod)
      }
    } catch {
      // Unreadable or not JSON: not a sign of the old mod.
    }
  }

  return found
}

/** Looks now and a few times after the start; says it once per session. */
export async function watchLegacy($: Engine): Promise<void> {
  if (await read($, warned)) {
    return
  }
  const startedAt = await $.clock.now()
  let looks = 0
  let timer: { cancel: () => void } | undefined

  const look = async (): Promise<void> => {
    if (await read($, warned)) {
      timer?.cancel()

      return
    }
    const found = await findLegacy($, startedAt)
    looks += 1
    if (found.length > 0) {
      await update($, warned, () => true)
      $.ui.toast(legacyNotice(found))
    }
    if (found.length > 0 || looks >= LEGACY_LOOKS) {
      timer?.cancel()
    }
  }

  await look()
  if (!(await read($, warned)) && looks < LEGACY_LOOKS) {
    timer = $.clock.every(LEGACY_LOOK_MS, () => void look().catch(() => timer?.cancel()))
  }
}
