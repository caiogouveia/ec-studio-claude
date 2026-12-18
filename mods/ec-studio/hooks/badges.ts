// badges.ts: the git badge of a file in the Files tab, and the worst one of a
// folder's files (spec file-browser, "Badges git").
import type { Change } from '../types'
import { TONE } from './ui-kit.js'

export type BadgeKind = 'conflict' | 'deleted' | 'modified' | 'new' | 'staged' | 'ignored'
export type Badge = { readonly kind: BadgeKind; readonly mark: string; readonly color: string }

// The worse first: a folder shows the first of these any of its files has.
const RANK: readonly BadgeKind[] = ['conflict', 'deleted', 'modified', 'new', 'staged', 'ignored']

const BADGES: Readonly<Record<BadgeKind, Badge>> = {
  conflict: { kind: 'conflict', mark: '!', color: TONE.bad },
  deleted: { kind: 'deleted', mark: 'D', color: TONE.bad },
  modified: { kind: 'modified', mark: 'M', color: TONE.warn },
  new: { kind: 'new', mark: 'N', color: TONE.ok },
  staged: { kind: 'staged', mark: 'S', color: TONE.ok },
  ignored: { kind: 'ignored', mark: 'I', color: TONE.dim },
}

/** git's unmerged pairs: either side U, or both added, or both deleted. */
export const isConflict = (change: Pick<Change, 'x' | 'y'>): boolean =>
  change.x === 'U' || change.y === 'U' || (change.x === 'A' && change.y === 'A') || (change.x === 'D' && change.y === 'D')

/** The badge of one change, as `git status` gave it. */
export function badgeOf(change: Pick<Change, 'x' | 'y'>): Badge {
  if (isConflict(change)) return BADGES.conflict
  if (change.x === '?') return BADGES.new
  if (change.x === 'D' || change.y === 'D') return BADGES.deleted
  if (change.y !== ' ') return BADGES.modified
  if (change.x === 'A') return BADGES.new

  return BADGES.staged
}

/** The worse of two badges; undefined is no badge. */
export const worse = (one: Badge | undefined, other: Badge | undefined): Badge | undefined =>
  one === undefined ? other : other === undefined ? one : RANK.indexOf(one.kind) <= RANK.indexOf(other.kind) ? one : other

/** Whether `path` is ignored: itself or a folder above it is listed as ignored (`name/`). */
export const isIgnored = (path: string, ignored: readonly string[]): boolean =>
  ignored.some(one => (one.endsWith('/') ? `${path}/`.startsWith(one) : path === one))

/** A file's badge: its change, else ignored, else none. */
export const fileBadge = (path: string, changes: readonly Change[], ignored: readonly string[]): Badge | undefined => {
  const change = changes.find(one => one.path === path)

  return change !== undefined ? badgeOf(change) : isIgnored(path, ignored) ? BADGES.ignored : undefined
}

/** A folder's badge: the worst of the files under it; an ignored folder is ignored. */
export const folderBadge = (path: string, changes: readonly Change[], ignored: readonly string[]): Badge | undefined => {
  if (isIgnored(path, ignored)) return BADGES.ignored

  return changes
    .filter(one => one.path.startsWith(`${path}/`))
    .reduce<Badge | undefined>((worst, one) => worse(worst, badgeOf(one)), undefined)
}
