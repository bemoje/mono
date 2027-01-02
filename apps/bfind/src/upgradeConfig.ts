import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import { IGNORE_LISTS_OF_BEFORE } from './IGNORE_LISTS_OF_BEFORE'
import { IGNORE_LISTS_SHIPPED_BEFORE } from './IGNORE_LISTS_SHIPPED_BEFORE'
import type { PresetsPlugin } from '@bemoje/cli-config/PresetsPlugin'
import type { cli as bfind } from './cli'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { isStringArray } from '@bemoje/is/isStringArray'
import { movedIgnoreListsOf } from './movedIgnoreListsOf'
import { movedSearchGiven } from './movedSearchGiven'
import { movedSearchLine } from './movedSearchLine'
import { NOT_MOVED } from './unmovedSearchValuesIn'
import type { UnmovedSearchValue } from './unmovedSearchValuesIn'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { mapValues } from 'es-toolkit/object/mapValues'
import { omit } from 'es-toolkit/object/omit'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { pick } from 'es-toolkit/object/pick'
import { pickBy } from 'es-toolkit/object/pickBy'
import { readOptions } from '@bemoje/cli/readOptions'
import { toError } from '@bemoje/fn/toError'
import { withRootdirsMoved } from './withRootdirsMoved'
import { union } from 'es-toolkit/array/union'
import { writtenWordsOf } from '@bemoje/cli-config/writtenWordsOf'

// Settings that there are no longer, with nothing in their place
const REMOVED_SETTINGS = ['relativeAtGitRoot', 'defaultActions'] as const

// The settings that are options of `bfind index` now, by the names of those
const INDEX_SETTINGS = ['include', 'includePATH', 'printScanErrors', 'printScanIgnored'] as const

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
  include: 'rootdirs',
  includePATH: 'rootdirsIncludePATH',
  maxPromptResults: 'maxResults',
  contentSearchMaxSizeMb: 'contentSearchMaxSizeMB',
}

// The settings of a config of before, which were all at its top
const TOP_SETTINGS_OF_BEFORE = [
  ...[...INDEX_SETTINGS, ...SEARCH_SETTINGS].map(settingOf),
  ...IGNORE_LISTS_OF_BEFORE,
  ...REMOVED_SETTINGS,
  'defaultPreset',
] as const

type Content = Record<string, unknown>

/**
 * Makes a config of the shape before into that of now: each setting of the index becomes a default of `bfind index`,
 * each of the search and the words of the default preset those of `bfind search`. What is the default of bfind already
 * is not kept, and a default that the config has wins. The root directories of before are the includes of now. An
 * empty default of `--presets` of bfind itself, which has no such option, is taken out. The ignore lists become one of
 * globs and one of regexes, with those that bfind shipped before where a config of before names none of its own: where
 * one cannot, they are kept aside, for the check of the config to refuse it, and so is a value of the search that
 * nothing written now finds the same by, which stays where it is. Throws for a default preset that cannot be read.
 */
export function upgradeConfig(content: unknown, cli: typeof bfind): unknown {
  if (!isPlainObject(content)) {
    return content
  }
  const { search } = cli.commands
  const present = withoutEmptyPresets(omit(content as Content, REMOVED_SETTINGS), defaultsKeyOf(cli))
  const kept = withSearchPresetsMoved(withRootdirsMoved(present, cli), search)
  const moved = withSearchDefaultsMoved(withSettingsMoved(kept, cli), search)
  return withIgnoreListsMoved(moved, cli, { isOfBefore: isConfigOfBefore(content as Content, cli) })
}

// A config of before has what none of now has: a setting at the top, the one
// list of presets, or a name of before under a command
function isConfigOfBefore(content: Content, cli: typeof bfind): boolean {
  const { index, search } = cli.commands
  const presets = isPlainObject(content.presets) ? Object.values(content.presets as Content) : []
  const hasAny = (part: Content, names: readonly string[]) => {
    return names.some((name) => {
      return Object.hasOwn(part, name)
    })
  }
  return (
    hasAny(content, TOP_SETTINGS_OF_BEFORE) ||
    hasAny(partOfDefaults(content, index), IGNORE_LISTS_OF_BEFORE) ||
    hasAny(partOfDefaults(content, search), OPTIONS_OF_BEFORE) ||
    presets.some((line) => {
      return typeof line === 'string'
    }) ||
    withRootdirsMoved(content, cli) !== content
  )
}

