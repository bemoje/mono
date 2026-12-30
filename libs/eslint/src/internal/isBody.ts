import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

/** Whether a node is the body of a function or a static block of a class. */
export function isBody(node: TSESTree.Node): boolean {
  const { parent } = node
  const isOfFunction =
    parent?.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    parent?.type === AST_NODE_TYPES.FunctionExpression ||
    parent?.type === AST_NODE_TYPES.FunctionDeclaration
  return node.type === AST_NODE_TYPES.StaticBlock || (isOfFunction && parent.body === node)
}
