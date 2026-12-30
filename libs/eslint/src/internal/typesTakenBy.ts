import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

/**
 * The declarations of a file whose members the type arguments of a call are
 * made of: those they name, and those these name in turn.
 */
export function typesTakenBy(call: TSESTree.CallExpression, program: TSESTree.Program): Set<TSESTree.Node> {
  const taken = new Set<TSESTree.Node>()
  const take = (type: TSESTree.Node) => {
    for (const name of namesIn(type)) {
      const declaration = program.body.map(declarationOf).find((node) => {
        return 'id' in node && node.id?.type === AST_NODE_TYPES.Identifier && node.id.name === name
      })
      if (declaration && !taken.has(declaration)) {
        taken.add(declaration)
        partsOf(declaration).forEach(take)
      }
    }
  }
  call.typeArguments?.params.forEach(take)
  return taken
}

function declarationOf(statement: TSESTree.Node): TSESTree.Node {
  return statement.type === AST_NODE_TYPES.ExportNamedDeclaration && statement.declaration
    ? statement.declaration
    : statement
}

function partsOf(declaration: TSESTree.Node): TSESTree.Node[] {
  if (declaration.type === AST_NODE_TYPES.TSInterfaceDeclaration) {
    return declaration.extends
  }
  return declaration.type === AST_NODE_TYPES.TSTypeAliasDeclaration ? [declaration.typeAnnotation] : []
}

function namesIn(type: TSESTree.Node): string[] {
  switch (type.type) {
    case AST_NODE_TYPES.TSUnionType:
    case AST_NODE_TYPES.TSIntersectionType: {
      return type.types.flatMap(namesIn)
    }
    case AST_NODE_TYPES.TSTypeReference: {
      return [...namesIn(type.typeName), ...(type.typeArguments?.params ?? []).flatMap(namesIn)]
    }
    case AST_NODE_TYPES.TSInterfaceHeritage: {
      return namesIn(type.expression)
    }
    case AST_NODE_TYPES.Identifier: {
      return [type.name]
    }
    default: {
      return []
    }
  }
}
