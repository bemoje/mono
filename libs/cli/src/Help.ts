import { startCase } from 'es-toolkit/string'
import { ensureEndsWith } from '@bemoje/string/ensureEndsWith'
import type { Argument } from './types/Argument'
import C from 'ansi-colors'
import type { Example } from './types/Example'
import type { HelpSettings } from './types/HelpSettings'
import type { ICommand } from './types/ICommand'
import type { IHelp } from './types/IHelp'
import type { Option } from './types/Option'
import type { ValueSource } from './types/ValueSource'
import { defaultOf } from './defaultOf'
import { canBeTurnedOff } from './lib/internal/canBeTurnedOff'
import { findDefaultCommand } from './lib/internal/findDefaultCommand'
import { getCommandOptions } from './getCommandOptions'
import { namesFromRoot } from './lib/internal/namesFromRoot'
import { setPropertyAttributes } from '@bemoje/object/setPropertyAttributes'

// the width of the help when the output is no terminal, which has its own
const DEFAULT_HELP_WIDTH = 80

const ITEM_INDENT = 2

// the order of the lists is not that of the machine
const SORT_LOCALE = 'en'

// between a term and its description
const SPACER_WIDTH = 2

// of the choices and of the values of a default list
const MAX_ITEMS_SHOWN = 5

