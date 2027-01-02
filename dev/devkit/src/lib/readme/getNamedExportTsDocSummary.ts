import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'
import { tsDocExtractAllComments } from './tsDocExtractAllComments'

// An empty line, a block tag (`@param`, `@example` etc.) or a code block
const ENDS_PARAGRAPH = /^(?:$|@|```|~~~)/

/**
 * Gets the TSDoc summary of a named export: the first paragraph of the TSDoc comment right above its declaration, in
 * one line. Undefined when it has none.
 */
export function getNamedExportTsDocSummary(name: string, code: string): string | undefined {
  // The name that the export declares or re-exports, as a whole word, so that a
  // longer name that starts with it is not taken
  const word = String.raw`${escapeRegExp(name)}(?![\w$])`
  const declares = new RegExp(
    String.raw`^export\s+(?:(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(?:function\s*\*?|class|const|let|var|interface|type|enum|namespace)\s*${word}|(?:type\s+)?\{[^}]*(?<![\w$])${word}[^}]*\})`
  )
  for (const comment of tsDocExtractAllComments(
    code
      .split('\n')
      .map((line) => {
        return line.trim()
      })
      .filter((line) => {
        return line && !/^(@|\/\/)/.test(line)
      })
      .join('\n')
  )) {
    if (!comment.nextLine || comment.nextLine.startsWith('export default ') || !declares.test(comment.nextLine)) {
      continue
    }
    // The text is on the lines between the first and the last, or between the
    // opening and the closing of a one-line comment
    const lines = comment.match.includes('\n')
      ? comment.match
          .split('\n')
          .slice(1, -1)
          .map((line) => {
            return line.slice(2).trim()
          })
      : [comment.match.slice(3, -2).trim()]
    const text = lines.slice(lines.findIndex(Boolean))
    const end = text.findIndex((line) => {
      return ENDS_PARAGRAPH.test(line)
    })
    return (end === -1 ? text : text.slice(0, end)).join(' ')
  }
}