// It has none where the part is no object, which the check of the config tells
// of
function partOfDefaults({ defaults }: Content, cmd: ICommand): Content {
  const part = isPlainObject(defaults) ? (defaults as Content)[defaultsKeyOf(cmd)] : undefined
  return isPlainObject(part) ? (part as Content) : {}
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
  const unmoved: UnmovedSearchValue[] = []
  const moved = mapValues(ofSearch as Content, (line, name) => {
    const isOfBefore = typeof line === 'string' && (isOneList || givesOptionOfBefore(line, search))
    if (!isOfBefore) {
      return line
    }
    const ofLine = movedSearchLine(line, { search, presetNames })
    const place = ['presets', key, name as string]
    unmoved.push(
      ...ofLine.unwritable.map((value) => {
        return { place, value }
      })
    )
    return ofLine.line
  })
  return withUnmoved({ ...content, presets: isOneList ? moved : { ...lines, [key]: moved } }, unmoved)
}

// kept aside for the check of the config, which refuses what has them
function withUnmoved(content: Content, unmoved: readonly UnmovedSearchValue[]): Content {
  const { unmovedSearchValues = [] } = content as { unmovedSearchValues?: UnmovedSearchValue[] }
  return unmoved.length ? { ...content, unmovedSearchValues: [...unmovedSearchValues, ...unmoved] } : content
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
  const ofGiven = movedSearchGiven(given, { search, isArgumentAllowed: false })
  if (ofGiven.unwritable.length) {
    const unmoved = ofGiven.unwritable.map((value) => {
      const name = ofBefore.find((candidate) => {
        return (part[candidate] as string[]).includes(value)
      })!
      return { place: ['defaults', key, name], value }
    })
    return withUnmoved(content, unmoved)
  }
  const moved = optionValuesOf(ofGiven.moved)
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
function withIgnoreListsMoved(
  content: Content,
  cli: typeof bfind,
  { isOfBefore }: { isOfBefore: boolean }
): Content {
  const key = defaultsKeyOf(cli.commands.index)
  const defaults = isPlainObject(content.defaults) ? (content.defaults as Content) : {}
  const part = partOfDefaults(content, cli.commands.index)
  const lists: Content = { ...pick(content, IGNORE_LISTS_OF_BEFORE), ...pick(part, IGNORE_LISTS_OF_BEFORE) }
  // a config that has the list of now has said what it holds
  const filled = isOfBefore && part.ignore === undefined ? { ...IGNORE_LISTS_SHIPPED_BEFORE, ...lists } : lists
  if (!Object.keys(filled).length) {
    return content
  }
  const rest = omit(content, IGNORE_LISTS_OF_BEFORE)
  const hasGlobLists = Object.keys(filled).some((name) => {
    return name.endsWith('Glob')
  })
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
    : withListsSet(withoutLists, key, moved)
}

// Also an empty list, which is the default and would else be left out: a
// config that says to ignore nothing goes on saying so
function withListsSet(content: Content, key: string, lists: Content): Content {
  const { defaults = {} } = content
  if (!isPlainObject(defaults) || !Object.keys(lists).length) {
    return content
  }
  const { [key]: part = {} } = defaults as Content
  return isPlainObject(part)
    ? { ...content, defaults: { ...(defaults as Content), [key]: { ...(part as Content), ...lists } } }
    : content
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

// What the default preset said of the search. Its globs without an option and
// those of the presets read in become ones of --glob: a default holds options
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
    const line = typeof written === 'string' ? movedDefaultLine(written, { search, presetNames }) : written
    const given = readDefaultPreset(line, content, ofLines)
    const { moved, unwritable } = movedSearchGiven(given, { search, isArgumentAllowed: false })
    assertNoneUnwritable(unwritable)
    return optionValuesOf(moved)
  } catch (error) {
    throw asErrorOfConfig(toError(error))
  }
}

function movedDefaultLine(
  written: string,
  settings: { search: ICommand; presetNames: readonly string[] }
): string {
  const { line, unwritable } = movedSearchLine(written, { ...settings, isDefault: true })
  assertNoneUnwritable(unwritable)
  return line
}

function assertNoneUnwritable([value]: readonly string[]): void {
  if (value !== undefined) {
    throw new Error(`The defaultPreset has ${value}, ${NOT_MOVED}`)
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
