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
import { Help } from './Help'
import type { HookActionHandler } from './types/HookActionHandler'
import type { HookDefinition } from './types/HookDefinition'
import type { ICommand } from './types/ICommand'
import type { InferAddOptionResult } from './types/InferAddOptionResult'
import type { InferAddedArgumentType } from './types/InferAddedArgumentType'
import type { Middleware } from './types/Middleware'
import type { Option } from './types/Option'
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
import { checkOptionValues } from './lib/internal/checkOptionValues'
import { collectVariadicOptionValues } from './lib/internal/collectVariadicOptionValues'
import colors from 'ansi-colors'
import { createLogger } from '@bemoje/node/createLogger'
import { createOption } from './lib/internal/createOption'
import { filterObject } from '@bemoje/object/filterObject'
import { findCommand } from './findCommand'
import { findOption } from './findOption'
import { findSubcommandIndex } from './lib/internal/findSubcommandIndex'
import { findUnknownOptionIndex } from './findUnknownOptionIndex'
import { getCommandAncestors } from './getCommandAncestors'
import { getCommandAndAncestors } from './getCommandAndAncestors'
import { getCommandAndSiblings } from './getCommandAndSiblings'
import { getCommandOptions } from './getCommandOptions'
import { inspect } from 'util'
import { kebabCase } from 'es-toolkit/string/kebabCase'
import { mergeOptionDefaults } from './lib/internal/mergeOptionDefaults'
import { mergeOptionEnv } from './lib/internal/mergeOptionEnv'
import { normalizeArgv } from './lib/internal/normalizeArgv'
import { objSortKeys } from '@bemoje/object/objSortKeys'
import { parseArgs } from 'util'
import { resolveArguments } from './lib/internal/resolveArguments'
import { resolveCommandOptions } from './lib/internal/resolveCommandOptions'
import { runMiddleware } from './lib/internal/runMiddleware'
import { setName } from '@bemoje/fn/setName'
import { uniq } from 'es-toolkit/array/uniq'
import { validateParsed } from './lib/internal/validateParsed'
import { valuesOf } from '@bemoje/object/valuesOf'

/** a command of any arguments, options and subcommands */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCommand = Command<any, any, any>

/**
 * a hook as a command keeps it: with the option it was added for, which says the commands it runs for. `first` is the
 * built-in --debug, which runs before everything else. `builtin` is the hook that a built-in option came with.
 */
type OwnHook = HookDefinition<Arguments, Options> & { option: Option; first?: boolean; builtin?: boolean }

/**
 * a type-safe CLI composer that can parse argv and generate help without execution coupling.
 */
