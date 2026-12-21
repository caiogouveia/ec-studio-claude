// ci/inputs.ts: the inputs of a manual dispatch, read from the workflow's file
// (change provider-ci, design D3b). The mod has no YAML library: this reads
// only the `on.workflow_dispatch.inputs` block, by indentation, in the subset
// GitHub documents for it. Anything else in that block (anchors, `{}` flows,
// multi-line scalars, tabs) makes the pane fall back to free fields, with why.

import type { DispatchInput } from '../../types'

export type { DispatchInput }
export type InputType = DispatchInput['type']

/**
 * What the file says about a manual dispatch: not dispatchable; dispatchable
 * with these inputs; or dispatchable with inputs the pane cannot read (free
 * fields, and why).
 */
export type Dispatch =
  | { kind: 'none' }
  | { kind: 'inputs'; inputs: DispatchInput[] }
  | { kind: 'free'; why: string }

type Line = { indent: number; text: string; n: number }

/** A scalar without its quotes and without a trailing comment. */
const scalarOf = (raw: string): string | undefined => {
  const text = raw.trim()

  if (text.startsWith("'")) {
    const end = text.lastIndexOf("'")

    return end > 0 ? text.slice(1, end).replaceAll("''", "'") : undefined
  }
  if (text.startsWith('"')) {
    const end = text.lastIndexOf('"')

    return end > 0 ? text.slice(1, end).replace(/\\(["\\])/g, '$1') : undefined
  }

  return text.replace(/\s+#.*$/, '')
}

/** `key: value` split, the key without quotes; undefined for a line that is not one. */
const keyValue = (text: string): { key: string; value: string } | undefined => {
  const hit = /^(['"]?)([^'":#]+)\1\s*:(?:\s+(.*))?$/.exec(text)

  return hit ? { key: (hit[2] ?? '').trim(), value: (hit[3] ?? '').trim() } : undefined
}

/** The lines that mean something: no blanks, no comment lines, with their indent. */
const linesOf = (text: string): Line[] | string =>
  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line, n) => ({ line, n: n + 1 }))
    .filter(({ line }) => line.trim() !== '' && !line.trim().startsWith('#'))
    .map(({ line, n }) => ({ indent: line.length - line.trimStart().length, text: line.trim(), n, tab: /^\s*\t/.test(line) }))
    .reduce<Line[] | string>((all, one) => (typeof all === 'string' ? all : one.tab ? `tabulação na linha ${one.n}` : [...all, one]), [])

/** The lines under the one at `at`, while deeper than it. */
const childrenOf = (lines: readonly Line[], at: number): Line[] => {
  const parent = lines[at]
  const out: Line[] = []

  for (let i = at + 1; i < lines.length; i++) {
    const line = lines[i]

    if (line === undefined || parent === undefined || line.indent <= parent.indent) {
      break
    }
    out.push(line)
  }

  return out
}

/** The direct children of a block (the lines at its first indent). */
const directOf = (block: readonly Line[]): { line: Line; at: number }[] => {
  const indent = block[0]?.indent ?? 0

  return block.map((line, at) => ({ line, at })).filter(({ line }) => line.indent === indent)
}

/** Constructions out of the subset, as the reason the pane gives. */
const outOfSubset = (line: Line): string => {
  const kv = keyValue(line.text.replace(/^-\s+/, ''))
  const value = kv?.value ?? line.text.replace(/^-\s*/, '')

  return /^[&*]|\s[&*]\w|<<:/.test(value) || /^[&*]/.test(line.text) || line.text.startsWith('<<')
    ? `âncora ou alias na linha ${line.n}`
    : /^[|>][-+0-9]*$/.test(value)
      ? `texto de várias linhas na linha ${line.n}`
      : /^\{/.test(value)
        ? `bloco entre chaves na linha ${line.n}`
        : ''
}

const TYPES: readonly string[] = ['string', 'choice', 'boolean', 'number', 'environment']

/** A flow list of plain scalars, `[a, b]`; undefined for anything else. */
const flowList = (value: string): string[] | undefined => {
  const hit = /^\[(.*)\]$/.exec(value.trim())

  if (!hit) {
    return undefined
  }
  const items = (hit[1] ?? '').split(',').map(one => one.trim()).filter(Boolean)

  return items.some(one => /[[\]{}]/.test(one)) ? undefined : items.map(one => scalarOf(one) ?? one)
}

/** One input, from its name's line and the lines under it. */
const inputOf = (name: string, block: readonly Line[]): DispatchInput | string => {
  const input: DispatchInput = { name, description: '', type: 'string', default: '', options: [], required: false }

  for (const { line, at } of directOf(block)) {
    const bad = outOfSubset(line)

    if (bad !== '') {
      return bad
    }
    const kv = keyValue(line.text)

    if (kv === undefined) {
      return `linha ${line.n} fora do formato chave: valor`
    }
    const value = scalarOf(kv.value) ?? ''

    if (kv.key === 'options') {
      const flow = kv.value === '' ? undefined : flowList(kv.value)

      if (kv.value !== '' && flow === undefined) {
        return `opções na linha ${line.n} fora do formato de lista`
      }
      const items = flow ?? childrenOf(block, at).map(one => (/^-\s+/.test(one.text) ? scalarOf(one.text.replace(/^-\s+/, '')) : undefined))

      if (items.some(one => one === undefined)) {
        return `opções na linha ${line.n} fora do formato de lista`
      }
      input.options = items as string[]
    } else if (kv.key === 'type') {
      if (!TYPES.includes(value)) {
        return `tipo \`${value}\` desconhecido na linha ${line.n}`
      }
      input.type = value as InputType
    } else if (kv.key === 'description') {
      input.description = value
    } else if (kv.key === 'default') {
      input.default = value
    } else if (kv.key === 'required') {
      input.required = value === 'true'
    } else if (childrenOf(block, at).length > 0) {
      return `chave \`${kv.key}\` com bloco na linha ${line.n}`
    }
  }

  return input
}

/** The `inputs` block of `workflow_dispatch`, or why it could not be read. */
const inputsOf = (block: readonly Line[]): Dispatch => {
  const inputs: DispatchInput[] = []

  for (const { line, at } of directOf(block)) {
    const bad = outOfSubset(line)

    if (bad !== '') {
      return { kind: 'free', why: bad }
    }
    const kv = keyValue(line.text)

    if (kv === undefined || kv.value !== '') {
      return { kind: 'free', why: `input na linha ${line.n} fora do formato` }
    }
    const one = inputOf(kv.key, childrenOf(block, at))

    if (typeof one === 'string') {
      return { kind: 'free', why: one }
    }
    inputs.push(one)
  }

  return { kind: 'inputs', inputs }
}

/**
 * The file's manual dispatch: the `on:` at the top level as a scalar, a flow
 * list, or a block; in a block, `workflow_dispatch:` and its `inputs:`.
 */
export const dispatchOf = (text: string): Dispatch => {
  const lines = linesOf(text)

  if (typeof lines === 'string') {
    return { kind: 'free', why: lines }
  }
  const on = lines.findIndex(line => line.indent === 0 && /^(['"]?)on\1\s*:/.test(line.text))

  if (on < 0) {
    return { kind: 'none' }
  }
  const value = keyValue(lines[on]?.text ?? '')?.value ?? ''

  if (value !== '') {
    const list = flowList(value) ?? [scalarOf(value) ?? '']

    return list.includes('workflow_dispatch') ? { kind: 'inputs', inputs: [] } : value.startsWith('{') && /workflow_dispatch/.test(value) ? { kind: 'free', why: `bloco entre chaves na linha ${lines[on]?.n}` } : { kind: 'none' }
  }
  const events = childrenOf(lines, on)
  const dispatch = directOf(events).find(({ line }) => keyValue(line.text)?.key === 'workflow_dispatch' || line.text === '- workflow_dispatch')

  if (dispatch === undefined) {
    return { kind: 'none' }
  }
  const under = childrenOf(events, dispatch.at)
  const inputs = directOf(under).find(({ line }) => keyValue(line.text)?.key === 'inputs')

  if (inputs === undefined) {
    const told = keyValue(dispatch.line.text)?.value ?? ''

    return told === '' || told === '{}' || told === 'null' || told === '~' ? { kind: 'inputs', inputs: [] } : { kind: 'free', why: `workflow_dispatch na linha ${dispatch.line.n} fora do formato` }
  }
  const told = keyValue(inputs.line.text)?.value ?? ''

  if (told !== '') {
    return { kind: 'free', why: told.startsWith('{') ? `bloco entre chaves na linha ${inputs.line.n}` : `inputs na linha ${inputs.line.n} fora do formato` }
  }

  return inputsOf(childrenOf(under, inputs.at))
}

/**
 * Whether a value fits the input (spec "Disparar um workflow"): a `choice`
 * takes one of its options, a `boolean` true or false; '' when it does,
 * else what the pane says.
 */
export const invalidValue = (input: DispatchInput, value: string): string =>
  input.type === 'choice' && input.options.length > 0 && !input.options.includes(value)
    ? `${input.name} só aceita ${input.options.join(' ou ')}`
    : input.type === 'boolean' && value !== 'true' && value !== 'false'
      ? `${input.name} só aceita true ou false`
      : input.required && value === ''
        ? `${input.name} é obrigatório`
        : ''

/** Free fields, `chave=valor` per line, as pairs; the lines without `=` are what is wrong. */
export const freeFields = (text: string): { pairs: [string, string][]; bad: string[] } => {
  const pairs: [string, string][] = []
  const bad: string[] = []

  for (const line of text.split('\n').map(one => one.trim()).filter(Boolean)) {
    const at = line.indexOf('=')

    if (at <= 0) {
      bad.push(line)
    } else {
      pairs.push([line.slice(0, at).trim(), line.slice(at + 1)])
    }
  }

  return { pairs, bad }
}
