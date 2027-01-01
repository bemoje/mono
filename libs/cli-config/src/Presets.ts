import type { Arguments } from '@bemoje/cli/Arguments'
import type { Command } from '@bemoje/cli/Command'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './internal/KeptPresets'
import type { Option } from '@bemoje/cli/Option'
import type { Options } from '@bemoje/cli/Options'
import type { PresetsConfig } from './types/PresetsConfig'
import type { PresetsSettings } from './types/PresetsSettings'
import type { WithOption } from './internal/WithOption'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import { addNamesOption } from './internal/addNamesOption'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { isConfigurable } from './internal/isConfigurable'
import { namesProblem } from './internal/namesProblem'
import { readPresetLine } from './internal/readPresetLine'
import { saveCommandLine } from './internal/saveCommandLine'

/**
 * The presets of a config: options of one command with their values, saved by name. A preset is read where it is named,
 * as if its words were typed there, and may name others. The default of `--presets` names those that a run starts from
 * when none is named.
 */
export class Presets {
  readonly #kept: KeptPresets
  #command?: ICommand

  constructor(file: () => ConfigFile<PresetsConfig>, settings: PresetsSettings) {
    this.#kept = { ...settings, file, presets: this }
  }

  /**
   * Gives a command the options `-p, --presets <names...>`, whose presets are read where they are named, and
   * `-s, --save-preset <name>`, which saves the options of the command line and runs nothing. One command only.
   */
  readonly addOn = <A extends Arguments, O extends Options, Subs extends SubCommands>(
    cmd: Command<A, O, Subs>
  ): Command<A, WithOption<WithOption<O, 'presets', string[]>, 'savePreset', string>, Subs> => {
    if (this.#command) {
      throw new Error(`The presets are those of the command ${this.#command.name}: not of ${cmd.name} too.`)
    }
    this.#command = cmd
    return addNamesOption(cmd)
      .addOption('-s, --save-preset <name>', {
        required: false,
        description: 'Save the command line as a preset, and run nothing.',
        action: (ctx) => {
          // it runs only when the option is given, and so with a value
          saveCommandLine(this.#kept, ctx.opts.savePreset as string, ctx)
        },
      })
      .expand((given) => {
        return this.expand(given)
      })
  }

  /** Those that a preset may hold: the configurable options of its command, `--presets` among them. */
  get options(): Option[] {
    return this.#command?.options.filter(isConfigurable) ?? []
  }

  /**
   * The options given, each that names presets followed by what those hold. When none names any, those that the default
   * of `--presets` names come first. The names that are given stay; those in a preset are replaced by what they name.
   * Throws for a name that is no preset, for a preset that cannot be read and for one that names itself.
   */
  expand(given: readonly GivenOption[], config: PresetsConfig = this.#load()): GivenOption[] {
    const byDefault = given.some(isNaming) ? [] : this.#namedByDefault(config)
    return [...byDefault, ...given].flatMap((entry) => {
      return isNaming(entry) ? [entry, ...this.#optionsNamedBy(entry, config)] : [entry]
    })
  }

  /** Throws for the first preset that cannot be read with what it names, those of the default first. */
  assertValid(config: PresetsConfig = this.#load()): void {
    this.expand([], config)
    for (const name of Object.keys(config.presets)) {
      this.#optionsOfPreset(name, config, [])
    }
  }

  /** The options of a line as it is written, names of presets kept. Errors begin with `what`. */
  read(what: string, line: string, config: PresetsConfig = this.#load()): GivenOption[] {
    const settings = { options: this.options, hintFor: this.#kept.hintFor, command: this.#commandName() }
    return readPresetLine(what, line, settings, Object.keys(config.presets))
  }

  #load(): PresetsConfig {
    return this.#kept.file().load()
  }

  #namedByDefault(config: PresetsConfig): GivenOption[] {
    const option = this.options.find(({ long }) => {
      return long === 'presets'
    })
    const names = option?.defaultValue as string[] | undefined
    if (!option || !names?.length) {
      return []
    }
    const naming = { option, rawName: '--presets', isNegated: false, values: [...names] }
    const problem = namesProblem(naming, Object.keys(config.presets))
    if (problem) {
      throw new Error(`The default of --presets cannot be read: ${problem}`)
    }
    return [naming]
  }

  #optionsNamedBy(named: GivenOption, config: PresetsConfig): GivenOption[] {
    const problem = namesProblem(named, Object.keys(config.presets))
    if (problem) {
      throw new Error(problem)
    }
    return named.values.flatMap((name) => {
      return this.#optionsOfPreset(name, config, [])
    })
  }

  // `path` has the presets that name this one, the outermost first
  #optionsOfPreset(name: string, config: PresetsConfig, path: readonly string[]): GivenOption[] {
    if (path.includes(name)) {
      const cycle = [...path.slice(path.indexOf(name)), name]
      throw new Error(`The preset ${name} names itself: ${cycle.join(' > ')}.`)
    }
    return this.read(`The preset ${name}`, config.presets[name], config).flatMap((entry) => {
      return isNaming(entry)
        ? entry.values.flatMap((named) => {
            return this.#optionsOfPreset(named, config, [...path, name])
          })
        : [entry]
    })
  }

  // with the name of the root
  #commandName(): string {
    const root = this.#command && getCommandAndAncestors(this.#command).at(-1)?.name
    return root ? `${root} presets` : 'presets'
  }
}

function isNaming({ option }: GivenOption): boolean {
  return option.long === 'presets'
}
