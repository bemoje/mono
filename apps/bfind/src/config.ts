import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { CONFIG_HISTORY_MAX } from './constants'
import { BfindConfigFile } from './BfindConfigFile'
import { SEARCH_ACTIONS } from './actions/search/prompt/SearchAction'
import type { Static } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'
import { isWindows } from '@bemoje/os/isWindows'
import { pick } from 'es-toolkit/object/pick'
import upath from 'upath'

/** A name of a preset: no whitespace in it, and not `+` or `-` first. */
export const PRESET_NAME_PATTERN = '^[^\\s+-]\\S*$'

const ConfigSchema = Type.Object(
  {
    rootdirs: Type.Array(Type.String(), {
      description:
        'The directories to index, as globs: a path is one too, unless its name has glob syntax, as `[1]`.',
      default: [upath.normalizeSafe(getHomeDirectory())],
    }),
    rootdirsIncludePATH: Type.Boolean({
      description:
        'Whether to index the files directly in the directories of the PATH environment variable too, as it is when the index is built: not those in directories below them.',
      default: true,
    }),
    ignoreDirpathsRegex: Type.Array(Type.String(), {
      description: 'Regexes of directory paths to ignore when indexing.',
      default: [],
    }),
    ignoreDirpathsGlob: Type.Array(Type.String(), {
      description: 'Globs of directory paths to ignore when indexing.',
      default: isWindows()
        ? ['?:/$Recycle.Bin', '?:/ProgramData', '?:/System Volume Information', '?:/Recovery']
        : [],
    }),
    ignoreDirnamesRegex: Type.Array(Type.String(), {
      description: 'Regexes of directory names to ignore when indexing.',
      default: [],
    }),
    ignoreDirnamesGlob: Type.Array(Type.String(), {
      description: 'Globs of directory names to ignore when indexing.',
      default: ['.git', 'node_modules', '{.,}coverage', '{.,}cache', '{.,}dist', 'AppData', 'Application Data'],
    }),
    ignoreFilepathsRegex: Type.Array(Type.String(), {
      description: 'Regexes of file paths to ignore when indexing.',
      default: [],
    }),
    ignoreFilepathsGlob: Type.Array(Type.String(), {
      description: 'Globs of file paths to ignore when indexing.',
      default: [],
    }),
    ignoreFilenamesRegex: Type.Array(Type.String(), {
      description: 'Regexes of file names to ignore when indexing.',
      default: [],
    }),
    ignoreFilenamesGlob: Type.Array(Type.String(), {
      description: 'Globs of file names to ignore when indexing.',
      default: [],
    }),
    ignoreFileExtensionsRegex: Type.Array(Type.String(), {
      description: 'Regexes of file extensions (without the dot) to ignore when indexing.',
      default: [],
    }),
    ignoreFileExtensionsGlob: Type.Array(Type.String(), {
      description: 'Globs of file extensions (without the dot) to ignore when indexing.',
      default: [],
    }),
    caseInsensitive: Type.Boolean({
      description: 'Whether or not to ignore case when searching file paths.',
      default: !!isWindows(),
    }),
    contentSearchMaxSizeMB: Type.Integer({
      description: 'The maximum size of files (in megabytes) to search content within.',
      default: 1,
      minimum: 0,
    }),
    printScanErrors: Type.Boolean({
      description: 'Whether to print errors when scans of files or directories fail, such as permission denied.',
      default: false,
    }),
    printScanIgnored: Type.Boolean({
      description: 'Whether to print when files or directories are skipped during scan.',
      default: false,
    }),
    reindexAfterMinutes: Type.Integer({
      description:
        'A search builds the index anew in the background when it is older than this many minutes. Zero: at every search.',
      default: 10,
      minimum: 0,
    }),
    defaultActions: Type.Array(
      Type.Union([
        Type.Literal('ask'),
        ...SEARCH_ACTIONS.map((action) => {
          return Type.Literal(action)
        }),
      ]),
      {
        description: `What enter in the search prompt does with the files, of ${SEARCH_ACTIONS.join(', ')}: one of the clipboard and one that opens at most. With "ask", it asks, as ctrl+o does, with those chosen already.`,
        default: ['ask', 'copyCommand'],
        uniqueItems: true,
        minItems: 1,
      }
    ),
    presets: Type.Record(Type.String({ pattern: PRESET_NAME_PATTERN }), Type.String(), {
      description:
        'Presets of a search, by name: options and their values, as they are typed in the prompt ("-f docs -e md"), which bfind +<name> types before what is given, as -l does. In the prompt, +<name> searches with a preset. bfind presets set <name> <words...> saves one, as --save-preset <name> saves a command line.',
      default: {},
      additionalProperties: false,
    }),
    defaultPreset: Type.String({
      description:
        'Options and their values, as a preset has them, that every search starts from: what is typed and the presets named win over them, and values of a list add up. Empty: nothing. bfind presets default <words...> sets it.',
      default: '',
    }),
    maxResults: Type.Integer({
      description: 'The maximum number of search results to display. Set to zero to disable.',
      default: 0,
    }),
  },
  { default: {} }
)

export type Config = Static<typeof ConfigSchema>

export const configFile = new BfindConfigFile(ConfigSchema, CONFIG_FILEPATH, {
  history: { dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX },
})

const INDEX_CONFIG_KEYS = [
  'rootdirs',
  'rootdirsIncludePATH',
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
  'caseInsensitive',
] as const satisfies (keyof Config)[]

/** The settings that decide what the index holds: when one changes, the index is out of date. */
export function indexedConfig(config: Config): Pick<Config, (typeof INDEX_CONFIG_KEYS)[number]> {
  return pick(config, INDEX_CONFIG_KEYS)
}
