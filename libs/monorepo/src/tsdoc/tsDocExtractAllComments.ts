/** A TSDoc block comment that `tsDocExtractAllComments` found. */
export interface TsDocComment {
  /** The line it starts on, counted from 0. */
  start: number
  /** The line it ends on. */
  end: number
  /** The comment, from its opening `/**` line to its closing line. */
  match: string
  /** The line after it, or the one after that when that line is empty. */
  nextLine: string | undefined
}

/**
 * Extracts every TSDoc block comment from source code: each one that opens and closes on lines of their own.
 */
export function* tsDocExtractAllComments(code: string): Generator<TsDocComment> {
  const reStart = /^\s*\/\*\*\s*$/
  const reEnd = /^\s*\*\/\s*$/
  let lines = code.split(/\r?\n/)
  let offset = 0
  while (true) {
    const indexStart = lines.findIndex((line) => reStart.test(line))
    const indexEnd = lines.findIndex((line) => reEnd.test(line))
    if (indexStart === -1 || indexEnd === -1) {
      break
    }
    let nextLine: string | undefined
    if (indexEnd + 1 < lines.length) {
      nextLine = lines[indexEnd + 1]
    }
    if (nextLine?.trim() === '' && indexEnd + 2 < lines.length) {
      nextLine = lines[indexEnd + 2]
    }
    yield {
      start: indexStart + offset,
      end: indexEnd + offset,
      match: lines.slice(indexStart, indexEnd + 1).join('\n'),
      nextLine,
    }
    lines = lines.slice(indexEnd + 1)
    offset += indexEnd + 1
  }
}
