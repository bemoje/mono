import repo from '../../../../../repo.config.ts'
import type { RepoConfig } from '../../repo/config/RepoConfig'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import stringArgv from 'string-argv'

/** How long the step of this command line may run: what the repo config gives it by its name, without its flags. */
export function limitMsOfStep(line: string, limits: RepoConfig['stepLimits'] = repo.stepLimits): number {
  const name = stringArgv(line)
    .filter((word) => {
      return !word.startsWith('-')
    })
    .join(' ')
  return minutesToMs(limits.minutesOfStep[name] ?? limits.minutes)
}
