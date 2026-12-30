import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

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

const NO_DECLARATIONS = new Set<string>([
  AST_NODE_TYPES.ExportAllDeclaration,
  AST_NODE_TYPES.ExpressionStatement,
  AST_NODE_TYPES.ImportDeclaration,
])

/**
 * Whether a node is an exported declaration or a part of one that a user sees:
 * not a private member, and nothing inside a body. What the caller names is
 * exported too, whatever the file says of it.
 */
export function isInExport(node: TSESTree.Node, alsoExported: ReadonlySet<TSESTree.Node>): boolean {
  return isStatementOfModule(node) ? isExported(node) : isPart(node) && isReachedFromExport(node, alsoExported)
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

function isReachedFromExport(node: TSESTree.Node, alsoExported: ReadonlySet<TSESTree.Node>): boolean {
  if (alsoExported.has(node)) {
    return true
  }
  if (isStatementOfModule(node)) {
    return isExported(node)
  }
  const { parent } = node
  return parent !== undefined && !isPrivate(node) && !isBody(node) && isReachedFromExport(parent, alsoExported)
}

function isStatementOfModule({ parent }: TSESTree.Node): boolean {
  return parent?.type === AST_NODE_TYPES.Program || parent?.type === AST_NODE_TYPES.TSModuleBlock
}

function isPrivate(node: TSESTree.Node): boolean {
  const isMember = node.parent?.type === AST_NODE_TYPES.ClassBody
  const isHidden = 'accessibility' in node && node.accessibility === 'private'
  return isMember && (isHidden || ('key' in node && node.key?.type === AST_NODE_TYPES.PrivateIdentifier))
}

function isBody(node: TSESTree.Node): boolean {
  const { parent } = node
  const isOfFunction =
    parent?.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    parent?.type === AST_NODE_TYPES.FunctionExpression ||
    parent?.type === AST_NODE_TYPES.FunctionDeclaration
  return node.type === AST_NODE_TYPES.StaticBlock || (isOfFunction && parent.body === node)
}

function isExported(statement: TSESTree.Node): boolean {
  if (statement.type === AST_NODE_TYPES.ExportNamedDeclaration) {
    return statement.declaration !== null
  }
  if (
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
