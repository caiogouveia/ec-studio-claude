import { expect, test } from 'claude-code/testing'
import type { EngineInterface } from 'claude-code'

import { gitIn, run } from '../hooks/git.js'
import { readVersion } from '../hooks/version.js'

// The base the tabs stand on: the version in the header and the injectable
// executor every shell-out goes through (tasks.md 2.1). The helpers take the
// plugin's `$`; here a fake one with only the nouns they touch.

type ProcessRun = (argv: readonly string[], init: unknown) => Promise<{ exitCode: number; stdout: string; stderr: string }>

const engineWith = (processRun: ProcessRun) =>
  ({ process: { run: processRun } }) as unknown as EngineInterface

test('readVersion reads the manifest once and gives its version', async () => {
  const reads: string[] = []
  const $ = {
    plugin: { root: '/mods/ec-studio' },
    fs: {
      read: async (path: string) => {
        reads.push(path)

        return '{"name":"ec-studio","version":"0.1.0"}'
      },
    },
  } as unknown as EngineInterface

  expect(await readVersion($)).toBe('0.1.0')
  expect(await readVersion($)).toBe('0.1.0')
  expect(reads).toEqual(['/mods/ec-studio/.claude-plugin/plugin.json'])
})

test('run passes argv, cwd and the timeout, and gives back what the process said', async () => {
  const seen: { argv: readonly string[]; init: unknown }[] = []
  const $ = engineWith(async (argv, init) => {
    seen.push({ argv, init })

    return { exitCode: 3, stdout: 'out', stderr: 'err' }
  })

  expect(await run($, ['gh', '--version'], '/repo', 5000)).toEqual({ exitCode: 3, stdout: 'out', stderr: 'err' })
  expect(seen).toEqual([{ argv: ['gh', '--version'], init: { cwd: '/repo', timeoutMs: 5000 } }])
})

test('run turns a process that never started into exit -1, without throwing', async () => {
  const $ = engineWith(async () => {
    throw new Error('spawn gh ENOENT')
  })

  const ran = await run($, ['gh', '--version'])
  expect(ran.exitCode).toBe(-1)
  expect(ran.stderr).toContain('ENOENT')
})

test('gitIn runs git in its folder', async () => {
  const seen: { argv: readonly string[]; init: unknown }[] = []
  const $ = engineWith(async (argv, init) => {
    seen.push({ argv, init })

    return { exitCode: 0, stdout: '', stderr: '' }
  })

  await gitIn($, '/repo')(['status'], 1000)
  expect(seen).toEqual([{ argv: ['git', '--literal-pathspecs', 'status'], init: { cwd: '/repo', timeoutMs: 1000 } }])
})
