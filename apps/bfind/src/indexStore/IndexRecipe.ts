import type { IndexSettings } from './IndexSettings'

/** What an index keeps about how it was built, to tell when it is out of date and to build it anew. */
export type IndexRecipe = {
  /** which version of the index the build made: an index of an earlier one is outdated */
  version: number
  /** what it was built with */
  settings: IndexSettings
  /** the defaults of then */
  defaults: IndexSettings
  /** the options of the command line of the build that decide what it holds, as words */
  given: string[]
}
