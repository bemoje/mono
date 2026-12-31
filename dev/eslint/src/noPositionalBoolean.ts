import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'

type Signature = TSESTree.FunctionDeclaration | TSESTree.FunctionExpression | TSESTree.ArrowFunctionExpression

const TYPES_OF_NOTHING = new Set<AST_NODE_TYPES>([AST_NODE_TYPES.TSNullKeyword, AST_NODE_TYPES.TSUndefinedKeyword])

/**
 * Refuse a boolean parameter beside others, which a call gives as a bare `true` or `false`: one typed `boolean`, or with
 * `true` or `false` as its default. A method marked `override` is left alone, as the class above decides its
 * parameters.
 */
export const noPositionalBoolean = createRule<[], 'positional'>({
  name: 'no-positional-boolean',
  meta: {
    type: 'suggestion',
    docs: { description: 'Refuse a boolean parameter beside others' },
    messages: {
      positional:
        '"{{name}}" is a bare true or false at a call: take it in an object, as `{ {{name}} }`, or make two functions.',
    },
    schema: [],
  },
  defaultOptions: [],

  create(context) {
    const check = (node: Signature) => {
      const parameters = node.params.filter(isArgument)
      if (parameters.length < 2 || isOverride(node)) {
        return
      }
      for (const parameter of parameters) {
        const pattern = parameter.type === AST_NODE_TYPES.TSParameterProperty ? parameter.parameter : parameter
        if (isBoolean(pattern)) {
          const named = pattern.type === AST_NODE_TYPES.AssignmentPattern ? pattern.left : pattern
          const name = named.type === AST_NODE_TYPES.Identifier ? named.name : context.sourceCode.getText(named)
          context.report({ node: parameter, messageId: 'positional', data: { name } })
        }
      }
    }
    return { FunctionDeclaration: check, FunctionExpression: check, ArrowFunctionExpression: check }
  },
})

// `this` is written as a parameter and given by no argument
function isArgument(parameter: TSESTree.Parameter): boolean {
  return parameter.type !== AST_NODE_TYPES.Identifier || parameter.name !== 'this'
}

function isOverride({ parent }: Signature): boolean {
  return parent.type === AST_NODE_TYPES.MethodDefinition && parent.override
}

function isBoolean(pattern: TSESTree.Parameter | TSESTree.BindingName): boolean {
  return pattern.type === AST_NODE_TYPES.AssignmentPattern
    ? isTrueOrFalse(pattern.right) || isTypedBoolean(pattern.left)
    : isTypedBoolean(pattern)
}

function isTypedBoolean(pattern: TSESTree.Parameter | TSESTree.BindingName): boolean {
  return 'typeAnnotation' in pattern && isBooleanType(pattern.typeAnnotation?.typeAnnotation)
}

function isTrueOrFalse(node: TSESTree.Expression): boolean {
  return node.type === AST_NODE_TYPES.Literal && typeof node.value === 'boolean'
}

// Also a boolean or nothing
function isBooleanType(type: TSESTree.TypeNode | undefined): boolean {
  if (type?.type !== AST_NODE_TYPES.TSUnionType) {
    return type?.type === AST_NODE_TYPES.TSBooleanKeyword
  }
  const given = type.types.filter((member) => {
    return !TYPES_OF_NOTHING.has(member.type)
  })
  return given.length > 0 && given.every(isBooleanType)
}
