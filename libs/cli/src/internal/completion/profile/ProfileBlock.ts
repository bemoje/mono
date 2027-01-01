/** What the profile of a shell holds of an app. */
export type ProfileBlock = {
  /** the comment before the line */
  start: string
  /** what loads the script */
  line: string
  /** the comment after the line */
  end: string
  /** the lines that load the script where they stand without the comments, also those of before */
  looseLines: readonly string[]
}
