import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

/** Whether a node is a member of a class that only the class sees. */
export function isPrivate(node: TSESTree.Node): boolean {
  const isMember = node.parent?.type === AST_NODE_TYPES.ClassBody
  const isHidden = 'accessibility' in node && node.accessibility === 'private'
  return isMember && (isHidden || ('key' in node && node.key?.type === AST_NODE_TYPES.PrivateIdentifier))
}
