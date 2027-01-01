import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { SearchOptions } from './SearchOptions'
import { assertNoRegexMadePath } from './assertNoRegexMadePath'
import { assertSearchNumbers } from './assertSearchNumbers'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'

/** Throws for options of a search that bfind will not save as a preset. */
export function assertSavableSearch(given: readonly GivenOption[]): void {
  assertNoRegexMadePath(given)
  // The cast holds: the options are those the type is made of
  assertSearchNumbers(optionValuesOf(given) as SearchOptions)
}
