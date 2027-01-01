import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { CONFIG_HISTORY_MAX } from './constants'
import { BfindConfigStore } from './BfindConfigStore'
import { ConfigFile } from '@bemoje/config/ConfigFile'
import { JsonFileStore } from '@bemoje/config/JsonFileStore'
import { JsonFileStoreWithSchema } from '@bemoje/config/JsonFileStoreWithSchema'
import { TypeBoxValidator } from '@bemoje/config/TypeBoxValidator'
import { DirectoryHistory } from '@bemoje/config/DirectoryHistory'
import type { Static } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'
import { isWindows } from '@bemoje/os/isWindows'
import { pick } from 'es-toolkit/object/pick'
import { presetSettings } from '@bemoje/cli-config/presetSettings'
import upath from 'upath'

export const ConfigSchema = Type.Object(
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
    ...presetSettings,
    maxResults: Type.Integer({
      description: 'The maximum number of search results to display. Set to zero to disable.',
      default: 0,
    }),
  },
  { default: {} }
)

export type Config = Static<typeof ConfigSchema>

const file = new JsonFileStore<Config>(CONFIG_FILEPATH)

export const configFile = new ConfigFile({
  store: new BfindConfigStore(new JsonFileStoreWithSchema(file, ConfigSchema)),
  validator: new TypeBoxValidator(ConfigSchema),
  history: new DirectoryHistory(CONFIG_HISTORY_DIRPATH, { max: CONFIG_HISTORY_MAX }),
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
