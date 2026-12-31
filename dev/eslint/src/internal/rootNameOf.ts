import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

/** The name a call starts with, also when what is called is a member of it or what a call of it gives. */
export function rootNameOf(callee: TSESTree.Node): string | undefined {
  switch (callee.type) {
    case AST_NODE_TYPES.Identifier: {
      return callee.name
    }
    case AST_NODE_TYPES.MemberExpression: {
      return rootNameOf(callee.object)
    }
    case AST_NODE_TYPES.CallExpression: {
      return rootNameOf(callee.callee)
    }
    case AST_NODE_TYPES.TaggedTemplateExpression: {
      return rootNameOf(callee.tag)
    }
    default: {
      return undefined
    }
  }
}
