import { expect, mock, test } from 'claude-code/testing'

import { withoutLiteral } from './world.js'

const PANE = {
  plugin: 'ec-studio',
  component: 'Pane',
  requestId: 'ec-studio',
  props: {
    title: 'ec-studio',
    isFocused: true,
    bodyColumns: 44,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

const STATUS = ['## main...origin/main [ahead 2]', ' M src/app.ts', 'A  novo.md', '?? solto.txt', ''].join('\0')

test('the pane browses, stages, and opens Helix in a zoomed herdr pane', async ($, on) => {
  const ran: string[][] = []
  const opened: unknown[] = []
  let status = STATUS
  let isMerging = false

  // Nothing sits beneath the plugin: each hook here stands for the engine.
  on('command.register', () => ({ value: { command: 'ec-sidebar' } }))
  on('ui.open', (_, e) => {
    opened.push(e)

    return { value: { isPlaced: true } }
  })
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'no-surface' } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: '/repo' }))
  on('env.get', () => ({ value: 'w1:p1' }))
  const clock = mock.clock(on, { now: 1_800_000_000_000 })
  on('fs.read', () => ({ value: '{"name":"ec-studio","version":"9.8.7"}' as never }))
  on('fs.exists', (_, e) => ({
    value: (isMerging && String((e as { path: string }).path).endsWith('MERGE_HEAD')) as never,
  }))
  on('fs.list', () => ({
    value: [
      { name: '.git', kind: 'dir', size: 0 },
      { name: 'src', kind: 'dir', size: 0 },
      { name: 'novo.md', kind: 'file', size: 3 },
    ] as never,
  }))
  on('process.run', (_, e) => {
    const argv = withoutLiteral((e as { argv: readonly string[] }).argv)
    ran.push(argv)
    const line = argv.join(' ')
    const stdout = line.includes('--git-path')
      ? ['MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD', 'REVERT_HEAD'].map(mark => `.git/${mark}`).join('\n')
      : line.includes('rev-parse')
      ? '/repo\n'
      : line.includes('for-each-ref')
        ? 'refs/heads/main\tmain\nrefs/heads/feature/x\tfeature/x\n'
      : line.includes('status')
        ? status
        : line.includes('worktree list')
          ? 'worktree /repo\nHEAD abc\nbranch refs/heads/main\n'
          : line.includes('pane split')
            ? '{"result":{"pane":{"pane_id":"w1:p9"}}}'
            : ''
    const exitCode = line.includes('pane get') ? 1 : 0

    return { value: { exitCode, stdout, stderr: '' } as never }
  })

  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const first = await $.ui.mount({ ...PANE, surface })
    await first.press({ key: 'refresh' })
    // A drawing mounted while session.start's own refresh lands can keep the
    // older tree: draw again once the data is in.
    await first.unmount()
    const ui = await $.ui.mount({ ...PANE, surface })

    // The header names the mod and the version its manifest states, and the
    // legend of the keys is drawn in the column.
    expect((await ui.find({ key: 'brand' }))?.text).toContain('── ec-studio v9.8.7 ')
    expect((await ui.find({ key: 'key-down' }))?.text).toContain('desce')
    expect((await ui.find({ key: 'key-down' }))?.props.hotkey).toBe('j')

    // Files: .git is listed (spec file-browser); a press on a file opens its
    // preview, and its helix row opens Helix.
    expect(await ui.find({ key: 'dir:.git' })).toBeDefined()
    expect(await ui.find({ key: 'dir:src' })).toBeDefined()
    await ui.press({ key: 'file:novo.md' })
    expect(await ui.find({ key: 'preview-helix' })).toBeDefined()
    ran.length = 0
    await ui.press({ key: 'preview-helix' })
    // hx --version first, once: Helix is looked for before its first open.
    expect(ran.filter(argv => argv[0] !== 'hx').slice(0, 3).map(argv => argv.slice(0, 3).join(' '))).toEqual([
      'herdr pane split',
      'herdr pane zoom',
      'herdr pane run',
    ])
    expect(ran.filter(argv => argv[0] !== 'hx')[2]?.[4]).toBe("hx '/repo/novo.md'; exit")
    await ui.press({ key: 'key-back' })
    expect(await ui.find({ key: 'preview-helix' })).toBeUndefined()

    // Keys in CODE: j and k walk the rows around the ends, l opens the row
    // under the cursor, h leaves a folder. alt+0 is the brand's action.
    const cursor = async () =>
      (await ui.findAll({ type: 'Button' })).filter(found => found.text.startsWith('❯')).map(found => found.key)
    expect((await ui.find({ key: 'key-down' }))?.props['hotkey']).toBe('j')
    expect((await ui.find({ key: 'brand' }))?.props['action']).toBe('diff:previousSource')
    expect((await ui.find({ key: 'refresh' }))?.props['hotkey']).toBe('r')
    // Back from the preview, the cursor is on the file it showed; g goes to the top.
    expect(await cursor()).toEqual(['file:novo.md'])
    await ui.press({ key: 'key-ends' })
    expect(await cursor()).toEqual(['dir:.git'])
    await ui.press({ key: 'key-down' })
    expect(await cursor()).toEqual(['dir:src'])
    await ui.press({ key: 'key-down' })
    await ui.press({ key: 'key-down' })
    await ui.press({ key: 'key-up' })
    expect(await cursor()).toEqual(['file:novo.md'])
    await ui.press({ key: 'key-open' })
    expect(await ui.find({ key: 'preview-helix' })).toBeDefined()
    await ui.press({ key: 'key-back' })
    expect(await cursor()).toEqual(['file:novo.md'])
    await ui.press({ key: 'key-up' })
    await ui.press({ key: 'key-open' })
    expect(await ui.find({ key: 'dir-up' })).toBeDefined()
    await ui.press({ key: 'key-back' })
    expect(await ui.find({ key: 'dir-up' })).toBeUndefined()
    expect(await cursor()).toEqual(['dir:src'])

    // Git: the staged file and the two pending ones, and a press stages one.
    await ui.press({ key: 'tab-git' })
    expect(await ui.find({ key: 'staged:novo.md' })).toBeDefined()
    expect(await ui.find({ key: 'tree:solto.txt' })).toBeDefined()
    ran.length = 0
    await ui.press({ key: 'tree:src/app.ts' })
    expect(ran).toContainEqual(['git', 'add', '--', 'src/app.ts'])
    expect((await ui.find({ key: 'key-insert' }))?.text).toContain('campo')
    expect((await ui.find({ key: 'key-insert' }))?.props.hotkey).toBe('i')
    expect((await ui.find({ key: 'key-generate' }))?.text).toContain('mensagem')
    expect((await ui.find({ key: 'key-generate' }))?.props.hotkey).toBe('m')
    await ui.press({ key: 'message-focus' })

    // Merge: b goes to the first other branch, v shows its choices, and the
    // first press of one only arms.
    expect(await ui.find({ key: 'br:main' })).toBeUndefined()
    await ui.press({ key: 'key-switch' })
    await ui.press({ key: 'key-merge-menu' })
    ran.length = 0
    await ui.press({ key: 'mg:default:feature/x' })
    expect(ran.some(argv => argv[1] === 'merge')).toBe(false)
    await ui.press({ key: 'mg:default:feature/x' })
    expect(ran).toContainEqual(['git', 'merge', '--no-edit', 'feature/x'])

    // A merge stopped on a conflict: the conflict has its own row and buttons,
    // and the merge offers to continue or abort.
    status = ['## main', 'UU conflito.ts', ''].join('\0')
    isMerging = true
    await ui.press({ key: 'refresh' })
    expect((await ui.find({ key: 'op-continue' }))?.text).toContain('continuar')
    expect(await ui.find({ key: 'tree:conflito.ts' })).toBeUndefined()
    ran.length = 0
    await ui.press({ key: 'c-theirs:conflito.ts' })
    expect(ran.some(argv => argv[1] === 'checkout')).toBe(false)
    expect((await ui.find({ key: 'c-theirs:conflito.ts' }))?.text).toContain('deles? l de novo')
    await ui.press({ key: 'c-theirs:conflito.ts' })
    expect(ran).toContainEqual(['git', 'checkout', '--theirs', '--', 'conflito.ts'])
    expect(ran).toContainEqual(['git', 'add', '--', 'conflito.ts'])
    status = STATUS
    isMerging = false
    await ui.press({ key: 'refresh' })

    await ui.press({ key: 'tab-files' })
    await ui.unmount()
    // The herdr pane of Helix is gone (pane get fails): its next look frees the file.
    await clock.advance(1500)
  }
})

