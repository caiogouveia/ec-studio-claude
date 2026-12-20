// issues/manual-problems.ts: the problems of the technical manual as the
// Issues sub-tab lists them (change manual-problems-to-issues): one flat
// list, an identity per problem that the issue made from it carries in a
// hidden mark, and the draft of that issue. Pure: no engine here.
import type { IssuesState, ManualPanel, ManualState } from '../../types'

/** The urgencies, most urgent first: the list's order. */
export const URGENCIES = ['Crítica', 'Alta', 'Média', 'Baixa'] as const

/** The place of an urgency in URGENCIES; 4 for none (change issues-urgency-order). */
export const NO_URGENCY: number = URGENCIES.length

const urgencyKey = (name: string): string => name.normalize('NFC').toLowerCase()
const URGENCY_AT: ReadonlyMap<string, number> = new Map(URGENCIES.map((name, at) => [urgencyKey(name), at]))

/**
 * The most urgent of an issue's labels, as its place in URGENCIES (0 Crítica
 * … 3 Baixa), or NO_URGENCY: case and Unicode form aside, never without the
 * accent (design D2).
 */
export const urgencyOf = (labels: readonly string[]): number =>
  labels.reduce((best: number, label) => Math.min(best, URGENCY_AT.get(urgencyKey(label)) ?? NO_URGENCY), NO_URGENCY)

/** The label the issues of manual problems carry. */
export const MANUAL_LABEL = 'manual-tecnico'

/** A label the issues of the manual's problems carry: its name, colour and description. */
export type LabelDef = { readonly name: string; readonly color: string; readonly description: string }

/** The label of every issue made from the manual. */
export const MANUAL_LABEL_DEF: LabelDef = { name: MANUAL_LABEL, color: '5319E7', description: 'Problema do manual técnico' }

/** The label of each urgency, beside manual-tecnico: the manual's own words, red to grey. */
export const URGENCY_LABELS: Readonly<Record<(typeof URGENCIES)[number], LabelDef>> = {
  Crítica: { name: 'Crítica', color: 'B60205', description: 'Urgência crítica (manual técnico)' },
  Alta: { name: 'Alta', color: 'D93F0B', description: 'Urgência alta (manual técnico)' },
  Média: { name: 'Média', color: 'FBCA04', description: 'Urgência média (manual técnico)' },
  Baixa: { name: 'Baixa', color: 'C5DEF5', description: 'Urgência baixa (manual técnico)' },
}

/** The labels of a problem's issue: manual-tecnico and its urgency's, when the urgency is a known one. */
export const labelsOf = (urgencia: string): LabelDef[] => {
  const urgency = URGENCY_LABELS[urgencia as (typeof URGENCIES)[number]]

  return urgency === undefined ? [MANUAL_LABEL_DEF] : [MANUAL_LABEL_DEF, urgency]
}

/** One problem of the manual, with what the list and the draft need of its module. */
export type ManualProblemRow = {
  /** `<module>:<12 hex>` (design D3). */
  id: string
  modulo: string
  titulo: string
  arquivo: string
  urgencia: string
  txt: string
  evid: string
}

const MAX_TITLE = 256

/** The text a problem is known by: NFC, each run of blanks one space, no blanks at the ends. */
export const normalizeProblem = (txt: string): string => txt.normalize('NFC').replace(/\s+/g, ' ').trim()

const FNV_OFFSET = 0xcbf29ce484222325n
const FNV_PRIME = 0x100000001b3n
const MASK = (1n << 64n) - 1n

/** The UTF-8 bytes of `text` (the engine's lib has no TextEncoder). */
const utf8 = (text: string): number[] => {
  const bytes: number[] = []

  for (const char of text) {
    const code = char.codePointAt(0) ?? 0

    if (code < 0x80) {
      bytes.push(code)
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f))
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
    } else {
      bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
    }
  }

  return bytes
}

/** FNV-1a, 64 bits, over the UTF-8 bytes of `text`, as 16 hex digits. */
export const fnv64 = (text: string): string => {
  let hash = FNV_OFFSET

  for (const byte of utf8(text)) {
    hash = ((hash ^ BigInt(byte)) * FNV_PRIME) & MASK
  }

  return hash.toString(16).padStart(16, '0')
}

/** The identity of a module's problem; `order` counts the same text earlier in the module (1 for the first). */
export const problemId = (modulo: string, txt: string, order = 1): string =>
  `${modulo}:${fnv64(order > 1 ? `${normalizeProblem(txt)}\n#${order}` : normalizeProblem(txt)).slice(0, 12)}`

const ID = /^\d{2,}:[0-9a-f]{12}$/

/** The hidden line at the end of the issue's body: only a valid identity goes in. */
export const markOf = (id: string): string => {
  if (!ID.test(id)) {
    throw new Error(`identidade inválida: ${id}`)
  }

  return `<!-- ec-studio:manual-problema ${id} -->`
}

