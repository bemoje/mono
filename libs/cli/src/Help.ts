import type { Argument } from './types/Argument'
import C from 'ansi-colors'
import type { Example } from './types/Example'
import type { ICommand } from './types/ICommand'
import type { IHelp } from './types/IHelp'
import type { Option } from './types/Option'
import { getCommandOptions } from './getCommandOptions'
import { namesFromRoot } from './lib/internal/namesFromRoot'

/** The width of the help when the output is no terminal, which has a width of its own */
const DEFAULT_HELP_WIDTH = 80

/** How many spaces an item (a term and its description) is indented by */
const ITEM_INDENT = 2

/** How many spaces are between a term and its description */
const SPACER_WIDTH = 2

/** How many of the choices of an option or an argument its description lists, before `...` */
const MAX_CHOICES_SHOWN = 5

/** A code that styles text in a terminal: it takes no place on the screen */
// eslint-disable-next-line no-control-regex
const STYLE_CODE = /\u001b\[\d*(?:;\d*)*m/g

/** The whitespace that a line starts with, which style codes may come before */
const INDENT = new RegExp(`^(?:${STYLE_CODE.source})*(\\s*)`)

/**
 * This is a fork of the Help class from the 'commander' npm package. The Help class method names as well as the
 * expected interface of the Command instance to parse, are both similar, but different and not compatible without
 * custom adaptations, @see ICommand
 */
export class Help implements IHelp {
  protected readonly cmd: ICommand
  /** output helpWidth, long lines are wrapped to fit */
  helpWidth: number = process.stdout.isTTY ? process.stdout.columns : DEFAULT_HELP_WIDTH
  minWidthToWrap: number = 40
  sortSubcommands: boolean = true
  sortOptions: boolean = true
  usageDisplayOptionsAs: string = '[opts]'
  usageDisplaySubcommandAs: string = '[cmd]'
  recursive: boolean = false

  constructor(cmd: ICommand) {
    this.cmd = cmd
    Object.defineProperty(this, 'cmd', { enumerable: false })
  }

  /**
   * Get an array of the visible subcommands.
   */
  visibleCommands(cmd: ICommand = this.cmd): ICommand[] {
    const visible = Object.values(cmd.commands).filter((c) => {
      return !c.hidden
    })
    if (this.sortSubcommands) {
      visible.sort((a: ICommand, b: ICommand) => {
        return (
          Number(!!a.group) - Number(!!b.group) ||
          this.commandGroup(a).localeCompare(this.commandGroup(b)) ||
          a.name.localeCompare(b.name)
        )
      })
    }
    return visible
  }

  /**
   * Get the help group heading of a subcommand.
   */
  commandGroup(sub: ICommand): string {
    return sub.group || 'Commands:'
  }

  /**
   * Get the subcommand, followed by its visible descendants depth first when `recursive`.
   */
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

  /**
   * Get the commands from a subcommand of this command down to `sub`.
   */
  commandPath(sub: ICommand): ICommand[] {
    const path: ICommand[] = []
    for (let c: ICommand | undefined = sub; c && c !== this.cmd; c = c.parent) {
      path.unshift(c)
    }
    return path
  }

  /**
   * Get the alias to show for a subcommand: the path of its ancestors' aliases, or their names where they have none.
   * Empty when the subcommand has no alias.
   */
  subcommandAlias(sub: ICommand): string {
    if (!sub.aliases[0]) {
      return ''
    }
    const segments = this.commandPath(sub).map((c) => {
      return c.aliases[0] || c.name
    })
    return this.styleAncestorPath(segments, C.green.dim)
  }

  /**
   * Join the segments of a command path, the ancestors styled by `style`.
   */
  styleAncestorPath(segments: string[], style: (str: string) => string): string {
    // there is one: a path has the command itself
    const last = segments.pop()!
    return segments.length ? `${style(segments.join(' '))} ${last}` : last
  }

  /**
   * Compare options for sort.
   */
  compareOptions(a: Option, b: Option): number {
    // WYSIWYG for order displayed in help. Short used for comparison if present. No special handling for negated.
    const sortKey = (option: Option): string => {
      return option.short ? option.short.replace(/^-/, '') : option.long.replace(/^--/, '')
    }

    return sortKey(a).localeCompare(sortKey(b))
  }

  /**
   * Get an array of the visible options.
   */
  visibleOptions(): Option[] {
    const visible = getCommandOptions(this.cmd).filter((option: Option) => {
      return !option.hidden
    })
    if (this.sortOptions) {
      visible.sort(this.compareOptions)
    }
    return visible
  }

  /**
   * Get an array of the arguments.
   */
  visibleArguments(): Argument[] {
    return this.cmd.arguments.slice()
  }

  /**
   * Get the command term to show in the list of subcommands.
   */
  subcommandTerm(sub: ICommand): string {
    // The aliases are a column of their own, also for a subcommand without one, so that the names line up. When no
    // subcommand has an alias there is no column.
    const aliasWidth = this.longestSubcommandAliasLength()
    const subAlias = this.subcommandAlias(sub)
    const alias = aliasWidth ? `${subAlias}${' '.repeat(aliasWidth - this.displayWidth(subAlias))} | ` : ''
    const name = '  '.repeat(this.commandPath(sub).length - 1) + sub.name
    const options = getCommandOptions(sub).length ? ` ${this.usageDisplayOptionsAs}` : ''
    const args = sub.arguments
      .map((arg) => {
        return arg.usage
      })
      .join(' ')
    return `${alias}${name}${options}${args ? ` ${args}` : ''}`
  }

  /**
   * Get the option term to show in the list of options.
   */
  optionTerm(option: Option): string {
    return option.flags
  }

  /**
   * Get the argument term to show in the list of arguments.
   */
  argumentTerm(argument: Argument): string {
    return argument.usage
  }

  /**
   * Get the longest subcommand primary alias length.
   */
  longestSubcommandAliasLength(): number {
    return Math.max(
      0,
      ...this.commandTree().map((c) => {
        return this.displayWidth(this.subcommandAlias(c))
      })
    )
  }

  /**
   * Get the longest subcommand term length.
   */
  longestSubcommandTermLength(): number {
    const widthOf = (sub: ICommand) => {
      return this.displayWidth(this.styleSubcommandTerm(this.subcommandTerm(sub)))
    }
    return Math.max(0, ...this.commandTree().map(widthOf))
  }

  /**
   * Get the visible subcommands, and their descendants when `recursive`.
   */
  commandTree(): ICommand[] {
    return this.visibleCommands().flatMap((c) => {
      return this.withDescendants(c)
    })
  }

  /**
   * Get the longest option term length.
   */
  longestOptionTermLength(): number {
    const widthOf = (option: Option) => {
      return this.displayWidth(this.styleOptionTerm(this.optionTerm(option)))
    }
    return Math.max(0, ...this.visibleOptions().map(widthOf))
  }

  /**
   * Get the longest argument term length.
   */
  longestArgumentTermLength(): number {
    const widthOf = (argument: Argument) => {
      return this.displayWidth(this.styleArgumentTerm(this.argumentTerm(argument)))
    }
    return Math.max(0, ...this.visibleArguments().map(widthOf))
  }

  /**
   * Get the command usage to be displayed at the top of the built-in help.
   */
  commandUsage(): string {
    const { cmd } = this
    const parts = [
      ...(Object.keys(cmd.commands).length ? [this.usageDisplaySubcommandAs] : []),
      ...(getCommandOptions(cmd).length ? [this.usageDisplayOptionsAs] : []),
      ...cmd.arguments.map(usageOf),
    ]
    return `${namesFromRoot(cmd).join(' ')} ${parts.join(' ')}`.trim()
  }

  /**
   * Get the description for the command: its summary, then its description, which says the rest.
   */
  commandDescription(): string {
    const { aliases, summary, description } = this.cmd
    const aliasesLine = aliases.length ? `Aliases: ${aliases.join(', ')}\n\n` : ''
    return aliasesLine + [summary, description].filter(Boolean).join('\n\n')
  }

  /**
   * Get the examples of the command and of the visible commands below it, depth first, each a command line from the
   * root.
   */
  commandExamples(cmd: ICommand = this.cmd): Example[] {
    const names = namesFromRoot(cmd)
    const own = cmd.examples.map(([commandLine, description]): Example => {
      return [[...names, commandLine].filter(Boolean).join(' '), description]
    })
    return [
      ...own,
      ...this.visibleCommands(cmd).flatMap((sub) => {
        return this.commandExamples(sub)
      }),
    ]
  }

  /**
   * Get the subcommand summary to show in the list of subcommands.
   * (Fallback to description for backwards compatibility.)
   */
  subcommandDescription(sub: ICommand): string {
    return sub.summary || sub.description.trim().split('\n')[0].split('. ')[0]
  }

  /**
   * Get the option description to show in the list of options.
   */
  optionDescription(option: Option): string {
    return describe(option)
  }

  /**
   * Get the argument description to show in the list of arguments.
   */
  argumentDescription(argument: Argument): string {
    const { description, choices, defaultValue, defaultValueDescription } = argument
    return describe({ description, choices, defaultValue, defaultValueDescription })
  }

  /**
   * Format a list of items, given a heading and an array of formatted items.
   */
  formatItemList(heading: string, items: string[]): string[] {
    return items.length === 0 ? [] : [this.styleTitle(heading), ...items, '']
  }

  /**
   * Group items by their help group heading.
   */
  groupItems<T extends ICommand | Option>(
    unsortedItems: T[],
    visibleItems: T[],
    getGroup: (item: T) => string
  ): Map<string, T[]> {
    // The groups in order of appearance in unsortedItems, each with its items in order of appearance in visibleItems.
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

  /**
   * Return display width of string, ignoring ANSI escape sequences. Used in padding and wrapping calculations.
   */
  displayWidth(str: string): number {
    return str.replaceAll(STYLE_CODE, '').length
  }

  /**
   * Style the title for displaying in the help. Called with 'Usage:', 'Options:', etc.
   */
  styleTitle(str: string): string {
    return C.yellow(str)
  }

  /**
   * Style the usage line for displaying in the help. Applies specific styling to different parts like options, commands, and arguments.
   */
  styleUsage(str: string): string {
    // Usage has lots of parts the user might like to color separately! Assume default usage string which is formed like:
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
        return this.styleCommandText(word) // Restrict to initial words?
      })
      .join(' ')
  }

  /**
   * Style command descriptions for display in help output.
   */
  styleCommandDescription(str: string): string {
    return this.styleDescriptionText(str)
  }

  /**
   * Style option descriptions for display in help output.
   */
  styleOptionDescription(str: string): string {
    return C.gray(this.styleDescriptionText(str))
  }

  /**
   * Style subcommand descriptions for display in help output.
   */
  styleSubcommandDescription(str: string): string {
    return this.styleDescriptionText(str)
  }

  /**
   * Style argument descriptions for display in help output.
   */
  styleArgumentDescription(str: string): string {
    return C.gray(this.styleDescriptionText(str))
  }

  /**
   * Style what an example does for display in help output.
   */
  styleExampleDescription(str: string): string {
    return this.styleDescriptionText(str)
  }

  /**
   * Base style used by descriptions. Override in subclass to apply custom formatting.
   */
  styleDescriptionText(str: string): string {
    return C.gray(str)
  }

  /**
   * Style option terms (flags) for display in help output.
   */
  styleOptionTerm(str: string): string {
    return this.styleOptionText(str)
  }

  /**
   * Style subcommand terms for display in help output. Applies specific styling to different parts like options and arguments.
   */
  styleSubcommandTerm(str: string): string {
    // This is very like usage with lots of parts! Assume default string which is formed like:
    //    subcommand [opts] <foo> [bar]
    const styled = str
      .split(' ')
      .map((word: string) => {
        const isOptionsOrArgument = word === this.usageDisplayOptionsAs || word[0] === '[' || word[0] === '<'
        return isOptionsOrArgument ? C.dim(word) : this.styleSubcommandText(word) // Restrict to initial words?
      })
      .join(' ')
    // The column of the aliases, when there is one
    const [aliases, ...rest] = styled.split('|')
    return rest.length ? [C.green(aliases), ...rest.map(C.cyan)].join(C.dim.gray('|')) : styled
  }

  /**
   * Style argument terms for display in help output.
   */
  styleArgumentTerm(str: string): string {
    return this.styleArgumentText(str)
  }

  /**
   * Style the command line of an example for display in help output.
   */
  styleExampleTerm(str: string): string {
    return str
  }

  /**
   * Base style used in terms and usage for options. Override in subclass to apply custom formatting.
   */
  styleOptionText(str: string): string {
    return str
  }

  /**
   * Base style used in terms and usage for arguments. Override in subclass to apply custom formatting.
   */
  styleArgumentText(str: string): string {
    return str
  }

  /**
   * Base style used in terms and usage for subcommands. Override in subclass to apply custom formatting.
   */
  styleSubcommandText(str: string): string {
    return str
  }

  /**
   * Base style used in terms and usage for commands. Override in subclass to apply custom formatting.
   */
  styleCommandText(str: string): string {
    return str
  }

  /**
   * Calculate the pad width from the maximum term length.
   */
  padWidth(): number {
    return Math.max(
      this.longestOptionTermLength(),
      this.longestSubcommandTermLength(),
      this.longestArgumentTermLength()
    )
  }

  /**
   * Detect manually wrapped and indented strings by checking for line break followed by whitespace.
   */
  preformatted(str: string): boolean {
    return /\n[^\S\n\r]/.test(str)
  }

  /**
   * Format the "item", which consists of a term and description. Pad the term and wrap the description, indenting the following lines.
   *
   * So "TTT", 5, "DDD DDDD DD DDD" might be formatted for this.helpWidth=17 like so:
   *   TTT  DDD DDDD
   *        DD DDD
   */
  formatItem(term: string, termWidth: number, description: string): string {
    const indent = ' '.repeat(ITEM_INDENT)
    if (!description) {
      return indent + term
    }
    // Pad the term out to a consistent width, so descriptions are aligned.
    const paddedTerm = term.padEnd(termWidth + term.length - this.displayWidth(term))
    const descriptionWidth = this.helpWidth - termWidth - SPACER_WIDTH - ITEM_INDENT
    const isWrapped = descriptionWidth >= this.minWidthToWrap && !this.preformatted(description)
    const lines = isWrapped
      ? this.boxWrap(description, descriptionWidth).replaceAll('\n', `\n${' '.repeat(termWidth + SPACER_WIDTH)}`)
      : description
    return indent + paddedTerm + ' '.repeat(SPACER_WIDTH) + lines.replaceAll('\n', `\n${indent}`)
  }

  /**
   * Wrap a string at whitespace, preserving existing line breaks.
   * Wrapping is skipped if the width is less than `minWidthToWrap`.
   */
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

  /**
   * Generate the built-in help text.
   */
  render(): string {
    const termWidth = this.padWidth()
    return [
      `${this.styleTitle('Usage:')} ${this.styleUsage(this.commandUsage())}`,
      '',
      ...descriptionLines(this),
      ...argumentLines(this, termWidth),
      ...optionLines(this, this.cmd, termWidth),
      ...commandLines(this, this.cmd, termWidth),
      ...exampleLines(this),
    ].join('\n')
  }
}

