// spec/context.ts: which OpenSpec change a commit belongs to, and its goal,
// for the commit message (design D9).
import type { EngineInterface } from 'claude-code'

import { join } from '../paths.js'
import { runningChange } from './running.js'

type Engine = EngineInterface

export type SpecContext = { readonly name: string; readonly goal: string }

/** The first paragraph under a `## <heading>` of a markdown text, one line. */
export const sectionText = (text: string, headings: readonly string[]): string => {
  const lines = text.split('\n')
  const at = lines.findIndex(line => headings.some(heading => line.trim().toLowerCase() === `## ${heading}`.toLowerCase()))

  if (at === -1) {
    return ''
  }
  const after = lines.slice(at + 1)
  const start = after.findIndex(line => line.trim() !== '')
  const paragraph: string[] = []

  for (const line of after.slice(Math.max(start, 0))) {
    if (line.trim() === '' || line.startsWith('#')) break
    paragraph.push(line.trim())
  }

  return paragraph.join(' ')
}

/** The change a `feat/<change>` branch names, or ''. */
export const changeOfBranch = (branch: string): string => (/^feat\/(.+)$/.exec(branch)?.[1] ?? '').trim()

/** The goal of a change: INTENT.md's Objetivo, else the proposal's Why. */
export async function readGoal($: Engine, root: string, name: string): Promise<string | undefined> {
  const folder = join(root, `openspec/changes/${name}`)
  const read = (file: string) => $.fs.read(join(folder, file)).catch(() => undefined)
  const intent = await read('INTENT.md')
  const fromIntent = intent === undefined ? '' : sectionText(intent, ['Objetivo', 'Goal'])

  if (fromIntent !== '') {
    return fromIntent
  }
  const proposal = await read('proposal.md')

  if (intent === undefined && proposal === undefined) {
    return undefined
  }

  return proposal === undefined ? '' : sectionText(proposal, ['Por quê', 'Por que', 'Why', 'Motivação'])
}

/**
 * The change the commit is for: the one whose `feat/<change>` is the branch,
 * else the one in execution, else none (D9). A name with no folder under
 * openspec/changes is no change.
 */
export async function specContextOf($: Engine, root: string, branch: string): Promise<SpecContext | undefined> {
  for (const name of [changeOfBranch(branch), runningChange()]) {
    if (name === '') continue
    const goal = await readGoal($, root, name)

    if (goal !== undefined) {
      return { name, goal }
    }
  }

  return undefined
}
