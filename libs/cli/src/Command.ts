import type { ActionHandler } from './types/ActionHandler'
import type { ActionResult } from './types/ActionResult'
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
import { Help } from './Help'
import type { ICommand } from './types/ICommand'
import type { InferAddOptionResult } from './types/InferAddOptionResult'
import type { InferAddedArgumentType } from './types/InferAddedArgumentType'
import type { Middleware } from './types/Middleware'
import type { Option } from './types/Option'
import type { OptionActionHandler } from './types/OptionActionHandler'
import type { OptionOptions } from './types/OptionOptions'
import type { OptionUsage } from './types/OptionUsage'
import type { OptionalArgumentOptions } from './types/OptionalArgumentOptions'
import type { OptionalArgumentOptionsWithDefaultValue } from './types/OptionalArgumentOptionsWithDefaultValue'
import type { OptionalOptionOptions } from './types/OptionalOptionOptions'
import type { OptionalVariadicArgumentOptions } from './types/OptionalVariadicArgumentOptions'
import type { OptionalVariadicOptionOptions } from './types/OptionalVariadicOptionOptions'
import type { Options } from './types/Options'
import type { ParseArgvResult } from './types/ParseArgvResult'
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
import colors from 'ansi-colors'
import { createArgument } from './lib/internal/createArgument'
import { createOption } from './lib/internal/createOption'
import { filterObject } from '@bemoje/object/filterObject'
import { findCommand } from './findCommand'
import { findCommandLineErrors } from './lib/internal/findCommandLineErrors'
import { findFirstArgumentIndex } from './lib/internal/findFirstArgumentIndex'
import { findOption } from './findOption'
import { findOptionAction } from './lib/internal/findOptionAction'
import { findSubcommandIndex } from './lib/internal/findSubcommandIndex'
import { findUnknownOptionIndex } from './findUnknownOptionIndex'
import { getCommandAncestors } from './getCommandAncestors'
import { getCommandAndAncestors } from './getCommandAndAncestors'
import { getCommandAndSiblings } from './getCommandAndSiblings'
import { getCommandOptions } from './getCommandOptions'
import { getCommandSiblings } from './getCommandSiblings'
import { namesFromRoot } from './lib/internal/namesFromRoot'
import { readCommandLine } from './lib/internal/readCommandLine'
import { runMiddleware } from './lib/internal/runMiddleware'
import { setName } from '@bemoje/fn/setName'
import { uniq } from 'es-toolkit/array/uniq'
import { valuesOf } from '@bemoje/object/valuesOf'
import { withAddedOption } from './lib/internal/withAddedOption'
import { withoutShort } from './lib/internal/withoutShort'

/** Logs the help of the command that matched: what `--help` does, and a command that has no action of its own. */
const printHelp: OptionActionHandler = ({ cmd, logger }) => {
  return logger.log(cmd.renderHelp())
}

/** Logs the version of the command that matched, or of the nearest one above it that has one: what `--version` does. */
const printVersion: OptionActionHandler = ({ cmd, logger }) => {
  return logger.log(
    getCommandAndAncestors(cmd).find((command) => {
      return command.version
    })?.version
  )
}

/** a command of any arguments, options and subcommands */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCommand = Command<any, any, any>

/** Whether a command is called by the word: it is its name or one of its aliases. */
function isCalled(command: ICommand, word: string): boolean {
  return command.name === word || command.aliases.includes(word)
}

