// security/group.ts: the Segurança sub-tab's alerts as the list draws them
// (change security-alerts, D4 and D5): built from the projection's fields
// only, cleaned of the terminal's control sequences, grouped, ordered,
// filtered and summed up for the label. Pure: no `$`, no gh.
import type { SecurityAlert, SecurityKind, SecurityState, Severity } from '../../types'

export const KINDS: readonly SecurityKind[] = ['dependabot', 'code-scanning', 'secret-scanning']

/** The kinds' names as the list and the filter write them. */
export const KIND_NAME: Readonly<Record<SecurityKind, string>> = {
  dependabot: 'Dependabot',
  'code-scanning': 'code scanning',
  'secret-scanning': 'secret scanning',
}

export const SEVERITIES: readonly Severity[] = ['critical', 'high', 'medium', 'low', 'none']

/** The severity as a row writes it, and as the label's summary shortens it. */
export const SEVERITY_WORD: Readonly<Record<Severity, string>> = { critical: 'crítica', high: 'alta', medium: 'média', low: 'baixa', none: 'sem severidade' }
export const SEVERITY_SHORT: Readonly<Record<Severity, string>> = { critical: 'crít', high: 'alta', medium: 'média', low: 'baixa', none: 's/ sev' }

const rankOf = (severity: Severity): number => SEVERITIES.indexOf(severity)

/** At most this many alerts of one kind are kept (spec "Leitura dos alertas"). */
export const MAX_ALERTS = 1000

// ── Text from GitHub (spec "Texto de terceiros no terminal") ────────────────

/** Terminal escapes: CSI, OSC (ended by BEL or ST) and the two-byte ones. */
const ESCAPES = /\u001b\[[0-?]*[ -/]*[@-~]|\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)?|\u001b[@-Z\\-_]/g
/** Control characters but the newline: C0, DEL and C1. */
const CONTROLS = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g

/** Text a third party wrote, safe to draw and to put in the prompt: no escapes, no controls (a tab becomes a space). */
export const cleanText = (text: unknown): string =>
  typeof text === 'string' ? text.replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(ESCAPES, '').replace(CONTROLS, '') : ''

const cleanNumber = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

/** A URL the browser may open: https (or http) only. */
const cleanUrl = (value: unknown): string => {
  const text = cleanText(value)

  return /^https?:\/\/\S+$/.test(text) ? text : ''
}

// ── Severity (D4) ───────────────────────────────────────────────────────────

/** Dependabot's advisory severity; `moderate`, as some advisories say, is medium. */
export const dependabotSeverity = (value: unknown): Severity => {
  const word = cleanText(value).toLowerCase()

  return word === 'critical' ? 'critical' : word === 'high' ? 'high' : word === 'medium' || word === 'moderate' ? 'medium' : word === 'low' ? 'low' : 'none'
}

/** A code scanning rule's security severity; a quality rule has none. */
export const codeSeverity = (value: unknown): Severity => {
  const word = cleanText(value).toLowerCase()

  return word === 'critical' || word === 'high' || word === 'medium' || word === 'low' ? word : 'none'
}

// ── Alerts from the projection (D3) ─────────────────────────────────────────

type Raw = Record<string, unknown>

/**
 * One alert from one line of the projection, taking each field the pane
 * asked for by name: a field gh might add (the secret's value among them)
 * is never read. undefined for a line that is not an alert.
 */
export const alertOf = (kind: SecurityKind, raw: Raw): SecurityAlert | undefined => {
  const number = cleanNumber(raw.number)

  if (!Number.isSafeInteger(number) || number <= 0) {
    return undefined
  }
  const id = `${kind}#${number}`
  const url = cleanUrl(raw.html_url)

  if (kind === 'dependabot') {
    const ecosystem = cleanText(raw.ecosystem)
    const pkg = cleanText(raw.package)
    const manifest = cleanText(raw.manifest)
    const cvss = typeof raw.cvss === 'number' && Number.isFinite(raw.cvss) && raw.cvss > 0 ? raw.cvss : null

    return {
      id,
      kind,
      number,
      severity: dependabotSeverity(raw.severity),
      group: `dependabot:${ecosystem}/${pkg}`,
      groupName: ecosystem === '' ? pkg : `${pkg} (${ecosystem})`,
      place: manifest,
      url,
      dependabot: {
        ecosystem,
        pkg,
        manifest,
        scope: cleanText(raw.scope),
        ghsa: cleanText(raw.ghsa),
        cve: cleanText(raw.cve),
        cvss,
        range: cleanText(raw.range),
        patched: cleanText(raw.patched),
        summary: cleanText(raw.summary),
        description: cleanText(raw.description),
      },
    }
  }
  if (kind === 'code-scanning') {
    const rule = cleanText(raw.rule)
    const path = cleanText(raw.path)
    const line = cleanNumber(raw.line)

    return {
      id,
      kind,
      number,
      severity: codeSeverity(raw.security_severity),
      group: `code-scanning:${rule}`,
      groupName: rule,
      place: line > 0 ? `${path}:${line}` : path,
      url,
      code: {
        rule,
        ruleName: cleanText(raw.rule_name),
        ruleDescription: cleanText(raw.rule_description),
        tool: cleanText(raw.tool),
        path,
        line,
        message: cleanText(raw.message),
      },
    }
  }
  const type = cleanText(raw.secret_type)
  const typeName = cleanText(raw.secret_type_display_name)

  return {
    id,
    kind,
    number,
    // Every exposed secret counts as critical (D4).
    severity: 'critical',
    group: `secret-scanning:${type}`,
    groupName: typeName || type,
    place: '',
    url,
    secret: {
      type,
      typeName: typeName || type,
      validity: cleanText(raw.validity),
      isBypassed: raw.push_protection_bypassed === true,
      createdAt: cleanText(raw.created_at),
    },
  }
}

