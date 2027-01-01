import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { ASTUtils } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { callOf } from './internal/callOf'
import { createRule } from './createRule'
import type { FsUse } from './internal/fsUsesOf'
import { fsUsesOf } from './internal/fsUsesOf'

// Named without the ending of a synchronous form: those of a directory, and
// those of fs-extra that empty one or take it as they take a file
const NEVER_WAITING = new Set(['emptyDir', 'emptydir', 'remove', 'rmdir'])

/**
 * Refuse a call of node's file system modules or fs-extra that removes a directory or what is in it without waiting for
 * a process that holds something of it: a removal that may be recursive, one of a directory, and those of fs-extra that
 * empty one or take it as they take a file. What is handed on without a call is not seen.
 */
export const noRemovalWithoutWaiting = createRule<[], 'removal'>({
  name: 'no-removal-without-waiting',
  meta: {
    docs: { description: 'Refuse a removal of a directory that does not wait for what holds something of it' },
    messages: {
      removal:
        "'{{name}}' does not wait for a process that holds something of a directory: remove it with `await removeWhenFree(path)` of `@bemoje/fs`, and make it anew if it was to be emptied. A file is removed by `rm` with no `recursive`.",
    },
    type: 'problem',
    schema: [],
  },
  defaultOptions: [],

  create(context) {
    const reportRemoval = ({ node, name }: FsUse) => {
      const call = callOf(node)
      if (call && mayRemoveDirectory(name, call)) {
        context.report({ node: call, messageId: 'removal', data: { name } })
      }
    }

    return {
      ImportDeclaration(node) {
        fsUsesOf(context.sourceCode, node).forEach(reportRemoval)
      },
    }
  },
})

function mayRemoveDirectory(name: string, { arguments: [, options] }: TSESTree.CallExpression): boolean {
  const baseName = name.replace(/Sync$/, '')
  return NEVER_WAITING.has(baseName) || (baseName === 'rm' && mayBeRecursive(options))
}

// A callback is no options. Options that are not written out may be recursive
function mayBeRecursive(options: TSESTree.CallExpressionArgument | undefined): boolean {
  if (!options || ASTUtils.isFunction(options)) {
    return false
  }
  if (options.type !== AST_NODE_TYPES.ObjectExpression) {
    return true
  }
  return options.properties.some((property) => {
    if (property.type !== AST_NODE_TYPES.Property) {
      return true
    }
    const name = ASTUtils.getPropertyName(property)
    const isOff = property.value.type === AST_NODE_TYPES.Literal && property.value.value === false
    return name === null || (name === 'recursive' && !isOff)
  })
}
