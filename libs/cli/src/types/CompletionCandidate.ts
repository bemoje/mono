/** A word that may be typed at the cursor, and what the help says of it */
export type CompletionCandidate = {
  text: string
  description: string
  /** what a menu names it by, where that is not the text */
  term?: string
}
