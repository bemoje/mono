import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { TSError } from '@typescript-eslint/typescript-estree'
import type { TSESTree } from '@typescript-eslint/utils'
import { isNode } from './isNode'
import { isShapedLikeName } from './isShapedLikeName'
import { parse } from '@typescript-eslint/typescript-estree'
import { toError } from '@bemoje/fn/toError'

type CodeName = {
  name: string
  isCalled: boolean
  /**
   * The names in what is passed to it, and each member of what a call gives,
   * with its dot.
   */
  others: string[]
}

const MEMBER_MARK = /^[.#]/
const HAS_LETTER = /[A-Za-z]/
const SHELL_VARIABLE = /^\$[A-Z][A-Z\d_]*$/

// All that can start with a name, which is what is worth a parser's time
const STARTS_WITH_NAME = /^(?:(?:await|new)\s+)*[A-Za-z_$][\w$]*\s*(?:$|[.(<!]|\?\.)/

const known = new Map<string, CodeName | undefined>()

/**
 * The name that a piece of code starts with, up to its first call: of `'a.b().c'`
 * it is `'a.b'`. None for any other code, and for text that is no code.
 */
export function codeNameOf(code: string): CodeName | undefined {
  if (!known.has(code)) {
    known.set(code, readCodeName(code))
  }
  return known.get(code)
}

function readCodeName(code: string): CodeName | undefined {
  const [mark = ''] = MEMBER_MARK.exec(code) ?? []
  const unmarked = code.slice(mark.length)
  const expression = STARTS_WITH_NAME.test(unmarked) ? expressionOf(unmarked) : undefined
  const found = expression && chainOf(expression)
  if (!found || !HAS_LETTER.test(found.name) || SHELL_VARIABLE.test(found.name)) {
    return undefined
  }
  // A dot and one plain word is how a file extension is written
  if (mark === '.' && !found.isCalled && !isShapedLikeName(found.name)) {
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

function chainOf(expression: TSESTree.Node): CodeName | undefined {
  const members: string[] = []
  const others: string[] = []
  let isCalled = false
  let node: TSESTree.Node = expression
  for (;;) {
    switch (node.type) {
      case AST_NODE_TYPES.AwaitExpression: {
        node = node.argument
        break
      }
      case AST_NODE_TYPES.TSInstantiationExpression: {
        if (node.typeArguments.params.some(isPlaceholder)) {
          return undefined
        }
        others.push(...namesIn(node.typeArguments))
        node = node.expression
        break
      }
      case AST_NODE_TYPES.ChainExpression:
      case AST_NODE_TYPES.TSNonNullExpression: {
        node = node.expression
        break
      }
      case AST_NODE_TYPES.CallExpression:
      case AST_NODE_TYPES.NewExpression: {
        // What follows a call is of what the call gives, not of the name
        const ofResult = members.map((member) => {
          return `.${member}`
        })
        others.push(...ofResult, ...[...(node.typeArguments?.params ?? []), ...node.arguments].flatMap(namesIn))
        members.length = 0
        isCalled = true
        node = node.callee
        break
      }
      case AST_NODE_TYPES.MemberExpression: {
        if (node.computed) {
          return undefined
        }
        members.unshift(memberNameOf(node.property))
        node = node.object
        break
      }
      default: {
        const head = headOf(node)
        return head === undefined ? undefined : { name: [head, ...members].join('.'), isCalled, others }
      }
    }
  }
}

function namesIn(node: TSESTree.Node): string[] {
  const found = chainOf(node)
  return found ? [found.name, ...found.others] : Object.values(node).flat().filter(isNode).flatMap(namesIn)
}

function memberNameOf(property: TSESTree.Node): string {
  const { name } = property as TSESTree.Identifier | TSESTree.PrivateIdentifier
  return property.type === AST_NODE_TYPES.PrivateIdentifier ? `#${name}` : name
}

// A type is not written in lower case: the word stands for what is filled in
function isPlaceholder(type: TSESTree.TypeNode): boolean {
  return (
    type.type === AST_NODE_TYPES.TSTypeReference &&
    type.typeName.type === AST_NODE_TYPES.Identifier &&
    /^[a-z]/.test(type.typeName.name)
  )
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
