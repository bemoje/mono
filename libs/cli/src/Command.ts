import type { ActionHandler } from './types/ActionHandler'
import type { AllowedArgumentUsage } from './internal/commands/AllowedArgumentUsage'
import type { AllowedSubcommandName } from './internal/commands/AllowedSubcommandName'
import type { AnyCommand } from './internal/commands/AnyCommand'
import type { Argument } from './types/Argument'
import type { ArgumentOptions } from './internal/commands/ArgumentOptions'
import type { ArgumentUsage } from './internal/commands/ArgumentUsage'
import type { Arguments } from './types/Arguments'
import type { BooleanOptionOptions } from './internal/options/BooleanOptionOptions'
import type { CamelCase } from './internal/options/CamelCase'
import type { ParsedCommandLine } from './internal/parsing/ParsedCommandLine'
import { CommandLineError } from './CommandLineError'
import { CommandMoments } from './internal/commands/CommandMoments'
import type { ConsoleLike } from './types/ConsoleLike'
import type { Example } from './types/Example'
import { Help } from './Help'
import type { HelpSettings } from './types/HelpSettings'
import type { ICommand } from './types/ICommand'
import type { InferAddOptionResult } from './internal/commands/InferAddOptionResult'
import type { InferAddedArgumentType } from './internal/commands/InferAddedArgumentType'
import type { InputTransform } from './types/InputTransform'
import type { Middleware } from './types/Middleware'
import type { Option } from './types/Option'
import type { OptionActionHandler } from './types/OptionActionHandler'
import type { OptionChanges } from './types/OptionChanges'
import type { OptionOptions } from './internal/options/OptionOptions'
import type { OptionOverride } from './types/OptionOverride'
import type { OptionUsage } from './types/OptionUsage'
import type { OptionValueOf } from './types/OptionValueOf'
import type { OptionValueType } from './types/OptionValueType'
import type { OptionalArgumentOptions } from './internal/commands/OptionalArgumentOptions'
import type { OptionalArgumentOptionsWithDefaultValue } from './internal/commands/OptionalArgumentOptionsWithDefaultValue'
import type { OptionalOptionOptions } from './internal/options/OptionalOptionOptions'
import type { OptionalVariadicArgumentOptions } from './internal/commands/OptionalVariadicArgumentOptions'
import type { OptionalVariadicOptionOptions } from './internal/options/OptionalVariadicOptionOptions'
import type { Options } from './types/Options'
import type { OverridableName } from './internal/options/OverridableName'
import type { ParseArgvResult } from './types/ParseArgvResult'
import type { PluginBuilder } from './types/PluginBuilder'
import type { PluginApis } from './types/PluginApis'
import type { RequiredArgumentOptions } from './internal/commands/RequiredArgumentOptions'
import type { RequiredOptionOptions } from './internal/options/RequiredOptionOptions'
import type { RequiredVariadicArgumentOptions } from './internal/commands/RequiredVariadicArgumentOptions'
import type { RequiredVariadicOptionOptions } from './internal/options/RequiredVariadicOptionOptions'
import type { RunContext } from './types/RunContext'
import type { SetFieldType } from 'type-fest'
import type { SetRequired } from 'type-fest'
import type { Simplify } from 'type-fest'
import type { SubCommands } from './types/SubCommands'
import type { SubcommandNameOf } from './internal/commands/SubcommandNameOf'
import type { ValueSource } from './types/ValueSource'
import { addRemovable } from './internal/commands/addRemovable'
import { assertAliasesAreFree } from './internal/commands/assertAliasesAreFree'
import { assertArgumentCanFollow } from './internal/commands/assertArgumentCanFollow'
import { assertCanAddSubcommand } from './internal/commands/assertCanAddSubcommand'
import { assertCanAdopt } from './internal/commands/assertCanAdopt'
import { assertOptionNamesAreFree } from './internal/options/assertOptionNamesAreFree'
import { assertOverridesNameOptions } from './internal/options/assertOverridesNameOptions'
import { collectFromRoot } from './internal/commands/collectFromRoot'
import colors from 'ansi-colors'
import { commandsFromRoot } from './internal/commands/commandsFromRoot'
import { commandsWithin } from './internal/commands/commandsWithin'
import { createArgument } from './internal/commands/createArgument'
import { createOption } from './internal/options/createOption'
import { filter } from '@bemoje/iter/filter'
import { findCommandLineErrors } from './internal/parsing/findCommandLineErrors'
import { findDefaultCommand } from './internal/commands/findDefaultCommand'
import { findTypedSubcommand } from './internal/parsing/findTypedSubcommand'
import { findOption } from './findOption'
import { findOptionAction } from './internal/parsing/findOptionAction'
import { getCommandAndAncestors } from './getCommandAndAncestors'
import { getCommandOptions } from './getCommandOptions'
import { markEndOfOptions } from './internal/parsing/markEndOfOptions'
import { namesFromRoot } from './internal/commands/namesFromRoot'
import { pickBy } from 'es-toolkit/object/pickBy'
import { mountApi } from './internal/commands/mountApi'
import { parseCommandLine } from './internal/parsing/parseCommandLine'
import { parseSubcommandSpec } from './internal/commands/parseSubcommandSpec'
import { runMiddleware } from './internal/commands/runMiddleware'
import { setName } from '@bemoje/fn/setName'
import { toError } from '@bemoje/fn/toError'
import { uniq } from 'es-toolkit/array/uniq'
import { withAddedOption } from './internal/options/withAddedOption'
import { withBuiltinOption } from './internal/options/withBuiltinOption'
import type { runCli } from './runCli'

