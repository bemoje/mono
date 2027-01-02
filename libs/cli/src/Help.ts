import { startCase } from 'es-toolkit/string/startCase'
import { ensureEndsWith } from '@bemoje/string/ensureEndsWith'
import type { Argument } from './types/Argument'
import type { Example } from './types/Example'
import type { HelpSettings } from './types/HelpSettings'
import type { ICommand } from './types/ICommand'
import type { IHelp } from './types/IHelp'
import type { Option } from './types/Option'
import { STYLE_CODE } from './internal/help/STYLE_CODE'
import colors from 'ansi-colors'
import { defaultOf } from './defaultOf'
import { describeItem } from './internal/help/describeItem'
import { findDefaultCommand } from './internal/commands/findDefaultCommand'
import { getCommandOptions } from './getCommandOptions'
import { namesFromRoot } from './internal/commands/namesFromRoot'
import { negationOf } from './internal/options/negationOf'
import { sectionLinesOf } from './internal/help/sectionLinesOf'
import { setPropertyAttributes } from '@bemoje/object/setPropertyAttributes'
import { truncateLine } from './internal/help/truncateLine'
import { wrapLine } from './internal/help/wrapLine'

// the width of the help when the output is no terminal, which has its own
const DEFAULT_HELP_WIDTH = 80

const ITEM_INDENT = 2

// the order of the lists is not that of the machine
const SORT_LOCALE = 'en'

// between a term and its description
const SPACER_WIDTH = 2

const ALIAS_SEPARATOR = ' | '

