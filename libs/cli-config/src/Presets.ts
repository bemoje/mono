import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { PresetsConfig } from './types/PresetsConfig'
import type { PresetsConfigFile } from './types/PresetsConfigFile'
import type { PresetsSettings } from './internal/PresetsSettings'
import { isOfTheConfig } from './internal/isOfTheConfig'
import { namesProblem } from './internal/namesProblem'
import { readPresetLine } from './internal/readPresetLine'
import { toError } from '@bemoje/fn/toError'

/**
 * The presets of a config: options with their values, saved by name, and a default preset that every run starts from.
 * A preset is read where it is named, as if its words were typed there, and may name others.
 */
export class Presets {
  /** where the presets are kept */
  readonly configFile: PresetsConfigFile
  /** what the app says of them */
  readonly settings: PresetsSettings

  constructor(configFile: PresetsConfigFile, settings: PresetsSettings) {
    this.configFile = configFile
    this.settings = settings
  }

  /**
   * The options of the default preset, then those given, each that names presets followed by what those hold. The
   * names that are given stay; those in a preset are replaced by what they name. Throws for a name that is no preset,
   * for a preset that cannot be read and for one that names itself.
   */
  expand(given: readonly GivenOption[], config: PresetsConfig = this.configFile.load()): GivenOption[] {
    return [
      ...this.optionsOfLine('The defaultPreset', config.defaultPreset, config, []),
      ...given.flatMap((entry) => {
        return isNaming(entry) ? [entry, ...this.optionsNamedBy(entry, config)] : [entry]
      }),
    ]
  }

  /** Throws for the first preset that cannot be read with what it names, the default one first. */
  assertValid(config: PresetsConfig = this.configFile.load()): void {
    this.expand([], config)
    for (const name of Object.keys(config.presets)) {
      this.optionsOfPreset(name, config, [])
    }
  }

  /** The config, or one without a preset for a config file that is not valid: for the help. */
  configIfReadable(): PresetsConfig {
    try {
      return this.configFile.load()
    } catch (error) {
      const failure = toError(error)
      if (!isOfTheConfig(failure)) {
        throw failure
      }
      return { presets: {}, defaultPreset: '' }
    }
  }

  private optionsNamedBy(named: GivenOption, config: PresetsConfig): GivenOption[] {
    const problem = namesProblem(named, Object.keys(config.presets))
    if (problem) {
      throw new Error(problem)
    }
    return named.values.flatMap((name) => {
      return this.optionsOfPreset(name, config, [])
    })
  }

  // `path` has the presets that name this one, the outermost first
  private optionsOfPreset(name: string, config: PresetsConfig, path: readonly string[]): GivenOption[] {
    if (path.includes(name)) {
      const cycle = [...path.slice(path.indexOf(name)), name]
      throw new Error(`The preset ${name} names itself: ${cycle.join(' > ')}.`)
    }
    return this.optionsOfLine(`The preset ${name}`, config.presets[name], config, [...path, name])
  }

  private optionsOfLine(
    preset: string,
    line: string,
    config: PresetsConfig,
    path: readonly string[]
  ): GivenOption[] {
    const given = readPresetLine(preset, line, this.settings, Object.keys(config.presets))
    return given.flatMap((entry) => {
      return isNaming(entry)
        ? entry.values.flatMap((name) => {
            return this.optionsOfPreset(name, config, path)
          })
        : [entry]
    })
  }
}

function isNaming({ option }: GivenOption): boolean {
  return option.long === 'presets'
}
