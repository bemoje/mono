import type { IndexSettings } from './IndexSettings'

/** The options of `bfind index` that decide what the index holds, by name. */
export const INDEXED_OPTION_NAMES = [
  'rootdirs',
  'rootdirsIncludePath',
  'ignoreDirpathsRegex',
  'ignoreDirpathsGlob',
  'ignoreDirnamesRegex',
  'ignoreDirnamesGlob',
  'ignoreFilepathsRegex',
  'ignoreFilepathsGlob',
  'ignoreFilenamesRegex',
  'ignoreFilenamesGlob',
  'ignoreFileExtensionsRegex',
  'ignoreFileExtensionsGlob',
] as const satisfies readonly (keyof IndexSettings)[]
