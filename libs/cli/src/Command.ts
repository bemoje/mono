import type { ActionHandler } from './types/ActionHandler'
import type { AllowedArgumentUsage } from './types/AllowedArgumentUsage'
import type { AllowedSubcommandName } from './types/AllowedSubcommandName'
import type { Argument } from './types/Argument'
import type { ArgumentOptions } from './types/ArgumentOptions'
import type { ArgumentUsage } from './types/ArgumentUsage'
import type { Arguments } from './types/Arguments'
import type { BooleanOptionOptions } from './types/BooleanOptionOptions'
import type { CamelCase } from 'type-fest'
import { CommandLineError } from './CommandLineError'
import type { ConsoleLike } from './types/ConsoleLike'
import type { Example } from './types/Example'
import type { GivenOption } from './types/GivenOption'
import { Help } from './Help'
import type { HelpSettings } from './types/HelpSettings'
import type { ICommand } from './types/ICommand'
import type { InferAddOptionResult } from './types/InferAddOptionResult'
import type { InferAddedArgumentType } from './types/InferAddedArgumentType'
import type { Middleware } from './types/Middleware'
import type { Option } from './types/Option'
import type { OptionActionHandler } from './types/OptionActionHandler'
import type { OptionChanges } from './types/OptionChanges'
import type { OptionOptions } from './types/OptionOptions'
import type { OptionOverride } from './types/OptionOverride'
import type { OptionUsage } from './types/OptionUsage'
import type { OptionValueOf } from './types/OptionValueOf'
import type { OptionValueType } from './types/OptionValueType'
import type { OptionalArgumentOptions } from './types/OptionalArgumentOptions'
import type { OptionalArgumentOptionsWithDefaultValue } from './types/OptionalArgumentOptionsWithDefaultValue'
import type { OptionalOptionOptions } from './types/OptionalOptionOptions'
import type { OptionalVariadicArgumentOptions } from './types/OptionalVariadicArgumentOptions'
import type { OptionalVariadicOptionOptions } from './types/OptionalVariadicOptionOptions'
import type { OverridableName } from './internal/options/OverridableName'
import type { Options } from './types/Options'
import type { ParseArgvResult } from './types/ParseArgvResult'
import type { Plugins } from './types/Plugins'
import type { RequiredArgumentOptions } from './types/RequiredArgumentOptions'
import type { RequiredOptionOptions } from './types/RequiredOptionOptions'
import type { RequiredVariadicArgumentOptions } from './types/RequiredVariadicArgumentOptions'
import type { RequiredVariadicOptionOptions } from './types/RequiredVariadicOptionOptions'
import type { RunContext } from './types/RunContext'
import type { SetFieldType } from 'type-fest'
import type { SetRequired } from 'type-fest'
import type { Simplify } from 'type-fest'
import type { SubCommands } from './types/SubCommands'
import type { SubcommandNameOf } from './types/SubcommandNameOf'
import type { ValueSource } from './types/ValueSource'
import colors from 'ansi-colors'
import { createArgument } from './internal/commands/createArgument'
import { createOption } from './internal/options/createOption'
import { filter } from '@bemoje/iter/filter'
import { findCommand } from './findCommand'
import { findCommandLineErrors } from './internal/words/findCommandLineErrors'
import { findDefaultCommand } from './internal/commands/findDefaultCommand'
import { findOption } from './findOption'
import { findOptionAction } from './internal/words/findOptionAction'
import { findSubcommandIndex } from './internal/words/findSubcommandIndex'
import { getCommandAncestors } from './getCommandAncestors'
import { getCommandAndAncestors } from './getCommandAndAncestors'
import { getCommandAndSiblings } from './getCommandAndSiblings'
import { getCommandOptions } from './getCommandOptions'
import { getCommandSiblings } from './getCommandSiblings'
import { isArgumentRoute } from './internal/options/isArgumentRoute'
import { markEndOfOptions } from './internal/words/markEndOfOptions'
import { namesFromRoot } from './internal/commands/namesFromRoot'
import { pickBy } from 'es-toolkit/object/pickBy'
import { readCommandLine } from './internal/words/readCommandLine'
import { runMiddleware } from './internal/commands/runMiddleware'
import { setName } from '@bemoje/fn/setName'
import { uniq } from 'es-toolkit/array/uniq'
import { valuesOf } from '@bemoje/iter/valuesOf'
import { withAddedOption } from './internal/options/withAddedOption'
import { withoutShort } from './internal/options/withoutShort'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCommand = Command<any, any, any, any>

const CHANGEABLE: ReadonlySet<string> = new Set<keyof OptionChanges>([
  'description',
  'group',
  'defaultValue',
  'defaultValueDescription',
  'hideFromHelp',
  'hideFromConfig',
])

