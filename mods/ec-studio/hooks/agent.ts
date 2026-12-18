// agent.ts: hands a file or folder to the agent (design D10): `@<path> ` goes
// into the prompt at the caret, nothing is submitted, and the keys go back to
// the prompt so the person finishes the ask.
import type { EngineInterface } from 'claude-code'

import type { Sides } from './git.js'
import { ICON } from './icons.js'
import { PANE, TITLE, WB_PANE, syncMode } from './mode.js'

type Engine = EngineInterface

/** The reference the prompt gets: `@src/git.ts `, a folder ending in `/`. */
export const referenceOf = (path: string, isDir: boolean): string => `@${path.replace(/^\/+/, '')}${isDir && !path.endsWith('/') ? '/' : ''} `

/** The review ask the Diffs tab puts in the prompt for one file. */
export const reviewAsk = (path: string): string => `Revise o diff de @${path.replace(/^\/+/, '')} `

/**
 * The ask for a conflict the agent resolves: the file, the operation and its
 * two sides. In a rebase git swaps them: "ours" is the branch being rebased
 * onto, "theirs" the commit being replayed.
 */
export const conflictAsk = (path: string, operation: string): string => {
  const file = `@${path.replace(/^\/+/, '')}`
  const what = operation === '' ? 'deixado por um stash ou apply' : `deixado pelo ${operation}`
  const sides =
    operation === 'rebase'
      ? 'o lado de cima (HEAD, "nosso") é o branch sobre o qual o rebase reaplica, e o de baixo ("deles") é o commit sendo reaplicado'
      : 'o lado de cima (HEAD, "nosso") é o branch atual, e o de baixo ("deles") é o que está entrando'

  return `Resolva o conflito de ${file} ${what}. Os dois lados estão entre <<<<<<< e >>>>>>>: ${sides}. Junte o que cada lado tem de certo, tire os marcadores e não faça commit nem continue o ${operation === '' ? 'trabalho' : operation}. `
}

const filesOf = (paths: readonly string[]): string => paths.map(path => `@${path.replace(/^\/+/, '')}`).join(' ')
const listed = (commits: readonly string[]): string => (commits.length === 0 ? 'nenhum' : commits.join('; '))

/**
 * The ask to resolve every conflicted file of the operation that waits (D7),
 * with its sides as `readSides` read them, ending in "não faça commit".
 */
export const resolveAllAsk = (sides: Sides, files: readonly string[]): string => {
  const how = 'Junte o que cada lado tem de certo e tire os marcadores'

  if (sides.op === 'merge') {
    return `Resolva todos os conflitos do merge de ${sides.theirs} em ${sides.ours}: ${filesOf(files)}. O lado de cima (HEAD, "nosso") é ${sides.ours}, e o de baixo ("deles") é ${sides.theirs}. Commits de ${sides.ours} desde a base comum: ${listed(sides.oursCommits)}. Commits de ${sides.theirs} desde a base comum: ${listed(sides.theirsCommits)}. ${how}; não faça commit nem continue o merge. `
  }
  if (sides.op === 'rebase') {
    return `Resolva todos os conflitos do rebase de ${sides.branch} sobre ${sides.onto}, no commit ${sides.commit || '?'}: ${filesOf(files)}. No rebase os lados se invertem: o de cima (HEAD, "nosso") é ${sides.onto} com o que já foi reaplicado, e o de baixo ("deles") é o commit da vez de ${sides.branch}. ${how}; não faça commit nem continue o rebase. `
  }

  return `Resolva todos os conflitos do ${sides.op} de ${sides.commit || '?'} em ${sides.branch}: ${filesOf(files)}. O lado de cima (HEAD, "nosso") é ${sides.branch}, e o de baixo ("deles") é o que o ${sides.op} ${sides.op === 'revert' ? 'desfaz' : 'aplica'}. ${how}; não faça commit nem continue o ${sides.op}. `
}

/** The review of a merge that waits, its conflicts resolved: the agent reads both diffs itself. */
export const mergeReviewAsk = (ours: string, theirs: string): string =>
  `Revise o merge de ${theirs} em ${ours}, que espera continuar. Rode \`git diff HEAD\` (o resultado contra ${ours}, o nosso) e \`git diff MERGE_HEAD\` (contra ${theirs}, o deles) e aponte o que se perdeu ou ficou incoerente de cada lado. Não faça commit nem continue o merge. `

/**
 * Puts `text` in the prompt at the caret, never submitting it, and hands the
 * keys back to the prompt. The engine has no call for that: a pane still
 * holding the keys is closed and opened again without asking for them.
 */
export async function toPrompt($: Engine, text: string, mode: 'insert' | 'replace' = 'insert'): Promise<boolean> {
  const filled = await $.prompt.fill({ text, mode }).catch(() => ({ isFilled: false }) as const)

  if (!filled.isFilled) {
    $.ui.toast(`${ICON.warn} O prompt não pôde receber o texto agora.`)

    return false
  }
  const panes = await $.ui.panes().catch(() => [])

  // From the Workbench, the prompt gets the keys back as the Workbench closes.
  if (panes.some(pane => pane.id === WB_PANE && pane.isFocused)) {
    await $.ui.close({ id: WB_PANE }).catch(() => undefined)
  } else if (panes.some(pane => pane.id === PANE && pane.isFocused)) {
    await $.ui.close({ id: PANE }).catch(() => undefined)
    await $.ui.open({ id: PANE, title: TITLE, columns: 46, backgroundColor: 'transparent' }).catch(() => undefined)
  }
  await syncMode($)

  return true
}
