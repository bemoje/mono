import { commentsOf } from './internal/commentsOf'
import { createRule } from './createRule'
import { locOf } from './internal/locOf'

/**
 * Limit the length of a line that a `//` comment stands on, code included: 80
 * characters, or as many as its option says. A directive has no limit, as the
 * names of its rules cannot be shortened.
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
        return length > max ? [`line ${first + index} (${length})`] : []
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
