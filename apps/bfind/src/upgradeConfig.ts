import type { GivenOption } from '@bemoje/cli/GivenOption'
import { IGNORE_LISTS_OF_BEFORE } from './IGNORE_LISTS_OF_BEFORE'
import type { PresetsPlugin } from '@bemoje/cli-config/PresetsPlugin'
import type { cli as bfind } from './cli'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { isStringArray } from '@bemoje/is/isStringArray'
import { isWindows } from '@bemoje/os/isWindows'
import { movedIgnoreListsOf } from './movedIgnoreListsOf'
import { omit } from 'es-toolkit/object/omit'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { pick } from 'es-toolkit/object/pick'
import { pickBy } from 'es-toolkit/object/pickBy'
import { toError } from '@bemoje/fn/toError'
import { union } from 'es-toolkit/array/union'

// Settings that there are no longer, with nothing in their place
const REMOVED_SETTINGS = ['relativeAtGitRoot', 'defaultActions'] as const

// The settings that are options of `bfind index` now, by the names of those
const INDEX_SETTINGS = ['rootdirs', 'rootdirsIncludePath', 'printScanErrors', 'printScanIgnored'] as const

// What the glob lists of before held where a config did not set them
const GLOB_LISTS_BY_DEFAULT = {
  ignoreDirnamesGlob: [
    '.git',
    'node_modules',
    '{.,}coverage',
    '{.,}cache',
    '{.,}dist',
    'AppData',
    'Application Data',
  ],
  ignoreDirpathsGlob: isWindows()
    ? ['?:/$Recycle.Bin', '?:/ProgramData', '?:/System Volume Information', '?:/Recovery']
    : [],
} as const

// The settings that are options of `bfind search` now, by the names of those
const SEARCH_SETTINGS = [
  'caseInsensitive',
  'maxPromptResults',
  'contentSearchMaxSizeMb',
  'reindexAfterMinutes',
] as const

// The settings that are not named as their options
const SETTINGS_NAMED_APART: Readonly<Record<string, string>> = {
  rootdirsIncludePath: 'rootdirsIncludePATH',
  maxPromptResults: 'maxResults',
  contentSearchMaxSizeMb: 'contentSearchMaxSizeMB',
}

type Content = Record<string, unknown>

/**
 * Makes a config of the shape before into that of now: each setting of the index becomes a default of `bfind index`,
 * each of the search and the words of the default preset those of `bfind search`. What is the default of bfind already
 * is not kept, and a default that the config has wins. The ignore lists become one of globs and one of regexes: where
 * one cannot, they are kept aside, for the check of the config to refuse it. Throws for a default preset that cannot
 * be read.
 */
export function upgradeConfig(content: unknown, cli: typeof bfind): unknown {
  if (!isPlainObject(content)) {
    return content
  }
  const kept: Content = omit(content as Content, REMOVED_SETTINGS)
  return withIgnoreListsMoved(withSettingsMoved(kept, cli), cli)
}

function withSettingsMoved(kept: Content, cli: typeof bfind): Content {
  const oldSettings = [...[...INDEX_SETTINGS, ...SEARCH_SETTINGS].map(settingOf), 'defaultPreset'].filter(
    (setting) => {
      return Object.hasOwn(kept, setting)
    }
  )
  if (!oldSettings.length) {
    return kept
  }
  const { index, search } = cli.commands
  const { withDefaultsOf } = cli.plugins.config
  const ofIndex = withDefaultsOf(omit(kept, oldSettings), index, valuesIn(kept, INDEX_SETTINGS))
  const ofSearch = {
    ...valuesIn(kept, SEARCH_SETTINGS),
    ...defaultPresetValuesIn(kept, cli.plugins.config.presetsOf(search).ofLines),
  }
  return withDefaultsOf(ofIndex, search, ofSearch)
}

