import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { isBody } from './isBody'
import { isPrivate } from './isPrivate'

// Where a name stands for all that its declaration holds: a type, what is
// extended, what a value is made of
const KEYS_OF_NAMES: Readonly<Partial<Record<TSESTree.Node['type'], string>>> = {
  [AST_NODE_TYPES.ArrayExpression]: 'elements',
  [AST_NODE_TYPES.ClassDeclaration]: 'superClass',
  [AST_NODE_TYPES.ExportDefaultDeclaration]: 'declaration',
  [AST_NODE_TYPES.NewExpression]: 'callee',
  [AST_NODE_TYPES.Property]: 'value',
  [AST_NODE_TYPES.PropertyDefinition]: 'value',
  [AST_NODE_TYPES.SpreadElement]: 'argument',
  [AST_NODE_TYPES.TSAsExpression]: 'expression',
  [AST_NODE_TYPES.TSClassImplements]: 'expression',
  [AST_NODE_TYPES.TSInterfaceHeritage]: 'expression',
  [AST_NODE_TYPES.TSSatisfiesExpression]: 'expression',
  [AST_NODE_TYPES.TSTypeQuery]: 'exprName',
  [AST_NODE_TYPES.TSTypeReference]: 'typeName',
  [AST_NODE_TYPES.VariableDeclarator]: 'init',
}

/**
 * The declarations of a file whose members the user of the nodes given sees:
 * the types they take and return, the classes they extend and the values they
 * hold, and what these reach in turn.
 */
export function declarationsReachedFrom(
  nodes: readonly TSESTree.Node[],
  { ast, visitorKeys }: Readonly<TSESLint.SourceCode>
): Set<TSESTree.Node> {
  const declarations = Map.groupBy(ast.body.flatMap(declarationsOf), nameOf)
  const reached = new Set<TSESTree.Node>()

  const visit = (node: TSESTree.Node) => {
    if (isBody(node) || isPrivate(node)) {
      return
    }
    for (const key of visitorKeys[node.type] ?? []) {
      for (const child of nodesAt(node, key)) {
        if (child.type === AST_NODE_TYPES.Identifier && namesDeclaration(node, key)) {
          declarations.get(child.name)?.forEach(reach)
        }
        visit(child)
      }
    }
  }
  const reach = (declaration: TSESTree.Node) => {
    if (!reached.has(declaration)) {
      reached.add(declaration)
      visit(declaration)
    }
  }

  nodes.forEach(visit)
  return reached
}

function declarationsOf(statement: TSESTree.Node): TSESTree.Node[] {
  switch (statement.type) {
    case AST_NODE_TYPES.ExportNamedDeclaration: {
      return statement.declaration ? declarationsOf(statement.declaration) : []
    }
    case AST_NODE_TYPES.VariableDeclaration: {
      return statement.declarations
    }
    default: {
      return [statement]
    }
  }
}

function nameOf(declaration: TSESTree.Node): string | undefined {
  const id = 'id' in declaration ? declaration.id : undefined
  return id?.type === AST_NODE_TYPES.Identifier ? id.name : undefined
}

function nodesAt(node: TSESTree.Node, key: string): TSESTree.Node[] {
  return [(node as unknown as Record<string, unknown>)[key]].flat().filter(Boolean) as TSESTree.Node[]
}

function namesDeclaration(node: TSESTree.Node, key: string): boolean {
  const isBinding = node.parent?.type === AST_NODE_TYPES.ObjectPattern
  return KEYS_OF_NAMES[node.type] === key && !isBinding
}
