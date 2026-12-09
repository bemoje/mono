import { CONFIG_FILEPATH } from './constants'
import { CONFIG_HISTORY_DIRPATH } from './constants'
import { ConfigFile } from '@bemoje/config/ConfigFile'
import { ConfigHistory } from '@bemoje/config/ConfigHistory'
import type { Static } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { isLinux } from '@bemoje/os/isLinux'
import { isOSX } from '@bemoje/os/isOSX'
import { isWindows } from '@bemoje/os/isWindows'
import { pick } from 'es-toolkit'
import upath from 'upath'

const ConfigSchema = Type.Object(
  {
    rootdirs: Type.Array(Type.String(), {
      description: 'The directories to index: each a path, or else a glob.',
      default: defaultRootdirs(),
    }),
    ignoreDirpathsRegex: ignores('directory paths', 'Regexes', []),
    ignoreDirpathsGlob: ignores(
      'directory paths',
      'Globs',
      isWindows()
        ? [
            '?:/$Recycle.Bin',
            '?:/ProgramData',
            '?:/System Volume Information',
            '?:/Recovery',
            '?:/Users/*/AppData',
            '?:/Users/*/Application Data',
          ]
        : []
    ),
    ignoreDirnamesRegex: ignores('directory names', 'Regexes', []),
    ignoreDirnamesGlob: ignores('directory names', 'Globs', [
      '.git',
      'node_modules',
      '{.,}coverage',
      '{.,}cache',
      '{.,}dist',
    ]),
    ignoreFilepathsRegex: ignores('file paths', 'Regexes', []),
    ignoreFilepathsGlob: ignores('file paths', 'Globs', []),
    ignoreFilenamesRegex: ignores('file names', 'Regexes', []),
    ignoreFilenamesGlob: ignores('file names', 'Globs', []),
    ignoreFileExtensionsRegex: ignores('file extensions (without the dot)', 'Regexes', []),
    ignoreFileExtensionsGlob: ignores('file extensions (without the dot)', 'Globs', [
      'tfm',
      'vf',
      'peak',
      'reapeaks',
      'rpp-bak',
      'htf',
      'pfb',
      'cdf-ms',
      'mkii',
      'manifest',
      'lbx',
      'eps',
      'pyc',
      'tikz',
      'pfm',
      'pyi',
      'mui',
      'mkiv',
      'jar',
      'unity3d',
      'cat',
      'mf',
      'xrm-ms',
      'sty',
      'rst',
      'enc',
      'pak',
      'sip',
      'tff',
      'ttf',
      'mum',
      'tga',
      'wmf',
      'etl',
      'bin',
      'dll',
      'inf',
      'bak',
      'inf_loc',
      'fd',
      'tlpobj',
      'afm',
      'dtx',
      'ini',
      'otf',
      'ins',
      'def',
      'dat',
      'map',
      'ldf',
      'cls',
    ]),
    ignoreTypes: Type.Array(Type.String(), {
      description: 'File types to ignore when indexing: bfind config types lists them.',
      default: [],
    }),
    types: Type.Record(Type.String(), Type.Array(Type.String()), {
      description:
        'File types of your own, each a name and globs of the file name. One of a name that is built in replaces it, and [] removes it.',
      default: {},
    }),
    caseInsensitive: Type.Boolean({
      description: 'Whether or not to ignore case when searching file paths.',
      default: !!isWindows(),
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
    maxResults: Type.Integer({
      description: 'The maximum number of search results to display. Set to zero to disable.',
      default: 0,
    }),
  },
  { default: {} }
)

export type Config = Static<typeof ConfigSchema>

export const configFile = new ConfigFile(ConfigSchema, CONFIG_FILEPATH, {
  history: new ConfigHistory(CONFIG_HISTORY_DIRPATH),
})

/** The settings that decide what the index holds: when one changes, the index is out of date. */
export function indexedConfig(config: Config): Pick<Config, (typeof INDEX_CONFIG_KEYS)[number]> {
  return pick(config, INDEX_CONFIG_KEYS)
}

const INDEX_CONFIG_KEYS = [
  'rootdirs',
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
  'ignoreTypes',
  'types',
  'caseInsensitive',
] as const satisfies (keyof Config)[]

function ignores(what: string, kind: 'Regexes' | 'Globs', defaults: string[]) {
  return Type.Array(Type.String(), {
    description: `${kind} of ${what} to ignore when indexing.`,
    default: defaults,
  })
}

function defaultRootdirs(): string[] {
  if (isWindows()) {
    // The drives that exist: A:/ to Z:/
    return [upath.normalizeSafe('C:/')]
  }
  if (isLinux()) {
    return ['/media', '/usr', '/home']
  }
  if (isOSX()) {
    return ['/Users', '/Applications']
  }
  return [upath.parse(process.cwd()).root]
}
