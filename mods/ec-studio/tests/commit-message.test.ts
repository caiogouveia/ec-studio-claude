import { expect, test } from 'claude-code/testing'
import type { EngineInterface } from 'claude-code'

import { SYSTEM, buildPrompt } from '../hooks/git.js'
import { changeOfBranch, sectionText, specContextOf } from '../hooks/spec/context.js'
import { setRunningChange } from '../hooks/spec/running.js'

// The commit message that knows the change (spec git-workflow, design D9).

const INTENT = ['---', 'change: add-export', '---', '', '# Intent: exportar', '', '## Objetivo', '', 'Exportar o relatório', 'em CSV.', '', '## Fora de escopo', '', '- PDF'].join('\n')

/** A fake `$` whose disk holds `files`, by absolute path. */
const diskOf = (files: Record<string, string>) =>
  ({
    fs: {
      read: async (path: string) => {
        const text = files[path]
        if (text === undefined) throw new Error('ENOENT')

        return text
      },
    },
  }) as unknown as EngineInterface

test('the ask names the change and its goal ahead of the diff', () => {
  const prompt = buildPrompt('a.ts | 2 +-', '+novo', { name: 'add-export', goal: 'Exportar o relatório em CSV.' })

  expect(prompt.startsWith('Change do OpenSpec: add-export\nObjetivo da change: Exportar o relatório em CSV.\n')).toBe(true)
  expect(prompt).toContain('Diff staged:\n+novo')
  expect(buildPrompt('s', 'd')).toBe('Resumo:\ns\nDiff staged:\nd')
})

test('the system prompt forbids naming Claude, AI and co-authorship', () => {
  expect(SYSTEM).toContain('sem Co-Authored-By')
  expect(SYSTEM).toContain('sem citar Claude, IA')
})

test('the goal is the first paragraph of Objetivo, in one line', () => {
  expect(sectionText(INTENT, ['Objetivo'])).toBe('Exportar o relatório em CSV.')
  expect(changeOfBranch('feat/add-export')).toBe('add-export')
  expect(changeOfBranch('main')).toBe('')
})

test('the branch feat/<change> comes first, then the change in execution, then none', async () => {
  const $ = diskOf({
    '/repo/openspec/changes/add-export/INTENT.md': INTENT,
    '/repo/openspec/changes/fix-login/proposal.md': '## Why\n\nO login cai.\n',
  })

  setRunningChange('fix-login')
  expect(await specContextOf($, '/repo', 'feat/add-export')).toEqual({ name: 'add-export', goal: 'Exportar o relatório em CSV.' })
  expect(await specContextOf($, '/repo', 'main')).toEqual({ name: 'fix-login', goal: 'O login cai.' })
  // A branch whose change has no folder falls through to the one in execution.
  expect(await specContextOf($, '/repo', 'feat/gone')).toEqual({ name: 'fix-login', goal: 'O login cai.' })
  setRunningChange('')
  expect(await specContextOf($, '/repo', 'main')).toBeUndefined()
})