/**
 * a type-safe CLI composer that can parse argv and generate help without execution coupling.
 */
export class Command<
  A extends Arguments = [],
  O extends Options = { help?: boolean },
  Subs extends SubCommands = SubCommands,
  P extends Plugins = {},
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
  /** the name of the subcommand that runs a command line which names none */
  defaultCommand?: string
  /** whether the first option this command does not know begins its arguments */
  unknownOptionsAsArguments?: boolean
  /** whether the first argument ends the options of this command */
  firstArgumentEndsOptions?: boolean
  arguments: Argument[]
  options: Option[]
  optionOverrides: OptionOverride[]
  valueSources: ValueSource[]
  commands: Subs
  /** main action handler executed when command is invoked */
  action?: ActionHandler<A, O, Subs, P>
  #logger?: ConsoleLike
  #preparations: (() => void)[] = []
  #isPrepared?: boolean
  #completions: (() => void)[] = []
  #isPreparing?: boolean
  #expansions: ((given: readonly GivenOption[], taking: ICommand) => GivenOption[])[] = []
  /** the middleware added to this command; a subcommand runs those of its ancestors around its own */
  protected middleware: Middleware<O, P>[]
  /** the callbacks that extend the help of this command, in the order added */
  protected helpExtensions: ((help: Help) => void)[]
  /**
   * what the plugins of this command gave it, by their names, and through the prototype those of the commands above
   * it, also those added later
   */
  readonly plugins!: P

  constructor(name: string, parent?: ICommand & { readonly plugins?: object }) {
    this.name = name
    this.aliases = []
    this.description = ''
    this.examples = []
    this.arguments = []
    this.options = []
    this.optionOverrides = []
    this.valueSources = []
    this.commands = {} as Subs
    this.middleware = []
    this.helpExtensions = []

    // not enumerable: the way up would make the JSON of a command circular
    Object.defineProperty(this, 'parent', {
      value: parent,
      enumerable: false,
      writable: true,
      configurable: false,
    })
    // not enumerable either: a plugin may hold its command
    Object.defineProperty(this, 'plugins', {
      value: Object.create(parent?.plugins ?? null),
      enumerable: false,
    })

    if (!parent) {
      this.addBuiltinOption('-h, --help', 'Display help information', printHelp)
    }
  }

  /**
   * extend the help of this command and of the commands below it: the callback is called for each render with what
   * renders it, to set its settings or replace its methods. Those of the ancestors are called first, so a later one
   * wins, and that of a subcommand over that of its parent.
   */
  extendHelp(extend: (help: Help) => void): this {
    this.helpExtensions.push(extend)
    return this
  }

  /** sets the settings of the help of this command and of the commands below it, as one more extension of it */
  setHelpSettings(settings: HelpSettings): this {
    return this.extendHelp((help) => {
      help.setSettings(settings)
    })
  }

  /** what renders the help of the command, made anew, as the extensions of it and of those above it leave it */
  createHelp(): Help {
    this.prepareTree()
    const help = new Help(this)
    for (const extend of this.helpExtensionsFor()) {
      extend(help)
    }
    return help
  }

  /** renders the help text of the command, from a help object made for this render */
  renderHelp(config: { noColor?: boolean } = {}): string {
    const result = this.createHelp().render()
    return config.noColor ? colors.stripColor(result) : result
  }

  /** the help extensions that apply to this command: those of its ancestors, the root's first, then its own */
  protected helpExtensionsFor(): ((help: Help) => void)[] {
    return (this.parent ? this.parent.helpExtensionsFor() : []).concat(this.helpExtensions)
  }

  /** sets command aliases, flattening nested arrays */
  setAliases(...aliases: (string | string[])[]): this {
    this.aliases = []
    this.addAliases(...aliases)
    return this
  }

  /** this command as it is read, where its own type would be taken for a type parameter */
  protected asICommand(): ICommand {
    return this
  }

  /** adds aliases to existing ones. One that is the name or an alias of a sibling command is an error. */
  addAliases(...aliases: (string | string[])[]): this {
    const siblings = getCommandSiblings(this.asICommand())
    for (const alias of uniq(aliases.flat())) {
      if (isCalled(this, alias)) {
        continue
      }
      const owner = siblings.find((sibling) => {
        return isCalled(sibling, alias)
      })
      if (owner) {
        const aliasesOfAll = getCommandAndSiblings(this.asICommand())
          .map((command) => {
            return `${command.name}: ${command.aliases.join(', ')}`
          })
          .join('\n')
        throw new Error(
          `Could not add alias for the command, '${this.name}'. Alias, "${alias}" is already used by a sibling command, '${owner.name}'.\n${aliasesOfAll}`
        )
      }
      this.aliases.push(alias)
    }
    this.aliases.sort((a, b) => {
      return a.length - b.length
    })
    return this
  }

  /**
   * sets the version of the command, which `--version` prints, with the short flag `short`: `-V` by default, which
   * leaves `-v` to `--verbose`. Called again, the last short flag is the one.
   */
  setVersion(
    version: string,
    { short = 'V' }: { short?: 'v' | 'V' } = {}
  ): InferAddOptionResult<A, O, { version?: boolean }, Subs, P> {
    this.version = version
    this.options = this.options.filter((option) => {
      return !(option.builtin && option.name === 'version')
    })
    if (!findOption(this, 'version')) {
      this.addBuiltinOption(`-${short}, --version`, 'Display semver version', printVersion)
    }
    return this as never
  }

  /** sets the command summary */
  setSummary(summary?: string): this {
    this.summary = summary
    return this
  }

  /** sets command description, joining variadic lines */
  setDescription(...lines: string[]): this {
    this.description = lines.join('\n')
    return this
  }

  /**
   * adds an example of the command: what follows its name path on the command line (`'-v in.txt'`), and what it does.
   * The help of the command and of each above it lists it last, after the names of the commands from the root.
   */
  addExample(commandLine: string, description?: string): this {
    this.examples.push([commandLine, description])
    return this
  }

  /** sets whether the help leaves the command out */
  setHideFromHelp(hideFromHelp: boolean | undefined = true): this {
    this.hideFromHelp = hideFromHelp
    return this
  }

  /**
   * run a command line that names no subcommand by one of them, as if it were named: what that one takes, this command
   * takes too, and its help lists the arguments, options, description and examples of that one. `--help` and
   * `--version` stay this command's. The subcommand is one that is added already.
   */
  setDefaultCommand(name: keyof Subs & string): this {
    if (!Object.hasOwn(this.commands, name)) {
      throw new Error(`Cannot make "${name}" the default of "${this.name}" because it is no subcommand of it.`)
    }
    this.defaultCommand = name
    return this
  }

  /** sets the command group for help organization */
  setGroup(group?: string): this {
    this.group = group
    return this
  }

  /**
   * take the first option that this command does not know, and every word after it, as arguments, as if `--` came
   * before them: for a command that hands them on to another program. The argv of the parse result has that `--`.
   * Without it, such an option is an error.
   */
  setUnknownOptionsAsArguments(enabled: boolean | undefined = true): this {
    this.unknownOptionsAsArguments = enabled
    return this
  }

  /**
   * take the first argument, and every word after it, as arguments, as if `--` came before it: for a command whose
   * words after the first argument go to another program as they are, also an option that this command knows.
   * The argv of the parse result has that `--`. Options are given before the first argument.
   */
  setFirstArgumentEndsOptions(enabled: boolean | undefined = true): this {
    this.firstArgumentEndsOptions = enabled
    return this
  }

  /**
   * extend the command by a plugin: a function of it, which adds to it as anyone does and returns it, so that the
   * types of what it added follow. Returns what the plugin returns.
   */
  use<Result extends ICommand>(plugin: (cmd: this) => Result): Result {
    return plugin(this)
  }

  /**
   * put what a plugin gives on the command, as `plugins.<name>` of it and of every command below it, and return the
   * command typed with it. A name that the command, one above it or one below it has is an error.
   */
  addPlugin<Name extends string, Plugin extends object>(
    name: Name,
    plugin: Plugin
  ): Command<A, O, Subs, P & { [K in Name]: Plugin }> {
    if (name in this.plugins || pluginNamesWithin(this).includes(name)) {
      throw new Error(
        `Cannot add the plugin "${name}" to "${this.name}": it, or a command above or below it, has one of that name.`
      )
    }
    // defined, not assigned, as a subcommand is
    Object.defineProperty(this.plugins, name, { value: plugin, enumerable: true })
    return this as never
  }

  /**
   * change how an option that this command has, its own or an inherited one, is shown and defaulted, on this command and
   * on those below it: those above and beside it have it as before, and it is read as before, also when it is hidden.
   * Of two overrides the nearer wins, and of one command's the later, each property by itself. A new default value drops
   * the description of the one before, and undefined is as left out. What may not change is an error, and so is, when
   * the command line is read, a name that is no option of the command or a built-in one.
   */
  overrideOption<Name extends OverridableName<O>>(name: Name, changes: OptionChanges<NonNullable<O[Name]>>): this {
    const refused = Object.keys(changes).find((key) => {
      return !CHANGEABLE.has(key)
    })
    if (refused !== undefined) {
      const path = namesFromRoot(this.asICommand()).join(' ')
      throw new Error(
        `Cannot override "${refused}" of the option "${name}" of "${path}": only ${[...CHANGEABLE].join(', ')} may change.`
      )
    }
    const defined = pickBy(changes, (value) => {
      return value !== undefined
    })
    this.optionOverrides.push({ name, changes: defined as OptionChanges })
    return this
  }

  /**
   * ask `source` for the value of each option that is not typed, on this command and on those below it: after those of
   * the commands above it and those added to it before. The first that answers wins over the default of the option.
   */
  addValueSource(source: ValueSource): this {
    this.valueSources.push(source)
    return this
  }

  /**
   * call `prepare` once, when the commands are complete: before the first word is read or help is rendered by any
   * command of the tree. Those of the root are called first, then depth first, each command's in the order added, one
   * added while they run after the others of that command. What it throws is thrown on.
   */
  beforeRead(prepare: () => void): this {
    this.#preparations.push(prepare)
    return this
  }

  /**
   * call `check` once, when all that is added before the first read has been added, also by subcommands and by
   * commands added then: for what holds of all commands and options together, whatever the order they and the plugins
   * were declared in. It adds nothing to the tree. Those of the root are called first, then depth first, each command's
   * in the order added. What it throws is thrown on.
   */
  whenComplete(check: () => void): this {
    this.#completions.push(check)
    return this
  }

  /**
   * make more of the options given on a command line of this command and of the commands below it, before their values
   * are made, as by putting what a named preset holds where it is named. Those of the ancestors are called first, the
   * root's first, then its own, each in the order added and handed what the one before returned, and the command that
   * takes the command line. An error it throws is an error of the command line.
   */
  expand(expand: (given: readonly GivenOption[], taking: ICommand) => GivenOption[]): this {
    this.#expansions.push(expand)
    return this
  }

  // the whole tree from its root down, as the help of a command shows what is
  // below it
  protected prepareTree(): void {
    if (this.parent) {
      this.parent.prepareTree()
      return
    }
    // what is called may render help, which comes here again: the tree is not
    // complete before the first of the calls is done
    const isNested = this.#isPreparing
    this.#isPreparing = true
    try {
      // again: one may add a command where the walk has passed
      let isAnyCalled: boolean
      do {
        isAnyCalled = this.prepareWithSubcommands()
      } while (isAnyCalled)
      if (!isNested) {
        this.completeWithSubcommands()
      }
    } finally {
      this.#isPreparing = isNested
    }
  }

  // whether any was called
  protected prepareWithSubcommands(): boolean {
    let isAnyCalled = false
    if (!this.#isPrepared) {
      // first: what is called may render help
      this.#isPrepared = true
      for (const prepare of this.#preparations) {
        prepare()
        isAnyCalled = true
      }
    }
    for (const sub of valuesOf(this.commands)) {
      // only a command is added as a subcommand
      isAnyCalled = (sub as unknown as AnyCommand).prepareWithSubcommands() || isAnyCalled
    }
    return isAnyCalled
  }

  protected completeWithSubcommands(): void {
    // taken out: each is called once
    for (const check of this.#completions.splice(0)) {
      check()
    }
    for (const sub of valuesOf(this.commands)) {
      ;(sub as unknown as AnyCommand).completeWithSubcommands()
    }
  }

  protected expansionsFor(): ((given: readonly GivenOption[], taking: ICommand) => GivenOption[])[] {
    return (this.parent ? this.parent.expansionsFor() : []).concat(this.#expansions)
  }

  /**
   * add a subcommand by its aliases and its name, each alias before a `|`: `'s | search'` is `'search'` with the alias
   * `'s'`. `Name` is its name. Returns this command, with the subcommand typed among its subcommands.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addCommand<Name extends string, Sub extends Command<any, any, any, any> = Command<[], O, {}, P>>(
    spec: AllowedSubcommandName<A, `${string} | ${Name}`>,
    cb?: (cmd: Command<[], O, {}, P>, parent: this) => Sub
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in SubcommandNameOf<Name>]: Sub }, P>

  /**
   * add a subcommand, configured by the callback, and return this command, with the subcommand typed among its
   * subcommands. It inherits the options of this command, also those added after it.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addCommand<Name extends string, Sub extends Command<any, any, any, any> = Command<[], O, {}, P>>(
    name: AllowedSubcommandName<A, Name>,
    cb?: (cmd: Command<[], O, {}, P>, parent: this) => Sub
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in Name]: Sub }, P>

  /** add a command that was made elsewhere as a subcommand, by its aliases and its name, and return this command */
  addCommand<Name extends string, Made extends AnyCommand>(
    spec: AllowedSubcommandName<A, `${string} | ${Name}`>,
    command: Made
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in SubcommandNameOf<Name>]: Made }, P>

  /**
   * add a command that was made on its own, with no parent, as a subcommand, and return this command. It is then as
   * one made here: it gets the name given, and inherits --help in place of its own.
   */
  addCommand<Name extends string, Made extends AnyCommand>(
    name: AllowedSubcommandName<A, Name>,
    command: Made
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in Name]: Made }, P>

  // implementation
  addCommand(spec: string, cbOrMade?: ((cmd: never, parent: this) => AnyCommand) | AnyCommand): unknown {
    const [cb, made] = typeof cbOrMade === 'function' ? [cbOrMade, undefined] : [undefined, cbOrMade]
    const { name, aliases } = readSubcommandSpec(spec)
    assertCanAddSubcommand(this, name)
    const sub: Command<[], O, {}, P> = made ?? new Command<[], O, {}, P>(name, this)
    if (made) {
      this.adoptAsSubcommand(name, made)
    }
    // defined, not assigned: to assign `'__proto__'` would set a prototype
    Object.defineProperty(this.commands, name, {
      value: sub,
      enumerable: true,
      writable: true,
      configurable: true,
    })
    // After it is a subcommand: an alias may not be that of a sibling
    sub.addAliases(aliases)
    cb?.(sub as never, this)
    return this as never
  }

  /**
   * makes a command that was made elsewhere a subcommand of this one, as one made here: under the name given, and
   * without the --help of a root, which it inherits from here on.
   */
  protected adoptAsSubcommand(name: string, made: AnyCommand): void {
    const refuse = (why: string): never => {
      throw new Error(`Cannot add the command "${made.name}" as subcommand "${name}" of "${this.name}": ${why}`)
    }
    if (made.parent) {
      refuse(`it is a subcommand of "${made.parent.name}"`)
    }
    if (getCommandAndAncestors(this.asICommand()).includes(made)) {
      refuse(`"${this.name}" is below it`)
    }
    const isOfUser = (option: Option) => {
      return !option.builtin
    }
    const inherited = getCommandOptions(this).filter(isOfUser)
    const route = inherited.find(isArgumentRoute)
    const [argument] = argumentsWithin(made)
    if (route && argument) {
      refuse(`it takes the argument ${argument.usage}, and arguments are routed to ${route.flags}`)
    }
    for (const own of [...made.options, ...optionsBelow(made)].filter(isOfUser)) {
      if (route && isArgumentRoute(own)) {
        refuse(`arguments are routed to its option ${own.flags}, as to ${route.flags}`)
      }
      const hasNameOfOwn = (o: Option) => {
        return o.long === own.long || haveOneShortFlag(own, o)
      }
      const other = inherited.find(hasNameOfOwn)
      if (other) {
        refuse(`its option ${own.flags} has the long name or the short flag of ${other.flags}`)
      }
    }
    const takenPlugin = pluginNamesWithin(made).find((plugin) => {
      return plugin in this.plugins
    })
    if (takenPlugin !== undefined) {
      refuse(`it or a command below it has a plugin "${takenPlugin}", as "${this.name}" has`)
    }
    const siblings: ICommand[] = valuesOf(this.commands)
    for (const alias of made.aliases) {
      const owner = siblings.find((sibling) => {
        return isCalled(sibling, alias)
      })
      if (owner) {
        refuse(`its alias "${alias}" is used by the command "${owner.name}"`)
      }
    }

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

  /** add required variadic argument, eg.: `<name...>` */
  addArgument<const Opts extends RequiredVariadicArgumentOptions>(
    usage: AllowedArgumentUsage<this, `<${string}...>`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>[]], O, Subs, P>

  /** add required argument, eg.: `<name>` */
  addArgument<const Opts extends RequiredArgumentOptions>(
    usage: AllowedArgumentUsage<this, `<${string}>`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>], O, Subs, P>

  /** add optional variadic argument with defaults, eg.: `[name...]` */
  addArgument<const Opts extends OptionalVariadicArgumentOptions>(
    usage: AllowedArgumentUsage<this, `[${string}...]`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>[]], O, Subs, P>

  /** add optional argument with default, eg.: `[name]` */
  addArgument<const Opts extends OptionalArgumentOptionsWithDefaultValue>(
    usage: AllowedArgumentUsage<this, `[${string}]`>,
    options: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>], O, Subs, P>

  /** add optional argument, eg.: `[name]` */
  addArgument<const Opts extends OptionalArgumentOptions>(
    usage: AllowedArgumentUsage<this, `[${string}]`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts> | undefined], O, Subs, P>

  // implementation
  addArgument(usage: ArgumentUsage, options: ArgumentOptions = {}): unknown {
    const argument = createArgument(usage, options)
    // A word after the name of the command would be a subcommand or an
    // argument, and nothing tells which
    if (Object.keys(this.commands).length) {
      throw new Error(`Cannot add argument ${usage} to "${this.name}" because it already has subcommands defined.`)
    }
    assertArgumentCanFollow(argument, this.arguments.at(-1))
    const route = getCommandOptions(this).find(isArgumentRoute)
    if (route) {
      throw new Error(
        `Cannot add argument ${usage} to "${this.name}" because arguments are routed to its option ${route.flags}.`
      )
    }
    this.arguments.push(argument)
    return this as never
  }

  /** add optional variadic option with defaults (before the optional value, whose `[path]` also matches `[patterns...]`), eg.: `-e, --exclude [patterns...]` */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} [${string}...]`,
    options?: OptionalVariadicOptionOptions<T, P>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: OptionValueOf<T>[] } & Omit<O, CamelCase<Long>>>, Subs, P>
  /** add option with an optional value and a default that cannot be turned off, eg.: `-o, --output [path]` */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} [${string}]`,
    options: OptionalOptionOptions<T, P> & { defaultValue: OptionValueOf<T>; implicitValue?: undefined }
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: OptionValueOf<T> } & Omit<O, CamelCase<Long>>>, Subs, P>
  /** add option with an optional value, eg.: `-o, --output [path]`. With an implicit value it can be turned off */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} [${string}]`,
    options?: OptionalOptionOptions<T, P>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: OptionValueOf<T> } & Omit<O, CamelCase<Long>>>, Subs, P>
  /** add variadic option that may be left out and needs a value when given, eg.: `-i, --include <patterns...>` */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} <${string}...>`,
    options: RequiredVariadicOptionOptions<T, P> & { required: false }
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: OptionValueOf<T>[] } & Omit<O, CamelCase<Long>>>, Subs, P>
  /** add required variadic option, eg.: `-i, --include <patterns...>` */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} <${string}...>`,
    options?: RequiredVariadicOptionOptions<T, P> & { required?: undefined }
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: OptionValueOf<T>[] } & Omit<O, CamelCase<Long>>>, Subs, P>
  /** add option that may be left out and needs its value when given, eg.: `-f, --file <path>` */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} <${string}>`,
    options: RequiredOptionOptions<T, P> & { required: false }
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: OptionValueOf<T> } & Omit<O, CamelCase<Long>>>, Subs, P>
  /** add required option with a value, eg.: `-f, --file <path>` */
  addOption<Long extends string, const T extends OptionValueType = 'string'>(
    flags: `${'' | `-${string}, `}--${Long} <${string}>`,
    options?: RequiredOptionOptions<T, P> & { required?: undefined }
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: OptionValueOf<T> } & Omit<O, CamelCase<Long>>>, Subs, P>
  /** add boolean flag option with default, eg.: `-v, --verbose` */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long}`,
    options: SetFieldType<SetRequired<BooleanOptionOptions<P>, 'defaultValue'>, 'defaultValue', boolean>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: boolean } & Omit<O, CamelCase<Long>>>, Subs, P>
  /** add boolean flag option, eg.: `-v, --verbose` */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long}`,
    options?: SetFieldType<BooleanOptionOptions<P>, 'defaultValue', undefined | never>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: boolean } & Omit<O, CamelCase<Long>>>, Subs, P>

  /**
   * adds command-line option with type inference. Parses format: `[-s, ]--long [<value>|[value]|<value...>|[value...]]`
   */
  addOption<Long extends string>(flags: OptionUsage<Long>, opts: Partial<OptionOptions<P>> = {}): unknown {
    const option = createOption(flags, opts)
    const optionsAbove = this.parent ? getCommandOptions(this.parent) : []
    const others = [...optionsAbove, ...this.options, ...optionsBelow(this)]
    assertOptionNamesAreFree(option, others)
    assertArgumentsAreFree(option, others, argumentsWithin(this))
    // A built-in of this command gives way to it. One of an ancestor does so
    // too, but only when the options of this command are collected
    this.options = withAddedOption(this.options, option)
    return this as never
  }

  /** adds a built-in option, with its action if any; it goes without its short flag when an option already has that */
  protected addBuiltinOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long}`,
    description: string,
    action?: OptionActionHandler
  ): this {
    const option: Option = { ...createOption(flags, { description, action }), builtin: true }
    const isShortTaken = this.options.some((own) => {
      return haveOneShortFlag(option, own)
    })
    this.options.push(isShortTaken ? withoutShort(option) : option)
    return this
  }

  /**
   * what this command logs with, and gives its actions to log with: the logger set on it, or that of its parent, and
   * `console` when none is set. Setting it reaches the commands below this one.
   */
  get logger(): ConsoleLike {
    return this.#logger ?? this.parent?.logger ?? console
  }

  set logger(logger: ConsoleLike) {
    this.#logger = logger
  }

  /** sets the logger of this command and of those below it */
  setLogger(logger: ConsoleLike): this {
    this.logger = logger
    return this
  }

  /**
   * add a middleware: a function around the action of this command and of every command below it, also those added
   * before it. It does not run for the action of an option (`--help`), nor when the command line is invalid. Those of
   * the root run outermost, each command's in the order added. Calling next, the second argument, runs what is inside
   * and resolves to what the action returned; not calling it ends the run.
   */
  addMiddleware(fn: Middleware<O, P>): this {
    this.middleware.push(fn)
    return this
  }

  /**
   * parses command-line arguments with subcommand support and type-safe validation: a word that names a subcommand
   * gives the rest to it, and without one the default subcommand, if there is one, gets them all. Nothing runs until
   * the result is executed.
   */
  parseArgv(words: string[] = process.argv.slice(2)): ParseArgvResult<Arguments, Options & O, SubCommands, P> {
    type Result = ParseArgvResult<Arguments, Options & O, SubCommands, P>
    this.prepareTree()
    const defaultSub = findDefaultCommand(this)
    // the words are read as the command that would take them reads them
    const subIndex = findSubcommandIndex(this, words, defaultSub)
    if (subIndex !== -1) {
      // there is one: the index is of a word that names it
      const sub = findCommand(this, words[subIndex])!
      const wordsOfSub = words.filter((_, i) => {
        return i !== subIndex
      })
      return sub.parseArgv(wordsOfSub) as unknown as Result
    }
    const byDefault = defaultSub?.parseArgv(words)
    // an option with an action that this command has too, as --help, is its own
    if (byDefault && !findOption(this, byDefault.optionAction?.name ?? '')) {
      return byDefault as unknown as Result
    }

    // not where they are made: an option may be added to a command above later
    assertOverridesNameOptions(getCommandAndAncestors(this.asICommand()).at(-1)!)
    const argv = markEndOfOptions(this, words)
    const line = readCommandLine(this, argv, this.expansionsFor())
    const data = {
      path: getCommandAncestors(this)
        .map((ancestor) => {
          return ancestor.name
        })
        .reverse(),
      name: this.name,
      argv,
      args: line.args as Arguments,
      opts: filter(line.values, (value, name) => {
        // an undefined of its own keeps an option named as `'constructor'` from
        // reading as the property of that name
        return value !== undefined || name in Object.prototype
      }) as Options & O,
      errors: findCommandLineErrors(this, line),
      cmd: this as Command<Arguments, Options & O, SubCommands, P>,
    }
    const optionAction = findOptionAction(line)
    const logger = this.logger
    const execute = () => {
      return this.runParsed({ ...data, logger } as unknown as RunContext<A, O, Subs, P>, optionAction?.action)
    }

    return { ...data, optionAction, execute } as unknown as Result
  }

  /**
   * runs what a command line that was parsed asks for, and gives what it returned: the action of the option given, or
   * the action of the command inside its middleware. A middleware that ends the run before the action gives
   * undefined, and a command line that is not valid rejects.
   */
  protected async runParsed(ctx: RunContext<A, O, Subs, P>, optionAction?: OptionActionHandler): Promise<unknown> {
    // an option with an action (--help) runs in place of the command, also for
    // an invalid command line
    if (optionAction) {
      return await optionAction(ctx)
    }
    // nothing is logged and the process is left as it is: what an error means
    // is for the caller to decide
    if (ctx.errors) {
      throw new CommandLineError(ctx.errors)
    }
    // a command without an action, as one that only groups subcommands, shows
    // its help
    return await runMiddleware(this.middlewareFor(), ctx, async () => {
      return this.action ? await this.action(...ctx.args, ctx.opts, ctx) : printHelp(ctx)
    })
  }

  /**
   * sets the main action handler for this command, which is executed inside the middleware when the command is invoked.
   * The handler receives parsed arguments and options with correct typings. It may return a value (or a promise of one):
   * running the parse result gives it back. It may ask for the context of the run alone in their place.
   */
  setAction(fn: ActionHandler<A, O, Subs, P>, options?: { onlyCtx?: false }): this
  setAction(
    fn: (ctx: RunContext<A, O, Subs, P>) => unknown,
    options: {
      /** the handler receives the context of the run alone */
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

  /** the middleware that runs for this command: that of its ancestors, the root's first, then its own */
  protected middlewareFor(): Middleware<O, P>[] {
    const inherited: Middleware<O, P>[] = this.parent ? this.parent.middlewareFor() : []
    return inherited.concat(this.middleware)
  }
}

// what `--help` does, and also a command that has no action of its own
function printHelp({ cmd, logger }: Parameters<OptionActionHandler>[0]) {
  return logger.log(cmd.renderHelp())
}

function assertOverridesNameOptions(cmd: ICommand): void {
  for (const { name } of cmd.optionOverrides ?? []) {
    // by its name alone: an override that says a flag changes nothing
    const option = getCommandOptions(cmd).find((own) => {
      return own.name === name
    })
    if (!option || option.builtin) {
      const why = option ? 'it is built in' : 'it has no such option'
      throw new Error(`Cannot override the option "${name}" of "${namesFromRoot(cmd).join(' ')}": ${why}.`)
    }
  }
  valuesOf(cmd.commands).forEach(assertOverridesNameOptions)
}

function isCalled(command: ICommand, word: string): boolean {
  return command.name === word || command.aliases.includes(word)
}

// what `--version` does: a command without a version of its own takes that of
// the nearest one above it
function printVersion({ cmd, logger }: Parameters<OptionActionHandler>[0]) {
  return logger.log(
    getCommandAndAncestors(cmd).find((command) => {
      return command.version
    })?.version
  )
}

// a subcommand is added by its name alone, or after its aliases, each before
// a |: 's | search' is 'search', with the alias 's'
function readSubcommandSpec(spec: string): { name: string; aliases: string[] } {
  const words = spec.split('|').map((word) => {
    return word.trim()
  })
  // there is one: a split string has a part
  const name = words.pop()!
  if (!name || words.includes('')) {
    throw new Error(
      `A subcommand is added by its name, or by its aliases and its name: 's | search'. Got "${spec}".`
    )
  }
  return { name, aliases: words }
}

function assertCanAddSubcommand(parent: AnyCommand, name: string): void {
  // A word after the name of the command would be a subcommand or an argument,
  // and nothing tells which
  if (parent.arguments.length) {
    throw new Error(
      `Cannot add subcommand "${name}" to "${parent.name}" because it already has arguments defined.`
    )
  }
  // A word after the name of the command would run its action or name a
  // subcommand, and it could not do both
  if (parent.action) {
    throw new Error(`Cannot add subcommand "${name}" to "${parent.name}" because it has an action.`)
  }
  const siblings: ICommand[] = valuesOf(parent.commands)
  if (
    siblings.some((sibling) => {
      return isCalled(sibling, name)
    })
  ) {
    const path = [...namesFromRoot(parent), name].join(' ')
    const taken = siblings.flatMap((sibling) => {
      return [sibling.name, ...sibling.aliases]
    })
    throw new Error(
      `Command name "${path}" is already used by a sibling command or its aliases: ${taken.join(', ')}`
    )
  }
}

function pluginNamesWithin(command: AnyCommand): string[] {
  const subcommands: AnyCommand[] = valuesOf(command.commands)
  return [...Object.keys(command.plugins), ...subcommands.flatMap(pluginNamesWithin)]
}

function optionsBelow(command: ICommand): Option[] {
  return valuesOf(command.commands).flatMap((sub) => {
    return [...sub.options, ...optionsBelow(sub)]
  })
}

function assertArgumentCanFollow(argument: Argument, previous: Argument | undefined): void {
  const { usage, required } = argument
  if (previous?.variadic) {
    throw new Error(`Cannot add argument ${usage} after variadic argument ${previous.usage}`)
  }
  if (required && previous && !previous.required) {
    throw new Error(`Cannot add required argument ${usage} after optional argument ${previous.usage}`)
  }
  if (required && previous?.defaultValue) {
    throw new Error(
      `Cannot add required argument ${usage} after optional argument with default value ${previous.usage}`
    )
  }
}

// a built-in option does not count: it gives way to one of the user's
function assertOptionNamesAreFree(option: Option, others: readonly Option[]): void {
  for (const other of others.filter((o) => {
    return !o.builtin
  })) {
    if (other.long === option.long) {
      throw new Error(`Option long name, --${option.long} already in use by: ${other.flags}`)
    }
    if (haveOneShortFlag(option, other)) {
      throw new Error(`Option short name, -${option.short} already in use by: ${other.flags}`)
    }
  }
}

function haveOneShortFlag(option: Option, other: Option): boolean {
  return option.short !== undefined && option.short === other.short
}

// a word is an argument of the command or one routed to an option, and nothing
// tells which
function assertArgumentsAreFree(option: Option, others: readonly Option[], args: readonly Argument[]): void {
  if (!isArgumentRoute(option)) {
    return
  }
  const route = others.find(isArgumentRoute)
  if (route) {
    throw new Error(`Cannot add option ${option.flags}: arguments are already routed to ${route.flags}`)
  }
  const [argument] = args
  if (argument) {
    throw new Error(
      `Cannot add option ${option.flags}: arguments cannot be routed to it beside the argument ${argument.usage}`
    )
  }
}

function argumentsWithin(command: ICommand): Argument[] {
  return [...command.arguments, ...valuesOf(command.commands).flatMap(argumentsWithin)]
}

function withContextLast<Ctx>(fn: (ctx: Ctx) => unknown): (...argsOptsAndCtx: unknown[]) => unknown {
  return (...argsOptsAndCtx) => {
    // the context is last: it comes after the arguments and the options
    return fn(argsOptsAndCtx.at(-1) as Ctx)
  }
}
