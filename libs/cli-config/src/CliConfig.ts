import type { Command } from '@bemoje/cli/Command'
import { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigStore } from '@bemoje/config/ConfigStore'
import type { DefaultValues } from './internal/DefaultValues'
import { DirectoryHistory } from '@bemoje/config/DirectoryHistory'
import type { ICommand } from '@bemoje/cli/ICommand'
import { JsonFileStore } from '@bemoje/config/JsonFileStore'
import { JsonFileStoreWithSchema } from '@bemoje/config/JsonFileStoreWithSchema'
import type { Options } from '@bemoje/cli/Options'
import { Presets } from './Presets'
import type { PresetsConfig } from './types/PresetsConfig'
import type { PresetsSettings } from './types/PresetsSettings'
import type { Static } from '@sinclair/typebox'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import type { TObject } from '@sinclair/typebox'
import type { TProperties } from '@sinclair/typebox'
import { Type } from '@sinclair/typebox'
import { TypeBoxValidator } from '@bemoje/config/TypeBoxValidator'
import { configCommand } from './internal/configCommand'
import { configurableCommandsOf } from './internal/configurableCommandsOf'
import { defaultProblemsOf } from './internal/defaultProblemsOf'
import { defaultValuesOf } from './internal/defaultValuesOf'
import { defaultsSchemaOf } from './internal/defaultsSchemaOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { isOfTheConfig } from './internal/isOfTheConfig'
import { presetSettings } from './internal/presetSettings'
import { presetsCommand } from './internal/presetsCommand'
import { readDefaultValues } from './internal/readDefaultValues'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'
import { withContentChecked } from './internal/withContentChecked'
import type * as example from '../examples/CliConfig.example'

type Features = {
  /** the config may set the default of any configurable option */
  defaults?: boolean
  /** the config keeps presets: their command, and the options of one command */
  presets?: PresetsSettings
}

type Settings<S extends TProperties> = {
  filepath: string
  /** the app's own, each with its default: for what the config holds that is no option of a command */
  settings?: S
  history: { dirpath: string; max?: number }
  /** wraps how the file is kept */
  store?: (kept: ConfigStore<object>) => ConfigStore<object>
  /**
   * makes what a config of an earlier shape says into the shape of now. It runs while the config loads, so it hands
   * the presets the config to read by
   */
  upgrade?: (content: unknown, app: { cli: ICommand; presets?: Presets }) => unknown
  /** what is wrong with a config that the schema allows, each with where it is: `'defaults/app search/dirs: ...'` */
  check?: (config: { defaults?: DefaultValues }, app: { cli: ICommand }) => string[]
}

// the settings are inferred as constants, and what is loaded is not one
type ConfigOf<S extends TProperties, F> = Static<TObject<{ -readonly [K in keyof S]: S[K] }>> &
  (F extends { defaults: true } ? { defaults: DefaultValues } : unknown) &
  (F extends { presets: PresetsSettings } ? PresetsConfig : unknown)

/**
 * The config file of a CLI, with what it takes of the features: the config command, defaults of the options of its
 * commands, and presets. The root command takes it as an add-on, and the command whose options the presets hold takes
 * that of the presets.
 *
 * With a config that is not valid, the help, the version, the config commands and those said to work without it do,
 * on the defaults of the app, and every other command fails with what is wrong with it.
 *
 * @see {@link example}
 */
export class CliConfig<S extends TProperties = {}, const F extends Features = {}> {
  /** nothing for an app that takes none */
  readonly presets: F extends { presets: PresetsSettings } ? Presets : undefined
  readonly #settings: Settings<S> & Features
  readonly #history: DirectoryHistory
  readonly #withoutConfig = new WeakSet<ICommand>()
  readonly #presets?: Presets
  #file?: ConfigFile<ConfigOf<S, F>>
  #failure?: Error

  constructor(settings: Settings<S> & Features & F) {
    this.#settings = settings
    const { dirpath, max } = settings.history
    const extension = upath.extname(settings.filepath)
    this.#history = new DirectoryHistory(dirpath, { max, extension })
    this.#presets = settings.presets && new Presets(this.#presetsFile, settings.presets)
    this.presets = this.#presets as this['presets']
  }

