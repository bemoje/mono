import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { givenArgumentsOf } from '@bemoje/cli/givenArgumentsOf'
import { isNamingPresets } from './isNamingPresets'
import { namesProblem } from './namesProblem'
import { readOptions } from '@bemoje/cli/readOptions'
import { roomForArguments } from './roomForArguments'

/**
 * Reads the words of a preset, which the message calls `preset`. A word that is no option nor the value of one is an
 * argument of the command, where it takes one more. Throws for any other word that is no option it may hold nor the
 * value of one, and for a name that is none of `names`.
 */
export function readPresetWords(
  preset: string,
  words: readonly string[],
  {
    command,
    options,
    hintFor,
  }: {
    /** that whose preset it is read as */
    command: ICommand
    /** those that a preset is read by */
    options: readonly Option[]
    hintFor?: (word: string) => string | undefined
  },
  names: readonly string[]
): GivenOption[] {
  const fail = (problem: string, word?: string): never => {
    const hint = word === undefined ? undefined : hintFor?.(word)
    throw new Error([`${preset} ${problem}`, ...(hint ? [hint] : [])].join('\n'))
  }
  const { given, args, errors } = readOptions(words, options)
  const [error] = errors
  if (error) {
    fail(`cannot be read: ${error.message}`, error.word)
  }
  const argument = args[roomForArguments(command)]
  if (argument !== undefined) {
    fail(`has ${argument}, which is no option nor the value of one.`, argument)
  }
  for (const entry of given) {
    const problem = isNamingPresets(entry) ? namesProblem(entry, names) : undefined
    if (problem) {
      fail(`cannot be read: ${problem}`)
    }
  }
  return [...given, ...givenArgumentsOf(command, args)]
}
