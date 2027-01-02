import { commentsOf } from './internal/commentsOf'
import { createRule } from './createRule'
import { locOf } from './internal/locOf'

const OPENING_FENCE = /^\s*(`{3,}(?!.*`)|~{3,})/
const CLOSING_FENCE = /^\s*(`{3,}|~{3,})$/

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
          const length = comment.kind === 'tsdoc' ? Math.max(...lengthsOfCodeBlocks(comment.content)) : 0
          if (length > max) {
            context.report({ loc: locOf(sourceCode, comment), messageId: 'too-long', data: { max, length } })
          }
        }
      },
    }
  },
})

// The lines in each block; one that is not closed goes on to the end
function lengthsOfCodeBlocks(content: readonly string[]): number[] {
  const lengths: number[] = []
  let fence: string | undefined
  for (const line of content) {
    if (fence === undefined) {
      fence = OPENING_FENCE.exec(line)?.[1]
      lengths.push(0)
    } else if (CLOSING_FENCE.exec(line)?.[1]?.startsWith(fence)) {
      fence = undefined
    } else {
      lengths[lengths.length - 1]! += 1
    }
  }
  return lengths
}
