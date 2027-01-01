import type { ConfigMistake } from '../types/ConfigMistake'
import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { readDefaultValues } from './readDefaultValues'

/** What the command line would refuse of the defaults of a config. */
export function defaultMistakesOf(
  commands: ReadonlyMap<string, readonly Option[]>,
  defaults: DefaultValues
): ConfigMistake[] {
  return readDefaultValues(commands, defaults).flatMap(({ place, problems }) => {
    return problems.map((problem) => {
      return { place, problem }
    })
  })
}
