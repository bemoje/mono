import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { InputTransform } from './InputTransform'
import type { Options } from './Options'
import type { PluginApis } from './PluginApis'
import type { SubCommands } from './SubCommands'
import type { ValueSource } from './ValueSource'

/**
 * What only a plugin can do: offer an object to other code, wait until the app has declared its commands and options,
 * change the options and the arguments that the user typed, and look up the options that the user did not type. A plugin
 * gets it as its second parameter, beside the command that uses the plugin.
 */
export type PluginBuilder<A extends Arguments, O extends Options, S extends SubCommands, P extends PluginApis> = {
  /**
   * Offer an object to other code, such as an action of the app or another plugin.
   *
   * ```ts
   * const withClock = pluginBuilder.mount('clock', { now: () => Date.now() })
   * withClock.plugins.clock.now()
   * ```
   *
   * Other code then finds the object under `name` among the plugins of the command, as above, and of every command
   * below it. `mount` returns the command, typed with the object: return that from the plugin. Call `mount` before you
   * add anything else, so that a taken name adds nothing.
   *
   * @throws When the command, or a command above or below it, already has a plugin of that `name`.
   */
  mount: <Name extends string, Api extends object>(
    name: Name,
    api: Api
  ) => Command<A, O, S, P & { [K in Name]: Api }>

  /**
   * Add commands late, once the app has declared its own.
   *
   * Use it for a command that depends on what the app declares after it uses the plugin, such as its version:
   *
   * ```ts
   * pluginBuilder.onSetup(() => {
   *   cmd.addCommand('about', (about) => about.setSummary(`What ${cmd.name} ${cmd.version} is.`))
   * })
   * ```
   *
   * The `callback` runs once for the whole app, before any command parses its first command line or renders its first
   * help. The callbacks of the root run first, then the callbacks of the commands below it, depth first. The callbacks
   * of one command run in the order they were added.
   *
   * A callback that is added while these callbacks run still runs, after the others. An error that a callback throws
   * reaches the code that parses the command line or renders the help. An async callback is an error, because nothing
   * waits for it.
   *
   * An option may be added here too. Another plugin may still add a command after your callback, so go through the
   * commands in `onCommandsAdded`.
   *
   * A plugin that is a function with type parameters declares the command as `Command<[], O, S, P>`. A command that may
   * have arguments has no subcommands, so adding one does not compile.
   *
   * @throws When these callbacks have all run: a callback that is added then would never run.
   */
  onSetup: (callback: () => void) => PluginBuilder<A, O, S, P>

  /**
   * Add options to commands, also to the commands that the app or another plugin added.
   *
   * Use it to give an option to every command directly below this one:
   *
   * ```ts
   * pluginBuilder.onCommandsAdded(() => {
   *   for (const sub of Object.values(cmd.commands)) if (sub instanceof Command) sub.addOption('--dry-run')
   * })
   * ```
   *
   * The `callback` runs once for the whole app, after every callback of `onSetup`, so every command is there. Adding a
   * command here is an error, because another callback may have gone through the commands already. An option that
   * another plugin adds may still be missing: read the options in `onReady`.
   *
   * The callbacks run in the same order as the callbacks of `onSetup`.
   *
   * @throws When these callbacks have all run: a callback that is added then would never run.
   */
  onCommandsAdded: (callback: () => void) => PluginBuilder<A, O, S, P>

  /**
   * Read or check the finished app, with every command and every option in place.
   *
   * Use it to load a config file, or to refuse two options that clash:
   *
   * ```ts
   * pluginBuilder.onReady(() => {
   *   if (findOption(cmd, 'quiet') && findOption(cmd, 'verbose')) throw new Error('Have one of the two.')
   * })
   * ```
   *
   * The `callback` runs once for the whole app, after every callback of `onCommandsAdded` and before the first command
   * line is parsed or the first help is rendered. It sees what every plugin added, whatever the order the plugins are
   * used in.
   *
   * Nothing is added here: a command, an argument, an option, a version or an override of an option is an error,
   * because another callback may have read the app already. Only the methods of a command check this, so do not write
   * to its lists of options or commands yourself.
   *
   * The callbacks run in the same order as the callbacks of `onSetup`.
   *
   * @throws When these callbacks have all run: a callback that is added then would never run.
   */
  onReady: (callback: () => void) => PluginBuilder<A, O, S, P>

  /**
   * Change the options and the arguments that the user typed, before they are checked.
   *
   * Use it to let one option stand for others. A preset works this way: the options that the preset holds are put after
   * the option that names it.
   *
   * The `transform` gets the options and the arguments, each in the order they were typed, and the command that the
   * command line is for. The value of an option that the user did not type is not among them, and neither is an
   * option that the command does not have or that has an error. The transform returns the options and the arguments to
   * use in their place, and leaves what it got as it is.
   *
   * The transform runs for every command line of the command that uses the plugin, and of the commands below it. The
   * transforms of the root run first, and each transform gets what the one before it returned. An error that a transform
   * throws is reported as an error of the command line.
   */
  transformInput: (transform: InputTransform) => PluginBuilder<A, O, S, P>

  /**
   * Add a place to look up an option that the user did not type, such as the environment or a config file.
   *
   * The `source` is asked for the options of the command that uses the plugin, and of every command below it. The
   * sources of the root are asked first, and the sources of one command in the order they were added. The first source
   * that has a value wins, also over the default of the option.
   *
   * An option that adds to its default is the exception. It gets the values of every source together with its default,
   * until a source says that its value replaces the rest.
   */
  addValueSource: (source: ValueSource) => PluginBuilder<A, O, S, P>
}
