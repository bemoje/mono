import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

/** The call that calls the node, if one does. */
export function callOf(node: TSESTree.Node): TSESTree.CallExpression | undefined {
  const { parent } = node
  return parent?.type === AST_NODE_TYPES.CallExpression && parent.callee === node ? parent : undefined
}
