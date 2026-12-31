import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'
import { isExported } from './internal/isExported'

type Signature = TSESTree.FunctionDeclaration | TSESTree.FunctionExpression | TSESTree.ArrowFunctionExpression

type ClassNode = TSESTree.ClassDeclaration | TSESTree.ClassExpression

const TYPES_OF_LITERALS = new Set(['boolean', 'number', 'string'])

/**
 * Require a written type on each parameter with a default of what a file exports: a function, or a public method or
 * constructor of a class. The fix writes the type of a default that is a boolean, number, string or template.
 */
export const typedDefaultParameter = createRule<[], 'untyped'>({
  name: 'typed-default-parameter',
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: { description: 'Require a type on a parameter with a default of what is exported' },
    messages: {
      untyped: '"{{name}}" takes its type from its default: what is exported has its types written out.',
    },
    schema: [],
  },
  defaultOptions: [],

  create(context) {
    const check = (node: Signature) => {
      if (!isExportedSignature(node)) {
        return
      }
      for (const parameter of node.params) {
        const pattern = parameter.type === AST_NODE_TYPES.TSParameterProperty ? parameter.parameter : parameter
        if (pattern.type === AST_NODE_TYPES.AssignmentPattern && !pattern.left.typeAnnotation) {
          context.report({
            node: pattern,
            messageId: 'untyped',
            data: { name: context.sourceCode.getText(pattern.left) },
            fix: fixOf(pattern),
          })
        }
      }
    }
    return { FunctionDeclaration: check, FunctionExpression: check, ArrowFunctionExpression: check }
  },
})

// A function or a method that a user of the file can call. One whose type is
// written where it is kept, as `const f: Handler = ...`, is left alone.
function isExportedSignature(node: Signature): boolean {
  if (node.type === AST_NODE_TYPES.FunctionDeclaration) {
    return isExportedDeclaration(node)
  }
  const { parent } = node
  if (parent.type === AST_NODE_TYPES.MethodDefinition) {
    return isPublicOfExportedClass(parent)
  }
  if (parent.type === AST_NODE_TYPES.PropertyDefinition) {
    return !parent.typeAnnotation && isPublicOfExportedClass(parent)
  }
  return isExportedValue(node)
}

function isExportedDeclaration(node: TSESTree.FunctionDeclaration | TSESTree.ClassDeclaration): boolean {
  const { parent } = node
  return (
    parent.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    parent.type === AST_NODE_TYPES.ExportDefaultDeclaration ||
    isExported(node)
  )
}

function isExportedValue(node: TSESTree.Expression): boolean {
  const { parent } = node
  if (parent?.type === AST_NODE_TYPES.ExportDefaultDeclaration) {
    return true
  }
  if (parent?.type !== AST_NODE_TYPES.VariableDeclarator || parent.id.typeAnnotation) {
    return false
  }
  const declaration = parent.parent
  return declaration.parent.type === AST_NODE_TYPES.ExportNamedDeclaration || isExported(declaration)
}

function isPublicOfExportedClass(member: TSESTree.MethodDefinition | TSESTree.PropertyDefinition): boolean {
  const isHidden =
    member.accessibility === 'private' ||
    member.accessibility === 'protected' ||
    member.key.type === AST_NODE_TYPES.PrivateIdentifier
  return !isHidden && isExportedClass(member.parent.parent as ClassNode)
}

function isExportedClass(node: ClassNode): boolean {
  return node.type === AST_NODE_TYPES.ClassDeclaration ? isExportedDeclaration(node) : isExportedValue(node)
}

function fixOf({ left, right }: TSESTree.AssignmentPattern): TSESLint.ReportFixFunction | null {
  const type = typeOfLiteral(right)
  if (!type || left.type !== AST_NODE_TYPES.Identifier) {
    return null
  }
  return (fixer) => {
    return fixer.insertTextAfter(left, `: ${type}`)
  }
}

// The type that such a default gives its parameter, so that writing it changes
// nothing
function typeOfLiteral(node: TSESTree.Expression): string | undefined {
  if (node.type === AST_NODE_TYPES.TemplateLiteral) {
    return 'string'
  }
  const isNegative = node.type === AST_NODE_TYPES.UnaryExpression && node.operator === '-'
  const literal = isNegative ? node.argument : node
  if (literal.type !== AST_NODE_TYPES.Literal) {
    return undefined
  }
  const type = typeof literal.value
  return TYPES_OF_LITERALS.has(type) && (!isNegative || type === 'number') ? type : undefined
}
