import type { SearchOptions } from './SearchOptions'
import { assertNotBelowZero } from '../../util/assertNotBelowZero'
import { assertWhole } from '../../util/assertWhole'

/** Throws, naming the flag, for a number that an option of a search does not take. */
export function assertSearchNumbers({
  maxPromptResults,
  contentSearchMaxSizeMb,
  reindexAfterMinutes,
}: Pick<SearchOptions, 'maxPromptResults' | 'contentSearchMaxSizeMb' | 'reindexAfterMinutes'>): void {
  assertNotBelowZero('--max-prompt-results', maxPromptResults)
  assertWhole('--max-prompt-results', maxPromptResults)
  assertNotBelowZero('--content-search-max-size-mb', contentSearchMaxSizeMb)
  assertNotBelowZero('--reindex-after-minutes', reindexAfterMinutes)
}
