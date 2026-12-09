import { CONFIG_FILEPATH } from './constants'
import { ConfigFile } from '@bemoje/config/ConfigFile'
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
      description: 'The root directories which should be indexed for search.',
      default: defaultRootdirs(),
    }),
    ignoreDirpaths: Type.Array(Type.String(), {
      description: 'Directory path regex to ignore when indexing.',
      default: [
        String.raw`\/\.git`,
        String.raw`\/node_modules$`,
        String.raw`\/\.?coverage$`,
        String.raw`\/\.?cache$`,
        String.raw`\/\.?dist$`,
        ...(isWindows()
          ? [
              String.raw`^\w:\/\$Recycle\.Bin$`,
              String.raw`^\w:\/ProgramData$`,
              String.raw`^\w:\/System Volume Information$`,
              String.raw`^\w:\/Recovery$`,
              String.raw`^\w:\/Users\/\w+\/AppData$`,
              String.raw`^\w:\/Users\/\w+\/Application Data$`,
            ]
          : []),
      ],
    }),
    ignoreFilepaths: Type.Array(Type.String(), {
      description: 'File path regex to ignore when indexing.',
      default: [],
    }),
    ignoreFileExtensions: Type.Array(Type.String(), {
      description: 'File extensions to ignore when indexing.',
      default: [
        '.tfm',
        '.vf',
        '.peak',
        '.reapeaks',
        '.rpp-bak',
        '.htf',
        '.pfb',
        '.cdf-ms',
        '.mkii',
        '.manifest',
        '.lbx',
        '.eps',
        '.pyc',
        '.tikz',
        '.pfm',
        '.pyi',
        '.mui',
        '.mkiv',
        '.jar',
        '.unity3d',
        '.cat',
        '.mf',
        '.xrm-ms',
        '.sty',
        '.rst',
        '.enc',
        '.pak',
        '.sip',
        '.tff',
        '.ttf',
        '.mum',
        '.tga',
        '.wmf',
        '.etl',
        '.bin',
        '.dll',
        '.inf',
        '.bak',
        '.inf_loc',
        '.fd',
        '.tlpobj',
        '.afm',
        '.dtx',
        '.ini',
        '.otf',
        '.ins',
        '.def',
        '.dat',
        '.map',
        '.ldf',
        '.cls',
      ],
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

export const configFile = new ConfigFile(ConfigSchema, CONFIG_FILEPATH)

/** The settings that decide what the index holds: when one changes, the index is out of date. */
export function indexedConfig(config: Config): Pick<Config, (typeof INDEX_CONFIG_KEYS)[number]> {
  return pick(config, INDEX_CONFIG_KEYS)
}

const INDEX_CONFIG_KEYS = [
  'rootdirs',
  'ignoreDirpaths',
  'ignoreFilepaths',
  'ignoreFileExtensions',
  'caseInsensitive',
] as const satisfies (keyof Config)[]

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
