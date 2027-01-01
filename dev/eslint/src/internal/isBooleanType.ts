import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

const TYPES_OF_NOTHING = new Set<AST_NODE_TYPES>([AST_NODE_TYPES.TSNullKeyword, AST_NODE_TYPES.TSUndefinedKeyword])

/** Whether a type is a boolean, or a boolean or nothing. */
export function isBooleanType(type: TSESTree.TypeNode | undefined): boolean {
  if (type?.type !== AST_NODE_TYPES.TSUnionType) {
    return type?.type === AST_NODE_TYPES.TSBooleanKeyword
  }
  const given = type.types.filter((member) => {
    return !TYPES_OF_NOTHING.has(member.type)
  })
  return given.length > 0 && given.every(isBooleanType)
}