/** The usage of an argument, as it is written when it is added: `<name>`, `[name]`, `<name...>` or `[name...]` */
function usageOf({ name, required, variadic }: Argument): string {
  const dots = variadic ? '...' : ''
  return required ? `<${name}${dots}>` : `[${name}${dots}]`
}

/** The description of an option or an argument, then in brackets its choices, its default and its environment variable */
function describe(
  item: Pick<Option, 'description' | 'choices' | 'defaultValue' | 'defaultValueDescription' | 'env'>
): string {
  const { description, choices, defaultValue, defaultValueDescription, env } = item
  const extras: string[] = []
  if (choices) {
    const shown = choices.length > MAX_CHOICES_SHOWN ? [...choices.slice(0, MAX_CHOICES_SHOWN), '...'] : choices
    extras.push(`choices: ${shown.join(', ')}`)
  }
  const isEmptyList = Array.isArray(defaultValue) && defaultValue.length === 0
  if (defaultValue && !isEmptyList) {
    extras.push(`default: ${defaultValueDescription || JSON.stringify(defaultValue).replaceAll('"', '')}`)
  }
  if (env !== undefined) {
    extras.push(`env: ${env}`)
  }
  if (!extras.length) {
    return description ?? ''
  }
  const inBrackets = `(${extras.join(', ')})`
  return description ? `${description} ${inBrackets}` : inBrackets
}