// styles text in a terminal: it takes no place on the screen
// eslint-disable-next-line no-control-regex
const STYLE_CODE = /\u001b\[\d*(?:;\d*)*m/g

const STYLE_CODE_OR_CHARACTER = new RegExp(`${STYLE_CODE.source}|.`, 'gs')

const ALIAS_SEPARATOR = ' | '

const ELLIPSIS = ' ...'

// what an option takes, after its long flag: `<name>`, `[regexes...]`
const OPTION_ARGUMENT = /(?<= )[<[].*$/

// the whitespace a line starts with, which style codes may come before
const INDENT = new RegExp(`^(?:${STYLE_CODE.source})*(\\s*)`)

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
  takingCommand(): ICommand {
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
    return this.styleAncestorPath(segments, C.green.dim)
  }

  styleAncestorPath(segments: readonly string[], style: (str: string) => string): string {
    // there is one: a path has the command itself
    const last = segments.at(-1)!
    return segments.length > 1 ? `${style(segments.slice(0, -1).join(' '))} ${last}` : last
  }

  compareOptions(a: Option, b: Option): number {
    // WYSIWYG for order displayed in help. Short used for comparison if
    // present. No special handling for negated.
    const sortKey = (option: Option): string => {
      return option.short ? option.short.replace(/^-/, '') : option.long.replace(/^--/, '')
    }

    return sortKey(a).localeCompare(sortKey(b), SORT_LOCALE)
  }

  visibleOptions(): Option[] {
    const visible = getCommandOptions(this.takingCommand()).filter((option: Option) => {
      return !option.hideFromHelp
    })
    if (this.sortOptions) {
      visible.sort(this.compareOptions)
    }
    return visible
  }

  visibleArguments(): Argument[] {
    return this.takingCommand().arguments.slice()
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
    const taking = this.takingCommand()
    const parts = [
      ...(Object.keys(cmd.commands).length ? [this.usageDisplaySubcommandAs] : []),
      ...(getCommandOptions(taking).length ? [this.usageDisplayOptionsAs] : []),
      ...taking.arguments.map(usageOf),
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

  optionDescription(option: Option): string {
    const cmd = this.takingCommand()
    const { value, sources } = defaultOf(option, cmd)
    // the description of a default is that of the developer's alone
    const ofSources = sources.length ? { defaultValue: value, defaultValueDescription: undefined, sources } : {}
    return describe({ ...option, ...ofSources, negation: negationOf(option, getCommandOptions(cmd)) })
  }

  argumentDescription(argument: Argument): string {
    const { description, choices, defaultValue, defaultValueDescription } = argument
    return describe({ description, choices, defaultValue, defaultValueDescription })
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
    return C.yellow(str)
  }

  styleUsage(str: string): string {
    // Usage has lots of parts the user might like to color separately! Assume
    // default usage string which is formed like:
    //    command subcommand [opts] [cmd] <foo> [bar]
    return str
      .split(' ')
      .map((word: string, index, arr) => {
        if (word === this.usageDisplaySubcommandAs) {
          return C.green(word)
        }
        if (word === this.usageDisplayOptionsAs) {
          return C.blue(word)
        }
        if (word[0] === '<') {
          return C.red(word)
        }
        if (word[0] === '[') {
          return C.cyan(word)
        }
        if (arr[index + 1]?.startsWith('[')) {
          return C.magenta(word)
        }
        return this.styleCommandText(word)
      })
      .join(' ')
  }

  styleCommandDescription(str: string): string {
    return this.styleDescriptionText(str)
  }

  styleOptionDescription(str: string): string {
    return C.gray(this.styleDescriptionText(str))
  }

  styleSubcommandDescription(str: string): string {
    return this.styleDescriptionText(str)
  }

  styleArgumentDescription(str: string): string {
    return C.gray(this.styleDescriptionText(str))
  }

  styleExampleDescription(str: string): string {
    return this.styleDescriptionText(str)
  }

  styleDescriptionText(str: string): string {
    return C.gray(str)
  }

  styleOptionTerm(str: string): string {
    // Formed like `-i, --interactive` or `-t, --text [regexes...]`
    const styled = str.replace(OPTION_ARGUMENT, (argument) => {
      return C.dim(argument)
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
        return isOptionsOrArgument ? C.dim(word) : C.cyan(this.styleSubcommandText(word))
      })
      .join(' ')
    return separatorAt === -1 ? styledTerm : `${C.green(aliases)} ${C.dim.gray('|')} ${styledTerm}`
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
      ...descriptionLines(this),
      ...argumentLines(this, termWidth),
      ...optionLines(this, this.takingCommand(), termWidth),
      ...commandLines(this, this.cmd, termWidth),
      ...exampleLines(this),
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

// what turns the option off, which says nothing of one that only does
// something. Another option can have that name, and is then what is read
function negationOf(option: Option, options: readonly Option[]): string | undefined {
  const { long, builtin, action } = option
  const isTaken = options.some((other) => {
    return other.long === `no-${long}`
  })
  return canBeTurnedOff(option) && !builtin && !action && !isTaken ? `--no-${long}` : undefined
}

function describe(
  item: Pick<Option, 'description' | 'choices' | 'defaultValue' | 'defaultValueDescription' | 'addsToDefault'> & {
    sources?: readonly ValueSource[]
    negation?: string
  }
): string {
  const { description, choices, defaultValue, defaultValueDescription, addsToDefault, negation } = item
  const extras: string[] = []
  if (choices) {
    extras.push(`choices: ${cutShort(choices).join(', ')}`)
  }
  const isEmptyList = Array.isArray(defaultValue) && defaultValue.length === 0
  const isShown = defaultValue !== undefined && defaultValue !== false && !isEmptyList
  // also where the value is none here, as a default of another platform
  if (defaultValueDescription || isShown) {
    extras.push(`default: ${defaultWords(item)}`)
  }
  if (addsToDefault) {
    extras.push('adds to the default')
  }
  if (negation) {
    extras.push(`negate: ${negation}`)
  }
  if (!extras.length) {
    return description ?? ''
  }
  const inBrackets = `(${extras.join(', ')})`
  return description ? `${description} ${inBrackets}` : inBrackets
}

function cutShort(items: readonly unknown[]): readonly unknown[] {
  return items.length > MAX_ITEMS_SHOWN ? [...items.slice(0, MAX_ITEMS_SHOWN), '...'] : items
}

// the value, unless a source of it hides it, and the names of those sources
function defaultWords({
  defaultValue,
  defaultValueDescription,
  sources = [],
}: Parameters<typeof describe>[0]): string {
  const isHidden = sources.some(({ hidesValue }) => {
    return hidesValue
  })
  const names = sources.map(({ name }) => {
    return name
  })
  const value = isHidden ? [] : [defaultValueDescription || defaultText(defaultValue)]
  return [...value, ...(names.length ? [`from ${names.join(' and ')}`] : [])].join(' ')
}

// an empty text would show as nothing
function defaultText(value: unknown): string {
  if (value === '') {
    return '""'
  }
  // as it is written: no backslash twice, as of a path or a regex
  return Array.isArray(value) ? `[${cutShort(value).join(',')}]` : String(value)
}

// the line broken at whitespace into lines of at most `width`: one that goes on
// starts at the indent of the line
function wrapLine(line: string, width: number, displayWidth: (text: string) => number): string[] {
  const chunks = line.match(/\s*\S+/g)
  if (!chunks) {
    return ['']
  }
  // it matches any line: the indent may be empty
  const indent = INDENT.exec(line)![1]
  const lines: string[] = []
  let current = chunks[0]
  let currentWidth = displayWidth(current)
  for (const chunk of chunks.slice(1)) {
    const chunkWidth = displayWidth(chunk)
    if (currentWidth + chunkWidth <= width) {
      current += chunk
      currentWidth += chunkWidth
    } else {
      lines.push(current)
      // the space at the break is dropped
      current = indent + chunk.trimStart()
      currentWidth = displayWidth(current)
    }
  }
  return [...lines, current]
}

// the line cut to `width`, the ellipsis included: `'some info ab ...'`. The
// style codes are all kept, so a style that is cut still ends
function truncateLine(line: string, width: number, displayWidth: (text: string) => number): string {
  if (displayWidth(line) <= width) {
    return line
  }
  const isStyleCode = (token: string) => {
    return displayWidth(token) === 0
  }
  // it matches: the line is longer than the width
  const tokens = line.match(STYLE_CODE_OR_CHARACTER)!
  let room = width - ELLIPSIS.length
  const cut = tokens.findIndex((token) => {
    room -= displayWidth(token)
    return room < 0
  })
  const head = tokens.slice(0, cut)
  // the text before the ellipsis ends in a character that is not whitespace
  let end = head.length
  while (end > 0 && (isStyleCode(head[end - 1]) || /\s/.test(head[end - 1]))) {
    end--
  }
  const codesAfter = [...head.slice(end), ...tokens.slice(cut)].filter(isStyleCode)
  return head.slice(0, end).join('') + ELLIPSIS + codesAfter.join('')
}

function descriptionLines(help: Help): string[] {
  const description = help.commandDescription()
  return description ? [help.fitToWidth(help.styleCommandDescription(description), help.helpWidth), ''] : []
}

function argumentLines(help: Help, termWidth: number): string[] {
  const items = help.visibleArguments().map((argument) => {
    const term = help.styleArgumentTerm(help.argumentTerm(argument))
    return help.formatItem(term, termWidth, help.styleArgumentDescription(help.argumentDescription(argument)))
  })
  return help.formatItemList('Arguments', items)
}

function optionLines(help: Help, cmd: ICommand, termWidth: number): string[] {
  const visible = help.visibleOptions()
  const groups = help.groupItems(getCommandOptions(cmd), visible, (option) => {
    return option.group == null ? 'Options' : ensureEndsWith(startCase(option.group), ' Options').trim()
  })
  return [...groups].flatMap(([group, options]) => {
    const items = options.map((option) => {
      const term = help.styleOptionTerm(help.optionTerm(option, visible))
      return help.formatItem(term, termWidth, help.styleOptionDescription(help.optionDescription(option)))
    })
    return help.formatItemList(group, items)
  })
}

function commandLines(help: Help, cmd: ICommand, termWidth: number): string[] {
  const visible = help.visibleCommands()
  const inOrderOfGroups = help.sortSubcommands ? visible : Object.values(cmd.commands)
  const groups = help.groupItems(inOrderOfGroups, visible, (sub) => {
    return help.commandGroup(sub)
  })
  return [...groups].flatMap(([group, commands]) => {
    const items = commands
      .flatMap((sub) => {
        return help.withDescendants(sub)
      })
      .map((sub) => {
        const term = help.styleSubcommandTerm(help.subcommandTerm(sub))
        return help.formatItem(term, termWidth, help.styleSubcommandDescription(help.subcommandDescription(sub)))
      })
    return help.formatItemList(group, items)
  })
}

function exampleLines(help: Help): string[] {
  const examples = help.commandExamples().map(([commandLine, description = '']) => {
    return { term: help.styleExampleTerm(commandLine), description: help.styleExampleDescription(description) }
  })
  const termWidth = Math.max(
    0,
    ...examples.map(({ term }) => {
      return help.displayWidth(term)
    })
  )
  const items = examples.map(({ term, description }) => {
    return help.formatItem(term, termWidth, description)
  })
  return help.formatItemList('Examples', items)
}
