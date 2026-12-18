// spec/docs.tsx: the Docs sub-tab (ec-spec's Files tab): the planning files
// of the selected change, one read as Markdown (cut at 90 000 characters), in
// Helix (e) or in a quick edit (i) that refuses to save over a file changed
// on disk meanwhile. An edit made from the pane asks for a reconcile (s).
import type { EngineInterface, RenderChildren } from 'claude-code'

import { ICON } from '../icons.js'
import { openHelix } from '../helix.js'
import { currentInsertField, focusField } from '../mode.js'
import type { PaneCtx } from '../pane/context.js'
import { patch } from '../repo.js'
import { TONE } from '../ui-kit.js'
import { fileLabel, forField, hashText, resolveFile, toSave } from './parse.js'
import { addReconcile, clearDoc, loadDoc, readDoc, readPlanning, refreshSpec } from './state.js'
import type { SpecView } from './tab.js'
import { reconcileButtonOf, reconcileKey } from './tab.js'

type Engine = EngineInterface

/** The Markdown element draws 100 000 characters at most: past this, cut and no quick edit. */
export const MAX_DOC_CHARS = 90000

// What the edit field holds now: the field reports each keystroke, and a
// refused save or "sobrescrever" needs the text as typed.
let typing = ''

export function docsOf($: Engine, ctx: PaneCtx, view: SpecView): RenderChildren {
  const { Box, Text, Button, Input, Markdown } = ctx.ui
  const { act, sel, empty, chosen, tabKey } = ctx
  const { current, doc, paneRows } = view

  reconcileKey(ctx, view)
  if (current === undefined) {
    return empty('Nenhuma change ativa.', 'n', 'nova change')
  }
  const isOpen = chosen.specFile !== '' && current.files.includes(chosen.specFile) && doc.change === current.name && doc.file === chosen.specFile

  if (!isOpen) {
    return (
      <Box flexDirection="column">
        <Text color={TONE.brand} bold wrap="truncate-end">
          {ICON.changes} {current.name}
        </Text>
        {current.files.length === 0 && empty('Nenhum arquivo de planejamento.')}
        {current.files.map(file => (
          <Button key={`doc:${file}`} plain onPress={act(`doc:${file}`, () => view.openFile(file))}>
            {sel(`doc:${file}`)}
            <Text color={file === 'INTENT.md' ? TONE.note : TONE.fg} wrap="truncate-end">
              {ICON.file} {fileLabel(file)}
            </Text>
          </Button>
        ))}
        {reconcileButtonOf(ctx, view)}
      </Box>
    )
  }
  const file = chosen.specFile
  const isLong = doc.text.length > MAX_DOC_CHARS

  const stopEdit = async () => {
    await patch($, { editing: false, editConflict: false, editBase: '', draft: '' })
    if (currentInsertField() === 'edit-file') {
      await ctx.backToCode('doc-back')
    }
  }
  const startEdit = async () => {
    if (!(await loadDoc($, current, file))) {
      return
    }
    const fresh = await readDoc($)
    typing = forField(fresh.text)
    await patch($, { editing: true, editBase: fresh.hash, editConflict: false, draft: typing })
    await focusField($, 'edit-file')
  }
  const reload = async () => {
    if (!(await loadDoc($, current, file))) {
      return
    }
    const fresh = await readDoc($)
    typing = forField(fresh.text)
    await patch($, { editBase: fresh.hash, editConflict: false, draft: typing })
  }
  const save = async (typed: string, isForced: boolean) => {
    const path = resolveFile(current, file)

    if (path === undefined) {
      await stopEdit()
      await patch($, { specFile: '' })

      return
    }
    const disk = (await readPlanning($, path)) ?? ''

    if (!isForced && hashText(disk) !== chosen.editBase) {
      typing = typed
      await patch($, { draft: typed, editConflict: true })
      $.ui.toast(`${ICON.warn} ${fileLabel(file)} mudou no disco: sobrescrever, recarregar ou cancelar`)

      return
    }
    const next = toSave(disk, typed)

    if (next !== disk) {
      try {
        await $.fs.write(path, next)
      } catch (error) {
        $.ui.toast(`${ICON.warn} ${String(error)}`)

        return
      }
      await addReconcile($, current.name, file)
    }
    await stopEdit()
    await loadDoc($, current, file)
    void refreshSpec($)
  }
  const helix = async () => {
    const path = resolveFile(current, file)

    if (path === undefined) {
      return
    }
    // What the editor is judged against, captured now: the person may move on.
    const before = hashText((await readPlanning($, path)) ?? '')
    const change = current.name
    await openHelix($, current.root, file, async () => {
      const after = await readPlanning($, path)

      if (after !== undefined && hashText(after) !== before) {
        await addReconcile($, change, file)
      }
      await refreshSpec($)
    })
  }
  const back = async () => {
    if (chosen.editing) {
      $.ui.toast(`${ICON.warn} grave ou cancele a edição antes`)

      return
    }
    await clearDoc($)
    await patch($, { specFile: '', cursor: `doc:${file}` })
  }

  if (!chosen.editing) {
    tabKey('helix', 'e', 'helix', helix)
    if (!isLong) {
      tabKey('insert', 'i', 'editar aqui', startEdit)
    }
  }
  // Markdown takes tab and newline as its only control characters.
  const body = forField(isLong ? doc.text.slice(0, MAX_DOC_CHARS) : doc.text).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
  const editor = (
    <Box flexDirection="column">
      {doc.hash !== chosen.editBase && (
        <Text key="edit-stale" color={TONE.warn} wrap="wrap">
          {ICON.warn} o arquivo mudou no disco desde que a edição começou
        </Text>
      )}
      <Input
        key="edit-file"
        rows={Math.max(6, paneRows - 12)}
        value={chosen.draft}
        autoFocus
        submitLabel="gravar"
        onInput={value => {
          typing = value
        }}
        onSubmit={value => {
          void save(value, false)
        }}
      />
      <Box flexDirection="row" columnGap={2} flexWrap="wrap">
        {chosen.editConflict && (
          <Button key="edit-overwrite" plain onPress={act('edit-overwrite', () => save(typing, true))}>
            {sel('edit-overwrite')}
            <Text color={TONE.bad} bold>
              sobrescrever
            </Text>
          </Button>
        )}
        {chosen.editConflict && (
          <Button key="edit-reload" plain onPress={act('edit-reload', reload)}>
            {sel('edit-reload')}
            <Text color={TONE.fg}>recarregar</Text>
          </Button>
        )}
        <Button key="edit-cancel" plain onPress={act('edit-cancel', stopEdit)}>
          {sel('edit-cancel')}
          <Text color={TONE.dim}>cancelar</Text>
        </Button>
      </Box>
    </Box>
  )

  return (
    <Box flexDirection="column">
      <Box flexDirection="row" columnGap={2}>
        <Button key="doc-back" plain onPress={back}>
          <Text color={TONE.dim}>{ICON.back} voltar</Text>
        </Button>
        <Text key="doc-name" color={TONE.brand} bold wrap="truncate-end">
          {ICON.file} {fileLabel(file)}
        </Text>
      </Box>
      {chosen.editing ? (
        editor
      ) : (
        <Box flexDirection="column">
          <Box flexDirection="row" columnGap={2} flexWrap="wrap">
            <Button key="act-helix" plain onPress={act('act-helix', helix)}>
              {sel('act-helix')}
              <Text color={TONE.brand} bold>
                {ICON.edit} helix
              </Text>
            </Button>
            {!isLong && (
              <Button key="act-edit" plain onPress={act('act-edit', startEdit)}>
                {sel('act-edit')}
                <Text color={TONE.fg}>{ICON.edit} editar aqui</Text>
              </Button>
            )}
            {reconcileButtonOf(ctx, view)}
          </Box>
          {isLong && (
            <Text key="doc-long" color={TONE.warn} wrap="wrap">
              {ICON.warn} arquivo grande: só os primeiros {MAX_DOC_CHARS} caracteres; abra no helix para ver e editar tudo
            </Text>
          )}
          <Box marginTop={1}>
            <Markdown key="doc-body" text={body} />
          </Box>
        </Box>
      )}
    </Box>
  )
}