  /**
   * Gives the root command the config command, that of the presets, and the defaults of the options. Once the commands
   * are complete, it loads the config and sets the defaults.
   */
  readonly addOn = <O extends Options, Subs extends SubCommands>(
    cli: Command<[], O, Subs>
  ): Command<[], O, (SubCommands extends Subs ? {} : Subs) & { config: ReturnType<typeof configCommand> }> => {
    const { filepath, history, defaults, presets } = this.#settings
    const config = configCommand({
      file: () => {
        return this.file
      },
      filepath,
      history: this.#history,
      historyDirpath: history.dirpath,
      defaults: defaults
        ? () => {
            return defaultValuesOf(configurableCommandsOf(cli))
          }
        : undefined,
    })
    this.worksWithoutConfig(config)
    // without any, nothing is read before a command asks for it
    if (this.#isMadeOfCommands() || presets) {
      cli
        .beforeRead(() => {
          this.#loadFor(cli)
        })
        .addMiddleware((ctx, next) => {
          const needsConfig = !getCommandAndAncestors(ctx.cmd).some((cmd) => {
            return this.#withoutConfig.has(cmd)
          })
          if (this.#failure && needsConfig) {
            throw this.#failure
          }
          return next()
        })
    }
    if (this.#presets) {
      const kept = { ...presets, presets: this.#presets, file: this.#presetsFile }
      cli.addCommand('p | presets', presetsCommand(kept))
    }
    return cli.addCommand('config', config)
  }

  /**
   * Of a command that does not need the config: it and those below it run also with one that is not valid, on the
   * defaults of the app.
   */
  readonly worksWithoutConfig = <C extends ICommand>(cmd: C): C => {
    this.#withoutConfig.add(cmd)
    return cmd
  }

  /**
   * The config file. For an app that takes defaults, or upgrades or checks its config, it is made of the commands, so
   * it is there once they are complete: in an action, or after the help is rendered.
   */
  get file(): ConfigFile<ConfigOf<S, F>> {
    if (!this.#file) {
      if (this.#isMadeOfCommands()) {
        throw new Error(
          `The config ${this.#settings.filepath} is read by the commands of the app: it is there once they are ` +
            'complete, in an action or after the help is rendered.'
        )
      }
      this.#file = this.#makeFile()
    }
    return this.#file
  }

  #isMadeOfCommands(): boolean {
    const { defaults, upgrade, check } = this.#settings
    return !!(defaults || upgrade || check)
  }

  // the feature says that the config has them
  readonly #presetsFile = (): ConfigFile<PresetsConfig> => {
    return this.file as unknown as ConfigFile<PresetsConfig>
  }

  // what the commands and the config say of each other, before a word is read
  #loadFor(cli: ICommand): void {
    const commands = this.#settings.defaults ? configurableCommandsOf(cli) : undefined
    this.#file ??= this.#makeFile(cli, commands)
    const config = this.#loadIfValid()
    if (!config) {
      return
    }
    const { defaults, presets = {} } = config as { defaults?: DefaultValues; presets?: PresetsConfig['presets'] }
    if (commands) {
      // in place: on the options that the commands read by
      for (const { option, value } of readDefaultValues(commands, defaults!)) {
        option.defaultValue = value
        // it describes the default of the app
        option.defaultValueDescription = undefined
      }
    }
    this.#setPresetNames(Object.keys(presets))
  }

  // one that is not valid leaves the defaults of the app, and its error is kept
  #loadIfValid(): ConfigOf<S, F> | undefined {
    try {
      return this.file.load()
    } catch (error) {
      const failure = toError(error)
      if (!isOfTheConfig(failure)) {
        throw failure
      }
      this.#failure = failure
      return undefined
    }
  }

  #setPresetNames(names: string[]): void {
    const option = this.#presets?.options.find(({ long }) => {
      return long === 'presets'
    })
    if (option && names.length) {
      option.choices = names
    }
  }

  // `cli` is there for a file that is made of the commands, and `commands` for
  // an app with defaults
  #makeFile(cli?: ICommand, commands?: ReturnType<typeof configurableCommandsOf>): ConfigFile<ConfigOf<S, F>> {
    const { filepath, store, upgrade, check } = this.#settings
    const kept = new JsonFileStoreWithSchema(
      new JsonFileStore<object>(filepath),
      this.#schemaOf(commands, { showsDefaults: true })
    )
    const problemsOf = (content: object) => {
      const { defaults } = content as { defaults?: DefaultValues }
      return [
        ...(commands && defaults ? defaultProblemsOf(commands, defaults) : []),
        ...(check?.(content, { cli: cli! }) ?? []),
      ]
    }
    const file = new ConfigFile<object>({
      store: store?.(kept) ?? kept,
      validator: withContentChecked<object>(new TypeBoxValidator(this.#schemaOf(commands)), problemsOf),
      history: this.#history,
      upgrade:
        upgrade &&
        ((content) => {
          return upgrade(content, { cli: cli!, presets: this.#presets })
        }),
    })
    // the schema is made of the settings and features that the type says
    return file as unknown as ConfigFile<ConfigOf<S, F>>
  }

  // without `showsDefaults` no option has one, so none is ever written
  #schemaOf(
    commands: ReturnType<typeof configurableCommandsOf> | undefined,
    { showsDefaults }: { showsDefaults?: boolean } = {}
  ): TObject {
    const properties: TProperties = {
      ...this.#settings.settings,
      ...(this.#presets && presetSettings),
      ...(commands && { defaults: defaultsSchemaOf(commands, { showsDefaults }) }),
    }
    return Type.Object(properties, { default: {} })
  }
}
