// preview.ts: what the Files tab's numbered preview shows of a file (spec
// file-browser, "Preview numerado"): its text, or only a notice with the size
// for a binary file or one above 1 MiB. Read again at every refresh.
import type { EngineInterface } from 'claude-code'

import type { Preview } from '../types'

type Engine = EngineInterface

export const MAX_PREVIEW_BYTES = 1024 * 1024
/** The lines drawn at most: the rest is one line saying how many more. */
export const MAX_PREVIEW_LINES = 2000

export const NO_PREVIEW: Preview = { path: '', kind: 'none', size: 0, text: '' }

/** A NUL in the first 8000 characters, as git decides, marks a binary file. */
export const isBinaryText = (text: string): boolean => text.slice(0, 8000).includes('\0')

/** `1,5 KiB`, `2,0 MiB`: the size as the notice says it. */
export const sizeText = (bytes: number): string =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1).replace('.', ',')} KiB`
      : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MiB`

/** Reads `path` (absolute) for the preview; `size` comes from the folder's listing. */
export async function readPreview($: Engine, relative: string, absolute: string, size: number): Promise<Preview> {
  if (size > MAX_PREVIEW_BYTES) {
    return { path: relative, kind: 'large', size, text: '' }
  }
  try {
    const text = await $.fs.read(absolute)

    return isBinaryText(text) ? { path: relative, kind: 'binary', size, text: '' } : { path: relative, kind: 'text', size, text }
  } catch {
    return { path: relative, kind: 'missing', size, text: '' }
  }
}