// Spec studio-pane-layout, "Rodapé de teclas": docked, the legend sits over the tab
// that scrolls beneath it, and the engine only redraws the cells a Text writes. A
// layer of spaces, as wide as the pane, goes under the legend so that no row of the
// tab shows through the gaps between the keys or after the last one.
test('the footer covers its two rows over a tab taller than the window', async ($, on) => {
  const commits = Array.from({ length: 40 }, (_, i) => `${String(i).padStart(7, '0')}\t${i} dias atrás\tcommit ${i}`).join('\n')
  on('command.register', () => ({ value: { command: 'ec-sidebar' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'no-surface' } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: '/repo' }))
  on('env.get', () => ({ value: 'w1:p1' }))
  mock.clock(on, { now: 1_800_000_000_000 })
  on('fs.read', () => ({ value: '{"name":"ec-studio","version":"9.8.7"}' as never }))
  on('fs.exists', () => ({ value: false as never }))
  on('fs.list', () => ({ value: [] as never }))
  on('process.run', (_, e) => {
    const line = withoutLiteral((e as { argv: readonly string[] }).argv).join(' ')
    const stdout = line.includes('rev-parse')
      ? '/repo\n'
      : line.includes('for-each-ref')
        ? 'refs/heads/main\tmain\n'
        : line.includes('status')
          ? STATUS
          : line.includes(' log')
            ? commits
            : ''

    return { value: { exitCode: 0, stdout, stderr: '' } as never }
  })
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  for (const columns of [46, 47, 80]) {
    const props = { ...PANE.props, bodyColumns: columns, scroll: { offset: 10, bodyRows: 12 } }
    const first = await $.ui.mount({ ...PANE, props, surface: 'terminal' })
    await first.press({ key: 'refresh' })
    await first.unmount()
    const ui = await $.ui.mount({ ...PANE, props, surface: 'terminal' })
    await ui.press({ key: 'tab-git' })

    // The layer: two rows of spaces (the footer's rule and keys), as wide as the
    // pane. The test tree joins a Box's rows, and leaves its Texts without keys.
    expect((await ui.find({ key: 'footer-clear' }))?.text).toBe(' '.repeat(columns * 2))
    // Drawn first, under the legend: the keys still come after it, and stay armed.
    const boxes = (await ui.findAll({ type: 'Box' })).map(one => one.key)
    expect(boxes.indexOf('footer-clear')).toBeLessThan(boxes.indexOf('keys'))
    expect((await ui.find({ key: 'key-help' }))?.props.hotkey).toBe('0')
    expect((await ui.find({ key: 'key-down' }))?.props.hotkey).toBe('j')
    await ui.unmount()
  }
})
