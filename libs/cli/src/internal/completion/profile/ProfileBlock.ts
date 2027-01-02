import type { CompletionSetup } from '../CompletionSetup'

/** The lines that complete an app in the profile of a shell: one line that loads the script, between two comments. */
export type ProfileBlock = {
  /** The comment before the line. */
  start: string
  /** The line that loads the script. */
  line: string
  /** The comment after the line. */
  end: string
  /**
   * The comment after the line, where the install first had to add a line end to the last line of the profile. The
   * uninstall then takes that line end out too.
   */
  endAfterAdded: string
  /** The lines that load the script without the comments around them, also the lines of earlier versions. */
  looseLines: readonly string[]
  /** What can go on over several lines in the language of the profile. */
  syntax: Pick<CompletionSetup, 'spans' | 'unfinished'>
}
