// spec/parse.ts: what the Specs tab reads out of a change's planning files,
// without the pane (ported from ec-spec's register.tsx, with `issues` added).
import type { Review, SpecChange, Task } from '../../types'

export const MAX_OPEN_QUESTIONS = 4

type Ran = { exitCode: number; stdout: string; stderr: string }

const firstLine = (text: string): string => text.trim().split('\n')[0] ?? ''

/** `2026-12-18-add-export` → `add-export`. */
export const stripDate = (name: string): string => name.replace(/^\d{4}-\d{2}-\d{2}-/, '')

/** `2026-12-18-add-export` → `2026-12-18`, or '' without a date. */
export const dateOf = (name: string): string => /^(\d{4}-\d{2}-\d{2})-/.exec(name)?.[1] ?? ''

/**
 * Why a command gave no answer: `missing` when the executable is not there
 * (the process never started, or the shell's 127), `failed` otherwise; with
 * the first line of what it said, cut to 200 characters.
 */
export const classifyFailure = (ran: Ran): { kind: 'missing' | 'failed'; detail: string } => {
  const said = firstLine(ran.stderr || ran.stdout).slice(0, 200)
  const isMissing = ran.exitCode === 127 || ran.exitCode === -1

  return { kind: isMissing ? 'missing' : 'failed', detail: said || `saiu com ${ran.exitCode}` }
}

export const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

const frontmatter = (text: string): string => /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? ''

