import { commentsOf } from './internal/commentsOf'
import { createRule } from './createRule'
import { locOf } from './internal/locOf'
import { splitCodeBlocks } from './internal/splitCodeBlocks'

/**
 * Limit the length of a fenced code block in a TSDoc: five lines, or as many
 * as its option says, the fences not counted. A longer example is a file, which
 * can be run.
 */
export const maxTsdocExampleLines = createRule<[{ max?: number }], 'too-long'>({
  name: 'max-tsdoc-example-lines',
  meta: {
    docs: { description: 'Limit the length of a fenced code block in a TSDoc' },
    messages: {
      'too-long':
        'A fenced code block in a TSDoc is at most {{max}} lines long, and this one has {{length}}. Shorten it, or make it an example file and link to that.',
    },
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: { max: { type: 'integer', minimum: 1 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ max: 5 }],

  create(context, [{ max = 5 }]) {
    const { sourceCode } = context
    return {
      Program() {
        for (const comment of commentsOf(sourceCode)) {
          const length = comment.kind === 'tsdoc' ? longestCodeBlock(comment.content) : 0
          if (length > max) {
            context.report({ loc: locOf(sourceCode, comment), messageId: 'too-long', data: { max, length } })
          }
        }
      },
    }
  },
})

function longestCodeBlock(content: readonly string[]): number {
  const lengths = splitCodeBlocks(content).blocks.map((block) => {
    return block.length
  })
  return Math.max(0, ...lengths)
}