/** Throws when the command cannot have a subcommand of the name: for what it has, or for a sibling called so. */
function assertCanAddSubcommand(parent: AnyCommand, name: string): void {
  // A word after the name of the command would be a subcommand or an argument, and nothing tells which
  if (parent.arguments.length) {
    throw new Error(
      `Cannot add subcommand "${name}" to "${parent.name}" because it already has arguments defined.`
    )
  }
  // A word after the name of the command would run its action or name a subcommand, and it could not do both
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

/** Throws when the argument cannot come after the last one: none after a variadic one, none required after an optional one. */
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

/**
 * The name and the aliases of a subcommand as it is added: its name alone, or after its aliases, each before a `|`:
 * `'s | search'` is `search`, with the alias `s`.
 */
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

/** Throws when one of the options, of the user, has the long name or the short flag of the option. */
function assertOptionNamesAreFree(option: Option, others: Option[]): void {
  for (const other of others.filter((o) => {
    return !o.builtin
  })) {
    if (other.long === option.long) {
      throw new Error(`Option long name, --${option.long} already in use by: ${other.flags}`)
    }
    if (option.short !== undefined && other.short === option.short) {
      throw new Error(`Option short name, -${option.short} already in use by: ${other.flags}`)
    }
  }
}

/** An action as the command calls it, with the arguments, the options and the context: it gives `fn` the context. */
function withContextLast<Ctx>(fn: (ctx: Ctx) => unknown): (...argsOptsAndCtx: unknown[]) => unknown {
  return (...argsOptsAndCtx) => {
    // the context is last: it comes after the arguments and the options
    return fn(argsOptsAndCtx.at(-1) as Ctx)
  }
}

/**
 * a type-safe CLI composer that can parse argv and generate help without execution coupling.
 */
export class Command<
  A extends Arguments = [],
  O extends Options = { help?: boolean },
  Subs extends SubCommands = SubCommands,
  /** what the action returns (see `setAction`), which `execute()` gives back; undefined for a subcommand without one */
  R = unknown,
> implements ICommand {
  /** parent command in the hierarchy, undefined for root command */
  parent?: Command<Arguments, Options & O>
  /** the command name used to invoke it */
  name: string
  /** semantic version string displayed by --version flag */
  version?: string
  /** alternative names for invoking this command */
  aliases: string[]
  /** one line: shown in command lists, and first in the help of the command */
  summary?: string
  /** what more there is to say, shown after the summary in the help of the command */
  description: string
  /** examples of the command (`addExample`), each what follows its name path on the command line */
  examples: Example[]
  /** whether to exclude from help listings */
  hidden?: boolean
  /** category for organizing related commands in help output */
  group?: string
  /** whether the first option this command does not know begins its arguments (`setUnknownOptionsAsArguments`) */
  unknownOptionsAsArguments?: boolean
  /** whether the first argument ends the options of this command (`setFirstArgumentEndsOptions`) */
  firstArgumentEndsOptions?: boolean
  /** positional arguments this command accepts */
  arguments: Argument[]
  /** the options (flags) added to this command; `getCommandOptions` gives these and the ones it inherits */
  options: Option[]
  /** subcommands registered with this command */
  commands: Subs
  /** main action handler executed when command is invoked */
  action?: ActionHandler<A, O, Subs, R>
  /** the logger set on this command, if any */
  #logger?: ConsoleLike
  /** the middleware added to this command; a subcommand runs those of its ancestors around its own */
  protected middleware: Middleware<O>[]
  /** the callbacks of `helpConfiguration` of this command */
  protected helpSettings: ((help: Help) => void)[]
  /** how a `Help` is made for this command and those below it (`setHelp`); `new Help(cmd)` when no ancestor says either */
  protected helpFactory?: (cmd: ICommand) => Help

  constructor(name: string, parent?: ICommand) {
    this.name = name
    this.aliases = []
    this.description = ''
    this.examples = []
    this.arguments = []
    this.options = []
    this.commands = {} as Subs
    this.middleware = []
    this.helpSettings = []

    // make parent non-enumerable to avoid circular references for toJSON compatibility
    Object.defineProperty(this, 'parent', { value: parent, enumerable: false, writable: true })

    if (!parent) {
      this.addBuiltinOption('-h, --help', 'Display help information', printHelp)
    }
  }

  /**
   * configure how the help of this command and of the commands below it is rendered. The callback is called with the
   * `Help` of each render, after those of the ancestors, so a later setting wins, and that of a subcommand over that
   * of its parent.
   */
  helpConfiguration(cb?: (help: Help) => void): this {
    if (cb) {
      this.helpSettings.push(cb)
    }
    return this
  }

  /**
   * Set a factory function that creates a `Help` instance for this command and its subcommands. The nearest command with a factory decides.
   */
  setHelp(create: (cmd: ICommand) => Help): this {
    this.helpFactory = create
    return this
  }

  /** renders the help text of the command, with a `Help` made for this render */
  renderHelp(config: { noColor?: boolean } = {}): string {
    const help = this.createHelp(this)
    for (const configure of this.helpSettingsFor()) {
      configure(help)
    }
    const result = help.render()
    return config.noColor ? colors.stripColor(result) : result
  }

  /** a `Help` for a command, made as this command or the nearest ancestor that says how (`setHelp`) makes one */
  protected createHelp(cmd: ICommand): Help {
    if (this.helpFactory) {
      return this.helpFactory(cmd)
    }
    return this.parent ? this.parent.createHelp(cmd) : new Help(cmd)
  }

  /** the help settings that apply to this command: those of its ancestors, the root's first, then its own */
  protected helpSettingsFor(): ((help: Help) => void)[] {
    return (this.parent ? this.parent.helpSettingsFor() : []).concat(this.helpSettings)
  }

  /** sets command aliases, flattening nested arrays */
  setAliases(...aliases: (string | string[])[]): this {
    this.aliases = []
    this.addAliases(...aliases)
    return this
  }

  /** this command as the `ICommand` it is, where its own type would be taken for a type parameter */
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

  /** sets the command version */
  setVersion(version: string): InferAddOptionResult<A, O, { version?: boolean }, Subs, R> {
    this.version = version
    if (!findOption(this, 'version')) {
      this.addBuiltinOption('-V, --version', 'Display semver version', printVersion)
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

  /** sets whether command is hidden from help */
  setHidden(hidden: boolean | undefined = true): this {
    this.hidden = hidden
    return this
  }

  /** sets the command group for help organization */
  setGroup(group?: string): this {
    this.group = group
    return this
  }

  /**
   * take the first option that this command does not know, and every word after it, as arguments, as if `--` came
   * before them: for a command that hands them on to another program. `argv` of the parse result has that `--`.
   * Without it, such an option is an error.
   */
  setUnknownOptionsAsArguments(enabled: boolean | undefined = true): this {
    this.unknownOptionsAsArguments = enabled
    return this
  }

  /**
   * take the first argument, and every word after it, as arguments, as if `--` came before it: for a command whose
   * words after the first argument go to another program as they are, also an option that this command knows.
   * `argv` of the parse result has that `--`. Options are given before the first argument.
   */
  setFirstArgumentEndsOptions(enabled: boolean | undefined = true): this {
    this.firstArgumentEndsOptions = enabled
    return this
  }

  /**
   * add a subcommand and return the subcommand. The subcommand inherits the options of this command, also those
   * added after it. Its name may come after its aliases, each before a `|`: `'s | search'` is `search` with the alias `s`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  command<Name extends string, Sub extends Command<any, any, any> = Command<[], O, {}, undefined>>(
    name: AllowedSubcommandName<A, Name>,
    cb?: (cmd: Command<[], O, {}, undefined>, parent: this) => Sub
  ): Sub

  /**
   * add a command that was made elsewhere (`new Command(name)`) as a subcommand, and return it. It is then as one made
   * here: it gets the name given, and inherits --help in place of its own.
   */
  command<Name extends string, Made extends AnyCommand>(name: AllowedSubcommandName<A, Name>, command: Made): Made

  // implementation
  command(spec: string, cbOrMade?: ((cmd: never, parent: this) => AnyCommand) | AnyCommand): AnyCommand {
    const [cb, made] = typeof cbOrMade === 'function' ? [cbOrMade, undefined] : [undefined, cbOrMade]
    const { name, aliases } = readSubcommandSpec(spec)
    assertCanAddSubcommand(this, name)
    const sub: Command<[], O, {}> = made ?? new Command<[], O, {}>(name, this)
    if (made) {
      this.adoptAsSubcommand(name, made)
    }
    Reflect.set(this.commands, name, sub)
    // After it is a subcommand: an alias may not be that of a sibling
    sub.addAliases(aliases)

    return cb ? cb(sub as never, this) : sub
  }

  /**
   * add a subcommand by its aliases and its name (`'s | search'`, see `command`), and return this command. `Name` is its
   * name. All options are inherited by the subcommand.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addCommand<Name extends string, Sub extends Command<any, any, any> = Command<[], O, {}, undefined>>(
    spec: AllowedSubcommandName<A, `${string} | ${Name}`>,
    cb: (cmd: Command<[], O, {}, undefined>, parent: this) => Sub
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in SubcommandNameOf<Name>]: Sub }, R>

  /** add a subcommand (see `command`), and return this command. All options are inherited by the subcommand. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addCommand<Name extends string, Sub extends Command<any, any, any> = Command<[], O, {}, undefined>>(
    name: AllowedSubcommandName<A, Name>,
    cb: (cmd: Command<[], O, {}, undefined>, parent: this) => Sub
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in Name]: Sub }, R>

  /** add a command that was made elsewhere as a subcommand, by its aliases and its name, and return this command */
  addCommand<Name extends string, Made extends AnyCommand>(
    spec: AllowedSubcommandName<A, `${string} | ${Name}`>,
    command: Made
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in SubcommandNameOf<Name>]: Made }, R>

  /** add a command that was made elsewhere as a subcommand (see `command`), and return this command */
  addCommand<Name extends string, Made extends AnyCommand>(
    name: AllowedSubcommandName<A, Name>,
    command: Made
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in Name]: Made }, R>

  // implementation
  addCommand(name: string, cbOrMade: ((cmd: never, parent: this) => AnyCommand) | AnyCommand) {
    this.command(name as never, cbOrMade as never)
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
    for (const own of [...made.options, ...made.optionsBelow()].filter(isOfUser)) {
      const hasNameOfOwn = (o: Option) => {
        return o.long === own.long || (own.short !== undefined && o.short === own.short)
      }
      const other = inherited.find(hasNameOfOwn)
      if (other) {
        refuse(`its option ${own.flags} has the long name or the short flag of ${other.flags}`)
      }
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
  }

  /** add required variadic argument, eg.: `<name...>` */
  addArgument<const Opts extends RequiredVariadicArgumentOptions>(
    usage: AllowedArgumentUsage<this, `<${string}...>`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>[]], O, Subs, R>

  /** add required argument, eg.: `<name>` */
  addArgument<const Opts extends RequiredArgumentOptions>(
    usage: AllowedArgumentUsage<this, `<${string}>`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>], O, Subs, R>

  /** add optional variadic argument with defaults, eg.: `[name...]` */
  addArgument<const Opts extends OptionalVariadicArgumentOptions>(
    usage: AllowedArgumentUsage<this, `[${string}...]`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>[]], O, Subs, R>

  /** add optional argument with default, eg.: `[name]` */
  addArgument<const Opts extends OptionalArgumentOptionsWithDefaultValue>(
    usage: AllowedArgumentUsage<this, `[${string}]`>,
    options: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>], O, Subs, R>

  /** add optional argument, eg.: `[name]` */
  addArgument<const Opts extends OptionalArgumentOptions>(
    usage: AllowedArgumentUsage<this, `[${string}]`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts> | undefined], O, Subs, R>

  // implementation
  addArgument(usage: ArgumentUsage, options: ArgumentOptions = {}) {
    const argument = createArgument(usage, options)
    // A word after the name of the command would be a subcommand or an argument, and nothing tells which
    if (Object.keys(this.commands).length) {
      throw new Error(`Cannot add argument ${usage} to "${this.name}" because it already has subcommands defined.`)
    }
    assertArgumentCanFollow(argument, this.arguments.at(-1))
    this.arguments.push(argument)
    return this as never
  }

  /** add optional variadic option with defaults (before the optional string option, whose `[path]` also matches `[patterns...]`), eg.: `-e, --exclude [patterns...]` */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long} [${string}...]`,
    options?: OptionalVariadicOptionOptions
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: string[] } & Omit<O, CamelCase<Long>>>, Subs, R>
  /** add optional string option, eg.: `-o, --output [path]` */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long} [${string}]`,
    options?: SetFieldType<OptionalOptionOptions, 'defaultValue', undefined | never>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: string } & Omit<O, CamelCase<Long>>>, Subs, R>
  /** add optional string option with default, eg.: `-o, --output [path]` */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long} [${string}]`,
    options: SetFieldType<SetRequired<OptionalOptionOptions, 'defaultValue'>, 'defaultValue', string>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: string } & Omit<O, CamelCase<Long>>>, Subs, R>
  /** add required variadic option, eg.: `-i, --include <patterns...>` */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long} <${string}...>`,
    options?: RequiredVariadicOptionOptions
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: string[] } & Omit<O, CamelCase<Long>>>, Subs, R>
  /** add required string option, eg.: `-f, --file <path>` */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long} <${string}>`,
    options?: RequiredOptionOptions
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: string } & Omit<O, CamelCase<Long>>>, Subs, R>
  /** add boolean flag option with default, eg.: `-v, --verbose` */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long}`,
    options: SetFieldType<SetRequired<BooleanOptionOptions, 'defaultValue'>, 'defaultValue', boolean>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: boolean } & Omit<O, CamelCase<Long>>>, Subs, R>
  /** add boolean flag option, eg.: `-v, --verbose` */
  addOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long}`,
    options?: SetFieldType<BooleanOptionOptions, 'defaultValue', undefined | never>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: boolean } & Omit<O, CamelCase<Long>>>, Subs, R>

  /**
   * adds command-line option with type inference. Parses format: `[-s, ]--long [<value>|[value]|<value...>|[value...]]`
   */
  addOption<Long extends string>(flags: OptionUsage<Long>, opts: Partial<OptionOptions> = {}) {
    const option = createOption(flags, opts)
    const optionsAbove = this.parent ? getCommandOptions(this.parent) : []
    assertOptionNamesAreFree(option, [...optionsAbove, ...this.options, ...this.optionsBelow()])
    // A built-in of this command gives way to it. For one of an ancestor, `getCommandOptions` does the same when the
    // options of this command are asked for.
    this.options = withAddedOption(this.options, option)
    return this as never
  }

  /** the options added to the commands below this one */
  protected optionsBelow(): Option[] {
    return Object.values(this.commands).flatMap((sub) => {
      return [...sub.options, ...sub.optionsBelow()]
    })
  }

  /** adds a built-in option, with its action if any; it goes without its short flag when an option already has that */
  protected addBuiltinOption<Long extends string>(
    flags: `${'' | `-${string}, `}--${Long}`,
    description: string,
    action?: OptionActionHandler
  ): this {
    const option: Option = { ...createOption(flags, { description, action }), builtin: true }
    const isShortTaken = this.options.some((own) => {
      return own.short === option.short
    })
    this.options.push(isShortTaken ? withoutShort(option) : option)
    return this
  }

  /**
   * what this command logs with (`ctx.logger`): the logger set on it, or that of its parent, and `console` when none
   * is set. Setting it reaches the commands below this one.
   */
  get logger(): ConsoleLike {
    return this.#logger ?? this.parent?.logger ?? console
  }

  set logger(logger: ConsoleLike) {
    this.#logger = logger
  }

  /** sets the logger of this command and those below it (`logger`) */
  setLogger(logger: ConsoleLike): this {
    this.logger = logger
    return this
  }

  /**
   * add a middleware: a function around the action of this command and of every command below it, also those added
   * before it. It does not run for the action of an option (`--help`), nor when the command line is invalid. Those of
   * the root run outermost, each command's in the order added. `next()` runs what is inside and resolves to what the
   * action returned; not calling it ends the run.
   */
  use(fn: Middleware<O>): this {
    this.middleware.push(fn)
    return this
  }

  /**
   * parses command-line arguments with subcommand support and type-safe validation: a word that names a subcommand
   * gives the rest to it. Nothing runs until `execute()` of the result is called.
   */
  parseArgv(
    words: string[] = process.argv.slice(2)
  ): ParseArgvResult<Arguments, Options & O, SubCommands, ActionResult<Subs, R>> {
    type Result = ParseArgvResult<Arguments, Options & O, SubCommands, ActionResult<Subs, R>>
    const subIndex = findSubcommandIndex(this, words)
    if (subIndex !== -1) {
      // there is one: the index is of a word that names it
      const sub = findCommand(this, words[subIndex])!
      const wordsOfSub = words.filter((_, i) => {
        return i !== subIndex
      })
      return sub.parseArgv(wordsOfSub) as unknown as Result
    }

    const argv = this.markEndOfOptions(words)
    const line = readCommandLine(this, argv)
    const data = {
      path: getCommandAncestors(this)
        .map((ancestor) => {
          return ancestor.name
        })
        .reverse(),
      name: this.name,
      argv,
      args: line.args as Arguments,
      opts: filterObject(line.values, (value) => {
        return value !== undefined
      }) as Options & O,
      errors: findCommandLineErrors(this, line),
      cmd: this as Command<Arguments, Options & O>,
    }
    const optionAction = findOptionAction(line)
    const logger = this.logger
    const execute = () => {
      return this.runParsed({ ...data, logger } as unknown as RunContext, optionAction?.action)
    }

    return { ...data, optionAction, execute } as unknown as Result
  }

  /**
   * the words with `--` where the options end without one, when the command is set to end them there: at the first
   * option it does not know (`setUnknownOptionsAsArguments`), or at its first argument (`setFirstArgumentEndsOptions`)
   */
  protected markEndOfOptions(words: string[]): string[] {
    const ends = [
      this.unknownOptionsAsArguments ? findUnknownOptionIndex(this, words) : -1,
      this.firstArgumentEndsOptions ? findFirstArgumentIndex(this, words) : -1,
    ].filter((index) => {
      return index !== -1
    })
    if (!ends.length) {
      return words
    }
    const end = Math.min(...ends)
    return [...words.slice(0, end), '--', ...words.slice(end)]
  }

  /**
   * runs what a command line that was parsed asks for, and gives what it returned: the action of the option given, or
   * the action of the command inside its middleware. A middleware that ends the run before the action gives
   * undefined, and a command line that is not valid rejects.
   */
  protected async runParsed(ctx: RunContext, optionAction?: OptionActionHandler): Promise<unknown> {
    // an option with an action (--help) runs in place of the command, also for an invalid command line
    if (optionAction) {
      return await optionAction(ctx)
    }
    // nothing is logged and the process is left as it is: what an error means is for the caller (see `runCli`)
    if (ctx.errors) {
      throw new CommandLineError(ctx.errors)
    }
    // a command without an action, as one that only groups subcommands, shows its help
    const { cmd } = ctx
    return await runMiddleware(cmd.middlewareFor(), ctx, async () => {
      return cmd.action ? await cmd.action(...ctx.args, ctx.opts as never, ctx as never) : printHelp(ctx)
    })
  }

  /**
   * sets the main action handler for this command, which is executed inside the middleware when the command is invoked.
   * The handler receives parsed arguments and options with correct typings. It may return a value (or a promise of one):
   * `execute()` of the parse result gives it back, typed. With `onlyCtx`, it receives the context of the run alone.
   */
  setAction<Result>(
    fn: ActionHandler<A, O, Subs, Result>,
    options?: { onlyCtx?: false }
  ): Command<A, O, Subs, Awaited<Result>>
  setAction<Result>(
    fn: (ctx: RunContext<A, O, Subs>) => Promise<Result> | Result,
    options: { onlyCtx: true }
  ): Command<A, O, Subs, Awaited<Result>>
  setAction<Result>(
    fn: ActionHandler<A, O, Subs, Result> | ((ctx: RunContext<A, O, Subs>) => Promise<Result> | Result),
    options: { onlyCtx?: boolean } = {}
  ): Command<A, O, Subs, Awaited<Result>> {
    if (Object.keys(this.commands).length) {
      throw new Error(`Cannot set an action on "${this.name}" because it has subcommands defined.`)
    }
    const typed = this as unknown as Command<A, O, Subs, Awaited<Result>>
    const action = options.onlyCtx ? withContextLast(fn as (ctx: RunContext<A, O, Subs>) => unknown) : fn
    typed.action = setName(this.name, action as never)
    return typed
  }

  /** the middleware that runs for this command: that of its ancestors, the root's first, then its own */
  protected middlewareFor(): Middleware<O>[] {
    return (this.parent ? this.parent.middlewareFor() : []).concat(this.middleware)
  }
}
