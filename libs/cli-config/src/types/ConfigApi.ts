import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { CommandPresets } from './CommandPresets'
import type { configCommand } from '../internal/command/configCommand'
import type { config } from '../config'

/**
 * What the `config` plugin offers to other code: its command, the config file, and the presets of each command. Every
 * command of the app has it among its plugins, under the name `'config'`.
 */
export type ConfigApi = {
  /**
   * The command `config`, for an app that adds commands of its own to it.
   *
   * ```ts
   * cli.plugins.config.command.addCommand('where', (cmd) => cmd.setAction(() => console.log(filepath)))
   * ```
   */
  readonly command: ReturnType<typeof configCommand>
  /**
   * The config file, for an app that reads or changes the config itself. Loading it throws for a config with any
   * mistake, also one that stops no command. To know only whether a command can run, use `errorFor`.
   *
   * @throws When it is used before the app has all its commands and options.
   */
  readonly file: ConfigFile<object>
  /**
   * Gives the presets that the command `cmd` can use, for an app that parses options itself, such as in a prompt.
   *
   * @throws When the app has no presets in its config. The members of the result throw when they are used before the
   * app has all its commands and options.
   */
  presetsOf: (cmd: ICommand) => CommandPresets
  /**
   * Tells why the command `cmd` cannot run with the config as it is. It is undefined when the command can run.
   *
   * The plugin checks this before the action of a command, but not before the action of an option. Call it there when
   * the option needs the config:
   *
   * ```ts
   * const error = ctx.cmd.plugins.config.errorFor(ctx.cmd)
   * if (error) throw error
   * ```
   */
  errorFor: (cmd: ICommand) => Error | undefined
  /**
   * Moves values to the defaults of a command, and returns the changed `content` of the config. Use it while an old
   * config is upgraded, for a setting that is an option now.
   *
   * ```ts
   * const { depth, ...rest } = content
   * return app.cli.plugins.config.withDefaultsOf(rest, app.cli.commands.search, { depth })
   * ```
   *
   * A default that `content` already has wins. A value that is undefined is left out, and so is a value that equals the
   * default of an option that the command declares. Without a default, that is `false` for a flag, and an empty list for
   * a list. A value that is not valid is moved too, and then listed as a mistake.
   *
   * When the defaults in `content` are not an object, nothing is moved.
   */
  withDefaultsOf: (
    content: Record<string, unknown>,
    cmd: ICommand,
    /** The values, by the names of the options, such as `'dryRun'` for `--dry-run`. */
    values: Record<string, unknown>
  ) => Record<string, unknown>
  /**
   * Moves presets that are saved as one list to the command `cmd`, and returns the changed `content` of the config. Use
   * it while a config is upgraded that is from the time when only one command had presets.
   *
   * ```ts
   * withPresetsOf({ presets: { docs: '--ext md' } }, search)
   * // { presets: { 'app search': { docs: '--ext md' } } }
   * ```
   *
   * A `content` whose presets are already saved by command is returned as it is.
   */
  withPresetsOf: (content: unknown, cmd: ICommand) => unknown
}
