// Checks previewMerge (git-tab-more-features, tasks.md 4.1) on a real,
// temporary git repository: the preview finds the conflicts, and the tree,
// the index, HEAD and every ref are the same after it as before. The plugin
// test loader runs no process, so this runs under node:
//   node scripts/check-merge-preview.mts
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// The hooks import one another as .js; on disk they are .ts.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (error) {
      if (specifier.startsWith('.') && specifier.endsWith('.js')) return next(`${specifier.slice(0, -3)}.ts`, context)
      throw error
    }
  },
})
const { previewMerge } = (await import('../mods/ec-studio/hooks/git.ts')) as typeof import('../mods/ec-studio/hooks/git.ts')

const dir = mkdtempSync(join(tmpdir(), 'ec-merge-preview-'))
const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t', LC_ALL: 'C' }
const sh = (...args: string[]) => execFileSync('git', args, { cwd: dir, env }).toString()
const problems: string[] = []

try {
  sh('init', '-q', '-b', 'main')
  for (const name of ['a.ts', 'b.ts', 'c.ts']) writeFileSync(join(dir, name), `${name}\n`)
  sh('add', '.')
  sh('commit', '-qm', 'base')
  sh('switch', '-qc', 'feat/x')
  writeFileSync(join(dir, 'a.ts'), 'feat a\n')
  writeFileSync(join(dir, 'b.ts'), 'feat b\n')
  sh('commit', '-qam', 'feat')
  sh('switch', '-qc', 'feat/clean', 'main')
  writeFileSync(join(dir, 'c.ts'), 'clean c\n')
  sh('commit', '-qam', 'clean')
  sh('switch', '-q', 'main')
  writeFileSync(join(dir, 'a.ts'), 'main a\n')
  writeFileSync(join(dir, 'b.ts'), 'main b\n')
  sh('commit', '-qam', 'main')
  // Something in the tree and in the index, for the preview to leave as it is.
  writeFileSync(join(dir, 'c.ts'), 'not staged\n')
  writeFileSync(join(dir, 'new.ts'), 'staged\n')
  sh('add', 'new.ts')

  const look = () => [sh('status', '--porcelain'), sh('ls-files', '-s'), sh('rev-parse', 'HEAD'), sh('for-each-ref')].join('\n--\n')
  const git = async (args: readonly string[]) => {
    const ran = spawnSync('git', args, { cwd: dir, env })

    return { exitCode: ran.status ?? -1, stdout: ran.stdout.toString(), stderr: ran.stderr.toString() }
  }
  const before = look()
  const conflicted = await previewMerge(git, 'feat/x')
  const clean = await previewMerge(git, 'feat/clean')
  const after = look()

  if (JSON.stringify(conflicted) !== JSON.stringify({ kind: 'conflicts', files: ['a.ts', 'b.ts'], error: '' })) {
    problems.push(`feat/x: ${JSON.stringify(conflicted)}`)
  }
  if (clean.kind !== 'clean') problems.push(`feat/clean: ${JSON.stringify(clean)}`)
  if (before !== after) problems.push(`the repository changed:\n${before}\n== after ==\n${after}`)
} finally {
  rmSync(dir, { recursive: true, force: true })
}

if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('previewMerge: conflicts and clean foreseen; tree, index, HEAD and refs unchanged')
