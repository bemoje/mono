import type { IndexSettings } from './IndexSettings'

/** The options of `bfind index` that decide what the index holds, by name. */
export const INDEXED_OPTION_NAMES = [
  'include',
  'withoutDefaultInclude',
  'includePATH',
  'ignore',
  'ignoreRegex',
  'ignoredByDefaultBefore',
] as const satisfies readonly (keyof IndexSettings)[]
