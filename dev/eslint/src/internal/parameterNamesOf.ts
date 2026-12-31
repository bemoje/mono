import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

const SIGNATURE_KEYS = [
  'declaration',
  'declarations',
  'id',
  'init',
  'value',
  'typeAnnotation',
  'typeArguments',
  'expression',
  'right',
  'arguments',
  'types',
] as const

const OUTSIDE = new Set<string>([
  AST_NODE_TYPES.Program,
  AST_NODE_TYPES.BlockStatement,
  AST_NODE_TYPES.StaticBlock,
  AST_NODE_TYPES.TSModuleBlock,
])

/**
 * The parameters and type parameters of a declaration, and of the declarations
 * it is a part of: of a parameter, also those beside it.
 */
export function parameterNamesOf(node: TSESTree.Node): Set<string> {
  const names = signaturesIn(node).flatMap(ownParameters)
  for (let around = node.parent; around && !OUTSIDE.has(around.type); around = around.parent) {
    names.push(...ownParameters(around))
  }
  return new Set(names)
}

function signaturesIn(node: TSESTree.Node): TSESTree.Node[] {
  const isCurried =
    node.type === AST_NODE_TYPES.ArrowFunctionExpression &&
    node.body.type === AST_NODE_TYPES.ArrowFunctionExpression
  const typeArguments = node.type === AST_NODE_TYPES.TSTypeParameterInstantiation ? node.params : []
  const held = SIGNATURE_KEYS.flatMap((key) => {
    return (node as unknown as Record<string, unknown>)[key]
  }).filter(isNode)
  return [node, ...[...held, ...typeArguments, ...(isCurried ? [node.body] : [])].flatMap(signaturesIn)]
}

function isNode(value: unknown): value is TSESTree.Node {
  return typeof value === 'object' && value !== null && 'type' in value && 'range' in value
}

function ownParameters(node: TSESTree.Node): string[] {
  if (node.type === AST_NODE_TYPES.TSMappedType) {
    return [node.key.name]
  }
  if (node.type === AST_NODE_TYPES.TSIndexSignature) {
    return node.parameters.flatMap(boundNames)
  }
  const typeParameters = 'typeParameters' in node ? (node.typeParameters?.params ?? []) : []
  const isInstantiation = node.type === AST_NODE_TYPES.TSTypeParameterInstantiation
  const parameters =
    'params' in node && !isInstantiation && node.type !== AST_NODE_TYPES.TSTypeParameterDeclaration
      ? node.params
      : []
  return [
    ...typeParameters.map((parameter) => {
      return parameter.name.name
    }),
    ...parameters.flatMap(boundNames),
  ]
}

function boundNames(pattern: TSESTree.Node | null): string[] {
  switch (pattern?.type) {
    case AST_NODE_TYPES.Identifier: {
      return [pattern.name]
    }
    case AST_NODE_TYPES.AssignmentPattern: {
      return boundNames(pattern.left)
    }
    case AST_NODE_TYPES.RestElement: {
      return boundNames(pattern.argument)
    }
    case AST_NODE_TYPES.TSParameterProperty: {
      return boundNames(pattern.parameter)
    }
    case AST_NODE_TYPES.ObjectPattern: {
      return pattern.properties.flatMap(boundNames)
    }
    case AST_NODE_TYPES.Property: {
      return boundNames(pattern.value)
    }
    case AST_NODE_TYPES.ArrayPattern: {
      return pattern.elements.flatMap(boundNames)
    }
    default: {
      return []
    }
  }
}
