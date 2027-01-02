import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { ASTUtils } from '@typescript-eslint/utils'
import type { Comment } from './Comment'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { membersOf } from './membersOf'
import { parameterNamesOf } from './parameterNamesOf'

type SourceCode = Readonly<TSESLint.SourceCode>

/**
 * Says whether the file itself has what a name in a comment stands for, so that a rename which leaves the comment as it
 * is leaves the name with nothing: a parameter, a member of the class or type around it, or what is declared or
 * imported where the comment stands, or a member of that. A type import that is named so counts as used.
 */
export function createNameResolver(
  sourceCode: SourceCode,
  { on, within }: Comment
): (
  /** Names joined by dots. A dot in front is that of a member. */
  name: string
) => boolean {
  const scope = scopeOf(sourceCode, within)
  const parameters = on ? parameterNamesOf(on) : new Set<string>()
  let members: ReadonlySet<string> | undefined

  const isMemberAround = (name: string) => {
    members ??= new Set(nodesAround(on ?? within).flatMap(membersOf))
    return members.has(name)
  }
  const isVariable = (name: string) => {
    const variable = variableOf(scope, name)
    if (variable?.defs.some(isTypeImport)) {
      sourceCode.markVariableAsUsed(name, within)
    }
    return variable !== undefined
  }

  return (name) => {
    const [head = '', member, ...deeper] = name.split('.')
    if (member === undefined) {
      return parameters.has(head) || isMemberAround(head) || isVariable(head)
    }
    if (deeper.length > 0) {
      return false
    }
    return head === '' || head === 'this' ? isMemberAround(member) : hasMember(variableOf(scope, head), member)
  }
}

function scopeOf(sourceCode: SourceCode, node: TSESTree.Node): TSESLint.Scope.Scope | null {
  const scope = sourceCode.scopeManager?.acquire(node, true) ?? null
  return scope || !node.parent ? scope : scopeOf(sourceCode, node.parent)
}

// One with no definition is a global, which the file does not declare
function variableOf(scope: TSESLint.Scope.Scope | null, name: string): TSESLint.Scope.Variable | undefined {
  const variable = scope && ASTUtils.findVariable(scope, name)
  return variable?.defs.length ? variable : undefined
}

function hasMember(variable: TSESLint.Scope.Variable | undefined, name: string): boolean {
  return (variable?.defs ?? []).some(({ node }) => {
    return membersOf(node).includes(name)
  })
}

function isTypeImport({ node, parent }: TSESLint.Scope.Definition): boolean {
  const isTypeSpecifier = node.type === AST_NODE_TYPES.ImportSpecifier && node.importKind === 'type'
  const isTypeDeclaration = parent?.type === AST_NODE_TYPES.ImportDeclaration && parent.importKind === 'type'
  return isTypeSpecifier || isTypeDeclaration
}

function nodesAround(node: TSESTree.Node): TSESTree.Node[] {
  return node.parent ? [node, ...nodesAround(node.parent)] : [node]
}