// The lists are at the top, as they were first, or under the defaults of the
// index, which go first
function withIgnoreListsMoved(content: Content, cli: typeof bfind): Content {
  const { index } = cli.commands
  const key = defaultsKeyOf(index)
  const defaults = isPlainObject(content.defaults) ? (content.defaults as Content) : {}
  const part = isPlainObject(defaults[key]) ? (defaults[key] as Content) : {}
  const lists: Content = { ...pick(content, IGNORE_LISTS_OF_BEFORE), ...pick(part, IGNORE_LISTS_OF_BEFORE) }
  if (!Object.keys(lists).length) {
    return content
  }
  const rest = omit(content, IGNORE_LISTS_OF_BEFORE)
  // a config that has the list of now has said what it holds
  const hasGlobLists = Object.keys(lists).some((name) => {
    return name.endsWith('Glob')
  })
  const filled = hasGlobLists && part.ignore === undefined ? { ...GLOB_LISTS_BY_DEFAULT, ...lists } : lists
  // those at the top alone are of the first layout
  const namesAtTop = IGNORE_LISTS_OF_BEFORE.filter((name) => {
    return Object.hasOwn(content, name) && !Object.hasOwn(part, name)
  })
  const { ignore, ignoreRegex, problems } = movedIgnoreListsOf(filled, { namesAtTop })
  const moved: Content = problems.length
    ? {}
    : {
        ...(hasGlobLists && { ignore: addedTo(part.ignore, ignore) }),
        ...(ignoreRegex.length > 0 && { ignoreRegex: addedTo(part.ignoreRegex, ignoreRegex) }),
      }
  const own = omit(part, [...IGNORE_LISTS_OF_BEFORE, ...Object.keys(moved)])
  const { [key]: _part, ...others } = defaults
  // a part that is no object stays as it is, for the check to tell of
  const withoutLists = isPlainObject(defaults[key])
    ? { ...rest, defaults: Object.keys(own).length ? { ...others, [key]: own } : others }
    : rest
  // nothing is written of a config with a mistake, which the check says one is
  return problems.length
    ? { ...withoutLists, unmovedIgnoreLists: { lists: filled, namesAtTop } }
    : cli.plugins.config.withDefaultsOf(withoutLists, index, moved)
}

// what is no list stays as it is, for the check of the config to tell of
function addedTo(own: unknown, moved: string[]): unknown {
  if (own === undefined) {
    return moved
  }
  return isStringArray(own) ? union(own, moved) : own
}

function settingOf(name: string): string {
  return SETTINGS_NAMED_APART[name] ?? name
}

// each as it is: what is wrong with one is told where the config is checked
function valuesIn(content: Content, names: readonly string[]): Content {
  return Object.fromEntries(
    names.map((name) => {
      return [name, content[settingOf(name)]]
    })
  )
}

function defaultPresetValuesIn(content: Content, ofLines: PresetsPlugin['ofLines']): Content {
  const { defaultPreset: line } = content
  return line === undefined || line === '' ? {} : optionValuesOf(readDefaultPreset(line, content, ofLines))
}

// When an option is said by the line and by a preset that it names, the preset
// would win over a default: then the presets are read in, and not named
function readDefaultPreset(
  line: unknown,
  { presets: lines }: Content,
  ofLines: PresetsPlugin['ofLines']
): GivenOption[] {
  try {
    if (typeof line !== 'string') {
      throw new TypeError('The defaultPreset is no text.')
    }
    const presetLines = isPlainObject(lines)
      ? (pickBy(lines as Content, (preset) => {
          return typeof preset === 'string'
        }) as Record<string, string>)
      : {}
    const { read, expand } = ofLines(presetLines)
    const given = read('The defaultPreset', line)
    if (!given.some(isNaming)) {
      return given
    }
    const expanded = expand(given)
    const isSaidTwice = expanded.some((entry) => {
      return (
        !given.includes(entry) &&
        given.some((own) => {
          return !isNaming(own) && own.option.name === entry.option.name
        })
      )
    })
    return isSaidTwice
      ? expanded.filter((entry) => {
          return !isNaming(entry)
        })
      : given
  } catch (error) {
    throw asErrorOfConfig(toError(error))
  }
}

// as one of what the config holds, which the commands that mend it go on after
function asErrorOfConfig(failure: Error): Error {
  const message = failure.message.startsWith('The defaultPreset')
    ? failure.message
    : `The defaultPreset cannot be read: ${failure.message}`
  return new Error(message, { cause: new SyntaxError(message, { cause: failure }) })
}

function isNaming({ option }: GivenOption): boolean {
  return option.long === 'presets'
}
