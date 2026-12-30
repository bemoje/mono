import type { Comment } from './internal/Comment'
import type { TSESTree } from '@typescript-eslint/utils'
import { commentsOf } from './internal/commentsOf'
import { createRule } from './createRule'
import { declarationsReachedFrom } from './internal/declarationsReachedFrom'
import { isExported } from './internal/isExported'
import { isInExport } from './internal/isInExport'
import { locOf } from './internal/locOf'

/**
 * Allow a block comment only as the TSDoc of an exported declaration or of a
 * part of one: a member that is not private, a property, a parameter, and the
 * members of what the file declares and the export takes, returns or holds. In
 * a `.vue` file the component is the export, and its parts are the members of
 * what its compiler macros take.
 */
export const tsdocOnlyOnExports = createRule({
  name: 'tsdoc-only-on-exports',
  meta: {
    docs: { description: 'Allow a block comment only as the TSDoc of an export or of a part of one' },
    messages: {
      'not-on-an-export':
        'A block comment is only for the TSDoc of an export or of a part of one. Let the code say it, or say why in a // comment.',
    },
    type: 'suggestion',
    schema: [],
  },

  create(context) {
    const { sourceCode } = context
    const macros = new Set<TSESTree.Node>()
    let seen: ReadonlySet<TSESTree.Node> | undefined

    // The nodes whose members a user sees, though they are not exported
    const seenThroughExports = () => {
      const exported = [...sourceCode.ast.body.filter(isExported), ...macros]
      return new Set([...macros, ...declarationsReachedFrom(exported, sourceCode)])
    }

    const isTsdocOfExport = ({ kind, place, on }: Comment) => {
      const isTsdocOfCode = kind === 'tsdoc' && place !== 'trailing' && on !== undefined
      return isTsdocOfCode && (isInExport(on, macros) || isInExport(on, (seen ??= seenThroughExports())))
    }

    return {
      'CallExpression[callee.name=/^define(?:Props|Emits|Model|Slots|Expose)$/]'(call: TSESTree.CallExpression) {
        if (context.filename.endsWith('.vue')) {
          macros.add(call)
        }
      },

      'Program:exit'() {
        for (const comment of commentsOf(sourceCode)) {
          if (comment.kind !== 'line' && !isTsdocOfExport(comment)) {
            context.report({ loc: locOf(sourceCode, comment), messageId: 'not-on-an-export' })
          }
        }
      },
    }
  },
})
