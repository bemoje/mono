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
 * typed as a function, and that no class of the file implements. The fix writes it as a `type`, but for one that
 * extends, is declared twice, is in a `declare` block or namespace, or is a default export.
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
        if (node.body.body.some(isBehaviour) || isImplementedInFile(sourceCode, node)) {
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

function isImplementedInFile(sourceCode: SourceCode, node: TSESTree.TSInterfaceDeclaration): boolean {
  return sourceCode.getDeclaredVariables(node)[0]!.references.some(({ identifier }) => {
    return identifier.parent.type === AST_NODE_TYPES.TSClassImplements
  })
}

// A type cannot extend, be added to, or be a default export as it is declared
function isRewritable(sourceCode: SourceCode, node: TSESTree.TSInterfaceDeclaration): boolean {
  const isAlone = sourceCode.getDeclaredVariables(node)[0]!.defs.every((def) => {
    const isOfAnother =
      def.node.type === AST_NODE_TYPES.TSInterfaceDeclaration || def.node.type === AST_NODE_TYPES.ClassDeclaration
    return !isOfAnother || def.node === node
  })
  const isInBlock = sourceCode.getAncestors(node).some(({ type }) => {
    return type === AST_NODE_TYPES.TSModuleDeclaration
  })
  const isDefault = node.parent.type === AST_NODE_TYPES.ExportDefaultDeclaration
  return node.extends.length === 0 && isAlone && !isInBlock && !isDefault
}

function keywordOf(sourceCode: SourceCode, node: TSESTree.TSInterfaceDeclaration): TSESTree.Token {
  return sourceCode.getTokenBefore(node.id)!
}
