// project/tab.tsx: desenha a aba Projeto do painel a partir do que
// project/collect.ts leu. Recebe do painel os elementos da superfície.
import type { ElementTable, RenderChildren } from 'claude-code'

import type { Overview } from '../../types'
import { ICON as KIT, TONE } from '../ui-kit.js'

/** What the pane lends the tab: its elements and its empty-state line. */
/** The path with $HOME as `~`: `/home/me/x` → `~/x`. */
export const compactRoot = (root: string, home: string | undefined): string => {
  const base = (home ?? '').replace(/\/+$/, '')

  return base !== '' && (root === base || root.startsWith(`${base}/`)) ? `~${root.slice(base.length)}` : root
}

export type TabUi = Pick<ElementTable, 'Box' | 'Text'> & {
  empty: (words: string) => RenderChildren
}

/** The Projeto tab, `width` columns wide. */
export const drawProjectTab = ({ Box, Text, empty }: TabUi, g: Overview | null, width: number): RenderChildren => {
  if (g === null) {
    return empty('lendo o projeto…')
  }
  const row = (key: string, content: unknown) => (
    <Box key={key} height={1} overflow="hidden">
      <Text wrap="truncate-end">{content as never}</Text>
    </Box>
  )
  const section = (label: string) => (
    <Box key={`section-${label}`} marginTop={1} height={1} overflow="hidden">
      <Text wrap="clip">
        <Text color={TONE.dim}>{`── ${label} ${'─'.repeat(Math.max(0, width - label.length - 4))}`}</Text>
      </Text>
    </Box>
  )
  const lines: unknown[] = [
    row('p-identity', (
      <Text>
        <Text color={TONE.brand}>{`${KIT.identity} `}</Text>
        <Text bold>{g.name}</Text>
        {g.version !== undefined && <Text color={TONE.dim}>{` v${g.version}`}</Text>}
      </Text>
    )),
    row('p-root', <Text color={TONE.dim} wrap="truncate-start">{`  ${compactRoot(g.root, g.home)}`}</Text>),
  ]
  if (g.remote !== undefined) {
    lines.push(row('p-remote', <Text color={TONE.dim}>{`${KIT.remote} ${g.remote}`}</Text>))
  }
  lines.push(section('git'))
  if (!g.isRepo) {
    lines.push(row('p-nogit', <Text color={TONE.dim}>sem git nesta pasta</Text>))
  } else {
    lines.push(row('p-branch', (
      <Text>
        <Text color={TONE.git}>{`${KIT.branch} `}</Text>
        <Text bold>{g.branch ?? 'HEAD'}</Text>
        {g.isDetached && <Text color={TONE.warn}> destacado</Text>}
        {g.hasUpstream && g.ahead > 0 && <Text color={TONE.ok}>{` ↑${g.ahead}`}</Text>}
        {g.hasUpstream && g.behind > 0 && <Text color={TONE.warn}>{` ↓${g.behind}`}</Text>}
        {!g.hasUpstream && <Text color={TONE.dim}> local</Text>}
      </Text>
    )))
    const counts: (readonly [number, string, string, string])[] = [
      [g.conflicts, '✕', 'conflitos', TONE.bad],
      [g.staged, '●', 'staged', TONE.ok],
      [g.modified, 'Δ', 'modificados', TONE.warn],
      [g.untracked, '?', 'novos', TONE.dim],
      [g.stashes, '≡', 'stash', TONE.link],
    ]
    if (g.staged + g.modified + g.untracked + g.conflicts === 0) {
      lines.push(row('p-clean', <Text color={TONE.ok}>✓ limpo</Text>))
    }
    for (const [n, mark, label, color] of counts.filter(([n]) => n > 0)) {
      lines.push(row(`p-count-${label}`, (
        <Text>
          <Text color={color}>{`${mark} `}</Text>
          {`${n} `}
          <Text color={TONE.dim}>{label}</Text>
        </Text>
      )))
    }
    // The last 3 commits, newest first: hash and age, the subject beneath.
    for (const [at, commit] of (g.commits ?? (g.commit === undefined ? [] : [g.commit])).entries()) {
      lines.push(row(`p-commit-${at}`, (
        <Text>
          <Text color={TONE.link}>{`${KIT.commit} `}</Text>
          <Text color={TONE.dim}>{`${commit.hash} · ${commit.age}`}</Text>
        </Text>
      )))
      lines.push(
        <Box key={`p-subject-${at}`} paddingLeft={2}>
          <Text wrap="wrap">{commit.subject}</Text>
        </Box>,
      )
    }
  }
  lines.push(section('linguagens'))
  if (g.langs.length === 0) {
    lines.push(row('p-nolangs', <Text color={TONE.dim}>sem código detectado</Text>))
  } else {
    let used = 0
    const bar = g.langs.map((lang, i) => {
      const n = i === g.langs.length - 1 ? width - used : Math.round(lang.share * width)
      const take = Math.max(0, Math.min(n, width - used))
      used += take

      return <Text key={`p-bar-${lang.name}`} color={lang.color}>{'━'.repeat(take)}</Text>
    })
    lines.push(row('p-bar', bar))
    for (const lang of g.langs) {
      const pct = `${Math.round(lang.share * 100)}%`
      const room = Math.max(1, width - 2 - pct.length)
      lines.push(row(`p-lang-${lang.name}`, (
        <Text>
          <Text color={lang.color}>●</Text>
          {` ${lang.name.slice(0, room - 1).padEnd(room)}`}
          <Text color={TONE.dim}>{pct}</Text>
        </Text>
      )))
    }
  }
  if (g.stack.length > 0) {
    lines.push(section('stack'))
    lines.push(
      // One chip per tool, in the order detected.
      <Box key="p-stack" flexDirection="row" flexWrap="wrap" columnGap={1}>
        <Text color={TONE.note}>{KIT.stack}</Text>
        {g.stack.map((tool, at) => (
          <Text key={`p-chip-${at}`} color={TONE.onBrand} backgroundColor={TONE.note}>
            {` ${tool} `}
          </Text>
        ))}
      </Box>,
    )
  }

  return <Box flexDirection="column">{lines as never}</Box>
}
