import { WEB_ADDRESS } from './internal/WEB_ADDRESS'
import { commentsOf } from './internal/commentsOf'
import { createRule } from './createRule'
import { locOf } from './internal/locOf'

/**
 * Limit the length of a line that a `//` comment stands on, code included: 80
 * characters, or as many as its option says. A directive has no limit, nor has
 * a line with a web address too long for a line of its own: neither can be
 * shortened.
 */
export const maxCommentLineLength = createRule<[{ max?: number }], 'too-long'>({
  name: 'max-comment-line-length',
  meta: {
    docs: { description: 'Limit the length of a line that a // comment stands on' },
    messages: { 'too-long': 'A line with a // comment is at most {{max}} characters long. Too long: {{lines}}.' },
    type: 'layout',
    schema: [
      {
        type: 'object',
        properties: { max: { type: 'integer', minimum: 1 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ max: 80 }],

  create(context, [{ max = 80 }]) {
    const { sourceCode } = context

    const tooLongLines = ([first, last]: [first: number, last: number]) => {
      return sourceCode.lines.slice(first - 1, last).flatMap((line, index) => {
        const { length } = [...line]
        return length > max && !holdsLongAddress(line, max) ? [`line ${first + index} (${length})`] : []
      })
    }

    return {
      Program() {
        for (const comment of commentsOf(sourceCode)) {
          const lines = comment.kind === 'line' && !comment.directive ? tooLongLines(comment.lines) : []
          if (lines.length > 0) {
            context.report({
              loc: locOf(sourceCode, comment),
              messageId: 'too-long',
              data: { max, lines: lines.join(', ') },
            })
          }
        }
      },
    }
  },
})

// Whether a web address alone, after the indent, already passes the limit
function holdsLongAddress(line: string, max: number): boolean {
  const indent = line.length - line.trimStart().length
  return [...line.matchAll(WEB_ADDRESS)].some(([address]) => {
    return indent + '// '.length + address.length > max
  })
}
