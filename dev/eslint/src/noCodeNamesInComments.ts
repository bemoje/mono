import type { Comment } from './internal/Comment'
import { codeNamesIn } from './internal/codeNamesIn'
import { commentsOf } from './internal/commentsOf'
import { createIsOwnPath } from './internal/createIsOwnPath'
import { createRule } from './createRule'
import { locOf } from './internal/locOf'
import { parameterNamesOf } from './internal/parameterNamesOf'
import { withoutExamples } from './internal/withoutExamples'

const LINK_TO_EXAMPLE = /^\s*@see\s+\{@link example\}\s*$/gm

const TAG_WITH_NAME = /^\s*@(?:param|arg|argument|template|typeParam)\s+(?:\{[^}]*\}\s*)?\[?[\w$.]+/gm

/**
 * Disallow a comment to name code, a file or an address: a rename or a move
 * leaves it false, and nothing fails. In backticks a parameter or type
 * parameter of the declaration it is on may be named, and a word of the
 * language. Options allow names from outside the project, and say the names of
 * its own directories and packages, whose paths a word does not show by its
 * shape, and its own commands.
 */
export const noCodeNamesInComments = createRule<
  [{ allow?: string[]; directories?: string[]; scope?: string; commands?: string[] }],
  'names-code'
>({
  name: 'no-code-names-in-comments',
  meta: {
    docs: { description: 'Disallow comments that name code, a file or an address, which a rename makes false' },
    messages: {
      'names-code':
        'A comment names no code, file or address, as a rename leaves it false: {{names}}. Say what it is for, or let the code say it.',
    },
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: {
          allow: { type: 'array', items: { type: 'string' } },
          directories: { type: 'array', items: { type: 'string' } },
          scope: { type: 'string' },
          commands: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ allow: [] }],

  create(context, [{ allow, commands = [], ...ownNames }]) {
    const { sourceCode } = context
    const words = new Set(allow)
    const isOwnPath = createIsOwnPath(ownNames)

    return {
      Program() {
        for (const comment of commentsOf(sourceCode)) {
          const parameters = comment.on ? parameterNamesOf(comment.on) : new Set<string>()
          const names = codeNamesIn(proseOf(comment), { parameters, words, isOwnPath, commands })
          if (names.length > 0) {
            context.report({
              loc: locOf(sourceCode, comment),
              messageId: 'names-code',
              data: { names: names.join(', ') },
            })
          }
        }
      },
    }
  },
})

// Of a directive, what it says to a reader: why it is there
function proseOf(comment: Comment): string {
  if (comment.directive) {
    return comment.directive.reason ?? ''
  }
  const text = withoutExamples(comment).join('\n')
  return comment.kind === 'tsdoc' ? text.replaceAll(LINK_TO_EXAMPLE, '').replaceAll(TAG_WITH_NAME, '') : text
}