/** What the mark adds to a body: the blank line and the mark itself. */
export const MARK_ROOM = `\n\n${markOf('00:000000000000')}`.length

/** The identities the marks of a body name. */
export const idsInBody = (body: string): string[] =>
  [...body.matchAll(/<!--\s*ec-studio:manual-problema (\d{2,}:[0-9a-f]{12})\s*-->/g)].map(match => match[1] ?? '').filter(id => id !== '')

/** Every problem of the manual: Crítica first, then by module, then as the manual lists them. */
export const problemsOf = (panel: ManualPanel): ManualProblemRow[] => {
  const rows: ManualProblemRow[] = []
  const modules = [...panel.modulos].sort((a, b) => a.num.localeCompare(b.num, undefined, { numeric: true }))

  for (const urgencia of URGENCIES) {
    for (const module of modules) {
      for (const problem of module.problemas?.[urgencia] ?? []) {
        rows.push({ id: '', modulo: module.num, titulo: module.titulo, arquivo: module.arquivo, urgencia, txt: problem.txt, evid: problem.evid })
      }
    }
  }
  // The order counts the same text in the module as the manual lists it, whatever the urgency.
  const seen = new Map<string, number>()

  for (const module of panel.modulos) {
    for (const urgencia of Object.keys(module.problemas ?? {})) {
      for (const problem of module.problemas[urgencia] ?? []) {
        const key = `${module.num}\n${normalizeProblem(problem.txt)}`
        const order = (seen.get(key) ?? 0) + 1
        seen.set(key, order)
        const row = rows.find(one => one.id === '' && one.modulo === module.num && one.urgencia === urgencia && one.txt === problem.txt && one.evid === problem.evid)

        if (row !== undefined) {
          row.id = problemId(module.num, problem.txt, order)
        }
      }
    }
  }

  return rows.filter(row => row.id !== '')
}

/** A fence for `text`: one backtick more than its longest run, three at least. */
const fenceOf = (text: string): string => '`'.repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map(run => run[0].length + 1)))

const block = (text: string): string => {
  const fence = fenceOf(text)

  return `${fence}text\n${text}\n${fence}`
}

/** The issue's title: the problem on one line, cut at 255 with `…` past 256. */
export const problemTitle = (txt: string): string => {
  const line = txt.replace(/\s+/g, ' ').trim()

  return line.length > MAX_TITLE ? `${line.slice(0, MAX_TITLE - 1)}…` : line
}

/** The draft of the issue of a problem (design D5): the title, a blank line, then the body. */
export const problemDraft = (row: ManualProblemRow): string =>
  [
    problemTitle(row.txt),
    '',
    `**Urgência:** ${row.urgencia}`,
    `**Módulo:** ${row.modulo} · ${row.titulo}`,
    `**Manual:** \`manual_tecnico/modulos/${row.arquivo}\``,
    '',
    '**Problema:**',
    '',
    block(row.txt),
    '',
    '**Evidência:**',
    '',
    block(row.evid),
  ].join('\n')

/** Whether the filter lets the problem through: its text, evidence, module or urgency. */
export const matchesProblem = (row: ManualProblemRow, typed: string): boolean => {
  const needle = typed.trim().toLowerCase()

  return needle === '' || [row.txt, row.evid, row.modulo, row.urgencia].some(one => one.toLowerCase().includes(needle))
}

/**
 * The problems' total when the button shows, else 0 (design D2): the manual
 * read, its root the repository's (both resolved by the caller, '' when
 * unknown), problems in it, and the issues' repository known as for a new issue.
 */
export const manualProblemsAvailable = (manual: ManualState, issues: IssuesState, manualRoot: string, repoRoot: string): number => {
  const result = manual.result

  if (result?.kind !== 'ok' || manualRoot === '' || manualRoot !== repoRoot) {
    return 0
  }
  if (issues.repo === '' || !(issues.failure === '' || issues.failure === 'failed')) {
    return 0
  }

  return Object.values(result.data.contagem ?? {}).reduce((sum, count) => sum + (Number(count) || 0), 0)
}

/** What a list of issues with the label links: by identity, the open one of lowest number, else the closed of highest. */
export const linksOf = (listed: readonly { number: number; state: string; body: string }[]): Record<string, { number: number; state: 'open' | 'closed' }> => {
  const byId: Record<string, { number: number; state: 'open' | 'closed' }> = {}

  for (const issue of listed) {
    const state = issue.state.toUpperCase() === 'OPEN' ? 'open' : 'closed'

    for (const id of new Set(idsInBody(issue.body))) {
      const now = byId[id]
      const isBetter =
        now === undefined ||
        (state === 'open' && (now.state === 'closed' || issue.number < now.number)) ||
        (state === 'closed' && now.state === 'closed' && issue.number > now.number)

      if (isBetter) {
        byId[id] = { number: issue.number, state }
      }
    }
  }

  return byId
}
