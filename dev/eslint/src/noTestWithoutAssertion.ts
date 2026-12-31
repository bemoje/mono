import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { ASTUtils } from '@typescript-eslint/utils'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'
import { rootNameOf } from './internal/rootNameOf'

type Options = [{ assertions: string[] }]

type Context = Readonly<TSESLint.RuleContext<'none', Options>>

type Test = { title: TSESTree.Node; body: TSESTree.Node }

const TESTS = new Set(['it', 'test'])

// What may stand between a test and its call, as in `it.skipIf(x)`
const MODIFIERS = new Set(['concurrent', 'each', 'fails', 'for', 'only', 'runIf', 'sequential', 'skip', 'skipIf'])

/**
 * Refuse a test that asserts nothing: an `it` or `test` with a function in which no call is an assertion, also not in a
 * function of the file that it calls or passes on. An assertion is a call by a name of the option `assertions`, where a
 * `*` at the end of one stands for any rest, or a call on an object of such a name, as `assert.equal()`.
 */
export const noTestWithoutAssertion = createRule<Options, 'none'>({
  name: 'no-test-without-assertion',
  meta: {
    type: 'problem',
    docs: { description: 'Require a test to assert' },
    messages: {
      none: 'The test {{title}} asserts nothing: assert what it is for, or remove it.',
    },
    schema: [
      {
        type: 'object',
        properties: { assertions: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ assertions: ['expect*', 'assert*'] }],

  create(context, [{ assertions }]) {
    const isAssertion = isCallOfOneOf(assertions)
    const asserting = new Set<TSESTree.Node>()
    const callersOf = new Map<TSESTree.Node, TSESTree.Node[]>()
    const tests: Test[] = []
    return {
      'CallExpression'(node) {
        const ancestors = context.sourceCode.getAncestors(node)
        if (isAssertion(node.callee)) {
          for (const ancestor of ancestors) {
            asserting.add(ancestor)
          }
        }
        for (const called of functionsCalledBy(context, node)) {
          callersOf.set(called, [...(callersOf.get(called) ?? []), ...ancestors])
        }
        const test = testOf(context, node)
        if (test) {
          tests.push(test)
        }
      },
      'Program:exit'() {
        // What calls a function that asserts does so itself
        for (const node of asserting) {
          for (const caller of callersOf.get(node) ?? []) {
            asserting.add(caller)
          }
        }
        for (const { title, body } of tests) {
          if (!asserting.has(body)) {
            context.report({ node: title, messageId: 'none', data: { title: context.sourceCode.getText(title) } })
          }
        }
      },
    }
  },
})

function isCallOfOneOf(patterns: readonly string[]): (callee: TSESTree.Node) => boolean {
  const names = patterns.map((pattern) => {
    return new RegExp(`^${RegExp.escape(pattern.replace(/\*$/, ''))}${pattern.endsWith('*') ? '' : '$'}`)
  })
  const objects = new Set(
    patterns.map((pattern) => {
      return pattern.replace(/\*$/, '')
    })
  )
  const isNamed = (node: TSESTree.Node) => {
    return (
      node.type === AST_NODE_TYPES.Identifier &&
      names.some((name) => {
        return name.test(node.name)
      })
    )
  }
  return (callee) => {
    if (callee.type !== AST_NODE_TYPES.MemberExpression) {
      return isNamed(callee)
    }
    const { object, property } = callee
    return isNamed(property) || (object.type === AST_NODE_TYPES.Identifier && objects.has(object.name))
  }
}

// A function handed to a call is taken to be called by it
function functionsCalledBy(
  context: Context,
  { callee, arguments: given }: TSESTree.CallExpression
): TSESTree.Node[] {
  return [callee, ...given].flatMap((node) => {
    const called = node.type === AST_NODE_TYPES.Identifier ? functionNamed(context, node) : undefined
    return called ? [called] : []
  })
}

// The function of the file that a name stands for
function functionNamed(context: Context, name: TSESTree.Identifier): TSESTree.Node | undefined {
  const definition = ASTUtils.findVariable(context.sourceCode.getScope(name), name)?.defs[0]?.node
  if (definition?.type === AST_NODE_TYPES.FunctionDeclaration) {
    return definition
  }
  const value = definition?.type === AST_NODE_TYPES.VariableDeclarator ? definition.init : undefined
  return value && isFunctionExpression(value) ? value : undefined
}

function isFunctionExpression(node: TSESTree.Node): boolean {
  return node.type === AST_NODE_TYPES.ArrowFunctionExpression || node.type === AST_NODE_TYPES.FunctionExpression
}

// A test with its function in sight: one with none, as a todo has, or with one
// of another file, is none
function testOf(context: Context, { callee, arguments: given }: TSESTree.CallExpression): Test | undefined {
  const [title, ...rest] = given
  if (!title || !isTest(callee)) {
    return undefined
  }
  for (const node of rest) {
    if (isFunctionExpression(node)) {
      return { title, body: node }
    }
    const named = node.type === AST_NODE_TYPES.Identifier ? functionNamed(context, node) : undefined
    if (named) {
      return { title, body: named }
    }
  }
  return undefined
}

function isTest(callee: TSESTree.Node): boolean {
  return TESTS.has(rootNameOf(callee) ?? '') && isModified(callee)
}

function isModified(callee: TSESTree.Node): boolean {
  switch (callee.type) {
    case AST_NODE_TYPES.Identifier: {
      return true
    }
    case AST_NODE_TYPES.MemberExpression: {
      const { object, property } = callee
      return property.type === AST_NODE_TYPES.Identifier && MODIFIERS.has(property.name) && isModified(object)
    }
    case AST_NODE_TYPES.CallExpression: {
      return isModified(callee.callee)
    }
    case AST_NODE_TYPES.TaggedTemplateExpression: {
      return isModified(callee.tag)
    }
    default: {
      return false
    }
  }
}
