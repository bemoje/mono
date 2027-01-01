import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'
import { isBooleanType } from './internal/isBooleanType'

const NAME_OF_OPTIONS = /(Options|Settings)$/

/**
 * Require a boolean of an options object to be off when left out: optional in its type, and with no default of
 * `true` in an object pattern.
 */
export const booleanOptionOffByDefault = createRule<[], 'required' | 'onByDefault'>({
  name: 'boolean-option-off-by-default',
  meta: {
    type: 'suggestion',
    docs: { description: 'Require a boolean of an options object to be off when left out' },
    messages: {
      required: '"{{name}}" is required: a boolean of options is optional, and false when left out.',
      onByDefault: '"{{name}}" is on when left out: name it for its opposite, which is off when left out.',
    },
    schema: [],
  },
  defaultOptions: [],

  create(context) {
    const requireOptional = (members: readonly TSESTree.TypeElement[]) => {
      for (const member of members.filter(isRequiredBoolean)) {
        const name = context.sourceCode.getText(member.key)
        context.report({ node: member, messageId: 'required', data: { name } })
      }
    }
    return {
      'TSInterfaceDeclaration'({ id, body }) {
        if (NAME_OF_OPTIONS.test(id.name)) {
          requireOptional(body.body)
        }
      },
      'TSTypeAliasDeclaration'({ id, typeAnnotation }) {
        if (NAME_OF_OPTIONS.test(id.name)) {
          requireOptional(
            literalsOf(typeAnnotation).flatMap(({ members }) => {
              return members
            })
          )
        }
      },
      'ObjectPattern > Property > AssignmentPattern'({ left, right }: TSESTree.AssignmentPattern) {
        if (right.type === AST_NODE_TYPES.Literal && right.value === true) {
          const name = context.sourceCode.getText(left)
          context.report({ node: right, messageId: 'onByDefault', data: { name } })
        }
      },
    }
  },
})

function isRequiredBoolean(member: TSESTree.TypeElement): member is TSESTree.TSPropertySignature {
  return (
    member.type === AST_NODE_TYPES.TSPropertySignature &&
    !member.optional &&
    isBooleanType(member.typeAnnotation?.typeAnnotation)
  )
}

// The object types written out in a type, also as a part of it
function literalsOf(type: TSESTree.TypeNode): TSESTree.TSTypeLiteral[] {
  if (type.type === AST_NODE_TYPES.TSTypeLiteral) {
    return [type]
  }
  if (type.type === AST_NODE_TYPES.TSIntersectionType || type.type === AST_NODE_TYPES.TSUnionType) {
    return type.types.flatMap(literalsOf)
  }
  const isReadonly =
    type.type === AST_NODE_TYPES.TSTypeReference &&
    type.typeName.type === AST_NODE_TYPES.Identifier &&
    type.typeName.name === 'Readonly'
  return isReadonly ? (type.typeArguments?.params.flatMap(literalsOf) ?? []) : []
}
