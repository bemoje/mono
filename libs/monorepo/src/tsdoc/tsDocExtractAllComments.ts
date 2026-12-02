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

/**
 * Extracts every TSDoc block comment from source code: each one that opens and closes on lines of their own, and each
 * one that has its text between the opening and the closing on one line.
 */
export function* tsDocExtractAllComments(code: string): Generator<TsDocComment> {
  const reStart = /^\s*\/\*\*\s*$/
  const reEnd = /^\s*\*\/\s*$/
  const reOneLine = /^\s*\/\*\*(?!\/).*\*\/\s*$/
  const lines = code.split(/\r?\n/)
  let from = 0
  while (from < lines.length) {
    const start = from
    let end = start
    if (!reOneLine.test(lines[start])) {
      if (!reStart.test(lines[start])) {
        from++
        continue
      }
      end = lines.findIndex((line, index) => index > start && reEnd.test(line))
      if (end === -1) {
        break
      }
    }
    let nextLine: string | undefined
    if (end + 1 < lines.length) {
      nextLine = lines[end + 1]
    }
    if (nextLine?.trim() === '' && end + 2 < lines.length) {
      nextLine = lines[end + 2]
    }
    yield { start, end, match: lines.slice(start, end + 1).join('\n'), nextLine }
    from = end + 1
  }
}
