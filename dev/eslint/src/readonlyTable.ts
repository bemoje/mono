import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'

const CONSTANT_NAME = /^[A-Z][A-Z\d_]*$/

const READONLY_TYPES = new Set(['const', 'Readonly', 'ReadonlyArray', 'ReadonlyMap', 'ReadonlySet'])

/**
 * Require a constant table of a file, an array or object literal in a constant named in capitals, to be one that cannot
 * be changed: `as const`, or a `readonly` type. Not fixed, as `as const` can break the typecheck.
 */
export const readonlyTable = createRule<[], 'mutable'>({
  name: 'readonly-table',
  meta: {
    type: 'suggestion',
    docs: { description: 'Require a constant table to be readonly' },
    messages: {
      mutable: 'The table "{{name}}" may be changed: write `as const` after it, or give it a `readonly` type.',
    },
    schema: [],
  },
  defaultOptions: [],

  create(context) {
    const check = ({ id, init }: TSESTree.VariableDeclarator) => {
      if (id.type !== AST_NODE_TYPES.Identifier || !CONSTANT_NAME.test(id.name) || !init) {
        return
      }
      if (isTable(init) && !isReadonly(id.typeAnnotation?.typeAnnotation ?? assertedTypeOf(init))) {
        context.report({ node: id, messageId: 'mutable', data: { name: id.name } })
      }
    }
    return {
      'Program > VariableDeclaration[kind="const"] > VariableDeclarator': check,
      'Program > ExportNamedDeclaration > VariableDeclaration[kind="const"] > VariableDeclarator': check,
    }
  },
})

// An array or object literal, also one that a type is said of
function isTable(node: TSESTree.Expression): boolean {
  const isSaidOf =
    node.type === AST_NODE_TYPES.TSAsExpression ||
    node.type === AST_NODE_TYPES.TSSatisfiesExpression ||
    node.type === AST_NODE_TYPES.TSTypeAssertion
  return isSaidOf
    ? isTable(node.expression)
    : node.type === AST_NODE_TYPES.ArrayExpression || node.type === AST_NODE_TYPES.ObjectExpression
}

// What the value is said to be, which `satisfies` does not change
function assertedTypeOf(node: TSESTree.Expression): TSESTree.TypeNode | undefined {
  if (node.type === AST_NODE_TYPES.TSSatisfiesExpression) {
    return assertedTypeOf(node.expression)
  }
  const isAssertion = node.type === AST_NODE_TYPES.TSAsExpression || node.type === AST_NODE_TYPES.TSTypeAssertion
  return isAssertion ? node.typeAnnotation : undefined
}

function isReadonly(type: TSESTree.TypeNode | undefined): boolean {
  switch (type?.type) {
    case AST_NODE_TYPES.TSTypeOperator: {
      return type.operator === 'readonly'
    }
    case AST_NODE_TYPES.TSTypeReference: {
      return type.typeName.type === AST_NODE_TYPES.Identifier && READONLY_TYPES.has(type.typeName.name)
    }
    case AST_NODE_TYPES.TSUnionType: {
      return type.types.every(isReadonly)
    }
    default: {
      return false
    }
  }
}
