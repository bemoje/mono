import type { Comment } from './internal/Comment'
import { codeNamesIn } from './internal/codeNamesIn'
import { commentsOf } from './internal/commentsOf'
import { createIsOwnPath } from './internal/createIsOwnPath'
import { createNameResolver } from './internal/createNameResolver'
import { createRule } from './createRule'
import { locOf } from './internal/locOf'
import { splitCodeBlocks } from './internal/splitCodeBlocks'
import { withoutExamples } from './internal/withoutExamples'

const LINK_TO_EXAMPLE = /^\s*@see\s+\{@link example\}\s*$/gm

const TAG_WITH_NAME = /^\s*@(?:param|arg|argument|template|typeParam)\s+(?:\{[^}]*\}\s*)?\[?[\w$.]+/gm

/**
 * Disallow a comment to name what the lint cannot find, as a rename or a move
 * then leaves it false and nothing fails. In backticks or as a link it may name
 * a parameter, a member of the same class or type, and what the file declares
 * or imports; a type import that only a comment names counts as used. It names
 * no file and no address. Options allow names from outside the project, and say
 * the names of its own directories and packages, whose paths a word does not
 * show by its shape, and its own commands.
 */
export const noUnresolvedNamesInComments = createRule<
  [{ allow?: string[]; directories?: string[]; scope?: string; commands?: string[] }],
  'unresolved'
>({
  name: 'no-unresolved-names-in-comments',
  meta: {
    docs: {
      description:
        'Disallow comments that name code the lint cannot find, a file or an address, which a rename makes false',
    },
    messages: {
      unresolved:
        'The lint cannot resolve what this comment names, so a rename would leave it false: {{names}}. Name only a parameter, a member of the same class or type, or what the file declares or imports, in backticks or as {@link Name}; `import type` is enough for a name that only a comment uses. Of anything else, also of a file or a command, say what it is for.',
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
          const resolves = createNameResolver(sourceCode, comment)
          const names = codeNamesIn(proseOf(comment), { resolves, words, isOwnPath, commands })
          if (names.length > 0) {
            context.report({
              loc: locOf(sourceCode, comment),
              messageId: 'unresolved',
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
  const { text: content } = splitCodeBlocks(comment.content)
  const text = withoutExamples({ ...comment, content }).join('\n')
  return comment.kind === 'tsdoc' ? text.replaceAll(LINK_TO_EXAMPLE, '').replaceAll(TAG_WITH_NAME, '') : text
}
