// security/state.ts: the Segurança sub-tab's state (change security-alerts):
// the three kinds read in parallel through gh api (D2), never two reads at
// once (D7), a kind that fails keeping its alerts of before as stale, and a
// secret alert's places read for its detail and its request (D3, D8).
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { SecretPlaces, SecurityKindState, SecurityState } from '../../types'
import { opsOf } from '../ci/state.js'
import { listSecurityAlerts, secretLocations } from '../forge/github.js'
import { PANE, readClosed } from '../mode.js'
import { readView } from '../repo.js'
import { KINDS } from './group.js'

type Engine = EngineInterface

/** Opening the sub-tab reads again when the last read is older than this (spec "Leitura dos alertas"). */
export const SECURITY_STALE_MS = 5 * 60_000
/** The places of a group's secrets read at once, for its request (D8). */
export const PLACES_AT_ONCE = 5

const EMPTY_KIND: SecurityKindState = { isRead: false, alerts: [], isCut: false, cause: '', status: 0, isStale: false }

export const EMPTY_SECURITY: SecurityState = {
  forge: null,
  failure: '',
  error: '',
  isLoading: false,
  readAt: 0,
  kinds: { dependabot: EMPTY_KIND, 'code-scanning': EMPTY_KIND, 'secret-scanning': EMPTY_KIND },
  filter: '',
  opened: [],
  detail: '',
  places: {},
  isAsking: false,
}

const security = atom({ plugin: 'ec-studio', key: 'security' } as const, EMPTY_SECURITY, { shape: 'security-1' })

export function readSecurity($: Engine): Promise<SecurityState> {
  return read($, security)
}

export async function patchSecurity($: Engine, change: Partial<SecurityState> | ((now: SecurityState) => Partial<SecurityState>)): Promise<void> {
  await update($, security, (now): SecurityState => ({ ...now, ...(typeof change === 'function' ? change(now) : change) }))
}

let reading: Promise<void> | undefined

/** Whether a read is under way: a `r` then is ignored. */
export const isReading = (): boolean => reading !== undefined

async function readOnce($: Engine, isCheckAsked: boolean): Promise<void> {
  const cwd = await $.session.cwd()
  // The provider and the causes of the Issues sub-tab, as the CI finds them.
  const got = await opsOf($, cwd, isCheckAsked)
  const now = async () => $.clock.now()

  // Only GitHub has the three kinds through its CLI: elsewhere, no gh api is run (spec "Alertas nos provedores"),
  // and what the other provider's CLI said is not this sub-tab's business.
  if (got.forge !== null && got.forge.kind !== 'github') {
    await patchSecurity($, { forge: got.forge, failure: 'not-github', error: '', isLoading: false, readAt: await now() })

    return
  }
  if (!('ops' in got)) {
    const failure = got.failure === 'no-cli' || got.failure === 'no-login' || got.failure === 'no-repo' || got.failure === 'unknown-host' ? got.failure : 'failed'

    await patchSecurity($, { forge: got.forge, failure, error: got.error, isLoading: false, readAt: await now() })

    return
  }
  const forge = got.forge
  const reads = await Promise.all(KINDS.map(kind => listSecurityAlerts($, cwd, forge.repo, forge.host, kind)))

  await patchSecurity($, state => {
    const kinds = { ...state.kinds }

    KINDS.forEach((kind, index) => {
      const got2 = reads[index]
      const before = state.kinds[kind]

      kinds[kind] =
        got2 === undefined || got2.kind !== 'ok'
          ? // A kind that failed keeps what it had, marked stale, with the cause (D7).
            { ...before, cause: got2?.kind === 'failed' ? got2.cause : 'failed', status: got2?.kind === 'failed' ? got2.status : 0, isStale: before.alerts.length > 0 }
          : { isRead: true, alerts: got2.alerts, isCut: got2.isCut, cause: '', status: 0, isStale: false }
    })
    const ids = new Set(KINDS.flatMap(kind => kinds[kind].alerts.map(one => one.id)))

    return {
      forge,
      failure: '',
      error: '',
      isLoading: false,
      kinds,
      // The places go with the read they came from: a new read reads them again when asked.
      places: {},
      // An alert GitHub closed leaves the list, its detail with it.
      detail: ids.has(state.detail) ? state.detail : '',
    }
  })
  await patchSecurity($, { readAt: await now() })
  // A secret's detail on show gets its places again at once.
  const after = await readSecurity($)

  if (after.detail.startsWith('secret-scanning#')) {
    void ensurePlaces($, Number(after.detail.slice('secret-scanning#'.length)))
  }
}

