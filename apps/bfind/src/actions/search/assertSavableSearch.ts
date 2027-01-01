import type { GivenOption } from '@bemoje/cli/GivenOption'
import { assertGivenSearchNumbers } from './assertGivenSearchNumbers'
import { assertNoRegexMadePath } from './assertNoRegexMadePath'

/** Throws for options of a search that bfind will not save as a preset. */
export function assertSavableSearch(given: readonly GivenOption[]): void {
  assertNoRegexMadePath(given)
  assertGivenSearchNumbers(given)
}
