import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import { IGNORE_LISTS_OF_BEFORE } from './IGNORE_LISTS_OF_BEFORE'
import type { PresetsPlugin } from '@bemoje/cli-config/PresetsPlugin'
import type { cli as bfind } from './cli'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { isStringArray } from '@bemoje/is/isStringArray'
import { isWindows } from '@bemoje/os/isWindows'
import { movedIgnoreListsOf } from './movedIgnoreListsOf'
import { movedSearchGiven } from './movedSearchGiven'
import { movedSearchLine } from './movedSearchLine'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { mapValues } from 'es-toolkit/object/mapValues'
import { omit } from 'es-toolkit/object/omit'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { pick } from 'es-toolkit/object/pick'
import { pickBy } from 'es-toolkit/object/pickBy'
import { readOptions } from '@bemoje/cli/readOptions'
import { toError } from '@bemoje/fn/toError'
import { union } from 'es-toolkit/array/union'
import { writtenWordsOf } from '@bemoje/cli-config/writtenWordsOf'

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

// The options of `bfind search` that are gone, which a default of it may name
const OPTIONS_OF_BEFORE = ['filepath', 'basename', 'text'] as const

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
 * is not kept, and a default that the config has wins. An empty default of `--presets` of bfind itself, which has no
 * such option, is taken out. The ignore lists become one of globs and one of regexes: where one cannot, they are kept
 * aside, for the check of the config to refuse it. Throws for a default preset that cannot be read.
 */
export function upgradeConfig(content: unknown, cli: typeof bfind): unknown {
  if (!isPlainObject(content)) {
    return content
  }
  const { search } = cli.commands
  const present = withoutEmptyPresets(omit(content as Content, REMOVED_SETTINGS), defaultsKeyOf(cli))
  const kept = withSearchPresetsMoved(present, search)
  return withIgnoreListsMoved(withSearchDefaultsMoved(withSettingsMoved(kept, cli), search), cli)
}

// A preset list of before is one list, of the search alone. Of one that is kept
// by command, a line that gives an option that is gone is of before too, in
// which `+name` is a text
function withSearchPresetsMoved(content: Content, search: ICommand): Content {
  const { presets } = content
  if (!isPlainObject(presets)) {
    return content
  }
  const lines = presets as Content
  const isOneList = !Object.values(lines).some(isPlainObject)
  const key = defaultsKeyOf(search)
  const ofSearch = isOneList ? lines : lines[key]
  if (!isPlainObject(ofSearch)) {
    return content
  }
  const presetNames = isOneList ? Object.keys(ofSearch as Content) : []
  const moved = mapValues(ofSearch as Content, (line) => {
    const isOfBefore = typeof line === 'string' && (isOneList || givesOptionOfBefore(line, search))
    return isOfBefore ? movedSearchLine(line, { search, presetNames }) : line
  })
  return { ...content, presets: isOneList ? moved : { ...lines, [key]: moved } }
}

function givesOptionOfBefore(line: string, search: ICommand): boolean {
  const names: readonly string[] = OPTIONS_OF_BEFORE
  return readOptions(writtenWordsOf(line), getCommandOptions(search)).given.some(({ option }) => {
    return names.includes(option.name)
  })
}

// A default of the search holds options only: each becomes a glob of --glob
function withSearchDefaultsMoved(content: Content, search: ICommand): Content {
  const key = defaultsKeyOf(search)
  const defaults = isPlainObject(content.defaults) ? (content.defaults as Content) : {}
  const part = isPlainObject(defaults[key]) ? (defaults[key] as Content) : {}
  const ofBefore = OPTIONS_OF_BEFORE.filter((name) => {
    return isStringArray(part[name])
  })
  if (!ofBefore.length) {
    return content
  }
  const given = ofBefore.map((name): GivenOption => {
    // there is one: the search has each still, to answer it with
    const option = getCommandOptions(search).find((own) => {
      return own.name === name
    })!
    return { option, rawName: `--${name}`, isNegated: false, values: part[name] as string[] }
  })
  const moved = optionValuesOf(movedSearchGiven(given, { search, isArgumentAllowed: false }))
  const added = mapValues(moved as Content, (values, name) => {
    return addedTo(part[name], values as string[])
  })
  return { ...content, defaults: { ...defaults, [key]: { ...omit(part, ofBefore), ...added } } }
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
    ...defaultPresetValuesIn(kept, { search, ofLines: cli.plugins.config.presetsOf(search).ofLines }),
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

// one with names is told of where the config is checked
function withoutEmptyPresets(content: Content, key: string): Content {
  const { defaults } = content
  const part = isPlainObject(defaults) ? (defaults as Content)[key] : undefined
  return isPlainObject(part) && isEqual((part as Content).presets, [])
    ? { ...content, defaults: { ...(defaults as Content), [key]: omit(part as Content, ['presets']) } }
    : content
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

// What the default preset said of the search: of its globs without an option and
// those of the presets read in, globs of --glob, as a default holds options only
function defaultPresetValuesIn(
  content: Content,
  { search, ofLines }: { search: ICommand; ofLines: PresetsPlugin['ofLines'] }
): Content {
  const { defaultPreset: written, presets } = content
  if (written === undefined || written === '') {
    return {}
  }
  const presetNames = isPlainObject(presets) ? Object.keys(presets as Content) : []
  try {
    const line =
      typeof written === 'string' ? movedSearchLine(written, { search, presetNames, isDefault: true }) : written
    const given = readDefaultPreset(line, content, ofLines)
    return optionValuesOf(movedSearchGiven(given, { search, isArgumentAllowed: false }))
  } catch (error) {
    throw asErrorOfConfig(toError(error))
  }
}

// When an option is said by the line and by a preset that it names, the preset
// would win over a default: then the presets are read in, and not named. A word
// with no option was refused, and stays so
function readDefaultPreset(
  line: unknown,
  { presets: lines }: Content,
  ofLines: PresetsPlugin['ofLines']
): GivenOption[] {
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
  const word = given.find(({ option }) => {
    return option.isArgument
  })?.values[0]
  if (word !== undefined) {
    throw new Error(`The defaultPreset has ${word}, which is no option nor the value of one.`)
  }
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
