// confirm.ts: the two presses of a destructive action, or of one that writes
// outside the machine (studio-modal-keyboard, "Confirmação de dois toques").
// The first press arms (the label asks `<ação>? <tecla> de novo`); the second
// press of the same key acts. Any other key, or CONFIRM_MS without a press,
// disarms.
import type { EngineInterface } from 'claude-code'

import type { View } from '../types'
import { patch } from './repo.js'

type Engine = EngineInterface

/** How long an armed action waits for its second press. */
export const CONFIRM_MS = 5000

// When the armed action was armed and by which key: kept here, as a reload
// that drops them only disarms.
let armedAt = 0
let armedBy = ''
// The key being pressed now, as the legend tells it before the press runs.
let pressingKey = ''
let expiry: { cancel: () => void } | undefined

/** The key a press of the legend (or a trap) is about to run: arming records it. */
export const pressing = (hotkey: string): void => {
  pressingKey = hotkey
}

/**
 * True on the second press of `key` within CONFIRM_MS (and disarms); else arms
 * `key` and gives false. The caller acts only on true.
 */
export async function confirmed($: Engine, chosen: View, key: string): Promise<boolean> {
  const now = await $.clock.now()

  if (chosen.armed === key && now - armedAt < CONFIRM_MS) {
    await disarm($)

    return true
  }
  armedAt = now
  armedBy = pressingKey
  await patch($, { armed: key })
  expiry?.cancel()
  const at = now
  expiry = $.clock.after(CONFIRM_MS, () => {
    if (armedAt === at) {
      void disarm($)
    }
  })

  return false
}

/** Drops what is armed, if anything. */
export async function disarm($: Engine): Promise<void> {
  armedAt = 0
  armedBy = ''
  expiry?.cancel()
  expiry = undefined
  await patch($, { armed: '' })
}

/**
 * Before a key's press: a key other than the one that armed disarms. The
 * press itself runs after, so a second press of the arming key still acts.
 */
export async function beforeKey($: Engine, chosen: View, hotkey: string): Promise<void> {
  pressing(hotkey)

  if (chosen.armed !== '' && hotkey !== armedBy) {
    await disarm($)
  }
}
