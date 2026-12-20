// tests/run.ts: t, a, x and c of the Testes tab (design D6 and D10). A key asks
// the script for the argv it would run (`rodar --so-argv`, which also turns
// down what cannot run); a config this computer did not approve asks for two
// presses first. The run itself is scheduled out of the press, so no hook waits
// for it, and `rodar --hash` refuses a config that changed since it was shown.
import type { EngineInterface } from 'claude-code'

import type { TestsPanel, View } from '../../types'
import { confirmed } from '../confirm.js'
import { ICON } from '../icons.js'
import { PANEL_MS, approve, callQualidade, isApproved, patchTests, readTests, refreshTests, runningHere, setRunningHere } from './state.js'

type Engine = EngineInterface

export type RunKind = 'todos' | 'arquivo' | 'falhados' | 'cobertura'

/**
 * How long the mod waits for a run: ten minutes, the most `$.process.run`
 * takes. The script stops the suite at 585 s, so it ends and records first.
 */
export const RUN_MS = 600_000
/** The script's limit, as the tab says it. */
export const OVERTIME = 'a execução passou de 10 minutos'
export const NO_RUNNER = 'nenhum runner de testes reconhecido: crie qualidade/config.json com o comando'
export const NOT_A_FILE = 'a roda o arquivo de teste do cursor, nas sub-abas Execução e Lentos'
export const BUSY = 'outra execução em andamento neste projeto'

/** The key of each kind of run. */
export const KEY_OF: Readonly<Record<RunKind, string>> = { todos: 't', arquivo: 'a', falhados: 'x', cobertura: 'c' }

/** The runner's name, for `rodando pest…`. */
export const shortOf = (panel: TestsPanel | null): string => {
  const runner = panel?.config?.runner

  return typeof runner === 'string' && runner !== '' ? runner : 'testes'
}

/** An argv as the person reads it: a word with a space or a quote in quotes. */
export const argvText = (argv: readonly string[]): string =>
  argv.map(word => (/^[\w@%+=:,./{}^$|()[\]*?\\-]+$/.test(word) ? word : JSON.stringify(word))).join(' ')

/** `40 passaram · 2 falharam · 0 pulados`, from the tests of a run. */
export const countsText = (tests: readonly { estado: string }[]): string => {
  const of = (state: string) => tests.filter(one => one.estado === state).length

  return `${of('passou')} passaram · ${of('falhou')} falharam · ${of('pulado')} pulados`
}

/**
 * A key of the tab: runs `kind` (with the test file `target` for `a`), asking
 * for two presses while the config is not approved here. Says why when nothing runs.
 */
export async function pressRun($: Engine, chosen: View, kind: RunKind, target?: string): Promise<void> {
  const now = await readTests($)
  const panel = now.panel

  // One run at a time: a key during one starts nothing.
  if (runningHere() || now.running !== '') {
    $.ui.toast(`${ICON.warn} os testes já estão rodando`)

    return
  }
  if (panel === null) {
    return
  }
  if (panel.config_erro !== null) {
    await patchTests($, { notice: panel.config_erro, confirm: '' })

    return
  }
  if (panel.config === null) {
    await patchTests($, { notice: NO_RUNNER, confirm: '' })

    return
  }
  if (kind === 'arquivo' && (target === undefined || target === '')) {
    await patchTests($, { notice: NOT_A_FILE, confirm: '' })

    return
  }
  if (panel.rodando !== null) {
    await patchTests($, { notice: BUSY, confirm: '' })

    return
  }
  const root = panel.raiz
  const args = ['rodar', '--tipo', kind, ...(kind === 'arquivo' && target !== undefined ? ['--alvo', target] : [])]
  const planned = await callQualidade($, root, [...args, '--so-argv'], PANEL_MS)

  if (planned.kind !== 'ok' || typeof planned.data.erro === 'string') {
    const why = planned.kind === 'timeout' ? 'qualidade.py não respondeu em 30 s' : planned.kind === 'failed' ? planned.error : String(planned.data.erro)
    await patchTests($, { notice: why, confirm: '' })

    return
  }
  const argv = Array.isArray(planned.data.argv) ? planned.data.argv.map(String) : []
  const hash = typeof planned.data.hash === 'string' ? planned.data.hash : ''
  const key = KEY_OF[kind]

  if (!(await isApproved($, root, hash))) {
    if (!(await confirmed($, chosen, `tests-${key}`))) {
      await patchTests($, { notice: '', confirm: `rodar ${argvText(argv)}? ${key} de novo confirma` })

      return
    }
    await approve($, root, hash)
  }
  setRunningHere(true)
  await patchTests($, { running: `rodando ${shortOf(panel)}…`, notice: '', confirm: '' })
  $.clock.after(0, () => void runNow($, root, [...args, '--hash', hash]))
}

/** The run, out of the press: waits for the script, says how it ended and reads qualidade/ again. */
async function runNow($: Engine, root: string, args: string[]): Promise<void> {
  let notice = ''

  try {
    const answer = await callQualidade($, root, args, RUN_MS)

    if (answer.kind === 'timeout') {
      notice = OVERTIME
    } else if (answer.kind === 'failed') {
      notice = answer.error
    } else if (typeof answer.data.erro === 'string') {
      notice = answer.data.erro
    } else {
      const tests = Array.isArray(answer.data.testes) ? (answer.data.testes as { estado: string }[]) : []

      notice = answer.data.tempo_esgotado === true ? OVERTIME : typeof answer.data.aviso === 'string' ? answer.data.aviso : ''
      // The pane may be closed or on another tab: the toast tells how it ended.
      if (answer.data.sem_resultado === true) {
        $.ui.toast(`${ICON.warn} testes: o comando saiu com ${String(answer.data.saida)} sem resultado`)
      } else {
        const failed = tests.some(one => one.estado === 'falhou')
        $.ui.toast(`${failed ? ICON.warn : ICON.check} testes: ${countsText(tests)}`)
      }
    }
  } catch (error) {
    notice = String(error)
  } finally {
    setRunningHere(false)
    await patchTests($, { running: '', notice })
    await refreshTests($)
  }
}
