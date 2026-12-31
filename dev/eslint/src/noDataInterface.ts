import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'

type SourceCode = Readonly<TSESLint.SourceCode>

const SIGNATURES_OF_BEHAVIOUR = new Set<AST_NODE_TYPES>([
  AST_NODE_TYPES.TSCallSignatureDeclaration,
  AST_NODE_TYPES.TSConstructSignatureDeclaration,
  AST_NODE_TYPES.TSMethodSignature,
])

/**
 * Refuse an `interface` for the shape of data: one with no member that is a method, a call or construct signature, or
 * typed as a function. One that a class of the file implements or is merged with is left alone, and so is one that adds
 * to a declaration from elsewhere, in `declare global` or `declare module`: no `type` can. The fix writes it as a
 * `type`, but for one that extends, is declared twice, is in a namespace, is a default export, or names `this`.
 */
export const noDataInterface = createRule<[], 'data'>({
  name: 'no-data-interface',
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: { description: 'Require a type, not an interface, for the shape of data' },
    messages: {
      data: '"{{name}}" is the shape of data, as it has no method: write it as a `type`.',
    },
    schema: [],
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context
    return {
      TSInterfaceDeclaration(node) {
        if (node.body.body.some(isBehaviour) || isOfClass(sourceCode, node) || isAddition(sourceCode, node)) {
          return
        }
        context.report({
          node: node.id,
          messageId: 'data',
          data: { name: node.id.name },
          fix: isRewritable(sourceCode, node)
            ? (fixer) => {
                return [
                  fixer.replaceText(keywordOf(sourceCode, node), 'type'),
                  fixer.insertTextAfter(sourceCode.getTokenBefore(node.body)!, ' ='),
                ]
              }
            : null,
        })
      },
    }
  },
})

function isBehaviour(member: TSESTree.TypeElement): boolean {
  const isValue =
    member.type === AST_NODE_TYPES.TSPropertySignature || member.type === AST_NODE_TYPES.TSIndexSignature
  return (
    SIGNATURES_OF_BEHAVIOUR.has(member.type) || (isValue && isFunctionType(member.typeAnnotation?.typeAnnotation))
  )
}

// Also a function or nothing, as an optional callback is often written
function isFunctionType(type: TSESTree.TypeNode | undefined): boolean {
  const isCombined = type?.type === AST_NODE_TYPES.TSUnionType || type?.type === AST_NODE_TYPES.TSIntersectionType
  return isCombined
    ? type.types.some(isFunctionType)
    : type?.type === AST_NODE_TYPES.TSFunctionType || type?.type === AST_NODE_TYPES.TSConstructorType
}

// A class of the file implements it, or has its name, which gives the class
// its members
function isOfClass(sourceCode: SourceCode, node: TSESTree.TSInterfaceDeclaration): boolean {
  const { defs, references } = sourceCode.getDeclaredVariables(node)[0]!
  const isMerged = defs.some((def) => {
    return def.node.type === AST_NODE_TYPES.ClassDeclaration
  })
  const isImplemented = references.some(({ identifier }) => {
    return identifier.parent.type === AST_NODE_TYPES.TSClassImplements
  })
  return isMerged || isImplemented
}

function isAddition(sourceCode: SourceCode, node: TSESTree.TSInterfaceDeclaration): boolean {
  return sourceCode.getAncestors(node).some((ancestor) => {
    return (
      ancestor.type === AST_NODE_TYPES.TSModuleDeclaration &&
      (ancestor.kind === 'global' || ancestor.id.type === AST_NODE_TYPES.Literal)
    )
  })
}

// A type cannot extend, be declared twice, name `this`, or be a default export
// as it is declared, and what follows it stands on a line of its own
function isRewritable(sourceCode: SourceCode, node: TSESTree.TSInterfaceDeclaration): boolean {
  const isAlone = sourceCode.getDeclaredVariables(node)[0]!.defs.every((def) => {
    return def.node.type !== AST_NODE_TYPES.TSInterfaceDeclaration || def.node === node
  })
  const namesThis = sourceCode.getTokens(node.body).some(({ value }) => {
    return value === 'this'
  })
  const isLastOfLine = sourceCode.getTokenAfter(node)?.loc.start.line !== node.loc.end.line
  const isInBlock = sourceCode.getAncestors(node).some(({ type }) => {
    return type === AST_NODE_TYPES.TSModuleDeclaration
  })
  const isDefault = node.parent.type === AST_NODE_TYPES.ExportDefaultDeclaration
  return node.extends.length === 0 && isAlone && !namesThis && isLastOfLine && !isInBlock && !isDefault
}

function keywordOf(sourceCode: SourceCode, node: TSESTree.TSInterfaceDeclaration): TSESTree.Token {
  return sourceCode.getTokenBefore(node.id)!
}
