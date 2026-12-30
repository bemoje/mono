import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

const NO_DECLARATIONS = new Set<string>([
  AST_NODE_TYPES.ExportAllDeclaration,
  AST_NODE_TYPES.ExpressionStatement,
  AST_NODE_TYPES.ImportDeclaration,
])

/** Whether a statement of a module exports, or declares what another exports. */
export function isExported(statement: TSESTree.Node): boolean {
  if (
    statement.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    statement.type === AST_NODE_TYPES.ExportDefaultDeclaration ||
    statement.type === AST_NODE_TYPES.TSExportAssignment
  ) {
    return true
  }
  const exported = namesExportedLater(statement.parent!)
  return (
    !NO_DECLARATIONS.has(statement.type) &&
    declaredNames(statement).some((name) => {
      return exported.has(name)
    })
  )
}

function namesExportedLater(module: TSESTree.Node): Set<string> {
  const statements = 'body' in module && Array.isArray(module.body) ? (module.body as TSESTree.Node[]) : []
  return new Set(
    statements.flatMap((statement) => {
      switch (statement.type) {
        case AST_NODE_TYPES.ExportNamedDeclaration: {
          return statement.source
            ? []
            : statement.specifiers.flatMap((specifier) => {
                return nameOf(specifier.local)
              })
        }
        case AST_NODE_TYPES.ExportDefaultDeclaration: {
          return nameOf(statement.declaration)
        }
        case AST_NODE_TYPES.TSExportAssignment: {
          return nameOf(statement.expression)
        }
        default: {
          return []
        }
      }
    })
  )
}

function declaredNames(statement: TSESTree.Node): string[] {
  if (statement.type === AST_NODE_TYPES.VariableDeclaration) {
    return statement.declarations.flatMap((declarator) => {
      return nameOf(declarator.id)
    })
  }
  return 'id' in statement ? nameOf(statement.id) : []
}

function nameOf(node: TSESTree.Node | null | undefined): string[] {
  return node?.type === AST_NODE_TYPES.Identifier ? [node.name] : []
}