/** One read of the three kinds, never two at once: one asked while one runs is that one (D7). */
export function refreshSecurity($: Engine, isCheckAsked = false): Promise<void> {
  if (reading !== undefined) {
    return reading
  }
  reading = (async () => {
    try {
      await patchSecurity($, { isLoading: true })
      await readOnce($, isCheckAsked)
    } catch (error) {
      await patchSecurity($, { isLoading: false, failure: 'failed', error: String(error), readAt: await $.clock.now() })
    } finally {
      reading = undefined
    }
  })()

  return reading
}

/** Opening the Git tab: the first read of the session, for the label's summary. */
export async function ensureSecurityRead($: Engine): Promise<void> {
  if ((await readSecurity($)).readAt === 0) {
    await refreshSecurity($)
  }
}

/** Opening the sub-tab: a read when the last one is older than SECURITY_STALE_MS. */
export async function securityOnOpen($: Engine): Promise<void> {
  const state = await readSecurity($)

  if (state.readAt === 0 || (await $.clock.now()) - state.readAt > SECURITY_STALE_MS) {
    await refreshSecurity($)
  }
}

/** Whether the Segurança sub-tab shows now. */
export async function isSecurityShown($: Engine): Promise<boolean> {
  const chosen = await readView($)

  if (chosen.tab !== 'git' || chosen.gitSubtab !== 'security' || (await readClosed($))) {
    return false
  }
  const panes = await $.ui.panes().catch(() => [])

  return panes.some(pane => pane.id === PANE && pane.isPlaced !== false)
}

// ── A secret's places (D3) ──────────────────────────────────────────────────

/** Reads a secret alert's places (once; again after a failure), and gives them. */
export async function ensurePlaces($: Engine, number: number): Promise<SecretPlaces> {
  const id = `secret-scanning#${number}`
  const state = await readSecurity($)
  const known = state.places[id]

  if (known !== undefined && (known.isLoading || known.cause === '')) {
    return known
  }
  if (state.forge === null || state.forge.kind !== 'github') {
    return { locations: [], cause: 'failed', status: 0, isLoading: false }
  }
  const forge = state.forge
  const setPlaces = (places: SecretPlaces) => patchSecurity($, now => ({ places: { ...now.places, [id]: places } }))

  await setPlaces({ locations: [], cause: '', status: 0, isLoading: true })
  const got = await secretLocations($, await $.session.cwd(), forge.repo, forge.host, number)
  const places: SecretPlaces =
    got.kind === 'ok' ? { locations: got.locations, cause: '', status: 0, isLoading: false } : { locations: [], cause: got.cause, status: got.status, isLoading: false }

  await setPlaces(places)

  return places
}

/** The places of several secrets, PLACES_AT_ONCE at a time, by id. */
export async function placesOf($: Engine, numbers: readonly number[]): Promise<Map<string, SecretPlaces>> {
  const found = new Map<string, SecretPlaces>()
  const queue = [...numbers]
  const worker = async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
      found.set(`secret-scanning#${next}`, await ensurePlaces($, next))
    }
  }

  await Promise.all(Array.from({ length: Math.min(PLACES_AT_ONCE, numbers.length) }, worker))

  return found
}
