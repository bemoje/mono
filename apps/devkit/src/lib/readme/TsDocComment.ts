/** A TSDoc block comment that `tsDocExtractAllComments` found. */
export interface TsDocComment {
  /** The line it starts on, counted from 0. */
  start: number
  /** The line it ends on. It is the start line for a comment of one line. */
  end: number
  /** The comment, from its opening line to its closing line. */
  match: string
  /** The line after it, or the one after that when that line is empty. */
  nextLine: string | undefined
}
