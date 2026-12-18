import { expect, test } from 'claude-code/testing'

import { badgeOf, fileBadge, folderBadge, isConflict } from '../hooks/badges.js'
import { parseStatus } from '../hooks/git.js'

// The Files tab's badges (spec file-browser, "Badges git"), without the pane.

const change = (path: string, xy: string) => ({ path, x: xy[0] ?? ' ', y: xy[1] ?? ' ', added: 0, removed: 0 })

test('each state git reports has its badge', () => {
  expect(badgeOf(change('a', 'UU')).kind).toBe('conflict')
  expect(badgeOf(change('a', 'AA')).kind).toBe('conflict')
  expect(badgeOf(change('a', 'DD')).kind).toBe('conflict')
  expect(badgeOf(change('a', ' M')).kind).toBe('modified')
  expect(badgeOf(change('a', 'MM')).kind).toBe('modified')
  expect(badgeOf(change('a', '??')).kind).toBe('new')
  expect(badgeOf(change('a', 'A ')).kind).toBe('new')
  expect(badgeOf(change('a', 'M ')).kind).toBe('staged')
  expect(badgeOf(change('a', ' D')).kind).toBe('deleted')
  expect(isConflict(change('a', 'M '))).toBe(false)
})

test('a conflict paints error on the file and on its folder, above any other badge', () => {
  const changes = [change('src/b.ts', ' M'), change('src/a.ts', 'UU'), change('src/c.ts', '??')]

  expect(fileBadge('src/a.ts', changes, [])).toEqual({ kind: 'conflict', mark: '!', color: 'error' })
  expect(folderBadge('src', changes, [])).toEqual({ kind: 'conflict', mark: '!', color: 'error' })
  expect(folderBadge('lib', changes, [])).toBeUndefined()
})

test('a folder shows the worst badge of its files', () => {
  expect(folderBadge('src', [change('src/a.ts', 'M '), change('src/deep/b.ts', ' M')], [])?.kind).toBe('modified')
  expect(folderBadge('src', [change('src/a.ts', 'M '), change('src/b.ts', '??')], [])?.kind).toBe('new')
})

test('ignored: the folder git lists and every path under it', () => {
  const ignored = ['node_modules/', 'debug.log']

  expect(folderBadge('node_modules', [], ignored)?.kind).toBe('ignored')
  expect(fileBadge('node_modules/x/index.js', [], ignored)?.kind).toBe('ignored')
  expect(fileBadge('debug.log', [], ignored)?.kind).toBe('ignored')
  expect(fileBadge('debug.log.txt', [], ignored)).toBeUndefined()
})

test('parseStatus keeps the ignored apart from the changes', () => {
  const parsed = parseStatus(['## main', ' M a.ts', '!! node_modules/', '!! debug.log', ''].join('\0'))

  expect(parsed.changes.map(one => one.path)).toEqual(['a.ts'])
  expect(parsed.ignored).toEqual(['node_modules/', 'debug.log'])
})