// what an option takes, after its long flag: `<name>`, `[regexes...]`
const OPTION_ARGUMENT = /(?<= )[<[].*$/

/**
 * This is a fork of the Help class from the 'commander' npm package. The Help class method names as well as the
 * expected interface of the Command instance to parse, are both similar, but different and not compatible without
 * custom adaptations.
 */
export class Help implements IHelp {
  /** the command whose help this renders */
  protected readonly cmd: ICommand
  helpWidth: number = process.stdout.isTTY ? process.stdout.columns : DEFAULT_HELP_WIDTH
  minWidthToWrap: number = 40
  sortSubcommands: boolean = true
  sortOptions: boolean = true
  usageDisplayOptionsAs: string = '[opts]'
  usageDisplaySubcommandAs: string = '[cmd]'
  recursive: boolean = false
  truncateOrWrap: 'truncate' | 'wrap' = 'wrap'

  constructor(cmd: ICommand) {
    this.cmd = cmd
    setPropertyAttributes(this, ['cmd'], { enumerable: false })
  }

  /** sets the settings given and leaves the others as they are */
  setSettings(settings: HelpSettings): this {
    Object.assign(this, settings)
    return this
  }

  /** the command whose arguments and options the command takes: its default subcommand, else itself */
  effectiveCommand(): ICommand {
    return findDefaultCommand(this.cmd) ?? this.cmd
  }

  visibleCommands(cmd: ICommand = this.cmd): ICommand[] {
    const visible = Object.values(cmd.commands).filter((c) => {
      return !c.hideFromHelp
    })
    if (this.sortSubcommands) {
      visible.sort((a: ICommand, b: ICommand) => {
        return (
          Number(!!a.group) - Number(!!b.group) ||
          this.commandGroup(a).localeCompare(this.commandGroup(b), SORT_LOCALE) ||
          a.name.localeCompare(b.name, SORT_LOCALE)
        )
      })
    }
    return visible
  }

  commandGroup(sub: ICommand): string {
    return sub.group == null ? 'Commands' : ensureEndsWith(startCase(sub.group), ' Commands').trim()
  }

  withDescendants(sub: ICommand): ICommand[] {
    return [
      sub,
      ...(this.recursive
        ? this.visibleCommands(sub).flatMap((c) => {
            return this.withDescendants(c)
          })
        : []),
    ]
  }

  commandPath(sub: ICommand): ICommand[] {
    const path: ICommand[] = []
    for (let c: ICommand | undefined = sub; c && c !== this.cmd; c = c.parent) {
      path.unshift(c)
    }
    return path
  }

  subcommandAlias(sub: ICommand): string {
    if (!sub.aliases[0]) {
      return ''
    }
    const segments = this.commandPath(sub).map((c) => {
      return c.aliases[0] || c.name
    })
    return this.styleAncestorPath(segments, colors.green.dim)
  }

  styleAncestorPath(segments: readonly string[], style: (str: string) => string): string {
    // there is one: a path has the command itself
    const last = segments.at(-1)!
    return segments.length > 1 ? `${style(segments.slice(0, -1).join(' '))} ${last}` : last
  }

  compareOptions(a: Option, b: Option): number {
    // in the order of what the help shows first of each: its short flag, or its
    // long one when it has none
    const sortKey = (option: Option): string => {
      return option.short || option.long
    }

    return sortKey(a).localeCompare(sortKey(b), SORT_LOCALE)
  }

  visibleOptions(): Option[] {
    const visible = getCommandOptions(this.effectiveCommand()).filter((option: Option) => {
      return !option.hideFromHelp
    })
    if (this.sortOptions) {
      visible.sort((a, b) => {
        return this.compareOptions(a, b)
      })
    }
    return visible
  }

  visibleArguments(): Argument[] {
    return this.effectiveCommand().arguments.slice()
  }

  subcommandTerm(sub: ICommand): string {
    // The aliases are a column of their own, also for a subcommand without one,
    // so that the names line up. When no subcommand has an alias there is no
    // column.
    const aliasWidth = this.longestSubcommandAliasLength()
    const subAlias = this.subcommandAlias(sub)
    const alias = aliasWidth
      ? `${subAlias}${' '.repeat(aliasWidth - this.displayWidth(subAlias))}${ALIAS_SEPARATOR}`
      : ''
    const name = '  '.repeat(this.commandPath(sub).length - 1) + sub.name
    const options = getCommandOptions(sub).length ? ` ${this.usageDisplayOptionsAs}` : ''
    const args = sub.arguments
      .map((arg) => {
        return arg.usage
      })
      .join(' ')
    return `${alias}${name}${options}${args ? ` ${args}` : ''}`
  }

  /** the flags of the option, its long flag in the column of the long flags of `listed` */
  optionTerm(option: Option, listed: readonly Option[] = this.visibleOptions()): string {
    const shortWidths = listed.map((other) => {
      return splitFlags(other).shorts.length
    })
    const { shorts, long } = splitFlags(option)
    return shorts.padEnd(Math.max(0, ...shortWidths)) + long
  }

  argumentTerm(argument: Argument): string {
    return argument.usage
  }

  longestSubcommandAliasLength(): number {
    return Math.max(
      0,
      ...this.commandTree().map((c) => {
        return this.displayWidth(this.subcommandAlias(c))
      })
    )
  }

  longestSubcommandTermLength(): number {
    const widthOf = (sub: ICommand) => {
      return this.displayWidth(this.styleSubcommandTerm(this.subcommandTerm(sub)))
    }
    return Math.max(0, ...this.commandTree().map(widthOf))
  }

  commandTree(): ICommand[] {
    return this.visibleCommands().flatMap((c) => {
      return this.withDescendants(c)
    })
  }

  longestOptionTermLength(): number {
    const visible = this.visibleOptions()
    const widthOf = (option: Option) => {
      return this.displayWidth(this.styleOptionTerm(this.optionTerm(option, visible)))
    }
    return Math.max(0, ...visible.map(widthOf))
  }

  longestArgumentTermLength(): number {
    const widthOf = (argument: Argument) => {
      return this.displayWidth(this.styleArgumentTerm(this.argumentTerm(argument)))
    }
    return Math.max(0, ...this.visibleArguments().map(widthOf))
  }

  commandUsage(): string {
    const { cmd } = this
    const effective = this.effectiveCommand()
    const parts = [
      ...(Object.keys(cmd.commands).length ? [this.usageDisplaySubcommandAs] : []),
      ...(getCommandOptions(effective).length ? [this.usageDisplayOptionsAs] : []),
      ...effective.arguments.map(usageOf),
    ]
    return `${namesFromRoot(cmd).join(' ')} ${parts.join(' ')}`.trim()
  }

  commandDescription(): string {
    const { aliases, summary, description } = this.cmd
    const aliasesLine = aliases.length ? `Aliases: ${aliases.join(', ')}\n\n` : ''
    const byDefault = findDefaultCommand(this.cmd)
    const parts = [summary, description, byDefault?.summary, byDefault?.description]
    return aliasesLine + parts.filter(Boolean).join('\n\n')
  }

  commandExamples(cmd: ICommand = this.cmd): Example[] {
    const names = namesFromRoot(cmd)
    const own = [...cmd.examples, ...(findDefaultCommand(cmd)?.examples ?? [])].map(
      ([commandLine, description]): Example => {
        return [[...names, commandLine].filter(Boolean).join(' '), description]
      }
    )
    return [
      ...own,
      ...this.visibleCommands(cmd).flatMap((sub) => {
        return this.commandExamples(sub)
      }),
    ]
  }

  subcommandDescription(sub: ICommand): string {
    return sub.summary || sub.description.trim().split('\n')[0].split('. ')[0]
  }

  /**
   * the option as the help says it, also what is known only as the help is made, as the choices that are names of a
   * file: an extension replaces this to add that
   */
  optionAsShown(option: Option): Option {
    return option
  }

  optionDescription(option: Option): string {
    const cmd = this.effectiveCommand()
    const { value, sources } = defaultOf(option, cmd)
    // the description of a default is that of the developer's alone
    const ofSources = sources.length ? { defaultValue: value, defaultValueDescription: undefined, sources } : {}
    const negation = negationOf(option, getCommandOptions(cmd))
    return describeItem({ ...this.optionAsShown(option), ...ofSources, negation })
  }

  argumentDescription(argument: Argument): string {
    const { description, choices, defaultValue, defaultValueDescription } = argument
    return describeItem({ description, choices, defaultValue, defaultValueDescription })
  }

  formatItemList(heading: string, items: readonly string[]): string[] {
    return items.length === 0 ? [] : [this.styleTitle(heading), ...items, '']
  }

  groupItems<T extends ICommand | Option>(
    unsortedItems: readonly T[],
    visibleItems: readonly T[],
    getGroup: (item: T) => string
  ): Map<string, T[]> {
    // The groups come in the order of the unsorted items, and the items of each
    // in the order of the visible ones.
    const groups = new Map<string, T[]>(
      unsortedItems.map((item) => {
        return [getGroup(item), []]
      })
    )
    for (const item of visibleItems) {
      const group = getGroup(item)
      const items = groups.get(group) ?? []
      items.push(item)
      groups.set(group, items)
    }
    return groups
  }

  displayWidth(str: string): number {
    return str.replaceAll(STYLE_CODE, '').length
  }

  styleTitle(str: string): string {
    return colors.yellow(str)
  }

  styleUsage(str: string): string {
    // Usage has lots of parts the user might like to color separately! Assume
    // default usage string which is formed like:
    //    command subcommand [opts] [cmd] <foo> [bar]
    return str
      .split(' ')
      .map((word: string, index, arr) => {
        if (word === this.usageDisplaySubcommandAs) {
          return colors.green(word)
        }
        if (word === this.usageDisplayOptionsAs) {
          return colors.blue(word)
        }
        if (word[0] === '<') {
          return colors.red(word)
        }
        if (word[0] === '[') {
          return colors.cyan(word)
        }
        if (arr[index + 1]?.startsWith('[')) {
          return colors.magenta(word)
        }
        return this.styleCommandText(word)
      })
      .join(' ')
  }

  styleCommandDescription(str: string): string {
    return this.styleDescriptionText(str)
  }

  styleOptionDescription(str: string): string {
    return colors.gray(this.styleDescriptionText(str))
  }

  styleSubcommandDescription(str: string): string {
    return this.styleDescriptionText(str)
  }

  styleArgumentDescription(str: string): string {
    return colors.gray(this.styleDescriptionText(str))
  }

  styleExampleDescription(str: string): string {
    return this.styleDescriptionText(str)
  }

  styleDescriptionText(str: string): string {
    return colors.gray(str)
  }

  styleOptionTerm(str: string): string {
    // Formed like `-i, --interactive` or `-t, --text [regexes...]`
    const styled = str.replace(OPTION_ARGUMENT, (argument) => {
      return colors.dim(argument)
    })
    return this.styleOptionText(styled)
  }

  styleSubcommandTerm(str: string): string {
    // Formed like `s | subcommand [opts] <foo> [bar]`: the column of the
    // aliases is there only when there is one
    const separatorAt = str.indexOf(ALIAS_SEPARATOR)
    const aliases = separatorAt === -1 ? '' : str.slice(0, separatorAt)
    const term = separatorAt === -1 ? str : str.slice(separatorAt + ALIAS_SEPARATOR.length)
    const styledTerm = term
      .split(' ')
      .map((word: string) => {
        const isOptionsOrArgument = word === this.usageDisplayOptionsAs || word[0] === '[' || word[0] === '<'
        return isOptionsOrArgument ? colors.dim(word) : colors.cyan(this.styleSubcommandText(word))
      })
      .join(' ')
    return separatorAt === -1 ? styledTerm : `${colors.green(aliases)} ${colors.dim.gray('|')} ${styledTerm}`
  }

  styleArgumentTerm(str: string): string {
    return this.styleArgumentText(str)
  }

  styleExampleTerm(str: string): string {
    return str
  }

  styleOptionText(str: string): string {
    return str
  }

  styleArgumentText(str: string): string {
    return str
  }

  styleSubcommandText(str: string): string {
    return str
  }

  styleCommandText(str: string): string {
    return str
  }

  padWidth(): number {
    return Math.max(
      this.longestOptionTermLength(),
      this.longestSubcommandTermLength(),
      this.longestArgumentTermLength()
    )
  }

  preformatted(str: string): boolean {
    return /\n[^\S\n\r]/.test(str)
  }

  formatItem(term: string, termWidth: number, description: string): string {
    const indent = ' '.repeat(ITEM_INDENT)
    if (!description) {
      return indent + term
    }
    // Pad the term out to a consistent width, so descriptions are aligned.
    const paddedTerm = term.padEnd(termWidth + term.length - this.displayWidth(term))
    const descriptionWidth = this.helpWidth - termWidth - SPACER_WIDTH - ITEM_INDENT
    // wrapping would break the lines that the description is laid out in;
    // cutting them keeps them
    const isLaidOutByHand = this.truncateOrWrap === 'wrap' && this.preformatted(description)
    const isFitted = descriptionWidth >= this.minWidthToWrap && !isLaidOutByHand
    const lines = isFitted
      ? this.fitToWidth(description, descriptionWidth).replaceAll(
          '\n',
          `\n${' '.repeat(termWidth + SPACER_WIDTH)}`
        )
      : description
    return indent + paddedTerm + ' '.repeat(SPACER_WIDTH) + lines.replaceAll('\n', `\n${indent}`)
  }

  boxWrap(str: string, width: number): string {
    if (width < this.minWidthToWrap) {
      return str
    }
    const displayWidth = (text: string) => {
      return this.displayWidth(text)
    }
    return str
      .split(/\r\n|\n/)
      .flatMap((line) => {
        return wrapLine(line, width, displayWidth)
      })
      .join('\n')
  }

  fitToWidth(str: string, width: number): string {
    if (this.truncateOrWrap === 'wrap') {
      return this.boxWrap(str, width)
    }
    if (width < this.minWidthToWrap) {
      return str
    }
    const displayWidth = (text: string) => {
      return this.displayWidth(text)
    }
    return str
      .split(/\r\n|\n/)
      .map((line) => {
        return truncateLine(line, width, displayWidth)
      })
      .join('\n')
  }

  render(): string {
    const termWidth = this.padWidth()
    return [
      `${this.styleTitle('Usage')} ${this.styleUsage(this.commandUsage())}`,
      '',
      ...sectionLinesOf(this, this.cmd, termWidth),
    ].join('\n')
  }
}

// split where the long flag starts
function splitFlags({ flags }: Option): { shorts: string; long: string } {
  const longStart = flags.indexOf('--')
  return { shorts: flags.slice(0, longStart), long: flags.slice(longStart) }
}

function usageOf({ name, required, variadic }: Argument): string {
  const dots = variadic ? '...' : ''
  return required ? `<${name}${dots}>` : `[${name}${dots}]`
}
