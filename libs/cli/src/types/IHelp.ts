import type { Argument } from './Argument'
import type { Example } from './Example'
import type { ICommand } from './ICommand'
import type { Option } from './Option'
import type { Command } from '../Command'

/**
 * The settings and methods that render the help text of a command. To change how help looks, set or replace them in the
 * callback that extends the help of a `Command`.
 */
export interface IHelp {
  /**
   * The width that the help is fitted to, in characters. The default is the width of the terminal, or 80 when the
   * output is no terminal.
   */
  helpWidth: number
  /** The narrowest column of descriptions that is still wrapped or truncated. The default is 40. */
  minWidthToWrap: number
  /**
   * Whether the subcommands are sorted by group and name. Otherwise they are in the order they were added. The default
   * is true.
   */
  sortSubcommands: boolean
  /**
   * Whether the options are sorted by short flag, or by long flag where there is no short one. Otherwise they are in
   * the order they were added. The default is true.
   */
  sortOptions: boolean
  /** The text that stands for the options in a usage line. The default is `[opts]`. */
  usageDisplayOptionsAs: string
  /** The text that stands for a subcommand in a usage line. The default is `[cmd]`. */
  usageDisplaySubcommandAs: string
  /**
   * Whether the help lists the commands at every depth below the command, each indented under its parent. The default
   * is false.
   */
  recursive: boolean
  /**
   * What happens to a line that is too long. `'wrap'` goes on in the next line, and `'truncate'` cuts the line and ends
   * it in ` ...`. The default is `'wrap'`.
   */
  truncateOrWrap: 'truncate' | 'wrap'
  /**
   * Get the command whose arguments and options the help shows: the default subcommand, or the command itself when it
   * has none.
   */
  effectiveCommand(): ICommand
  /**
   * Get the subcommands of `cmd` that are not hidden, sorted when `sortSubcommands` is on. By default `cmd` is the
   * command whose help this is.
   */
  visibleCommands(cmd?: ICommand): ICommand[]
  /**
   * Get the heading that a subcommand is listed under: `'Commands'`, or its group in start case followed by
   * `'Commands'`.
   */
  commandGroup(sub: ICommand): string
  /**
   * Get the entries that one subcommand has in the list: the subcommand, and with `recursive` also the commands below
   * it that are not hidden, depth first.
   */
  withDescendants(sub: ICommand): ICommand[]
  /**
   * Get every entry in the list of subcommands: what `withDescendants` gives for each of the `visibleCommands`. Without
   * `recursive`, these are the `visibleCommands` themselves.
   */
  commandTree(): ICommand[]
  /**
   * Get the commands on the way from the command whose help this is down to `sub`. `sub` is last, and the command
   * itself is left out.
   */
  commandPath(sub: ICommand): ICommand[]
  /**
   * Get the alias to show for a subcommand, or an empty text when it has none.
   *
   * With `recursive`, the alias of each command on the way to `sub` comes before it, or the name of one that has no
   * alias.
   */
  subcommandAlias(sub: ICommand): string
  /**
   * Join the aliases or names on the way to a subcommand into one text, with spaces between them. `style` is applied to
   * all of them but the last, which is the alias of the subcommand itself.
   */
  styleAncestorPath(segments: readonly string[], style: (str: string) => string): string
  /** Compare two options for the order that `sortOptions` asks for. */
  compareOptions(a: Option, b: Option): number
  /**
   * Get the options that the help lists: the declared and the inherited options of `effectiveCommand()` that are not
   * hidden.
   */
  visibleOptions(): Option[]
  /** Get the arguments that the help lists: the arguments of `effectiveCommand()`. */
  visibleArguments(): Argument[]
  /**
   * Get what stands on the left of a subcommand in its list: its alias, name, options and arguments, such as
   * `b | build [opts] <file>`.
   */
  subcommandTerm(sub: ICommand): string
  /**
   * Get what stands on the left of an option in its list: its flags.
   *
   * Spaces after the short flag put the long flag in line with the long flags of `listed`. By default `listed` is every
   * option that the help lists.
   */
  optionTerm(option: Option, listed?: readonly Option[]): string
  /** Get what stands on the left of an argument in its list: how it was declared, such as `<file>`. */
  argumentTerm(argument: Argument): string
  /** Get the width of the longest alias in the list of subcommands. */
  longestSubcommandAliasLength(): number
  /** Get the width of the longest entry on the left in the list of subcommands. */
  longestSubcommandTermLength(): number
  /** Get the width of the longest entry on the left in the list of options. */
  longestOptionTermLength(): number
  /** Get the width of the longest entry on the left in the list of arguments. */
  longestArgumentTermLength(): number
  /**
   * Get the usage line: the names of the commands from the root, then the subcommand, the options and the arguments
   * that may follow.
   */
  commandUsage(): string
  /**
   * Get the text between the usage line and the lists: the aliases, the summary and the description of the command,
   * then the summary and the description of its default subcommand.
   */
  commandDescription(): string
  /**
   * Get the examples of `cmd` and of the commands below it that are not hidden, depth first. By default `cmd` is the
   * command whose help this is.
   *
   * Each command line starts with the names of the commands from the root. The examples of a default subcommand are
   * also examples of the command that it is the default of.
   */
  commandExamples(cmd?: ICommand): Example[]
  /**
   * Get what stands on the right of a subcommand in its list: its summary, or the first sentence of its description
   * when it has no summary.
   */
  subcommandDescription(sub: ICommand): string
  /**
   * Get the option that the help describes, which is `option` itself by default.
   *
   * Replace this method to change what the help says about an option, such as choices that are only known when the app
   * runs. Tab completion completes the choices of the option that this returns.
   */
  optionAsShown(option: Option): Option
  /**
   * Get what stands on the right of an option in its list: its description, then in brackets its choices, its default
   * and the flag that turns it off.
   */
  optionDescription(option: Option): string
  /**
   * Get what stands on the right of an argument in its list: its description, then in brackets its choices and its
   * default.
   */
  argumentDescription(argument: Argument): string
  /**
   * Get the lines of one section of the help: the `heading`, the `items` and an empty line. Without items there are no
   * lines.
   */
  formatItemList(heading: string, items: string[]): string[]
  /**
   * Group the options or the subcommands of a list by the heading that `getGroup` gives for each.
   *
   * Only the `visibleItems` are in the groups, in their order. The order of the `unsortedItems` decides the order of the
   * headings. They may have hidden items too: a group of which no item is visible is empty.
   */
  groupItems<T extends ICommand | Option>(
    unsortedItems: T[],
    visibleItems: T[],
    getGroup: (item: T) => string
  ): Map<string, T[]>
  /** Get the width that a text has on the screen, which is its length without the codes that style it. */
  displayWidth(str: string): number
  /** Style a heading, such as `'Usage'` or `'Options'`. */
  styleTitle(str: string): string
  /**
   * Style the usage line. By default the options, the subcommand, the arguments and the name before them each have a
   * color of their own.
   */
  styleUsage(str: string): string
  /** Style the summary and the description of the command whose help this is. */
  styleCommandDescription(str: string): string
  /** Style the description of an option in its list. */
  styleOptionDescription(str: string): string
  /** Style the description of a subcommand in its list. */
  styleSubcommandDescription(str: string): string
  /** Style the description of an argument in its list. */
  styleArgumentDescription(str: string): string
  /**
   * Style a description of any kind. The methods that style one kind of description call this one, so replace it to
   * style them all.
   */
  styleDescriptionText(str: string): string
  /**
   * Style the flags of an option in its list. By default the value that the option takes, such as `<path>`, is dimmed.
   */
  styleOptionTerm(str: string): string
  /** Style the alias, the name, the options and the arguments of a subcommand in its list. */
  styleSubcommandTerm(str: string): string
  /** Style an argument in its list, such as `<file>`. */
  styleArgumentTerm(str: string): string
  /** Style the command line of an example. */
  styleExampleTerm(str: string): string
  /** Style what an example says that its command line does. */
  styleExampleDescription(str: string): string
  /**
   * Style the flags of an option in its list, for a color that leaves the value dimmed. `styleOptionTerm` calls it
   * after it dimmed the value: replace that method to change the dimming too. By default the text stays as it is.
   */
  styleOptionText(str: string): string
  /**
   * Style an argument in its list. `styleArgumentTerm` does nothing but call it, so it makes no difference which of the
   * two you replace. By default the text stays as it is.
   */
  styleArgumentText(str: string): string
  /**
   * Style the name of a subcommand in its list, and not its alias, options or arguments. `styleSubcommandTerm` calls it
   * for each word of the name, and then colors the word. By default the text stays as it is.
   */
  styleSubcommandText(str: string): string
  /**
   * Style the name of a command in the usage line. By default the text stays as it is.
   *
   * `styleUsage` calls it for each name. The last name is the exception when a `[` comes after it, as it mostly does:
   * that name has a color of its own.
   */
  styleCommandText(str: string): string
  /**
   * Get the width of the column on the left, which is that of the longest entry in the lists of options, subcommands
   * and arguments.
   */
  padWidth(): number
  /** Whether a text is laid out by hand, which is so when a line after the first starts with a space or a tab. */
  preformatted(str: string): boolean
  /**
   * Get one entry of a list: the `term`, padded to `termWidth`, and the `description` fitted to the room on its right.
   *
   * A description is left as it is when that room is narrower than `minWidthToWrap`. So is one that is laid out by
   * hand, unless `truncateOrWrap` is `'truncate'`.
   */
  formatItem(term: string, termWidth: number, description: string): string
  /**
   * Wrap a text at whitespace into lines of at most `width`. Line breaks that are in the text stay, and a word that is
   * longer than `width` stays whole. When `width` is less than `minWidthToWrap`, the text is left as it is.
   *
   * The help calls `fitToWidth`, which calls this only when `truncateOrWrap` is `'wrap'`.
   */
  boxWrap(str: string, width: number): string
  /**
   * Fit a text to `width` as `truncateOrWrap` says: wrap it, or cut each of its lines. When `width` is less than
   * `minWidthToWrap`, the text is left as it is.
   */
  fitToWidth(str: string, width: number): string
  /** Get the whole help text. */
  render(): string
}
