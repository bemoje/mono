import type { TsDocComment } from './types/TsDocComment'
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
      end = lines.findIndex((line, index) => {
        return index > start && reEnd.test(line)
      })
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
