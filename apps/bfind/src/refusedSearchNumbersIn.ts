import type { ConfigMistake } from '@bemoje/cli-config/ConfigMistake'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { assertSearchNumbers } from './actions/search/assertSearchNumbers'
import { defaultsKeyOf } from '@bemoje/cli-config/defaultsKeyOf'
import { toError } from '@bemoje/fn/toError'

/** What is wrong with the numbers that a config sets for a search: each that the search would refuse. */
export function refusedSearchNumbersIn(
  { defaults = {} }: { defaults?: Record<string, Record<string, Option['defaultValue']>> },
  { cli }: { cli: ICommand }
): ConfigMistake[] {
  const key = defaultsKeyOf(cli.commands.search)
  return Object.entries(defaults[key] ?? {}).flatMap(([name, value]) => {
    try {
      // the schema has checked that each is what its option takes
      assertSearchNumbers({ [name]: value } as Parameters<typeof assertSearchNumbers>[0])
      return []
    } catch (error) {
      return [{ place: ['defaults', key, name], problem: toError(error).message }]
    }
  })
}