/** The alerts of gh's output, one JSON object a line; lines that are no alert are left out. */
export const alertsOf = (kind: SecurityKind, stdout: string): SecurityAlert[] =>
  stdout
    .split('\n')
    .filter(line => line.trim() !== '')
    .flatMap(line => {
      try {
        const raw = JSON.parse(line) as unknown

        return raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? [alertOf(kind, raw as Raw)].filter((one): one is SecurityAlert => one !== undefined) : []
      } catch {
        return []
      }
    })

// ── Groups and their order (spec "Grupos de alertas", "Severidade e ordem") ─

export type AlertGroup = {
  key: string
  kind: SecurityKind
  name: string
  severity: Severity
  /** In order: severity, then number. */
  alerts: SecurityAlert[]
}

const byAlert = (a: SecurityAlert, b: SecurityAlert): number => rankOf(a.severity) - rankOf(b.severity) || a.number - b.number

/** The alerts in groups: by the highest severity, then by size (larger first), then by name. */
export const groupsOf = (alerts: readonly SecurityAlert[]): AlertGroup[] => {
  const byKey = new Map<string, SecurityAlert[]>()

  for (const alert of alerts) {
    byKey.set(alert.group, [...(byKey.get(alert.group) ?? []), alert])
  }

  return [...byKey.entries()]
    .map(([key, members]) => {
      const sorted = [...members].sort(byAlert)
      const first = sorted[0] as SecurityAlert

      return { key, kind: first.kind, name: first.groupName, severity: first.severity, alerts: sorted }
    })
    .sort((a, b) => rankOf(a.severity) - rankOf(b.severity) || b.alerts.length - a.alerts.length || a.name.localeCompare(b.name) || a.key.localeCompare(b.key))
}

/** The filter after `t`: all, Dependabot, code scanning, secret scanning, all. */
export const nextFilter = (filter: '' | SecurityKind): '' | SecurityKind => (filter === '' ? KINDS[0] ?? '' : (KINDS[KINDS.indexOf(filter) + 1] ?? ''))

/** The alerts of the kinds the filter lets through. */
export const filteredAlerts = (state: Pick<SecurityState, 'kinds' | 'filter'>): SecurityAlert[] =>
  KINDS.filter(kind => state.filter === '' || state.filter === kind).flatMap(kind => state.kinds[kind].alerts)

// ── The label's summary (D5) ────────────────────────────────────────────────

/**
 * `⚠ 2 crít · 3 alta` (the two highest severities present), with `· ?` when a
 * kind failed; `?` with failures and no alert; `✓` only with the three kinds
 * read and no alert; '' before the first read, or when nothing could be read.
 */
export const securitySummaryOf = (state: Pick<SecurityState, 'kinds' | 'failure' | 'readAt'>): string => {
  if (state.readAt === 0 || state.failure !== '') {
    return ''
  }
  const kinds = KINDS.map(kind => state.kinds[kind])
  const hasFailed = kinds.some(one => one.cause !== '')
  const alerts = kinds.flatMap(one => one.alerts)

  if (alerts.length === 0) {
    return hasFailed ? '?' : kinds.every(one => one.isRead) ? '✓' : ''
  }
  const parts = SEVERITIES.map(severity => ({ severity, count: alerts.filter(one => one.severity === severity).length }))
    .filter(one => one.count > 0)
    .slice(0, 2)
    .map(one => `${one.count} ${SEVERITY_SHORT[one.severity]}`)

  return `⚠ ${parts.join(' · ')}${hasFailed ? ' · ?' : ''}`
}

/** The summary's tone: bad with a critical or high alert, ok for ✓, warn otherwise. */
export const summaryToneOf = (summary: string): 'bad' | 'ok' | 'warn' =>
  summary === '✓' ? 'ok' : /crít|alta/.test(summary) ? 'bad' : 'warn'

// ── The page of a kind or a group on GitHub (D10b) ──────────────────────────

/** The alerts page of a kind, or of a group's alerts, open ones only. */
export const pageOf = (web: string, repo: string, kind: SecurityKind, group?: { key: string }): string => {
  const base = `${web}/${repo}/security/${kind}`

  if (group === undefined) {
    return base
  }
  const value = group.key.slice(group.key.indexOf(':') + 1)

  if (kind === 'dependabot') {
    return `${base}?q=${encodeURIComponent(`is:open package:${value.slice(value.indexOf('/') + 1)}`)}`
  }
  if (kind === 'code-scanning') {
    return `${base}?query=${encodeURIComponent(`is:open rule:${value}`)}`
  }

  return `${base}?query=${encodeURIComponent(`is:open secret-type:${value}`)}`
}
