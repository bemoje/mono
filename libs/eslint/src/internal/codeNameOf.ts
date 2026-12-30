import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { TSError } from '@typescript-eslint/typescript-estree'
import type { TSESTree } from '@typescript-eslint/utils'
import { parse } from '@typescript-eslint/typescript-estree'
import { toError } from '@bemoje/fn/toError'

const MEMBER_MARK = /^[.#]/

/**
 * The name that a piece of code starts with, up to its first call: of `'a.b().c'`
 * it is `'a.b'`. None for any other code, and for text that is no code.
 */
export function codeNameOf(code: string): { name: string; isCalled: boolean } | undefined {
  const [mark = ''] = MEMBER_MARK.exec(code) ?? []
  const expression = expressionOf(code.slice(mark.length))
  const found = expression && chainOf(expression)
  if (!found || (mark === '.' && !found.isCalled)) {
    return undefined
  }
  return mark === '#' ? { ...found, name: `#${found.name}` } : found
}

function expressionOf(code: string): TSESTree.Expression | undefined {
  try {
    const [statement, ...rest] = parse(`(${code})`).body
    return statement?.type === AST_NODE_TYPES.ExpressionStatement && rest.length === 0
      ? statement.expression
      : undefined
  } catch (error) {
    if (error instanceof TSError) {
      return undefined
    }
    throw toError(error)
  }
}

function chainOf(expression: TSESTree.Expression): { name: string; isCalled: boolean } | undefined {
  const members: string[] = []
  let isCalled = false
  let node: TSESTree.Node = expression
  for (;;) {
    switch (node.type) {
      case AST_NODE_TYPES.AwaitExpression: {
        node = node.argument
        break
      }
      case AST_NODE_TYPES.ChainExpression:
      case AST_NODE_TYPES.TSNonNullExpression:
      case AST_NODE_TYPES.TSInstantiationExpression: {
        node = node.expression
        break
      }
      case AST_NODE_TYPES.CallExpression:
      case AST_NODE_TYPES.NewExpression: {
        // What follows a call is of what the call gives, not of the name
        members.length = 0
        isCalled = true
        node = node.callee
        break
      }
      case AST_NODE_TYPES.MemberExpression: {
        if (node.computed) {
          return undefined
        }
        members.unshift((node.property as TSESTree.Identifier).name)
        node = node.object
        break
      }
      default: {
        const head = headOf(node)
        return head === undefined ? undefined : { name: [head, ...members].join('.'), isCalled }
      }
    }
  }
}

function headOf(node: TSESTree.Node): string | undefined {
  switch (node.type) {
    case AST_NODE_TYPES.Identifier: {
      return node.name
    }
    case AST_NODE_TYPES.ThisExpression: {
      return 'this'
    }
    case AST_NODE_TYPES.Super: {
      return 'super'
    }
    default: {
      return undefined
    }
  }
}
