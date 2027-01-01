import type { GivenOption } from './types/GivenOption'
import type { ICommand } from './types/ICommand'

/**
 * The words that a command takes as arguments, given as an option is, so that they can be handed on with the options,
 * as those of a preset. They are named as its first argument is, and no value source answers for them. None of a
 * command without arguments.
 */
export function givenArgumentsOf(cmd: ICommand, words: readonly string[]): GivenOption[] {
  const [argument] = cmd.arguments
  if (!argument || !words.length) {
    return []
  }
  const { name, usage, description } = argument
  const option = {
    type: 'string',
    flags: usage,
    long: name,
    name,
    description,
    variadic: true,
    hideFromConfig: true,
    isArgument: true,
  } as const
  return [{ option, rawName: name, isNegated: false, values: [...words] }]
}
