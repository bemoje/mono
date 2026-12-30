import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { ASTUtils } from '@typescript-eslint/utils'
import { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'

/**
 * Disallow throwing a caught value on as it is, as it may be no Error: the parameter of a `catch` clause, or the first
 * parameter of a rejection handler written in place (the first argument of a catch call, the second of a then call),
 * whatever its name, also through `as`, `!` or `satisfies` and as a branch of `?:`, `??` or `||`. A name is resolved by
 * its scope, so an inner function's own parameter of the same name is not one. An alias, a parameter written to and a
 * handler declared elsewhere are not followed.
 */
export const noBareRethrow = createRule({
  name: 'no-bare-rethrow',
  meta: {
    docs: { description: 'Disallow throwing a caught value on as it is, as it may be no Error' },
    messages: {
      'bare-rethrow':
        "'{{name}}' is a caught value, which may be no Error: throw an Error, for example new Error(String({{name}}), { cause: {{name}} }).",
    },
    type: 'problem',
    schema: [],
  },

  create(context) {
    return {
      ThrowStatement(node) {
        for (const thrown of thrownNames(node.argument)) {
          const variable = ASTUtils.findVariable(context.sourceCode.getScope(node), thrown)
          if (variable && isUnchangedCaughtValue(variable)) {
            context.report({ node: thrown, messageId: 'bare-rethrow', data: { name: thrown.name } })
          }
        }
      },
    }
  },
})

// The names the expression may throw: itself, or the branches of `?:`, `??` and
// `||`, each without assertions.
function thrownNames(node: TSESTree.Expression): TSESTree.Identifier[] {
  const expression = withoutAssertions(node)
  if (expression.type === AST_NODE_TYPES.ConditionalExpression) {
    return [...thrownNames(expression.consequent), ...thrownNames(expression.alternate)]
  }
  const isEitherBranch =
    expression.type === AST_NODE_TYPES.LogicalExpression &&
    (expression.operator === '??' || expression.operator === '||')
  if (isEitherBranch) {
    return [...thrownNames(expression.left), ...thrownNames(expression.right)]
  }
  return expression.type === AST_NODE_TYPES.Identifier ? [expression] : []
}

// The expression under any type assertion, non-null assertion and `satisfies`.
function withoutAssertions(node: TSESTree.Expression): TSESTree.Expression {
  const isAssertion =
    node.type === AST_NODE_TYPES.TSAsExpression ||
    node.type === AST_NODE_TYPES.TSTypeAssertion ||
    node.type === AST_NODE_TYPES.TSNonNullExpression ||
    node.type === AST_NODE_TYPES.TSSatisfiesExpression
  return isAssertion ? withoutAssertions(node.expression) : node
}

// Whether a variable is a caught value that nothing writes to after it is
// caught.
function isUnchangedCaughtValue(variable: TSESLint.Scope.Variable): boolean {
  const isWritten = variable.references.some((ref) => {
    return ref.isWrite() && !ref.init
  })
  return !isWritten && variable.defs.some(isCaughtValue)
}

// Whether a definition is of a caught value: a whole `catch` parameter, or the
// first parameter of a rejection handler.
function isCaughtValue(def: TSESLint.Scope.Definition): boolean {
  if (def.type === TSESLint.Scope.DefinitionType.CatchClause) {
    return def.node.param === def.name
  }
  if (def.type !== TSESLint.Scope.DefinitionType.Parameter) {
    return false
  }
  const fn = def.node
  return fn.params[0] === def.name && isRejectionHandler(fn)
}

// Whether a function is the first argument of a call of a method named `catch`,
// or the second of one named `'then'`.
function isRejectionHandler(fn: TSESTree.Node): boolean {
  const call = fn.parent
  if (call?.type !== AST_NODE_TYPES.CallExpression || call.callee.type !== AST_NODE_TYPES.MemberExpression) {
    return false
  }
  const method = memberName(call.callee)
  return (method === 'catch' && call.arguments[0] === fn) || (method === 'then' && call.arguments[1] === fn)
}

// The name of the member a member expression reads, written after a dot or as a
// string in brackets.
function memberName(member: TSESTree.MemberExpression): string | undefined {
  const { property } = member
  if (!member.computed && property.type === AST_NODE_TYPES.Identifier) {
    return property.name
  }
  return property.type === AST_NODE_TYPES.Literal && typeof property.value === 'string'
    ? property.value
    : undefined
}
