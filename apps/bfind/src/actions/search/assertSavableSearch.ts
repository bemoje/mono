import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import { assertGivenSearchNumbers } from './assertGivenSearchNumbers'
import { assertNoRegexMadePath } from './assertNoRegexMadePath'

/** Throws for options of a search that bfind will not save as a preset. */
export function assertSavableSearch(input: ParsedInput): void {
  assertNoRegexMadePath(input)
  assertGivenSearchNumbers(input)
}
