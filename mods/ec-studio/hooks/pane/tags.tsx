// pane/tags.tsx: the Tags section of the Git tab (spec git-workflow, "Tags";
// design D10), after the last commits: the 10 newest tags, each with enviar
// (to the remote of D13), and nova tag, a lightweight tag on HEAD.
import type { EngineInterface, RenderChildren } from 'claude-code'

import * as ops from '../git.js'
import { gitIn } from '../git.js'
import { ICON } from '../icons.js'
import { focusField } from '../mode.js'
import { busy, fail, patch } from '../repo.js'
import { TONE } from '../ui-kit.js'
import type { PaneCtx } from './context.js'

type Engine = EngineInterface

export function tagsOf($: Engine, ctx: PaneCtx): RenderChildren {
  const { chosen, state, act, sel, backToCode } = ctx
  const { Box, Text, Button, Input } = ctx.ui
  const git = gitIn($, state.root)

  const startTag = async () => {
    await patch($, { naming: chosen.naming === 'tag' ? '' : 'tag' })
    if (chosen.naming !== 'tag') await focusField($, 'tag-name')
  }

  // A refusal keeps the field and its text, for a fix.
  const create = (typed: string) =>
    busy($, 'criando a tag…', async () => {
      if (typed.trim() === '') {
        await patch($, { naming: '' })
        await backToCode('tag-new')

        return
      }
      const created = await ops.createTag(git, typed)

      if (created.kind === 'invalid') $.ui.toast(`${ICON.warn} "${typed.trim()}" não é um nome de tag válido`)
      else if (created.kind === 'exists') $.ui.toast(`${ICON.warn} a tag ${typed.trim()} já existe`)
      else if (created.kind === 'failed') fail($, 'tag', created.ran)
      else {
        await patch($, { naming: '' })
        await backToCode('tag-new')
        $.ui.toast(`${ICON.check} tag ${created.name} no HEAD`)
      }
    })

  const send = (name: string) => () =>
    busy($, `enviando ${name}…`, async () => {
      const remote = ops.defaultRemote(state)

      if (remote === '') {
        $.ui.toast(`${ICON.warn} não há remoto definido: nada foi enviado`)

        return
      }
      if (!fail($, 'push', await ops.pushTag(git, remote, name))) {
        $.ui.toast(`${ICON.push} ${name} enviada ao ${remote}`)
      }
    })

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color={TONE.git} bold>
        {ICON.branch} Tags
      </Text>
      {state.tags.map(tag => (
        <Box key={`tagrow:${tag.name}`} flexDirection="row" columnGap={2}>
          <Text color={TONE.fg} wrap="truncate-end">
            {tag.name}
            <Text color={TONE.dim}> · {tag.age}</Text>
          </Text>
          <Button key={`tag-push:${tag.name}`} plain onPress={act(`tag-push:${tag.name}`, send(tag.name))}>
            {sel(`tag-push:${tag.name}`)}
            <Text color={TONE.link}>{ICON.push} enviar</Text>
          </Button>
        </Box>
      ))}
      <Button key="tag-new" plain onPress={act('tag-new', startTag)}>
        {sel('tag-new')}
        <Text color={TONE.brand}>{ICON.plus} nova tag</Text>
      </Button>
      {chosen.naming === 'tag' && <Input key="tag-name" placeholder="nome da tag (v1.2.0)" submitLabel="criar" onSubmit={value => void create(value)} />}
    </Box>
  )
}
