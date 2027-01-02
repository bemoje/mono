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

// no command line holds this item, so the option that it is a value of is the
// one whose value comes next
const NEXT_ITEM = '\0'

/**
 * Finds what can be typed at the cursor: the subcommands, long flags and choices of the command that `argv` leads to.
 *
 * The last item of `argv` is the one at the cursor, which is `''` when nothing of it is typed yet. Every candidate
 * starts with it.
 */
export function findCompletionCandidates(root: AnyCommand, argv: readonly string[]): CompletionCandidate[] {
  const current = argv.at(-1) ?? ''
  const reached = reachCommand(root, argv.slice(0, -1))
  return candidatesAt(reached, current).filter(({ text }) => {
    return text !== '' && text.startsWith(current)
  })
}

// the command that the command line is for, its help, and the argv that is for
// it
type Reached = { cmd: AnyCommand; help: Help; argv: readonly string[] }

function reachCommand(cmd: AnyCommand, argv: readonly string[]): Reached {
  // This comes first, as it also runs the callbacks that plugins add commands
  // in. A method for that alone would have to be public to be called here
  const help = cmd.createHelp()
  const byDefault = findDefaultCommand(cmd)
  const typed = findTypedSubcommand(cmd, argv, byDefault)
  if (typed) {
    return reachCommand(typed.sub, typed.argv)
  }
  // an argument that names no subcommand is for the default one
  return byDefault && findFirstArgumentIndex(byDefault, argv) !== -1
    ? reachCommand(byDefault, argv)
    : { cmd, help, argv }
}

function candidatesAt(reached: Reached, current: string): CompletionCandidate[] {
  const { cmd, help, argv } = reached
  const effective = help.effectiveCommand()
  // everything after `--` is an argument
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
    // a choice that looks like an option would not be parsed as the value
    return valueCandidates(help, optionOfNextValue).filter(({ text }) => {
      return isOptionValue(text)
    })
  }
  const choices = argumentCandidates(effective, argv).filter(({ text }) => {
    return isOptionValue(text) && !findCommand(cmd, text)
  })
  return [...subcommandCandidates(reached), ...choices]
}

// this finds the option that the next item would be a value of
function findOptionOfNextValue(options: readonly Option[], argv: readonly string[]): Option | undefined {
  for (const token of tokenize([...argv, NEXT_ITEM], options)) {
    if ('parsed' in token && token.parsed.values.at(-1) === NEXT_ITEM) {
      return token.parsed.option
    }
  }
  return undefined
}

// this tells whether the option was typed last, and still needs its value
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

// the choices are the ones that the help shows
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

// A subcommand counts only when its name would be found here, and when it has
// the options before it, as an option of the default subcommand may be unknown
// to it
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

// these are the choices of the argument that comes next
function argumentCandidates(effective: ICommand, argv: readonly string[]): CompletionCandidate[] {
  const before = tokenize(argv, getCommandOptions(effective)).filter((token) => {
    return 'argument' in token
  })
  const last = effective.arguments.at(-1)
  const argument = effective.arguments[before.length] ?? (last?.variadic ? last : undefined)
  return choiceCandidates(argument?.choices, argument?.description)
}

// each choice has the description of its option or argument
function choiceCandidates(choices: readonly unknown[] = [], description: string = ''): CompletionCandidate[] {
  return choices.map((choice) => {
    return { text: String(choice), description }
  })
}