const CHANGEABLE: ReadonlySet<string> = new Set<keyof OptionChanges>([
  'description',
  'group',
  'defaultValue',
  'defaultValueDescription',
  'hideFromHelp',
  'hideFromConfig',
])

/**
 * A command of a CLI app, with its arguments, its options, its subcommands and the function that it runs. The command
 * that you create yourself is the root of the app.
 *
 * ```ts
 * const cli = new Command('greet')
 *   .addArgument('<name>')
 *   .addOption('-l, --loud')
 *   .setAction((name, opts, { logger }) => logger.log(opts.loud ? name.toUpperCase() : name))
 * await runCli(cli)
 * ```
 *
 * Chain the calls: each method that adds something returns the command with a type that includes what was added.
 * Parsing a command line runs nothing. It gives a {@link ParseArgvResult}, which runs the action when you execute it.
 */
export class Command<
  A extends Arguments = [],
  O extends Options = { help?: boolean },
  Subs extends SubCommands = SubCommands,
  P extends PluginApis = {},
> implements ICommand {
  parent?: Command<Arguments, Options & O>
  name: string
  version?: string
  aliases: string[]
  summary?: string
  description: string
  examples: Example[]
  hideFromHelp?: boolean
  group?: string
  defaultCommand?: string
  unknownOptionsAsArguments?: boolean
  firstArgumentEndsOptions?: boolean
  arguments: Argument[]
  options: Option[]
  optionOverrides: OptionOverride[]
  // only a plugin adds a source, so the public list is read-only
  readonly #valueSources: ValueSource[] = []
  readonly valueSources: readonly ValueSource[] = this.#valueSources
  commands: Subs
  /** The function that runs when a command line is for this command. Set it with `setAction`. */
  action?: ActionHandler<A, O, Subs, P>
  // without a logger of its own, this command uses the logger of the nearest
  // command above it
  #logger?: ConsoleLike
  // the callbacks of plugins that run once, before the first command line is
  // parsed
  readonly #moments: CommandMoments = new CommandMoments(this, (cmd) => {
    // every command of an app is one of this class
    return (cmd as AnyCommand).#moments
  })
  // the transforms are in the order they were added, and run for the commands
  // below this one too
  #inputTransforms: InputTransform[] = []
  // the middleware is in the order it was added, and the middleware of a
  // command below this one runs inside it
  private middleware: Middleware<O, P>[]
  // the callbacks of `extendHelp`, in the order they were added
  private helpExtensions: ((help: Help) => void)[]
  /**
   * What each plugin offers to other code: an object under the name of the plugin.
   *
   * A command also has the plugins of the commands above it, also when they are added after the command.
   */
  readonly plugins!: P

  /**
   * Create the root command of an app. To create a subcommand, call `addCommand`, which passes the command above as the
   * `parent`.
   *
   * A root has the option `-h, --help`, which the commands below it inherit.
   */
  constructor(name: string, parent?: ICommand & { readonly plugins?: object }) {
    this.name = name
    this.aliases = []
    this.description = ''
    this.examples = []
    this.arguments = []
    this.options = []
    this.optionOverrides = []
    this.commands = {} as Subs
    this.middleware = []
    this.helpExtensions = []

    // `parent` is not enumerable, because the JSON of a command would be
    // circular
    Object.defineProperty(this, 'parent', {
      value: parent,
      enumerable: false,
      writable: true,
      configurable: false,
    })
    // `plugins` is not enumerable either, because a plugin may hold its command
    Object.defineProperty(this, 'plugins', {
      value: Object.create(parent?.plugins ?? null),
      enumerable: false,
    })

    if (!parent) {
      this.addBuiltinOption('-h, --help', 'Display help information', printHelp)
    }
  }

  /**
   * Change the help of this command and of every command below it.
   *
   * ```ts
   * cmd.extendHelp((help) => {
   *   help.styleTitle = (title) => title.toUpperCase()
   * })
   * ```
   *
   * The callback runs each time help is rendered, and gets a new {@link Help}. The callbacks of the root run first, so
   * the command nearest to the one whose help it is has the last say. To change only settings, use `setHelpSettings`.
   */
  extendHelp(extend: (help: Help) => void): this {
    this.helpExtensions.push(extend)
    return this
  }

  /**
   * Change settings of the help, such as its width or the order of its lists, for this command and every command below
   * it.
   *
   * ```ts
   * cmd.setHelpSettings({ sortOptions: false })
   * ```
   *
   * A setting that is left out stays as it is. The settings are applied in turn with the callbacks of `extendHelp`.
   */
  setHelpSettings(settings: HelpSettings): this {
    return this.extendHelp((help) => {
      help.setSettings(settings)
    })
  }

  /**
   * Create the object that renders the help of this command. Use it to get parts of the help, such as the visible
   * options. For the whole text, use `renderHelp`.
   *
   * Every call creates a new object, and runs on it the callbacks of `extendHelp` of the root, of the commands down to
   * this one, and of this command.
   */
  createHelp(): Help {
    this.#moments.run()
    const help = new Help(this)
    const extensions = collectFromRoot<AnyCommand, (help: Help) => void>(this, (command) => {
      return command.helpExtensions
    })
    for (const extend of extensions) {
      extend(help)
    }
    return help
  }

  /** Get the help text of this command. Pass `{ noColor: true }` to leave the colors out. */
  renderHelp(config: { noColor?: boolean } = {}): string {
    const result = this.createHelp().render()
    return config.noColor ? colors.stripColor(result) : result
  }

  /**
   * Set the other names that this command can be called by. They replace the aliases that it has. A list of subcommands
   * shows the shortest one.
   *
   * @throws When another subcommand of the parent has one of them as its name or alias.
   */
  setAliases(...aliases: (string | string[])[]): this {
    const own = uniq(aliases.flat()).filter((alias) => {
      return alias !== this.name
    })
    // this is checked before anything changes, so that an error changes nothing
    if (this.parent) {
      assertAliasesAreFree(this.parent, this.name, own)
    }
    this.aliases = own.sort((a, b) => {
      return a.length - b.length
    })
    return this
  }

  /**
   * Add names that this command can be called by to the aliases that it has.
   *
   * @throws When another subcommand of the parent has one of them as its name or alias.
   */
  addAliases(...aliases: (string | string[])[]): this {
    return this.setAliases(this.aliases, ...aliases)
  }

  /**
   * Set the version of the command, and add the option `-V, --version` that prints it.
   *
   * `-v` is left free, for an option such as `--verbose`. Pass `{ short: 'v' }` to use it for the version instead. A
   * second call replaces the version and the flag. The option is not added when the command already has another option
   * `--version`, declared or inherited.
   */
  setVersion(
    version: string,
    { short = 'V' }: { short?: 'v' | 'V' } = {}
  ): InferAddOptionResult<A, O, { version?: boolean }, Subs, P> {
    this.#moments.assertCanAdd('option', '--version')
    this.version = version
    this.options = this.options.filter((option) => {
      return !(option.builtin && option.name === 'version')
    })
    if (!findOption(this, 'version')) {
      this.addBuiltinOption(`-${short}, --version`, 'Display semver version', printVersion)
    }
    return this as never
  }

  /**
   * Set the one line that says what the command does. The list of subcommands shows it, and so does the help of the
   * command, before the description.
   */
  setSummary(summary?: string): this {
    this.summary = summary
    return this
  }

  /** Set what the help says about the command after its summary. Each parameter is one line. */
  setDescription(...lines: string[]): this {
    this.description = lines.join('\n')
    return this
  }

  /**
   * Add an example to the help of this command.
   *
   * ```ts
   * cmd.addExample('-v in.txt', 'Print the file with its line numbers.')
   * ```
   *
   * Write the `commandLine` without the names of the commands: the help puts them in front. The help of each command
   * above this one shows the example too.
   */
  addExample(commandLine: string, description?: string): this {
    this.examples.push([commandLine, description])
    return this
  }

  /**
   * Leave this command out of the help of the commands above it, and out of Tab completion. The command can still be
   * called. Pass `false` or `undefined` to show it again.
   */
  setHideFromHelp(hideFromHelp?: boolean | undefined): this
  setHideFromHelp(...passed: [hideFromHelp?: boolean]): this {
    this.hideFromHelp = switchedOn(passed)
    return this
  }

  /**
   * Choose the subcommand that runs when a command line names none.
   *
   * ```ts
   * cli.addCommand('serve', addServe).setDefaultCommand('serve')
   * ```
   *
   * This command can then be called with the arguments and the options of that subcommand, and its help shows them. An
   * option with an action that this command has too, such as `--help` and `--version`, stays an option of this command.
   *
   * @throws When this command has no subcommand of that name yet.
   */
  setDefaultCommand(name: keyof Subs & string): this {
    if (!Object.hasOwn(this.commands, name)) {
      throw new Error(`Cannot make "${name}" the default of "${this.name}" because it is no subcommand of it.`)
    }
    this.defaultCommand = name
    return this
  }

  /** Set the heading that the help of the parent lists this command under: `'build'` is shown as "Build Commands". */
  setGroup(group?: string): this {
    this.group = group
    return this
  }

  /**
   * Treat the first option that this command does not know, and everything after it, as arguments. Otherwise an unknown
   * option is an error.
   *
   * Use it for a command that hands its arguments to another program, and whose own options may stand anywhere before
   * the first unknown one. In `app exec node --quiet --watch app.js`, `--quiet` is an option of the command when it
   * knows that option, and the other three items are arguments. When the options of the command end at the name of the
   * program, use `setFirstArgumentEndsOptions`.
   *
   * The argv of the parse result has a `--` before the unknown option. Pass `false` or `undefined` to turn this off.
   */
  setUnknownOptionsAsArguments(enabled?: boolean | undefined): this
  setUnknownOptionsAsArguments(...passed: [enabled?: boolean]): this {
    this.unknownOptionsAsArguments = switchedOn(passed)
    return this
  }

  /**
   * Treat everything after the first argument as arguments too, also an option that this command knows.
   *
   * Use it for a command that runs another program. In `app exec --quiet npm --quiet`, the first `--quiet` is then an
   * option of the command, and the second is an argument. An unknown option before the first argument is still an
   * error, which `setUnknownOptionsAsArguments` changes.
   *
   * The argv of the parse result has a `--` before the first argument. Pass `false` or `undefined` to turn this off.
   */
  setFirstArgumentEndsOptions(enabled?: boolean | undefined): this
  setFirstArgumentEndsOptions(...passed: [enabled?: boolean]): this {
    this.firstArgumentEndsOptions = switchedOn(passed)
    return this
  }

  /**
   * Add a feature that comes as a plugin, such as environment variables, a config file or Tab completion.
   *
   * ```ts
   * new Command('app').use(env({ prefix: 'APP' })).use(completion())
   * ```
   *
   * A plugin is a function. It gets this command, adds options, commands or middleware to it as an app does, and
   * returns it. Its second parameter is a {@link PluginBuilder}, for what only a plugin does: offer an object to other
   * code, wait until the app has declared its commands, change what the user typed, or look up the options that the
   * user did not type.
   *
   * ```ts
   * cli.use((cmd, pluginBuilder) => {
   *   pluginBuilder.addValueSource({ name: 'file', valueFor: (option) => valuesInFile[option.name] })
   *   return cmd
   * })
   * ```
   *
   * The `plugin` runs at once. This method returns what the plugin returns, so the types include what the plugin added.
   *
   * @throws What the `plugin` throws. Everything that it added with the plugin builder is then taken out again. What it
   * added with the methods of this command, such as an option or a subcommand, stays.
   */
  use<Result extends ICommand>(
    plugin: (cmd: this, pluginBuilder: PluginBuilder<A, O, Subs, P>) => Result
  ): Result {
    const removals: (() => void)[] = []
    const pluginBuilder = this.createPluginBuilder((remove) => {
      removals.unshift(remove)
    })
    try {
      return plugin(this, pluginBuilder)
    } catch (error) {
      for (const remove of removals) {
        remove()
      }
      throw toError(error)
    }
  }

  // `onAdded` gets a function for each thing that the plugin adds, which takes
  // that thing out again
  private createPluginBuilder(onAdded: (remove: () => void) => void): PluginBuilder<A, O, Subs, P> {
    const pluginBuilder: PluginBuilder<A, O, Subs, P> = {
      mount: (name, api) => {
        onAdded(mountApi(this, name, api))
        return this as never
      },
      onSetup: (callback) => {
        onAdded(this.#moments.add('onSetup', callback))
        return pluginBuilder
      },
      onCommandsAdded: (callback) => {
        onAdded(this.#moments.add('onCommandsAdded', callback))
        return pluginBuilder
      },
      onReady: (callback) => {
        onAdded(this.#moments.add('onReady', callback))
        return pluginBuilder
      },
      transformInput: (transform) => {
        onAdded(addRemovable(this.#inputTransforms, transform))
        return pluginBuilder
      },
      addValueSource: (source) => {
        onAdded(addRemovable(this.#valueSources, source))
        return pluginBuilder
      },
    }
    return pluginBuilder
  }

  /**
   * Change the description, the group, the default or the visibility of an option that this command already has.
   *
   * ```ts
   * cmd.overrideOption('debug', { hideFromHelp: true })
   * ```
   *
   * Use it for an option that a command above or a plugin declared. The change applies to this command and to every
   * command below it, and the commands above keep the option as it was. The option is still parsed as it was declared,
   * also when it is hidden.
   *
   * When two overrides change the same property, the override of the nearer command wins, and on one command the later
   * override. A new default drops the description of the old one.
   *
   * @throws When `changes` has a property that cannot be overridden. A `name` that is no option of the command, or the
   * name of a built-in option, throws when a command line is parsed: the option may still be added until then.
   */
  overrideOption<Name extends OverridableName<O>>(name: Name, changes: OptionChanges<NonNullable<O[Name]>>): this {
    const unchangeable = Object.keys(changes).find((key) => {
      return !CHANGEABLE.has(key)
    })
    if (unchangeable !== undefined) {
      const path = namesFromRoot(this).join(' ')
      throw new Error(
        `Cannot override "${unchangeable}" of the option "${name}" of "${path}": only ${[...CHANGEABLE].join(', ')} may change.`
      )
    }
    this.#moments.assertCanAdd('option override', name)
    const defined = pickBy(changes, (value) => {
      return value !== undefined
    })
    this.optionOverrides.push({ name, changes: defined as OptionChanges })
    return this
  }

  /**
   * Add a subcommand with aliases, and declare its options, arguments and action in a callback.
   *
   * ```ts
   * cli.addCommand('s | search', (search) => search.addArgument('<text>'))
   * ```
   *
   * Each alias stands before the name, followed by a `|`. The callback returns the subcommand. The subcommand inherits
   * the options of this command, also the options that are added later. Returns this command, with the subcommand in its
   * type.
   *
   * @throws When this command has arguments or an action, or when another subcommand has one of the names.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addCommand<Name extends string, Sub extends Command<any, any, any, any> = Command<[], O, {}, P>>(
    spec: AllowedSubcommandName<A, `${string} | ${Name}`>,
    cb?: (cmd: Command<[], O, {}, P>, parent: this) => Sub
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in SubcommandNameOf<Name>]: Sub }, P>

  /**
   * Add a subcommand, and declare its options, arguments and action in a callback.
   *
   * ```ts
   * cli.addCommand('search', (search) => search.addArgument('<text>'))
   * ```
   *
   * The callback returns the subcommand. The subcommand inherits the options of this command, also the options that are
   * added later. Returns this command, with the subcommand in its type.
   *
   * @throws When this command has arguments or an action, or when another subcommand has the name.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addCommand<Name extends string, Sub extends Command<any, any, any, any> = Command<[], O, {}, P>>(
    name: AllowedSubcommandName<A, Name>,
    cb?: (cmd: Command<[], O, {}, P>, parent: this) => Sub
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in Name]: Sub }, P>

  /**
   * Add a command that was created on its own as a subcommand with aliases: `'s | search'`. Each alias stands before
   * the name, followed by a `|`.
   *
   * The command is then called by this name, and inherits the options of this command. Returns this command, with the
   * subcommand in its type.
   *
   * @throws When this command has arguments or an action, when the `command` is a subcommand already, or when one of
   * its names, options or plugins is taken here.
   */
  addCommand<Name extends string, Made extends AnyCommand>(
    spec: AllowedSubcommandName<A, `${string} | ${Name}`>,
    command: Made
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in SubcommandNameOf<Name>]: Made }, P>

  /**
   * Add a command that was created on its own, with `new Command`, as a subcommand.
   *
   * The command is then called by this name, and inherits the options of this command. Returns this command, with the
   * subcommand in its type.
   *
   * @throws When this command has arguments or an action, when the `command` is a subcommand already, or when one of
   * its names, options or plugins is taken here.
   */
  addCommand<Name extends string, Made extends AnyCommand>(
    name: AllowedSubcommandName<A, Name>,
    command: Made
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in Name]: Made }, P>

  addCommand(spec: string, cbOrMade?: ((cmd: never, parent: this) => AnyCommand) | AnyCommand): unknown {
    const [cb, made] = typeof cbOrMade === 'function' ? [cbOrMade, undefined] : [undefined, cbOrMade]
    const { name, aliases } = parseSubcommandSpec(spec)
    this.#moments.assertCanAdd('command', name)
    assertCanAddSubcommand(this, name)
    if (made) {
      assertCanAdopt(this, name, made)
      this.#moments.assertCanAdopt(made)
    }
    // this is checked before anything changes, so that an error adds nothing
    assertAliasesAreFree(this, name, aliases)
    const sub: Command<[], O, {}, P> = made ?? new Command<[], O, {}, P>(name, this)
    if (made) {
      this.adoptAsSubcommand(name, made)
    }
    // assigning `'__proto__'` would set the prototype, so the property is
    // defined
    Object.defineProperty(this.commands, name, {
      value: sub,
      enumerable: true,
      writable: true,
      configurable: true,
    })
    sub.addAliases(aliases)
    try {
      cb?.(sub as never, this)
    } catch (error) {
      // a subcommand whose callback throws is not added
      delete this.commands[name]
      throw toError(error)
    }
    return this as never
  }

  // The command becomes what `addCommand` would have created: it gets the name,
  // and it inherits `--help` from now on in place of the one it had as a root
  private adoptAsSubcommand(name: string, made: AnyCommand): void {
    const isHelpOfRoot = (option: Option) => {
      return option.builtin && option.name === 'help'
    }
    made.options = made.options.filter((option) => {
      return !isHelpOfRoot(option)
    })
    made.aliases = made.aliases.filter((alias) => {
      return alias !== name
    })
    made.name = name
    made.parent = this as never
    Object.setPrototypeOf(made.plugins, this.plugins)
  }

  /**
   * Add an argument that takes one value or more: `<files...>`. The action gets a list. No argument can come after it.
   *
   * @throws When the command has subcommands, or when the argument before it takes a list, may be left out or has a
   * default.
   */
  addArgument<const Opts extends RequiredVariadicArgumentOptions>(
    usage: AllowedArgumentUsage<this, `<${string}...>`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>[]], O, Subs, P>

  /**
   * Add an argument that has to be typed: `<file>`.
   *
   * @throws When the command has subcommands, or when the argument before it takes a list, may be left out or has a
   * default.
   */
  addArgument<const Opts extends RequiredArgumentOptions>(
    usage: AllowedArgumentUsage<this, `<${string}>`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>], O, Subs, P>

  /**
   * Add an argument that takes any number of values: `[files...]`. The action gets a list, which is empty when nothing
   * was typed and there is no default. No argument can come after it.
   *
   * @throws When the command has subcommands, or when the argument before it takes a list.
   */
  addArgument<const Opts extends OptionalVariadicArgumentOptions>(
    usage: AllowedArgumentUsage<this, `[${string}...]`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>[]], O, Subs, P>

  /**
   * Add an argument that may be left out, with a default for when it is: `[file]`.
   *
   * @throws When the command has subcommands, or when the argument before it takes a list.
   */
  addArgument<const Opts extends OptionalArgumentOptionsWithDefaultValue>(
    usage: AllowedArgumentUsage<this, `[${string}]`>,
    options: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>], O, Subs, P>

  /**
   * Add an argument that may be left out: `[file]`. The action then gets undefined.
   *
   * @throws When the command has subcommands, or when the argument before it takes a list.
   */
  addArgument<const Opts extends OptionalArgumentOptions>(
    usage: AllowedArgumentUsage<this, `[${string}]`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts> | undefined], O, Subs, P>

  addArgument(usage: ArgumentUsage, options: ArgumentOptions = {}): unknown {
    const argument = createArgument(usage, options)
    this.#moments.assertCanAdd('argument', usage)
    // an item after the name of the command could then be a subcommand or an
    // argument, and nothing tells which
    if (Object.keys(this.commands).length) {
      throw new Error(`Cannot add argument ${usage} to "${this.name}" because it already has subcommands defined.`)
    }
    assertArgumentCanFollow(argument, this.arguments.at(-1))
    this.arguments.push(argument)
    return this as never
  }

  // this overload comes first, because `[path]` of the next one also matches
  // `[patterns...]`
  /**
   * Add an option that takes any number of values: `-e, --exclude [patterns...]`. Its value is a list, which is empty
   * when there are no values.
   *
   * @throws When another option has the same long flag or short flag.
   */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} [${string}...]`,
    options?: OptionalVariadicOptionOptions<T, P>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: OptionValueOf<T>[] } & Omit<O, CamelCase<Long>>>, Subs, P>
  /**
   * Add an option that may be left out and has a default: `-o, --output [path]`. When it is typed, it needs a value.
   *
   * @throws When another option has the same long flag or short flag.
   */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} [${string}]`,
    options: OptionalOptionOptions<T, P> & { defaultValue: OptionValueOf<T>; implicitValue?: undefined }
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: OptionValueOf<T> } & Omit<O, CamelCase<Long>>>, Subs, P>
  /**
   * Add an option that may be left out: `-o, --output [path]`. When it is typed, it needs a value.
   *
   * With an implicit value, `--output` can also be typed alone and then has that value, and `--no-output` turns the
   * option off.
   *
   * @throws When another option has the same long flag or short flag.
   */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} [${string}]`,
    options?: OptionalOptionOptions<T, P>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: OptionValueOf<T> } & Omit<O, CamelCase<Long>>>, Subs, P>
  /**
   * Add an option that takes a list and may be left out: `-i, --include <patterns...>`. When it is typed, it needs one
   * value or more.
   *
   * @throws When another option has the same long flag or short flag.
   */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} <${string}...>`,
    options: RequiredVariadicOptionOptions<T, P> & { required: false }
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: OptionValueOf<T>[] } & Omit<O, CamelCase<Long>>>, Subs, P>
  /**
   * Add an option that has to have one value or more: `-i, --include <patterns...>`. Pass `{ required: false }` to let
   * it be left out.
   *
   * @throws When another option has the same long flag or short flag.
   */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} <${string}...>`,
    options?: RequiredVariadicOptionOptions<T, P> & { required?: undefined }
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: OptionValueOf<T>[] } & Omit<O, CamelCase<Long>>>, Subs, P>
  /**
   * Add an option that may be left out: `-f, --file <path>`. When it is typed, it needs a value.
   *
   * @throws When another option has the same long flag or short flag.
   */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} <${string}>`,
    options: RequiredOptionOptions<T, P> & { required: false }
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: OptionValueOf<T> } & Omit<O, CamelCase<Long>>>, Subs, P>
  /**
   * Add an option that has to have a value: `-f, --file <path>`. Pass `{ required: false }` to let it be left out.
   *
   * @throws When another option has the same long flag or short flag.
   */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} <${string}>`,
    options?: RequiredOptionOptions<T, P> & { required?: undefined }
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: OptionValueOf<T> } & Omit<O, CamelCase<Long>>>, Subs, P>
  /**
   * Add a flag with a default: `-v, --verbose`. Its value is always true or false.
   *
   * @throws When another option has the same long flag or short flag.
   */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long}`,
    options: SetFieldType<SetRequired<BooleanOptionOptions<P>, 'defaultValue'>, 'defaultValue', boolean>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: boolean } & Omit<O, CamelCase<Long>>>, Subs, P>
  /**
   * Add a flag: `-v, --verbose`. Its value is true when it is typed, false for `--no-verbose`, and otherwise undefined.
   *
   * @throws When another option has the same long flag or short flag.
   */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long}`,
    options?: SetFieldType<BooleanOptionOptions<P>, 'defaultValue', undefined | never>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: boolean } & Omit<O, CamelCase<Long>>>, Subs, P>

  addOption<Long extends string>(flags: OptionUsage<Long>, opts: Partial<OptionOptions<P>> = {}): unknown {
    const option = createOption(flags, opts)
    this.#moments.assertCanAdd('option', flags)
    const inheritedOptions = this.parent ? getCommandOptions(this.parent) : []
    const optionsWithin = commandsWithin<ICommand>(this).flatMap((command) => {
      return command.options
    })
    assertOptionNamesAreFree(option, [...inheritedOptions, ...optionsWithin])
    // A built-in option of this command gives way to the new one here. A
    // built-in option of a command above does so when the options are collected
    this.options = withAddedOption(this.options, option)
    return this as never
  }

  // a built-in option loses its short flag to an option that has it already,
  // and is not added when such an option has its long name
  private addBuiltinOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long}`,
    description: string,
    action?: OptionActionHandler
  ): this {
    const option = createOption(flags, { description, action })
    this.options = withBuiltinOption(this.options, { ...option, builtin: true })
    return this
  }

  /**
   * What this command and its actions log with: the logger that was set on this command or on the nearest command above
   * it, or else `console`.
   *
   * Setting it also changes what the commands below this one log with, but for a command that has a logger of its own.
   */
  get logger(): ConsoleLike {
    return this.#logger ?? this.parent?.logger ?? console
  }

  set logger(logger: ConsoleLike) {
    this.#logger = logger
  }

  /**
   * Set what this command and the commands below it log with. A command below that has a logger of its own keeps it.
   */
  setLogger(logger: ConsoleLike): this {
    this.logger = logger
    return this
  }

  /**
   * Run code around the action of this command and of every command below it.
   *
   * Use it for timing, for setup and cleanup, or to stop a command from running. {@link Middleware} shows how to write
   * one.
   *
   * It does not run for an option with its own action, such as `--help`, or when the command line has errors. The
   * middleware of the root is outermost. On one command, the middleware that was added first is outermost.
   */
  addMiddleware(fn: Middleware<O, P>): this {
    this.middleware.push(fn)
    return this
  }

  /**
   * Parse a command line, without running anything.
   *
   * ```ts
   * const result = cli.parseArgv(['build', '--watch'])
   * await result.execute()
   * ```
   *
   * `argv` is what was typed after the name of the program, which is what the process was started with by default. The
   * command line is for the subcommand that it names, or else for the default subcommand, or else for this command. Its
   * errors are not thrown here: they are in the result, and executing the result rejects with them.
   *
   * In the entry file of an app, use {@link runCli}, which parses, runs and logs the errors.
   *
   * @throws When `overrideOption` names an option that the command does not have, or when a plugin finds an error in
   * the app as it gets ready, before the first command line is parsed.
   */
  parseArgv(argv: string[] = process.argv.slice(2)): ParseArgvResult<Arguments, Options & O, SubCommands, P> {
    this.#moments.run()
    return this.parseBySubcommand(argv) ?? this.parseItself(argv)
  }

  // it is undefined when the command line is for this command itself
  private parseBySubcommand(argv: string[]): ParseArgvResult<Arguments, Options & O, SubCommands, P> | undefined {
    const defaultSub: AnyCommand | undefined = findDefaultCommand(this)
    // when no subcommand is named, the default one parses argv, so its options
    // tell which items are values
    const typed = findTypedSubcommand(this, argv, defaultSub)
    if (typed) {
      return typed.sub.parseArgv(typed.argv)
    }
    const byDefault = defaultSub?.parseArgv(argv)
    // an option with an action that this command has too, such as `--help`, is
    // for this command
    const isActionHere = byDefault && findOption(this, byDefault.optionAction?.name ?? '')
    return isActionHere ? undefined : byDefault
  }

  // the command line is for this command, and not for a subcommand
  private parseItself(typedArgv: string[]): ParseArgvResult<Arguments, Options & O, SubCommands, P> {
    // this is checked here and not in `overrideOption`, as the option may be
    // added later
    assertOverridesNameOptions(commandsFromRoot<AnyCommand>(this)[0])
    const argv = markEndOfOptions(this, typedArgv)
    const inputTransforms = collectFromRoot<AnyCommand, InputTransform>(this, (command) => {
      return command.#inputTransforms
    })
    const line = parseCommandLine(this, argv, inputTransforms)
    const data = {
      path: namesFromRoot(this).slice(0, -1),
      name: this.name,
      argv,
      args: line.argumentValues as Arguments,
      opts: definedValuesOf(line) as Options & O,
      errors: findCommandLineErrors(this, line),
      cmd: this as Command<Arguments, Options & O, SubCommands, P>,
    }
    const optionAction = findOptionAction(line)
    const logger = this.logger
    const execute = () => {
      return this.runParsed({ ...data, logger } as unknown as RunContext<A, O, Subs, P>, optionAction?.action)
    }
    return { ...data, optionAction, execute } as ParseArgvResult<Arguments, Options & O, SubCommands, P>
  }

  // it resolves to what the action returned, or to undefined when a middleware
  // stops the run
  private async runParsed(ctx: RunContext<A, O, Subs, P>, optionAction?: OptionActionHandler): Promise<unknown> {
    // the option runs in place of the command, also when there are errors
    if (optionAction) {
      return await optionAction(ctx)
    }
    // nothing is logged and the exit code stays, as the caller decides what an
    // error means
    if (ctx.errors) {
      throw new CommandLineError(ctx.errors)
    }
    // a command without an action, such as one that only groups subcommands,
    // prints its help
    const middleware = collectFromRoot<AnyCommand, Middleware<O, P>>(this, (command) => {
      return command.middleware
    })
    return await runMiddleware(middleware, ctx, async () => {
      return this.action ? await this.action(...ctx.args, ctx.opts, ctx) : printHelp(ctx)
    })
  }

  /**
   * Set what this command does.
   *
   * ```ts
   * cmd.addArgument('<file>').setAction((file, opts, ctx) => ctx.logger.log(file))
   * ```
   *
   * The function gets the arguments in the order they were declared, then the options, then the {@link RunContext}. It
   * may be async. What it returns is what executing the parse result gives back.
   *
   * @throws When this command has subcommands.
   */
  setAction(fn: ActionHandler<A, O, Subs, P>, options?: { onlyCtx?: false }): this
  /**
   * Set what this command does, by a function that gets only the {@link RunContext}. The arguments and the options are
   * in it.
   *
   * @throws When this command has subcommands.
   */
  setAction(
    fn: (ctx: RunContext<A, O, Subs, P>) => unknown,
    options: {
      /** Whether the function gets only the context. */
      onlyCtx: true
    }
  ): this
  setAction(
    fn: ActionHandler<A, O, Subs, P> | ((ctx: RunContext<A, O, Subs, P>) => unknown),
    options: { onlyCtx?: boolean } = {}
  ): this {
    if (Object.keys(this.commands).length) {
      throw new Error(`Cannot set an action on "${this.name}" because it has subcommands defined.`)
    }
    const action = options.onlyCtx ? withContextLast(fn as (ctx: RunContext<A, O, Subs, P>) => unknown) : fn
    this.action = setName(this.name, action as never)
    return this
  }
}

// a setting that is called with nothing is turned on, and with undefined off
function switchedOn(passed: [enabled?: boolean]): boolean | undefined {
  return passed.length ? passed[0] : true
}

// `--help` runs this, and so does a command without an action
function printHelp({ cmd, logger }: Parameters<OptionActionHandler>[0]) {
  return logger.log(cmd.renderHelp())
}

// `--version` runs this; a command without a version prints the version of the
// nearest command above it that has one
function printVersion({ cmd, logger }: Parameters<OptionActionHandler>[0]) {
  return logger.log(
    getCommandAndAncestors(cmd).find((command) => {
      return command.version
    })?.version
  )
}

// An option can be named as a property of every object, such as
// `'constructor'`. Its undefined stays, so that reading it does not give that
// property
function definedValuesOf({ values }: ParsedCommandLine): Record<string, unknown> {
  return filter(values, (value, name) => {
    return value !== undefined || name in Object.prototype
  })
}

function withContextLast<Ctx>(fn: (ctx: Ctx) => unknown): (...argsOptsAndCtx: unknown[]) => unknown {
  return (...argsOptsAndCtx) => {
    // the context comes after the arguments and the options
    return fn(argsOptsAndCtx.at(-1) as Ctx)
  }
}
