import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { isBody } from './isBody'
import { isExported } from './isExported'
import { isPrivate } from './isPrivate'

const PARTS = new Set<string>([
  AST_NODE_TYPES.AccessorProperty,
  AST_NODE_TYPES.MethodDefinition,
  AST_NODE_TYPES.PropertyDefinition,
  AST_NODE_TYPES.TSAbstractAccessorProperty,
  AST_NODE_TYPES.TSAbstractMethodDefinition,
  AST_NODE_TYPES.TSAbstractPropertyDefinition,
  AST_NODE_TYPES.TSCallSignatureDeclaration,
  AST_NODE_TYPES.TSConstructSignatureDeclaration,
  AST_NODE_TYPES.TSEnumMember,
  AST_NODE_TYPES.TSIndexSignature,
  AST_NODE_TYPES.TSMethodSignature,
  AST_NODE_TYPES.TSNamedTupleMember,
  AST_NODE_TYPES.TSParameterProperty,
  AST_NODE_TYPES.TSPropertySignature,
  AST_NODE_TYPES.TSTypeParameter,
  AST_NODE_TYPES.TSUnionType,
  AST_NODE_TYPES.VariableDeclarator,
])

/**
 * Whether a node is an exported declaration or a part of one that a user sees:
 * not a private member, and nothing inside a body. The parts of what the caller
 * names are seen too, whatever the file says of it.
 */
export function isInExport(node: TSESTree.Node, alsoSeen: ReadonlySet<TSESTree.Node>): boolean {
  return isStatementOfModule(node) ? isExported(node) : isPart(node) && isReachedFromExport(node, alsoSeen)
}

function isPart(node: TSESTree.Node): boolean {
  const { parent } = node
  return (
    PARTS.has(node.type) ||
    parent?.type === AST_NODE_TYPES.TSUnionType ||
    (node.type === AST_NODE_TYPES.Property && parent?.type === AST_NODE_TYPES.ObjectExpression) ||
    (parent !== undefined && 'params' in parent && (parent.params as TSESTree.Node[]).includes(node))
  )
}

function isReachedFromExport(node: TSESTree.Node, alsoSeen: ReadonlySet<TSESTree.Node>): boolean {
  if (alsoSeen.has(node)) {
    return true
  }
  if (isStatementOfModule(node)) {
    return isExported(node)
  }
  const { parent } = node
  return parent !== undefined && !isPrivate(node) && !isBody(node) && isReachedFromExport(parent, alsoSeen)
}

function isStatementOfModule({ parent }: TSESTree.Node): boolean {
  return parent?.type === AST_NODE_TYPES.Program || parent?.type === AST_NODE_TYPES.TSModuleBlock
}
