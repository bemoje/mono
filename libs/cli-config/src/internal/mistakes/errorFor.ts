import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import { isStoppedBy } from './isStoppedBy'
import { stoppedErrorOf } from './stoppedErrorOf'

/** Why the command cannot run with the config as it is, if it cannot. */
export function errorFor(cmd: ICommand, state: ConfigState): Error | undefined {
  if (state.failure) {
    return isStoppedBy(cmd, undefined, state) ? state.failure : undefined
  }
  const concerning = state.mistakes.filter((mistake) => {
    return isStoppedBy(cmd, mistake, state)
  })
  return concerning.length ? stoppedErrorOf(concerning, state) : undefined
}
