import type { Static } from '@sinclair/typebox'
import type { TObject } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { isWindows } from '@bemoje/os/isWindows'

/** bfind's own settings of the config. */
export const ownSettings = {
  caseInsensitive: Type.Boolean({
    description: 'Whether or not to ignore case when searching file paths.',
    default: !!isWindows(),
  }),
  contentSearchMaxSizeMB: Type.Integer({
    description: 'The maximum size of files (in megabytes) to search content within.',
    default: 1,
    minimum: 0,
  }),
  reindexAfterMinutes: Type.Integer({
    description:
      'A search builds the index anew in the background when it is older than this many minutes. Zero: at every search.',
    default: 10,
    minimum: 0,
  }),
  maxResults: Type.Integer({
    description: 'The maximum number of search results to display. Set to zero to disable.',
    default: 0,
  }),
}

/** What the config of bfind holds that it reads: its own settings and the presets. */
export type Config = Static<TObject<typeof ownSettings>> & { presets: Record<string, string> }
