import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptConfig } from '../file/KeptConfig'
import { isStoppedBy } from './isStoppedBy'
import { stoppedErrorOf } from './stoppedErrorOf'

/** Why the command cannot run with the config as it is, if it cannot. */
export function errorFor(cmd: ICommand, kept: KeptConfig): Error | undefined {
  if (kept.failure) {
    return isStoppedBy(cmd, undefined, kept) ? kept.failure : undefined
  }
  const concerning = kept.mistakes.filter((mistake) => {
    return isStoppedBy(cmd, mistake, kept)
  })
  return concerning.length ? stoppedErrorOf(concerning, kept) : undefined
}
