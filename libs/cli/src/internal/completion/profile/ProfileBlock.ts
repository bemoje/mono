import type { CompletionSetup } from '../CompletionSetup'

/** What the profile of a shell holds of an app. */
export type ProfileBlock = {
  /** the comment before the line */
  start: string
  /** what loads the script */
  line: string
  /** the comment after the line */
  end: string
  /** that comment where a line end was added before the block, which goes with it again */
  endAfterAdded: string
  /** the lines that load the script where they stand without the comments, also those of before */
  looseLines: readonly string[]
  /** how the language of the profile spans lines */
  syntax: Pick<CompletionSetup, 'spans' | 'unfinished'>
}
