import { Command } from '@bemoje/cli/Command'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import type { Presets } from '@bemoje/cli-config/Presets'
import type { PresetsConfig } from '@bemoje/cli-config/PresetsConfig'
import { addIndexOptions } from './actions/buildIndex/addIndexOptions'
import { addSearchOptions } from './actions/search/addSearchOptions'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { omit } from 'es-toolkit/object/omit'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { pickBy } from 'es-toolkit/object/pickBy'
import { toError } from '@bemoje/fn/toError'

// Settings that there are no longer, with nothing in their place
const REMOVED_SETTINGS = ['relativeAtGitRoot', 'defaultActions'] as const

// The one setting of the index that is not named as its option
const SETTINGS_NAMED_APART: Readonly<Record<string, string>> = { rootdirsIncludePath: 'rootdirsIncludePATH' }

type Content = Record<string, unknown>

/**
 * Makes a config of the shape before into that of now: each setting of the index becomes a default of `bfind index`,
 * and the words of the default preset those of `bfind search`. What is the default of bfind already is not kept, and a
 * default that the config has wins. Throws for a default preset that cannot be read.
 */
export function upgradeConfig(content: unknown, app: { cli: ICommand; presets?: Presets }): unknown {
  if (!isPlainObject(content)) {
    return content
  }
  const kept: Content = omit(content as Content, REMOVED_SETTINGS)
  // of new commands: those of the app may have the defaults of a config
  const indexOptions = addIndexOptions(new Command('index')).options.filter(({ builtin }) => {
    return !builtin
  })
  const oldSettings = [...indexOptions.map(settingOf), 'defaultPreset'].filter((setting) => {
    return Object.hasOwn(kept, setting)
  })
  if (!oldSettings.length) {
    return kept
  }
  const moved = {
    [defaultsKeyOf(app.cli.commands.index)]: indexDefaultsIn(kept, indexOptions),
    // the config of bfind takes presets
    [defaultsKeyOf(app.cli.commands.search)]: searchDefaultsIn(kept, app.presets!),
  }
  return withDefaults(omit(kept, oldSettings), moved)
}

function settingOf({ name }: Option): string {
  return SETTINGS_NAMED_APART[name] ?? name
}

// each as it is: what is wrong with one is told where the config is checked
function indexDefaultsIn(content: Content, options: readonly Option[]): Content {
  return Object.fromEntries(
    options.flatMap((option): [string, unknown][] => {
      const value = content[settingOf(option)]
      return value === undefined || isDeveloperDefault(value, option) ? [] : [[option.name, value]]
    })
  )
}

function searchDefaultsIn(content: Content, presets: Presets): Content {
  const { defaultPreset: line } = content
  if (line === undefined || line === '') {
    return {}
  }
  const values = optionValuesOf(readDefaultPreset(line, content, presets))
  const options = addSearchOptions(new Command('search')).options
  return pickBy(values as Content, (value, name) => {
    const option = options.find((own) => {
      return own.name === name
    })
    return value !== undefined && !(option && isDeveloperDefault(value, option))
  })
}

// When an option is said by the line and by a preset that it names, the preset
// would win over a default: then the presets are read in, and not named
function readDefaultPreset(line: unknown, { presets: lines }: Content, presets: Presets): GivenOption[] {
  try {
    if (typeof line !== 'string') {
      throw new TypeError('The defaultPreset is no text.')
    }
    const config: PresetsConfig = {
      presets: isPlainObject(lines)
        ? (pickBy(lines as Content, (preset) => {
            return typeof preset === 'string'
          }) as PresetsConfig['presets'])
        : {},
    }
    const given = presets.read('The defaultPreset', line, config)
    if (!given.some(isNaming)) {
      return given
    }
    const expanded = presets.expand(given, config)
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

// a flag without a default is off
function isDeveloperDefault(value: unknown, { type, defaultValue }: Option): boolean {
  return isEqual(value, defaultValue ?? (type === 'boolean' ? false : undefined))
}

// What the config has already wins. What is no object is left as it is, and
// told of where the config is checked
function withDefaults(content: Content, moved: Record<string, Content>): Content {
  const { defaults = {} } = content
  if (!isPlainObject(defaults)) {
    return content
  }
  const merged: Content = { ...(defaults as Content) }
  for (const [key, values] of Object.entries(moved)) {
    const own = merged[key] ?? {}
    if (Object.keys(values).length && isPlainObject(own)) {
      merged[key] = { ...values, ...(own as Content) }
    }
  }
  return { ...content, defaults: merged }
}
