import type { Argument } from './Argument'
import type { Example } from './Example'
import type { ICommand } from './ICommand'
import type { Option } from './Option'

/** The settings and methods that render the help text of a command. */
export interface IHelp {
  /** the width the help is wrapped to; default that of the terminal, or 80 when the output is no terminal */
  helpWidth: number
  /** a column of descriptions narrower than this is neither wrapped nor truncated; default 40 */
  minWidthToWrap: number
  /** whether the subcommands are listed by group and name, not in the order added; default true */
  sortSubcommands: boolean
  /** whether the options are listed by short flag (long name without one), not in the order added; default true */
  sortOptions: boolean
  /** what stands for the options in a usage line; default `[opts]` */
  usageDisplayOptionsAs: string
  /** what stands for a subcommand in a usage line; default `[cmd]` */
  usageDisplaySubcommandAs: string
  /** whether the whole subcommand tree is listed, each indented under its parent; default false */
  recursive: boolean
  /** whether a line too long for the help is wrapped onto the next, or cut to fit, ending in ` ...`; default `'wrap'` */
  truncateOrWrap: 'truncate' | 'wrap'
  /**
   * Get the command whose arguments and options the command takes: its default subcommand, else itself.
   */
  takingCommand(): ICommand
  /**
   * Get an array of the visible subcommands.
   */
  visibleCommands(cmd?: ICommand): ICommand[]
  /**
   * Get the help group heading of a subcommand: `'Commands'`, or its group in start case ending in `'Commands'`.
   */
  commandGroup(sub: ICommand): string
  /**
   * Get the subcommand, followed by its visible descendants depth first when the whole tree is listed.
   */
  withDescendants(sub: ICommand): ICommand[]
  /**
   * Get the visible subcommands, and their descendants when the whole tree is listed.
   */
  commandTree(): ICommand[]
  /**
   * Get the commands from a subcommand of this command down to `sub`.
   */
  commandPath(sub: ICommand): ICommand[]
  /**
   * Get the alias to show for a subcommand: the path of its ancestors' aliases, or their names where they have none.
   * Empty when the subcommand has no alias.
   */
  subcommandAlias(sub: ICommand): string
  /**
   * Join the segments of a command path, the ancestors styled by `style`.
   */
  styleAncestorPath(segments: readonly string[], style: (str: string) => string): string
  /**
   * Compare options for sort.
   */
  compareOptions(a: Option, b: Option): number
  /**
   * Get an array of the visible options.
   */
  visibleOptions(): Option[]
  /**
   * Get an array of the arguments.
   */
  visibleArguments(): Argument[]
  /**
   * Get the command term to show in the list of subcommands.
   */
  subcommandTerm(sub: ICommand): string
  /**
   * Get the option term to show in the list of options: padded so that its long flag starts in the column of those of
   * `listed`, by default the visible options.
   */
  optionTerm(option: Option, listed?: readonly Option[]): string
  /**
   * Get the argument term to show in the list of arguments.
   */
  argumentTerm(argument: Argument): string
  /**
   * Get the longest subcommand primary alias length.
   */
  longestSubcommandAliasLength(): number
  /**
   * Get the longest subcommand term length.
   */
  longestSubcommandTermLength(): number
  /**
   * Get the longest option term length.
   */
  longestOptionTermLength(): number
  /**
   * Get the longest argument term length.
   */
  longestArgumentTermLength(): number
  /**
   * Get the command usage to be displayed at the top of the built-in help.
   */
  commandUsage(): string
  /**
   * Get the description for the command: its aliases, its summary, then its description, which says the rest.
   */
  commandDescription(): string
  /**
   * Get the examples of the command and of the visible commands below it, depth first, each a command line from the
   * root.
   */
  commandExamples(cmd?: ICommand): Example[]
  /**
   * Get the subcommand summary to show in the list of subcommands: the first sentence of its description when it has
   * none.
   */
  subcommandDescription(sub: ICommand): string
  /**
   * Get the option as the help says it, with what is known only as the help is made.
   */
  optionAsShown(option: Option): Option
  /**
   * Get the option description to show in the list of options.
   */
  optionDescription(option: Option): string
  /**
   * Get the argument description to show in the list of arguments.
   */
  argumentDescription(argument: Argument): string
  /**
   * Format a list of items, given a heading and an array of formatted items.
   */
  formatItemList(heading: string, items: string[]): string[]
  /**
   * Group items by their help group heading.
   */
  groupItems<T extends ICommand | Option>(
    unsortedItems: T[],
    visibleItems: T[],
    getGroup: (item: T) => string
  ): Map<string, T[]>
  /**
   * Return display width of string, ignoring ANSI escape sequences. Used in padding and wrapping calculations.
   */
  displayWidth(str: string): number
  /**
   * Style the title for displaying in the help. Called with 'Usage', 'Options', 'Commands', etc.
   */
  styleTitle(str: string): string
  /**
   * Style the usage line for displaying in the help. Applies specific styling to different parts like options, commands, and arguments.
   */
  styleUsage(str: string): string
  /**
   * Style command descriptions for display in help output.
   */
  styleCommandDescription(str: string): string
  /**
   * Style option descriptions for display in help output.
   */
  styleOptionDescription(str: string): string
  /**
   * Style subcommand descriptions for display in help output.
   */
  styleSubcommandDescription(str: string): string
  /**
   * Style argument descriptions for display in help output.
   */
  styleArgumentDescription(str: string): string
  /**
   * Base style used by descriptions. Override in subclass to apply custom formatting.
   */
  styleDescriptionText(str: string): string
  /**
   * Style option terms (flags) for display in help output: dim what turns the option off and what it takes.
   */
  styleOptionTerm(str: string): string
  /**
   * Style subcommand terms for display in help output. Applies specific styling to different parts like options and arguments.
   */
  styleSubcommandTerm(str: string): string
  /**
   * Style argument terms for display in help output.
   */
  styleArgumentTerm(str: string): string
  /**
   * Style the command line of an example for display in help output.
   */
  styleExampleTerm(str: string): string
  /**
   * Style what an example does for display in help output.
   */
  styleExampleDescription(str: string): string
  /**
   * Base style used in terms and usage for options. Override in subclass to apply custom formatting.
   */
  styleOptionText(str: string): string
  /**
   * Base style used in terms and usage for arguments. Override in subclass to apply custom formatting.
   */
  styleArgumentText(str: string): string
  /**
   * Base style used in terms and usage for subcommands. Override in subclass to apply custom formatting.
   */
  styleSubcommandText(str: string): string
  /**
   * Base style used in terms and usage for commands. Override in subclass to apply custom formatting.
   */
  styleCommandText(str: string): string
  /**
   * Calculate the pad width from the maximum term length.
   */
  padWidth(): number
  /**
   * Detect manually wrapped and indented strings by checking for line break followed by whitespace.
   */
  preformatted(str: string): boolean
  /**
   * Format the "item", which consists of a term and description. Pad the term and wrap the description, indenting the following lines.
   *
   * So "TTT", 5, "DDD DDDD DD DDD" might be formatted for a help width of 17 like so:
   *   TTT  DDD DDDD
   *        DD DDD
   */
  formatItem(term: string, termWidth: number, description: string): string
  /**
   * Wrap a string at whitespace, preserving existing line breaks.
   * Wrapping is skipped if the width is below the minimum to wrap.
   */
  boxWrap(str: string, width: number): string
  /**
   * Fit a string to the width: wrapped or each line truncated, as this help is set to. Neither when the width is below
   * the minimum to wrap.
   */
  fitToWidth(str: string, width: number): string
  /**
   * Generate the built-in help text.
   */
  render(): string
}