/** The values a frontmatter key lists: inline (`[a, b]`), as a YAML list, or one value. */
const listOf = (text: string, key: string): string[] => {
  const head = frontmatter(text)
  const clean = (name: string) => name.trim().replace(/^["']|["']$/g, '').trim()
  const inline = new RegExp(`^${key}:[ \\t]*\\[(.*)\\][ \\t]*$`, 'm').exec(head)

  if (inline !== null) {
    return (inline[1] ?? '').split(',').map(clean).filter(Boolean)
  }
  const block = new RegExp(`^${key}:[ \\t]*\\r?\\n((?:[ \\t]*-[ \\t]*.+(?:\\r?\\n|$))*)`, 'm').exec(head)

  if (block !== null) {
    return (block[1] ?? '')
      .split('\n')
      .map(line => clean(line.replace(/^\s*-\s*/, '')))
      .filter(Boolean)
  }
  const single = new RegExp(`^${key}:[ \\t]*([^\\s[].*)$`, 'm').exec(head)

  return single === null ? [] : [clean(single[1] ?? '')].filter(Boolean)
}

/** The names `depends_on` lists, inline (`[a, b]`) or as a YAML list. */
export const parseDependsOn = (text: string): string[] => listOf(text, 'depends_on')

/**
 * The GitHub issues `issues` lists (spec github-issues): positive whole
 * numbers, `#12` read as 12, each once. Anything else is left out and kept in
 * `bad`, as written, for the pane to warn about.
 */
export const parseIssues = (text: string): { issues: number[]; bad: string[] } => {
  const issues: number[] = []
  const bad: string[] = []

  for (const value of listOf(text, 'issues')) {
    const plain = value.replace(/^#/, '')

    if (/^[1-9]\d*$/.test(plain) && Number.isSafeInteger(Number(plain))) {
      if (!issues.includes(Number(plain))) issues.push(Number(plain))
    } else {
      bad.push(value)
    }
  }

  return { issues, bad }
}

/** An alert as `alerts` names it (change security-alerts, D10): the kind and its number. */
const ALERT_ID = /^(dependabot|code-scanning|secret-scanning)#[1-9]\d*$/

/**
 * The security alerts `alerts` lists (spec spec-workflow-skills, "Campo alerts
 * no INTENT.md"): `dependabot#2`, `code-scanning#5`, `secret-scanning#1`, each
 * once. Anything else is left out and kept in `bad`, as written.
 */
export const parseAlerts = (text: string): { alerts: string[]; bad: string[] } => {
  const alerts: string[] = []
  const bad: string[] = []

  for (const value of listOf(text, 'alerts')) {
    const id = value.trim()

    if (ALERT_ID.test(id) && Number.isSafeInteger(Number(id.slice(id.indexOf('#') + 1)))) {
      if (!alerts.includes(id)) alerts.push(id)
    } else {
      bad.push(value)
    }
  }

  return { alerts, bad }
}

/** The changes that cite each alert: the active ones, and the archived ones apart. */
export const alertIndex = (
  changes: readonly Pick<SpecChange, 'name' | 'alerts'>[],
  archived: readonly { name: string; alerts: readonly string[] }[] = [],
): Map<string, { active: string[]; archived: string[] }> => {
  const index = new Map<string, { active: string[]; archived: string[] }>()
  const at = (id: string) => index.get(id) ?? index.set(id, { active: [], archived: [] }).get(id)!

  for (const change of changes) {
    for (const id of change.alerts ?? []) at(id).active.push(change.name)
  }
  for (const change of archived) {
    for (const id of change.alerts ?? []) at(id).archived.push(change.name)
  }

  return index
}

/** Which changes name each issue: a number named by two or more is a duplicate link, warned, not refused. */
export const issueIndex = (changes: readonly Pick<SpecChange, 'name' | 'issues'>[]): Map<number, string[]> => {
  const index = new Map<number, string[]>()

  for (const change of changes) {
    for (const issue of change.issues) {
      index.set(issue, [...(index.get(issue) ?? []), change.name])
    }
  }

  return index
}

/** The objective line of INTENT.md, or its title. */
export const parseIntent = (text: string): string => {
  const objective = /^##\s+Objetivo\s*\r?\n+([\s\S]*?)(?:\r?\n##\s|$)/m.exec(text)?.[1]
  const line = (objective ?? '')
    .split('\n')
    .map(part => part.trim())
    .find(part => part !== '' && !part.startsWith('<'))

  if (line !== undefined) {
    return line
  }

  return /^#\s+(?:Intent:\s*)?(.+)$/m.exec(text)?.[1]?.trim() ?? ''
}

export const parseReview = (text: string | undefined): Review => {
  if (text === undefined) {
    return { exists: false, open: 0, answered: 0, openQuestions: [] }
  }
  let open = 0
  let answered = 0
  const openQuestions: string[] = []

  for (const line of text.split('\n')) {
    const box = /^- \[( |x|X)\]\s+(.*)$/.exec(line)

    if (box === null) {
      continue
    }
    if (box[1] === ' ') {
      open++
      openQuestions.push((box[2] ?? '').replaceAll('**', '').trim())
    } else {
      answered++
    }
  }

  return { exists: true, open, answered, openQuestions: openQuestions.slice(0, MAX_OPEN_QUESTIONS) }
}

export const parseTasks = (text: string | undefined): Task[] => {
  if (text === undefined) {
    return []
  }
  const tasks: Task[] = []

  for (const line of text.split('\n')) {
    const heading = /^##\s+(.+)$/.exec(line)
    const box = /^\s*- \[( |x|X)\]\s+(.+)$/.exec(line)

    if (heading !== null) {
      tasks.push({ text: (heading[1] ?? '').trim(), isHeading: true, isDone: false })
    } else if (box !== null) {
      tasks.push({ text: (box[2] ?? '').trim(), isHeading: false, isDone: box[1] !== ' ' })
    }
  }

  return tasks
}

/** Active changes in an order that keeps each after what it depends on. */
export const buildOrder = (changes: readonly Pick<SpecChange, 'name' | 'dependsOn'>[]): { order: string[]; cycle: string[] } => {
  const names = new Set(changes.map(change => change.name))
  const waiting = new Map(
    changes.map(change => [change.name, change.dependsOn.filter(dep => names.has(dep) && dep !== change.name)]),
  )
  const order: string[] = []

  while (waiting.size > 0) {
    const free = [...waiting].filter(([, deps]) => deps.every(dep => order.includes(dep))).map(([name]) => name)

    if (free.length === 0) {
      return { order, cycle: [...waiting.keys()] }
    }
    for (const name of free) {
      order.push(name)
      waiting.delete(name)
    }
  }

  return { order, cycle: [] }
}

// ── Planning files ──────────────────────────────────────────────────────────

export type FsEntry = { name: string; kind: string; isLink?: boolean }

const CAPABILITY = /^[a-z0-9][a-z0-9._-]*$/
const isPlainFile = (entries: readonly FsEntry[], name: string): boolean =>
  entries.some(entry => entry.name === name && entry.kind === 'file' && entry.isLink !== true)
export const isPlainDir = (entry: FsEntry): boolean => entry.kind === 'dir' && entry.isLink !== true
export const isCapability = (name: string): boolean => CAPABILITY.test(name)

/**
 * The planning files a change holds, relative to its folder, in the flow's
 * order. Links and capabilities with odd names are left out, so nothing the
 * pane writes can lead outside the change.
 */
export const planningFiles = (
  root: readonly FsEntry[],
  specs: readonly FsEntry[],
  capabilities: Readonly<Record<string, readonly FsEntry[]>>,
): string[] => {
  const has = (name: string) => (isPlainFile(root, name) ? [name] : [])
  const hasSpecs = root.some(entry => entry.name === 'specs' && isPlainDir(entry))
  const specFiles = !hasSpecs
    ? []
    : specs
        .filter(entry => isPlainDir(entry) && CAPABILITY.test(entry.name))
        .map(entry => entry.name)
        .sort()
        .filter(name => isPlainFile(capabilities[name] ?? [], 'spec.md'))
        .map(name => `specs/${name}/spec.md`)

  return [...has('INTENT.md'), ...has('proposal.md'), ...specFiles, ...has('design.md'), ...has('tasks.md'), ...has('REVIEW.md')]
}

/** The absolute path of a planning file of the change, or nothing for any other. */
export const resolveFile = (change: Pick<SpecChange, 'root' | 'files'>, file: string): string | undefined =>
  file !== '' && change.files.includes(file) ? `${change.root}/${file}` : undefined

/** djb2 over the text: cheap, and enough to tell a file changed. */
export const hashText = (text: string): string => {
  let hash = 5381

  for (let at = 0; at < text.length; at++) {
    hash = ((hash << 5) + hash + text.charCodeAt(at)) | 0
  }

  return (hash >>> 0).toString(16)
}

/** The text an edit field holds: lines joined by `\n` alone. */
export const forField = (text: string): string => text.replace(/\r\n?/g, '\n')

/**
 * What saving `typed` over `original` writes: CRLF when every break of the
 * original was one, and the final break kept when the original had it.
 */
export const toSave = (original: string, typed: string): string => {
  let text = forField(typed)

  if (original.endsWith('\n') && !text.endsWith('\n')) {
    text += '\n'
  }
  const breaks = original.match(/\r?\n/g) ?? []
  const isCrlf = breaks.length > 0 && breaks.every(one => one === '\r\n')

  return isCrlf ? text.replace(/\n/g, '\r\n') : text
}

/** How the Docs sub-tab names a file: a spec by its capability. */
export const fileLabel = (file: string): string => {
  const capability = /^specs\/(.+)\/spec\.md$/.exec(file)?.[1]

  return capability === undefined ? file : `spec · ${capability}`
}

// ── Activity ────────────────────────────────────────────────────────────────

const CHANGE_PATH = /openspec\/changes\/(?!archive\/)([a-z0-9][\w.-]*)/i
const CHANGE_FLAG = /--change[= ]+["']?([a-z0-9][\w.-]*)/i
const basename = (path: string): string => path.split('/').filter(Boolean).pop() ?? path

/** The change a tool call works on, and in what words, if any. */
export const changeOfCall = (tool: string, input: Record<string, unknown>, at: number): { change: string; what: string; at: number } | undefined => {
  const command = typeof input.command === 'string' ? input.command : ''
  const path = typeof input.file_path === 'string' ? input.file_path : typeof input.path === 'string' ? input.path : ''
  const text = `${command} ${path}`
  const change = CHANGE_PATH.exec(text)?.[1] ?? CHANGE_FLAG.exec(command)?.[1]

  if (change === undefined) {
    return undefined
  }
  const what =
    path !== ''
      ? `${tool === 'Read' ? 'lendo' : 'editando'} ${basename(path)}`
      : /openspec\s+instructions\s+apply/.test(command)
        ? 'implementando'
        : /openspec\s+archive/.test(command)
          ? 'arquivando'
          : /openspec\s+validate/.test(command)
            ? 'validando'
            : 'openspec'

  return { change, what, at }
}

/** The sections of INTENT.md a change's issue carries, in this order. */
const ISSUE_SECTIONS = ['Objetivo', 'Problema', 'Critérios de sucesso'] as const

/**
 * The new issue's field for a change (design D5): the intent's title on the
 * first line (the change's name without one, or without INTENT.md), then the
 * goal, the problem and the success criteria as written, HTML comments left
 * out, and a last line naming the change.
 */
export const issueFromIntent = (change: string, intent: string | undefined): string => {
  if (intent === undefined) {
    return change
  }
  const text = forField(intent).replace(/<!--[\s\S]*?-->/g, '')
  const title = /^#\s+(?:Intent:\s*)?(.+)$/m.exec(text)?.[1]?.trim() || change
  const sections: string[] = []

  for (const name of ISSUE_SECTIONS) {
    const hit = new RegExp(`^##\\s+${name}\\s*\\n([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))`, 'm').exec(text)
    const content = (hit?.[1] ?? '').trim()

    if (content !== '') {
      sections.push(`## ${name}\n\n${content}`)
    }
  }
  sections.push(`Change do OpenSpec: \`${change}\``)

  return `${title}\n\n${sections.join('\n\n')}`
}

/**
 * INTENT.md with `number` added to the frontmatter's `issues` (design D6),
 * keeping the numbers there, the list's form, the line breaks and the rest of
 * the file; the text as it was when the number is there already. `undefined`
 * for a form it does not know (a comment on the line, a lone value, an opening
 * `---` never closed): then nothing is written.
 */
export const addIssue = (text: string, number: number): string | undefined => {
  const lines = forField(text).split('\n')
  const clean = (value: string) => value.trim().replace(/^["']|["']$/g, '').trim().replace(/^#/, '')

  if ((lines[0] ?? '').trim() !== '---') {
    return toSave(text, `---\nissues: [${number}]\n---\n${forField(text)}`)
  }
  const close = lines.findIndex((line, at) => at > 0 && line.trim() === '---')

  if (close === -1) {
    return undefined
  }
  const at = lines.findIndex((line, index) => index > 0 && index < close && /^issues:/.test(line))

  if (at === -1) {
    lines.splice(close, 0, `issues: [${number}]`)

    return toSave(text, lines.join('\n'))
  }
  const value = (lines[at] ?? '').slice('issues:'.length)

  if (/(^|\s)#/.test(value)) {
    return undefined
  }
  const inline = /^\s*\[(.*)\]\s*$/.exec(value)

  if (inline !== null) {
    const items = (inline[1] ?? '').split(',').map(item => item.trim()).filter(Boolean)

    if (items.some(item => clean(item) === String(number))) {
      return text
    }
    lines[at] = `issues: [${[...items, String(number)].join(', ')}]`

    return toSave(text, lines.join('\n'))
  }
  if (value.trim() !== '') {
    return undefined
  }
  let last = at

  while (last + 1 < close && /^\s*-\s*\S/.test(lines[last + 1] ?? '')) {
    last++
  }
  if (last === at) {
    lines[at] = `issues: [${number}]`

    return toSave(text, lines.join('\n'))
  }
  const items = lines.slice(at + 1, last + 1).map(line => clean(line.replace(/^\s*-\s*/, '')))

  if (items.includes(String(number))) {
    return text
  }
  const indent = /^(\s*)-/.exec(lines[last] ?? '')?.[1] ?? '  '
  lines.splice(last + 1, 0, `${indent}- ${number}`)

  return toSave(text, lines.join('\n'))
}
