import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'
import { InvalidConfigError } from './InvalidConfigError'
import { defaultsKeyOf } from '../../defaultsKeyOf'

/** Creates the error of a command that `mistakes` stop. Its last line names the command that lists every mistake. */
export function stoppedErrorOf(mistakes: readonly ConfigMistake[], { command }: ConfigState): InvalidConfigError {
  const line = `Every mistake: ${defaultsKeyOf(command.commands.check)}`
  return new InvalidConfigError(mistakes, undefined, line)
}
