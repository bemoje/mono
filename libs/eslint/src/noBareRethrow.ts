import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { ASTUtils } from '@typescript-eslint/utils'
import { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'

/**
 * Disallow throwing a caught value on as it is, as it may be no Error: the parameter of a `catch` clause, or the first
 * parameter of a function passed to `.catch()`, whatever its name, also through `as`, `!` or `satisfies`. A name is
 * resolved by its scope, so an inner function's own parameter of the same name is not one. An alias is not followed.
 */
export const noBareRethrow = createRule({
  name: 'no-bare-rethrow',
  meta: {
    docs: { description: 'Disallow throwing a caught value on as it is, as it may be no Error' },
    messages: {
      'bare-rethrow':
        "'{{name}}' is a caught value, which may be no Error: throw an Error, for example toError({{name}}) of @bemoje/object/toError.",
    },
    type: 'problem',
    schema: [],
  },

  create(context) {
    return {
      ThrowStatement(node) {
        const thrown = unwrapped(node.argument)
        if (thrown.type !== AST_NODE_TYPES.Identifier) {
          return
        }
        const variable = ASTUtils.findVariable(context.sourceCode.getScope(node), thrown)
        if (variable?.defs.some(isCaughtValue)) {
          context.report({ node: thrown, messageId: 'bare-rethrow', data: { name: thrown.name } })
        }
      },
    }
  },
})

/** The expression under any type assertion, non-null assertion and `satisfies`. */
function unwrapped(node: TSESTree.Expression): TSESTree.Expression {
  const isAssertion =
    node.type === AST_NODE_TYPES.TSAsExpression ||
    node.type === AST_NODE_TYPES.TSTypeAssertion ||
    node.type === AST_NODE_TYPES.TSNonNullExpression ||
    node.type === AST_NODE_TYPES.TSSatisfiesExpression
  return isAssertion ? unwrapped(node.expression) : node
}

/** Whether a definition is of a caught value: a whole `catch` parameter, or the first parameter of a `.catch()` callback. */
function isCaughtValue(def: TSESLint.Scope.Definition): boolean {
  if (def.type === TSESLint.Scope.DefinitionType.CatchClause) {
    return def.node.param === def.name
  }
  if (def.type !== TSESLint.Scope.DefinitionType.Parameter) {
    return false
  }
  const fn = def.node
  return fn.params[0] === def.name && isFirstArgumentOfCatch(fn)
}

/** Whether a function is the first argument of a call of a method named `catch`. */
function isFirstArgumentOfCatch(fn: TSESTree.Node): boolean {
  const call = fn.parent
  if (call?.type !== AST_NODE_TYPES.CallExpression || call.arguments[0] !== fn) {
    return false
  }
  const callee = call.callee
  return callee.type === AST_NODE_TYPES.MemberExpression && memberName(callee) === 'catch'
}

/** The name of the member a member expression reads: `catch` of `p.catch` and of `p['catch']`. */
function memberName(member: TSESTree.MemberExpression): string | undefined {
  const { property } = member
  if (!member.computed && property.type === AST_NODE_TYPES.Identifier) {
    return property.name
  }
  return property.type === AST_NODE_TYPES.Literal && typeof property.value === 'string'
    ? property.value
    : undefined
}
