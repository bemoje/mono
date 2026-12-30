import type { TSESTree } from '@typescript-eslint/utils'
import { commentsOf } from './internal/commentsOf'
import { createRule } from './createRule'
import { isInExport } from './internal/isInExport'
import { locOf } from './internal/locOf'
import { typesTakenBy } from './internal/typesTakenBy'

/**
 * Allow a block comment only as the TSDoc of an exported declaration or of a
 * part of one: a member that is not private, a property, a parameter. In a
 * `.vue` file the component is the export, and its parts are the members of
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
    const partsOfComponent = new Set<TSESTree.Node>()

    const takeMacro = (call: TSESTree.CallExpression) => {
      if (context.filename.endsWith('.vue')) {
        partsOfComponent.add(call)
        typesTakenBy(call, sourceCode.ast).forEach((declaration) => {
          return partsOfComponent.add(declaration)
        })
      }
    }

    return {
      'CallExpression[callee.name=/^define(?:Props|Emits|Model|Slots|Expose)$/]': takeMacro,

      'Program:exit'() {
        for (const comment of commentsOf(sourceCode)) {
          const isTsdocOfExport =
            comment.kind === 'tsdoc' &&
            comment.place !== 'trailing' &&
            comment.on !== undefined &&
            isInExport(comment.on, partsOfComponent)
          if (comment.kind !== 'line' && !isTsdocOfExport) {
            context.report({ loc: locOf(sourceCode, comment), messageId: 'not-on-an-export' })
          }
        }
      },
    }
  },
})
