import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { isStoppedBy } from './isStoppedBy'
import { stoppedErrorOf } from './stoppedErrorOf'

/**
 * Gives the error of a command that the config stops. It says why the file cannot be read, or names each mistake that
 * concerns the command. It is undefined when the command can run.
 */
export function errorFor(cmd: ICommand, state: ConfigState): Error | undefined {
  if (state.failure) {
    return isStoppedBy(cmd, undefined, state) ? state.failure : undefined
  }
  const concerning = state.mistakes.filter((mistake) => {
    return isStoppedBy(cmd, mistake, state)
  })
  return concerning.length ? stoppedErrorOf(concerning, state) : undefined
}
