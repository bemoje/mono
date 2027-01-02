import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { InputTransform } from '../internal/words/InputTransform'
import type { Options } from './Options'
import type { Plugins } from './Plugins'
import type { SubCommands } from './SubCommands'
import type { ValueSource } from './ValueSource'

/**
 * What a plugin can do beyond what an app does: offer an object to other code, add to the app or check it once it is
 * declared, and change or complete what the user typed. A plugin gets it as its second parameter, beside the command
 * that uses the plugin.
 */
export type PluginBuilder<A extends Arguments, O extends Options, S extends SubCommands, P extends Plugins> = {
  /**
   * Offer an object to other code, such as an action of the app or another plugin.
   *
   * ```ts
   * const withClock = pluginBuilder.mount('clock', { now: () => Date.now() })
   * withClock.plugins.clock.now()
   * ```
   *
   * The object is then among the plugins of the command, under `name`, and among those of every command below it. This
   * function returns the command, typed with the object: return that from the plugin. Mount before you add anything
   * else: a name that the command, or a command above or below it, already has is an error, and then nothing is added.
   */
  mount: <Name extends string, Api extends object>(
    name: Name,
    api: Api
  ) => Command<A, O, S, P & { [K in Name]: Api }>

  /**
   * Add commands late, once the app has declared its own.
   *
   * Use it in a plugin that brings a command, and that has to know the rest of the app to make it:
   *
   * ```ts
   * pluginBuilder.onSetup(() => {
   *   cmd.addCommand('about', (about) => about.setSummary(`What ${cmd.name} is.`))
   * })
   * ```
   *
   * The `callback` runs once for the whole app, before any command parses its first command line or renders its first
   * help. The callbacks of the root run first, then the callbacks of the commands below it, depth first. The callbacks
   * of one command run in the order they were added.
   *
   * A callback that is added while these callbacks run still runs, after the others. A callback that is added later
   * would never run, so adding it is an error. An error that a callback throws reaches the code that parses the command
   * line or renders the help.
   */
  onSetup: (callback: () => void) => PluginBuilder<A, O, S, P>

  /**
   * Add options to commands, also to the commands that the app or another plugin added.
   *
   * ```ts
   * pluginBuilder.onCommandsAdded(() => {
   *   for (const sub of Object.values(cmd.commands)) (sub as Command).addOption('--dry-run')
   * })
   * ```
   *
   * The `callback` runs once for the whole app, after every setup callback, so every command is there. Adding a command
   * here is an error, because another callback may have gone through the commands already. An option that another plugin
   * adds may still be missing: read the options when the app is ready.
   *
   * These callbacks run in the same order as the setup callbacks, and adding one too late is an error in the same way.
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
   * The `callback` runs once for the whole app, after every callback that adds options and before the first command line
   * is parsed or the first help is rendered. It sees what every plugin added, whatever the order the plugins are used
   * in. Adding a command, an argument or an option here is an error.
   *
   * These callbacks run in the same order as the setup callbacks, and adding one too late is an error in the same way.
   */
  onReady: (callback: () => void) => PluginBuilder<A, O, S, P>

  /**
   * Change the options that the user typed, before they are checked.
   *
   * Use it to let one option stand for others. A preset works this way: the options that the preset holds are put after
   * the option that names it.
   *
   * The `transform` gets the options in the order they were typed, and the command that the command line is for. It
   * returns the options to use in their place, and leaves the list it got as it is. It runs for every command line of
   * the command that uses the plugin, and of the commands below it. The transforms of the root run first, and each
   * transform gets what the one before it returned. An error that a transform throws is reported as an error of the
   * command line.
   */
  transformInput: (transform: InputTransform) => PluginBuilder<A, O, S, P>

  /**
   * Add a place to look up an option that the user did not type, such as the environment or a config file.
   *
   * The `source` is asked for the options of the command that uses the plugin, and of every command below it. The
   * sources of the root are asked first, and the sources of one command in the order they were added. The first source
   * that has a value wins, also over the default of the option. An option that adds to its default is the exception: it
   * takes the values of all sources.
   */
  addValueSource: (source: ValueSource) => PluginBuilder<A, O, S, P>
}
