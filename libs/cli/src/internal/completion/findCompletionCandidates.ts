import type { AnyCommand } from '../commands/AnyCommand'
import type { CompletionCandidate } from '../../types/CompletionCandidate'
import type { Help } from '../../Help'
import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import { findCommand } from '../../findCommand'
import { findDefaultCommand } from '../commands/findDefaultCommand'
import { findFirstArgumentIndex } from '../parsing/findFirstArgumentIndex'
import { findTypedSubcommand } from '../parsing/findTypedSubcommand'
import { findSubcommandIndex } from '../parsing/findSubcommandIndex'
import { findUnknownOptionIndex } from '../../findUnknownOptionIndex'
import { getCommandOptions } from '../../getCommandOptions'
import { isOptionValue } from '../parsing/isOptionValue'
import { markEndOfOptions } from '../parsing/markEndOfOptions'
import { negationOf } from '../options/negationOf'
import { tokenize } from '../parsing/tokenize'

// a word that no command line holds: which option takes it tells whose value
// the next word would be
const NEXT_ITEM = '\0'

/**
 * What may be typed at the cursor of a command line of the command: the subcommands, the long flags or the choices of an
 * option or an argument, of the command that the words before reach. The last word is the one at the cursor, `''` where
 * none is typed yet, and each candidate starts with it.
 */
export function findCompletionCandidates(root: AnyCommand, argv: readonly string[]): CompletionCandidate[] {
  const current = argv.at(-1) ?? ''
  const reached = reachCommand(root, argv.slice(0, -1))
  return candidatesAt(reached, current).filter(({ text }) => {
    return text !== '' && text.startsWith(current)
  })
}

// the command that gets the words, its help, and the words it reads
type Reached = { cmd: AnyCommand; help: Help; argv: readonly string[] }

function reachCommand(cmd: AnyCommand, argv: readonly string[]): Reached {
  // first: it completes the commands too. What does only that is private to a
  // command, and would have to be published to be called here
  const help = cmd.createHelp()
  const byDefault = findDefaultCommand(cmd)
  const typed = findTypedSubcommand(cmd, argv, byDefault)
  if (typed) {
    return reachCommand(typed.sub, typed.argv)
  }
  // a word that names no subcommand is for the default one
  return byDefault && findFirstArgumentIndex(byDefault, argv) !== -1
    ? reachCommand(byDefault, argv)
    : { cmd, help, argv }
}

function candidatesAt(reached: Reached, current: string): CompletionCandidate[] {
  const { cmd, help, argv } = reached
  const effective = help.effectiveCommand()
  // what follows -- is an argument
  const marked = markEndOfOptions(effective, argv)
  if (marked.includes('--')) {
    return argumentCandidates(effective, marked)
  }
  if (current.startsWith('--') && current.includes('=')) {
    return valuesAfterEquals(help, current)
  }
  const options = getCommandOptions(effective)
  const optionOfNextValue = findOptionOfNextValue(options, argv)
  if (current.startsWith('-')) {
    return optionOfNextValue && isValueDue(optionOfNextValue, options, argv)
      ? []
      : flagCandidates(help, options, current)
  }
  if (optionOfNextValue) {
    // one that starts with a dash would not be read as the value
    return valueCandidates(help, optionOfNextValue).filter(({ text }) => {
      return isOptionValue(text)
    })
  }
  const choices = argumentCandidates(effective, argv).filter(({ text }) => {
    return isOptionValue(text) && !findCommand(cmd, text)
  })
  return [...subcommandCandidates(reached), ...choices]
}

// the option that a next word would be a value of
function findOptionOfNextValue(options: readonly Option[], argv: readonly string[]): Option | undefined {
  for (const token of tokenize([...argv, NEXT_ITEM], options)) {
    if ('parsed' in token && token.parsed.values.at(-1) === NEXT_ITEM) {
      return token.parsed.option
    }
  }
  return undefined
}

// the option is the last word and has no value yet, which it needs
function isValueDue(optionOfNextValue: Option, options: readonly Option[], argv: readonly string[]): boolean {
  const last = tokenize(argv, options).at(-1)
  return !!last && 'error' in last && last.error.optionName === optionOfNextValue.name
}

function valuesAfterEquals(help: Help, current: string): CompletionCandidate[] {
  const flag = current.slice(0, current.indexOf('='))
  const option = help.visibleOptions().find(({ long, type }) => {
    return `--${long}` === flag && type !== 'boolean'
  })
  const values = option ? valueCandidates(help, option) : []
  return values.map(({ text, description }) => {
    return { text: `${flag}=${text}`, description, term: text }
  })
}

// those of the choices that the help shows
function valueCandidates(help: Help, option: Option): CompletionCandidate[] {
  const choices = option.hideFromHelp ? [] : help.optionAsShown(option).choices
  return choiceCandidates(choices, option.description)
}

function flagCandidates(help: Help, options: readonly Option[], current: string): CompletionCandidate[] {
  const isNegationTyped = current.startsWith('--no')
  const visible = help.visibleOptions()
  return visible.flatMap((option) => {
    const description = help.optionDescription(option)
    const flag = { text: `--${option.long}`, description, term: help.optionTerm(option, visible) }
    const negation = isNegationTyped ? negationOf(option, options) : undefined
    return negation ? [flag, { text: negation, description }] : [flag]
  })
}

// only those whose name would be read as one here, and that take the options
// before it, as one of the default command may not be
function subcommandCandidates({ cmd, help, argv }: Reached): CompletionCandidate[] {
  const effective = help.effectiveCommand()
  return help
    .visibleCommands()
    .filter((sub) => {
      const isFound = findSubcommandIndex(cmd, [...argv, sub.name], effective) === argv.length
      return isFound && findUnknownOptionIndex(sub, argv) === -1
    })
    .map((sub) => {
      return { text: sub.name, description: help.subcommandDescription(sub) }
    })
}

// the choices of the argument that the next word would be
function argumentCandidates(effective: ICommand, argv: readonly string[]): CompletionCandidate[] {
  const before = tokenize(argv, getCommandOptions(effective)).filter((token) => {
    return 'argument' in token
  })
  const last = effective.arguments.at(-1)
  const argument = effective.arguments[before.length] ?? (last?.variadic ? last : undefined)
  return choiceCandidates(argument?.choices, argument?.description)
}

// one of each choice of an option or argument, described as it is
function choiceCandidates(choices: readonly unknown[] = [], description: string = ''): CompletionCandidate[] {
  return choices.map((choice) => {
    return { text: String(choice), description }
  })
}