/** The line as lines of at most `width`, broken at whitespace: one that goes on starts at the indent of the line */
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

/** The description of the command, wrapped, and an empty line: nothing when it has none */
function descriptionLines(help: Help): string[] {
  const description = help.commandDescription()
  return description ? [help.boxWrap(help.styleCommandDescription(description), help.helpWidth), ''] : []
}

/** The list of the arguments, under its heading */
function argumentLines(help: Help, termWidth: number): string[] {
  const items = help.visibleArguments().map((argument) => {
    const term = help.styleArgumentTerm(help.argumentTerm(argument))
    return help.formatItem(term, termWidth, help.styleArgumentDescription(help.argumentDescription(argument)))
  })
  return help.formatItemList('Arguments:', items)
}

/** The lists of the options, one for each group, under its heading */
function optionLines(help: Help, cmd: ICommand, termWidth: number): string[] {
  const groups = help.groupItems(getCommandOptions(cmd), help.visibleOptions(), (option) => {
    return option.group ?? 'Options:'
  })
  return [...groups].flatMap(([group, options]) => {
    const items = options.map((option) => {
      const term = help.styleOptionTerm(help.optionTerm(option))
      return help.formatItem(term, termWidth, help.styleOptionDescription(help.optionDescription(option)))
    })
    return help.formatItemList(group, items)
  })
}

/** The lists of the subcommands, one for each group, under its heading: each with those below it when `recursive` */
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

/** The examples of the command and those below it, last: their command lines in a column as wide as the longest */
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
  return help.formatItemList('Examples:', items)
}
