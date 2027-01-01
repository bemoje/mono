import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { readDefaultValues } from './readDefaultValues'

/** What the command line would refuse of the defaults of a config, each with where it is. */
export function defaultProblemsOf(
  commands: ReadonlyMap<string, readonly Option[]>,
  defaults: DefaultValues
): string[] {
  return readDefaultValues(commands, defaults).flatMap(({ place, problems }) => {
    return problems.map((problem) => {
      return `${place}: ${problem}`
    })
  })
}
