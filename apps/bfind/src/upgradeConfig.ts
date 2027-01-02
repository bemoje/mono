import type { GivenOption } from '@bemoje/cli/GivenOption'
import { INDEXED_OPTION_NAMES } from './indexStore/INDEXED_OPTION_NAMES'
import type { PresetsPlugin } from '@bemoje/cli-config/PresetsPlugin'
import type { cli as bfind } from './cli'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { omit } from 'es-toolkit/object/omit'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { pickBy } from 'es-toolkit/object/pickBy'
import { toError } from '@bemoje/fn/toError'

// Settings that there are no longer, with nothing in their place
const REMOVED_SETTINGS = ['relativeAtGitRoot', 'defaultActions'] as const

// The settings that are options of `bfind index` now, by the names of those
const INDEX_SETTINGS = [...INDEXED_OPTION_NAMES, 'printScanErrors', 'printScanIgnored'] as const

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
 * such option, is taken out. Throws for a default preset that cannot be read.
 */
export function upgradeConfig(content: unknown, cli: typeof bfind): unknown {
  if (!isPlainObject(content)) {
    return content
  }
  const kept = withoutEmptyPresets(omit(content as Content, REMOVED_SETTINGS), defaultsKeyOf(cli))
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
