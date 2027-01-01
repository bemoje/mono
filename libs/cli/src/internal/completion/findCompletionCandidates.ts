import type { AnyCommand } from '../commands/AnyCommand'
import type { CompletionCandidate } from '../../types/CompletionCandidate'
import type { Help } from '../../Help'
import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import { findCommand } from '../../findCommand'
import { findDefaultCommand } from '../commands/findDefaultCommand'
import { findFirstArgumentIndex } from '../words/findFirstArgumentIndex'
import { findNamedSubcommand } from '../words/findNamedSubcommand'
import { findSubcommandIndex } from '../words/findSubcommandIndex'
import { findUnknownOptionIndex } from '../../findUnknownOptionIndex'
import { getCommandOptions } from '../../getCommandOptions'
import { isOptionValue } from '../words/isOptionValue'
import { markEndOfOptions } from '../words/markEndOfOptions'
import { negationOf } from '../options/negationOf'
import { readWords } from '../words/readWords'

// a word that no command line holds: which option takes it tells whose value
// the next word would be
const NEXT_WORD = '\0'

/**
 * What may be typed at the cursor of a command line of the command: the subcommands, the long flags or the choices of an
 * option or an argument, of the command that the words before reach. The last word is the one at the cursor, `''` where
 * none is typed yet, and each candidate starts with it.
 */
export function findCompletionCandidates(root: AnyCommand, words: readonly string[]): CompletionCandidate[] {
  const current = words.at(-1) ?? ''
  const reached = reachCommand(root, words.slice(0, -1))
  return candidatesAt(reached, current).filter(({ text }) => {
    return text !== '' && text.startsWith(current)
  })
}

// the command that gets the words, its help, and the words it reads
type Reached = { cmd: AnyCommand; help: Help; words: readonly string[] }

function reachCommand(cmd: AnyCommand, words: readonly string[]): Reached {
  // first: it completes the commands too. What does only that is private to a
  // command, and would have to be published to be called here
  const help = cmd.createHelp()
  const byDefault = findDefaultCommand(cmd)
  const named = findNamedSubcommand(cmd, words, byDefault)
  if (named) {
    return reachCommand(named.sub, named.words)
  }
  // a word that names no subcommand is for the default one
  return byDefault && findFirstArgumentIndex(byDefault, words) !== -1
    ? reachCommand(byDefault, words)
    : { cmd, help, words }
}

function candidatesAt(reached: Reached, current: string): CompletionCandidate[] {
  const { cmd, help, words } = reached
  const taking = help.takingCommand()
  // what follows -- is an argument
  const marked = markEndOfOptions(taking, words)
  if (marked.includes('--')) {
    return argumentCandidates(taking, marked)
  }
  if (current.startsWith('--') && current.includes('=')) {
    return valuesAfterEquals(help, current)
  }
  const options = getCommandOptions(taking)
  const taker = findValueTaker(options, words)
  if (current.startsWith('-')) {
    return taker && isValueDue(taker, options, words) ? [] : flagCandidates(help, options, current)
  }
  if (taker) {
    // one that starts with a dash would not be read as the value
    return valueCandidates(help, taker).filter(({ text }) => {
      return isOptionValue(text)
    })
  }
  const choices = argumentCandidates(taking, words).filter(({ text }) => {
    return isOptionValue(text) && !findCommand(cmd, text)
  })
  return [...subcommandCandidates(reached), ...choices]
}

// the option that a next word would be a value of
function findValueTaker(options: readonly Option[], words: readonly string[]): Option | undefined {
  for (const item of readWords([...words, NEXT_WORD], options)) {
    if ('given' in item && item.given.values.at(-1) === NEXT_WORD) {
      return item.given.option
    }
  }
  return undefined
}

// the option is the last word and has no value yet, which it needs
function isValueDue(taker: Option, options: readonly Option[], words: readonly string[]): boolean {
  const last = readWords(words, options).at(-1)
  return !!last && 'problem' in last && last.problem.optionName === taker.name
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
function subcommandCandidates({ cmd, help, words }: Reached): CompletionCandidate[] {
  const taking = help.takingCommand()
  return help
    .visibleCommands()
    .filter((sub) => {
      const isRead = findSubcommandIndex(cmd, [...words, sub.name], taking) === words.length
      return isRead && findUnknownOptionIndex(sub, words) === -1
    })
    .map((sub) => {
      return { text: sub.name, description: help.subcommandDescription(sub) }
    })
}

// the choices of the argument that the next word would be
function argumentCandidates(taking: ICommand, words: readonly string[]): CompletionCandidate[] {
  const before = readWords(words, getCommandOptions(taking)).filter((item) => {
    return 'word' in item
  })
  const last = taking.arguments.at(-1)
  const argument = taking.arguments[before.length] ?? (last?.variadic ? last : undefined)
  return choiceCandidates(argument?.choices, argument?.description)
}

// one of each choice of an option or argument, described as it is
function choiceCandidates(choices: readonly unknown[] = [], description: string = ''): CompletionCandidate[] {
  return choices.map((choice) => {
    return { text: String(choice), description }
  })
}
