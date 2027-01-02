import type { TSESTree } from '@typescript-eslint/utils'

/** Whether a value is a node, as one that a node holds under a key is. */
export function isNode(value: unknown): value is TSESTree.Node {
  return typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string'
}
