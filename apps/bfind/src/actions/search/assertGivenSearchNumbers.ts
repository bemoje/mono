import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { SearchOptions } from './SearchOptions'
import { assertSearchNumbers } from './assertSearchNumbers'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'

/** Throws, naming the flag, for a number among the options given that a search does not take. */
export function assertGivenSearchNumbers({ options }: ParsedInput): void {
  // The cast holds: the options are those the type is made of
  assertSearchNumbers(optionValuesOf(options) as SearchOptions)
}