export class Command<
  A extends Arguments = [],
  O extends Options = { help?: boolean; debug?: boolean },
  Subs extends SubCommands = SubCommands,
  /** what the action returns (see `setAction`), which `execute()` gives back */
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
  /** the aliases that were generated from the name of this command, and give way to a name or an alias given by hand */
  protected generatedAliases: Set<string>
  /** one line: shown in command lists, and first in the help of the command */
  summary?: string
  /** what more there is to say, shown after the summary in the help of the command */
  description: string
  /** whether to exclude from help listings */
  hidden?: boolean
  /** category for organizing related commands in help output */
  group?: string
  /** whether the first option this command does not know begins its arguments (`setUnknownOptionsAsArguments`) */
  unknownOptionsAsArguments?: boolean
  /** positional arguments this command accepts */
  arguments: Argument[]
  /** the options (flags) added to this command; `getCommandOptions` gives these and the ones it inherits */
  options: Option[]
  /** subcommands registered with this command */
  commands: Subs
  /** main action handler executed when command is invoked */
  action?: ActionHandler<A, O, Subs, R>
  /** the option hooks (e.g., --help, --version) added to this command; a subcommand runs those of its ancestors too */
  protected hooks: OwnHook[]
  /** the middleware added to this command; a subcommand runs those of its ancestors around its own */
  protected middleware: Middleware[]
  /** the callbacks of `helpConfiguration` of this command */
  protected helpSettings: ((help: Help) => void)[]
  /** how a `Help` is made for this command and those below it (`setHelp`); `new Help(cmd)` when no ancestor says either */
  protected helpFactory?: (cmd: ICommand) => Help

  constructor(name: string, parent?: ICommand) {
    this.name = name
    this.aliases = []
    this.generatedAliases = new Set()
    this.description = ''
    this.arguments = []
    this.options = []
    this.commands = {} as Subs
    this.hooks = []
    this.middleware = []
    this.helpSettings = []

    // make parent non-enumerable to avoid circular references for toJSON compatibility
    Object.defineProperty(this, 'parent', { value: parent, enumerable: false, writable: true })

    if (!parent) {
      this.addBuiltinOption(
        '-D, --debug',
        'Display debug information',
        ({ cmd, ...data }) => {
          data.logger.debug(inspect(cmd, { depth: 3, colors: true }))
          data.logger.debug(inspect(data, { depth: 1, colors: true }))
        },
        { first: true }
      )

      this.addBuiltinOption('-h, --help', 'Display help information', ({ cmd }) => console.log(cmd.renderHelp()), {
        ends: true,
      })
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
   * render the help of this command and of the commands below it with a `Help` of your own, such as an instance of a
   * subclass of `Help`. The nearest command that has one decides.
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
    return this.helpFactory ? this.helpFactory(cmd) : this.parent ? this.parent.createHelp(cmd) : new Help(cmd)
  }

  /** the help settings that apply to this command: those of its ancestors, the root's first, then its own */
  protected helpSettingsFor(): ((help: Help) => void)[] {
    return (this.parent ? this.parent.helpSettingsFor() : []).concat(this.helpSettings)
  }

  /** sets command aliases, flattening nested arrays */
  setAliases(...aliases: (string | string[])[]): this {
    this.aliases = []
    this.generatedAliases.clear()
    this.addAliases(...aliases)
    return this
  }

  protected asICommand(): ICommand {
    return this
  }

  /**
   * adds aliases to existing ones. An alias that was generated for a sibling command gives way; one that is the name of
   * a sibling, or was given to it by hand, is an error.
   */
  addAliases(...aliases: (string | string[])[]): this {
    const siblings = this.parent ? valuesOf(this.parent.commands).filter((c) => c !== this.asICommand()) : []
    for (const a of uniq(aliases.flat())) {
      // given by hand from here on, also when it was generated for this command
      this.generatedAliases.delete(a)
      if (this.aliases.includes(a) || a === this.name) {
        continue
      }
      const owner = siblings.find((c) => c.name === a || c.aliases.includes(a))
      if (owner && !owner.giveUpGeneratedAlias(a)) {
        const siblingAliases = getCommandAndSiblings(this.asICommand())
          .map((c) => `${c.name}: ${c.aliases.join(', ')}`)
          .join('\n')
        throw new Error(
          `Could not add alias for the command, '${this.name}'. Alias, "${a}" is already used by a sibling command, '${owner.name}'.\n${siblingAliases}`
        )
      }
      this.aliases.push(a)
    }
    this.aliases.sort((a, b) => a.length - b.length)
    return this
  }

  /** drops an alias when it was generated from the name of this command, and says whether it was */
  protected giveUpGeneratedAlias(alias: string): boolean {
    if (!this.generatedAliases.delete(alias)) {
      return false
    }
    this.aliases = this.aliases.filter((a) => a !== alias)
    return true
  }

  /** sets the command version */
  setVersion(version: string): InferAddOptionResult<A, O, { version?: boolean }, Subs> {
    this.version = version
    return findOption(this, 'version')
      ? (this as never)
      : (this.addBuiltinOption(
          '-V, --version',
          'Display semver version',
          ({ cmd }) => console.log(getCommandAndAncestors(cmd).find((c) => c.version)?.version),
          { ends: true }
        ) as never)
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
   * add a subcommand and return the subcommand. The subcommand inherits the options of this command and their hooks,
   * also those added after it.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  command<Name extends string, Sub extends Command<any, any, any> = Command<[], O, {}>>(
    name: AllowedSubcommandName<A, Name>,
    cb?: (cmd: Command<[], O, {}>, parent: this) => Sub
  ): Sub

  /**
   * add a command that was made elsewhere (`new Command(name)`) as a subcommand, and return it. It is then as one made
   * here: it gets the name given, and inherits --debug and --help in place of its own.
   */
  command<Name extends string, Made extends AnyCommand, Sub extends AnyCommand = Made>(
    name: AllowedSubcommandName<A, Name>,
    cb: ((cmd: Made, parent: this) => Sub) | undefined,
    command: Made
  ): Sub

  // implementation
  command<Sub extends AnyCommand>(name: string, cb?: (cmd: never, parent: this) => Sub, made?: AnyCommand): Sub {
    // A word after the name of the command would be a subcommand or an argument, and nothing tells which
    if (this.arguments.length) {
      throw new Error(
        `Cannot add subcommand "${name}" to "${this.name}" because it already has arguments defined.`
      )
    }
    // a name in use by a sibling: its name, or an alias it was given by hand. An alias generated for it gives way
    const owner = valuesOf(this.commands).find((c) => c.name === name || c.aliases.includes(name))
    if (owner && !owner.giveUpGeneratedAlias(name)) {
      const path = getCommandAndAncestors(this.asICommand())
        .map((c) => c.name)
        .reverse()
        .concat(name)
      const taken = valuesOf(this.commands).flatMap((c) => [c.name, ...c.aliases])
      throw new Error(
        `Command name "${path.join(' ')}" is already used by a sibling command or its aliases: ${taken.join(', ')}`
      )
    }

    const sub: Command<[], O, {}> = made ?? new Command<[], O, {}>(name, this)
    if (made) {
      this.adoptAsSubcommand(name, made)
    }
    const taken = valuesOf(this.commands).flatMap((c) => [c.name, ...c.aliases])
    const kebab = kebabCase(name)
    const words = kebab.split('-')
    const initials = words.map((s) => s[0]).join('')
    // A name of one word and at most three characters gets no alias: it would save a letter or two, and take that
    // letter from a longer command (`ts` would take `t` from `typecheck`)
    if (![...taken, ...sub.aliases].includes(initials) && (initials.length > 1 || name.length > 3)) {
      sub.addAliases(initials)
      sub.generatedAliases.add(initials)
    }

    ;(this.commands as Record<string, unknown>)[name] = sub

    return (cb ? cb(sub as never, this) : sub) as never
  }

  /** add a subcommand and return the subcommand. All options are inherited by the subcommand. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addCommand<Name extends string, Sub extends Command<any, any, any> = Command<[], O, {}>>(
    name: AllowedSubcommandName<A, Name>,
    cb: (cmd: Command<[], O, {}>, parent: this) => Sub
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in Name]: Sub }>

  /** add a command that was made elsewhere as a subcommand (see `command`), and return this command */
  addCommand<Name extends string, Made extends AnyCommand, Sub extends AnyCommand = Made>(
    name: AllowedSubcommandName<A, Name>,
    cb: ((cmd: Made, parent: this) => Sub) | undefined,
    command: Made
  ): Command<A, O, (SubCommands extends Subs ? {} : Subs) & { [K in Name]: Sub }>

  // implementation
  addCommand(name: string, cb?: (cmd: never, parent: this) => AnyCommand, made?: AnyCommand) {
    this.command(name as never, cb as never, made as never)
    return this as never
  }

  /**
   * makes a command that was made elsewhere a subcommand of this one, as one made here: under the name given, and
   * without the --debug and --help of a root, which it inherits from here on. A hook that was added to it for one of
   * the two is kept, for the option it inherits.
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
    const inherited = getCommandOptions(this).filter((o) => !o.builtin)
    for (const own of [...made.options, ...made.optionsBelow()].filter((o) => !o.builtin)) {
      const other = inherited.find((o) => o.long === own.long || o.short === own.short)
      if (other) {
        refuse(`its option ${own.flags} has the long name or the short flag of ${other.flags}`)
      }
    }
    // an alias generated for a sibling gives way; its name, or an alias it was given by hand, does not
    const siblingsWith = (alias: string) =>
      valuesOf(this.commands).filter((c) => c.name === alias || c.aliases.includes(alias))
    for (const alias of made.aliases) {
      const owner = siblingsWith(alias).find((c) => !c.generatedAliases.has(alias))
      if (owner) {
        refuse(`its alias "${alias}" is used by the command "${owner.name}"`)
      }
    }
    for (const alias of made.aliases) {
      siblingsWith(alias).forEach((c) => c.giveUpGeneratedAlias(alias))
    }

    const builtinsOfARoot = new Set(
      made.options.filter((o) => o.builtin && (o.name === 'debug' || o.name === 'help'))
    )
    const hooksOfThose = made.hooks.filter((hook) => builtinsOfARoot.has(hook.option))
    made.options = made.options.filter((o) => !builtinsOfARoot.has(o))
    made.hooks = made.hooks.filter((hook) => !builtinsOfARoot.has(hook.option))
    made.aliases = made.aliases.filter((alias) => alias !== name)
    made.name = name
    made.parent = this as never
    for (const hook of hooksOfThose.filter((one) => !one.builtin)) {
      made.addHook(hook.name, hook.action, hook)
    }
  }

  /** add required variadic argument, eg.: `<name...>` */
  addArgument<const Opts extends RequiredVariadicArgumentOptions>(
    usage: AllowedArgumentUsage<this, `<${string}...>`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>[]], O, Subs>

  /** add required argument, eg.: `<name>` */
  addArgument<const Opts extends RequiredArgumentOptions>(
    usage: AllowedArgumentUsage<this, `<${string}>`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>], O, Subs>

  /** add optional variadic argument with defaults, eg.: `[name...]` */
  addArgument<const Opts extends OptionalVariadicArgumentOptions>(
    usage: AllowedArgumentUsage<this, `[${string}...]`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>[]], O, Subs>

  /** add optional argument with default, eg.: `[name]` */
  addArgument<const Opts extends OptionalArgumentOptionsWithDefaultValue>(
    usage: AllowedArgumentUsage<this, `[${string}]`>,
    options: Opts
  ): Command<[...A, InferAddedArgumentType<Opts>], O, Subs>

  /** add optional argument, eg.: `[name]` */
  addArgument<const Opts extends OptionalArgumentOptions>(
    usage: AllowedArgumentUsage<this, `[${string}]`>,
    options?: Opts
  ): Command<[...A, InferAddedArgumentType<Opts> | undefined], O, Subs>

  // implementation
  addArgument(usage: ArgumentUsage, options: ArgumentOptions = {}) {
    if (!/^<(.*?)>$|^\[(.*?)]$/.test(usage)) {
      throw new Error(`Invalid argument format: ${usage}`)
    }

    // A word after the name of the command would be a subcommand or an argument, and nothing tells which
    if (Object.keys(this.commands).length) {
      throw new Error(`Cannot add argument ${usage} to "${this.name}" because it already has subcommands defined.`)
    }

    const name = usage.slice(1, -1).replace(/\.{3}$/, '')
    const required = usage.startsWith('<')
    const variadic = usage.slice(0, -1).endsWith('...')

    const prevArg = this.arguments[this.arguments.length - 1]

    if (prevArg?.variadic) {
      throw new Error(`Cannot add argument ${usage} after variadic argument ${prevArg.usage}`)
    }

    if (required && prevArg && !prevArg?.required) {
      throw new Error(`Cannot add required argument ${usage} after optional argument ${prevArg?.usage}`)
    }

    if (required && prevArg?.defaultValue) {
      throw new Error(
        `Cannot add required argument ${usage} after optional argument with default value ${prevArg.usage}`
      )
    }

    const arg: Argument = { usage, name, required, variadic, ...options }

    if (variadic && !arg.defaultValue) {
      arg.defaultValue = [] as string[]
    }

    this.arguments.push(arg)
    return this as never
  }

  /** add optional variadic option with defaults (before the optional string option, whose `[path]` also matches `[patterns...]`), eg.: `-e, --exclude [patterns...]` */
  addOption<Long extends string>(
    flags: `-${string}, --${Long} [${string}...]`,
    options?: OptionalVariadicOptionOptions
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: string[] } & Omit<O, CamelCase<Long>>>, Subs>
  /** add optional string option, eg.: `-o, --output [path]` */
  addOption<Long extends string>(
    flags: `-${string}, --${Long} [${string}]`,
    options?: SetFieldType<OptionalOptionOptions, 'defaultValue', undefined | never>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: string } & Omit<O, CamelCase<Long>>>, Subs>
  /** add optional string option with default, eg.: `-o, --output [path]` */
  addOption<Long extends string>(
    flags: `-${string}, --${Long} [${string}]`,
    options: SetFieldType<SetRequired<OptionalOptionOptions, 'defaultValue'>, 'defaultValue', string>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: string } & Omit<O, CamelCase<Long>>>, Subs>
  /** add required variadic option, eg.: `-i, --include <patterns...>` */
  addOption<Long extends string>(
    flags: `-${string}, --${Long} <${string}...>`,
    options?: RequiredVariadicOptionOptions
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: string[] } & Omit<O, CamelCase<Long>>>, Subs>
  /** add required string option, eg.: `-f, --file <path>` */
  addOption<Long extends string>(
    flags: `-${string}, --${Long} <${string}>`,
    options?: RequiredOptionOptions
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: string } & Omit<O, CamelCase<Long>>>, Subs>
  /** add boolean flag option with default, eg.: `-v, --verbose` */
  addOption<Long extends string>(
    flags: `-${string}, --${Long}`,
    options: SetFieldType<SetRequired<BooleanOptionOptions, 'defaultValue'>, 'defaultValue', boolean>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]: boolean } & Omit<O, CamelCase<Long>>>, Subs>
  /** add boolean flag option, eg.: `-v, --verbose` */
  addOption<Long extends string>(
    flags: `-${string}, --${Long}`,
    options?: SetFieldType<BooleanOptionOptions, 'defaultValue', undefined | never>
  ): Command<A, Simplify<{ [K in CamelCase<Long>]?: boolean } & Omit<O, CamelCase<Long>>>, Subs>

  /**
   * adds command-line option with type inference. Parses format: `-s, --long [<value>|[value]|<value...>|[value...]]`
   */
  addOption<Long extends string>(flags: OptionUsage<Long>, opts: Partial<OptionOptions> = {}) {
    const ins = createOption(flags, opts)

    // an option that is not built-in and has the long name or the short flag: of an ancestor, of this command or of a
    // descendant
    const others = [
      ...(this.parent ? getCommandOptions(this.parent) : []),
      ...this.options,
      ...this.optionsBelow(),
    ]
    for (const opt of others) {
      if (opt.builtin) {
        continue
      }
      if (opt.long === ins.long) {
        throw new Error(`Option long name, --${ins.long} already in use by: ${opt.flags}`)
      }
      if (opt.short === ins.short) {
        throw new Error(`Option short name, -${ins.short} already in use by: ${opt.flags}`)
      }
    }

    // a built-in of this command gives way: the option replaces one of its long name, hooks included, and takes the
    // short flag of one, which then keeps only its long name. For a built-in of an ancestor, `getCommandOptions` does
    // the same when the options of this command are asked for.
    for (const opt of this.options) {
      if (opt.long === ins.long) {
        this.options = this.options.filter((o) => o !== opt)
        this.hooks = this.hooks.filter((h) => h.option !== opt)
      } else if (opt.short === ins.short) {
        opt.short = undefined
        opt.flags = `--${opt.long}`
      }
    }

    this.options.push(ins)
    return this as never
  }

  /** the options added to the commands below this one */
  protected optionsBelow(): Option[] {
    return Object.values(this.commands).flatMap((sub) => [...sub.options, ...sub.optionsBelow()])
  }

  /** adds a built-in option with its hook; it goes without its short flag when an option already has that */
  protected addBuiltinOption<Long extends string>(
    flags: `-${string}, --${Long}`,
    description: string,
    action: HookActionHandler<Arguments, Options>,
    hook: { ends?: boolean; first?: boolean }
  ): this {
    const ins = createOption(flags, { description })
    ins.builtin = true
    if (this.options.some((o) => o.short === ins.short)) {
      ins.short = undefined
      ins.flags = `--${ins.long}`
    }
    this.options.push(ins)
    return this.addHook(ins.name, action, { ...hook, builtin: true })
  }

  /**
   * register an action that runs when an option is named on the command line, and not negated with `--no-`. A default
   * value or the value of an environment variable does not run it.
   *
   * A hook runs before the action, inside the middleware, and only when the command line is valid. With `ends` it runs
   * in place of everything else, also when the command line is invalid, as `--help` and `--version` do, and what it
   * returns is what `execute()` gives. Its option is then listed under `Command Options:` in the help, unless it has
   * a group.
   */
  addOptionHook(
    optionName: keyof O,
    action: HookActionHandler<Arguments, O>,
    options: { ends?: boolean } = {}
  ): this {
    return this.addHook(optionName as string, action as unknown as HookActionHandler<Arguments, Options>, {
      ends: options.ends,
    })
  }

  /** keeps a hook with the option it is for */
  protected addHook(
    optionName: string,
    action: HookActionHandler<Arguments, Options>,
    hook: { ends?: boolean; first?: boolean; builtin?: boolean }
  ): this {
    // the option as it was added, not the copy without its short flag that a subcommand may be given of a built-in
    const def = resolveCommandOptions(this).find((resolved) => resolved.option.name === optionName)?.source
    if (!def) {
      throw new Error(`Cannot add a hook for option "${optionName}": ${this.name} has no such option`)
    }
    if (hook.ends) {
      def.group ??= 'Command Options:'
    }
    this.hooks.push({
      option: def,
      name: optionName,
      action: setName(optionName, action),
      ends: !!hook.ends,
      first: hook.first,
      builtin: hook.builtin,
    })
    return this
  }

  /**
   * add a middleware: a function around the work of this command and of every command below it, also those added
   * before it. The work is the option hooks and the action; a middleware does not run for a hook that ends the run
   * (`--help`), nor when the command line is invalid. Those of the root run outermost, each command's in the order
   * added. `next()` runs what is inside and resolves to what the action returned; not calling it ends the run.
   */
  use(fn: Middleware<O>): this {
    this.middleware.push(fn as unknown as Middleware)
    return this
  }

  /** parses command-line arguments with subcommand support and type-safe validation. */
  parseArgv(
    words: string[] = process.argv.slice(2)
  ): ParseArgvResult<Arguments, Options & O, SubCommands, ActionResult<Subs, R>> {
    type Result = ParseArgvResult<Arguments, Options & O, SubCommands, ActionResult<Subs, R>>
    const subIndex = findSubcommandIndex(this, words)
    if (subIndex !== -1) {
      const sub = findCommand(this, words[subIndex])!
      return sub.parseArgv(words.filter((_, i) => i !== subIndex)) as unknown as Result
    }
    const unknownAt = this.unknownOptionsAsArguments ? findUnknownOptionIndex(this, words) : -1
    const argv = unknownAt === -1 ? words : [...words.slice(0, unknownAt), '--', ...words.slice(unknownAt)]

    const resolved = resolveCommandOptions(this)
    const options = resolved.map((r) => r.option)
    const checked = checkOptionValues(normalizeArgv(argv, options), options)

    const parsed = parseArgs({
      args: checked.argv,
      options: Object.fromEntries(
        options.map((o) => [
          o.name,
          {
            type: o.type,
            default: o.defaultValue,
            multiple: !!o.variadic,
            ...(o.short ? { short: o.short } : {}),
          },
        ])
      ),
      allowPositionals: true,
      tokens: true,
      strict: false,
      allowNegative: true,
    })

    // the options named in argv, negated ones too
    const given = new Set(parsed.tokens.flatMap((t) => (t.kind === 'option' ? [t.name] : [])))

    collectVariadicOptionValues(parsed, options)
    mergeOptionEnv(parsed.values as Record<string, unknown>, options, given)
    mergeOptionDefaults(parsed.values as Record<string, unknown>, options)

    parsed.values = objSortKeys(parsed.values, (a, b) =>
      a[1] === false ? 1 : b[1] === false ? -1 : a[1] === true ? 1 : b[1] === true ? -1 : 0
    )

    const args = resolveArguments(parsed.positionals, this.arguments)
    const opts = filterObject(parsed.values, (value) => value !== undefined)
    const rawNames = Object.fromEntries(
      parsed.tokens.flatMap((t) => (t.kind === 'option' ? [[t.name, t.rawName] as const] : []))
    )
    const unexpected = this.arguments.some((a) => a.variadic)
      ? []
      : parsed.positionals.slice(this.arguments.length)
    const errorList = checked.errors
      .concat(validateParsed(args, parsed.values, this.arguments, options, rawNames, checked.invalid) ?? [])
      .concat(
        // a command with subcommands has no arguments of its own: the words after an unknown name were meant for it
        Object.keys(this.commands).length
          ? unexpected.slice(0, 1).map((word) => `Unknown command \`${word}\``)
          : unexpected.map((word) => `Unexpected argument \`${word}\``)
      )
    const errors = errorList.length ? errorList : undefined
    const path = getCommandAncestors(this)
      .map((c) => c.name)
      .reverse()

    const data = {
      path,
      name: this.name,
      argv,
      args: args as Arguments,
      opts: opts as Options & O,
      errors,
      cmd: this as Command<Arguments, Options & O>,
    }

    // the hooks of the options named in argv, and not negated: a default or an environment value runs none
    const hooks = this.hooksFor(new Set(resolved.map((r) => r.source))).filter(
      (hook) => given.has(hook.name) && data.opts[hook.name] !== false
    )

    // What the action returned comes back to the caller, or what the hook that ended the run returned; an error or a
    // middleware that ends the run before the action gives undefined
    const execute = async () => {
      const ctx = { ...data, logger: createLogger([...path, this.name].join(' ')) } as unknown as RunContext

      for (const hook of hooks) {
        if (hook.first) {
          await hook.action(ctx)
        }
      }

      const ending = hooks.find((hook) => hook.ends)
      if (ending) {
        return await ending.action(ctx)
      }

      if (errors) {
        errors.forEach((msg) => ctx.logger.error(colors.red(msg)))
        process.exitCode = 1
        return
      }

      return await runMiddleware(this.middlewareFor(), ctx, async () => {
        for (const hook of hooks) {
          if (!hook.first) {
            await hook.action(ctx)
          }
        }
        if (this.action) {
          return await this.action(...(args as A), opts as O, {
            ...ctx,
            args: args as A,
            opts: opts as O,
            cmd: this,
          })
        }
        console.log(this.renderHelp())
      })
    }

    return {
      ...data,
      hooks: hooks.map(({ name, action, ends }) => {
        return { name, action, ends }
      }),
      execute,
    } as unknown as Result
  }

  /**
   * sets the main action handler for this command, which is executed after any matching option hooks when the command is invoked.
   * The handler receives parsed arguments and options with correct typings. It may return a value (or a promise of one):
   * `execute()` of the parse result gives it back, typed.
   */
  setAction<Result>(fn: ActionHandler<A, O, Subs, Result>): Command<A, O, Subs, Awaited<Result>> {
    const typed = this as unknown as Command<A, O, Subs, Awaited<Result>>
    typed.action = setName(this.name, fn as never)
    return typed
  }

  /** the hooks that run for this command: its own and those of its ancestors, the root's first, of the options given */
  protected hooksFor(options: Set<Option>): OwnHook[] {
    const inherited: OwnHook[] = this.parent ? this.parent.hooksFor(options) : []
    return inherited.concat(this.hooks.filter((hook) => options.has(hook.option)))
  }

  /** the middleware that runs for this command: that of its ancestors, the root's first, then its own */
  protected middlewareFor(): Middleware[] {
    return (this.parent ? this.parent.middlewareFor() : []).concat(this.middleware)
  }
}
