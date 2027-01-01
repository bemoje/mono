import type { ConfigMistake } from '../../types/ConfigMistake'
import { InvalidConfigError } from './InvalidConfigError'
import type { ConfigState } from '../file/ConfigState'
import { defaultsKeyOf } from '../../defaultsKeyOf'

/** The error of a command that the mistakes stop, which ends with the command that lists every one. */
export function stoppedErrorOf(mistakes: readonly ConfigMistake[], { command }: ConfigState): InvalidConfigError {
  const line = `Every mistake: ${defaultsKeyOf(command.commands.check)}`
  return new InvalidConfigError(mistakes, undefined, line)
}
