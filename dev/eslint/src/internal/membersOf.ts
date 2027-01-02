import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

/**
 * The names of the members that a declaration itself writes out: of a class, an interface, an enum, and a type made of
 * them. What it extends or refers to is not followed.
 */
export function membersOf(node: TSESTree.Node): string[] {
  switch (node.type) {
    case AST_NODE_TYPES.ExportNamedDeclaration:
    case AST_NODE_TYPES.ExportDefaultDeclaration: {
      return node.declaration ? membersOf(node.declaration) : []
    }
    case AST_NODE_TYPES.ClassDeclaration:
    case AST_NODE_TYPES.ClassExpression: {
      return [...node.body.body.flatMap(nameOf), ...node.body.body.flatMap(propertiesOfConstructor)]
    }
    case AST_NODE_TYPES.TSInterfaceDeclaration: {
      return node.body.body.flatMap(nameOf)
    }
    case AST_NODE_TYPES.TSEnumDeclaration: {
      return node.body.members.flatMap(nameOf)
    }
    case AST_NODE_TYPES.TSTypeAliasDeclaration: {
      return membersOf(node.typeAnnotation)
    }
    case AST_NODE_TYPES.TSIntersectionType:
    case AST_NODE_TYPES.TSUnionType: {
      return node.types.flatMap(membersOf)
    }
    case AST_NODE_TYPES.TSTypeLiteral: {
      return node.members.flatMap(nameOf)
    }
    default: {
      return []
    }
  }
}

function nameOf(member: TSESTree.ClassElement | TSESTree.TypeElement | TSESTree.TSEnumMember): string[] {
  if (member.type === AST_NODE_TYPES.TSEnumMember) {
    return nameOfKey(member.id)
  }
  return 'key' in member && !member.computed ? nameOfKey(member.key) : []
}

function nameOfKey(key: TSESTree.Node): string[] {
  switch (key.type) {
    case AST_NODE_TYPES.Identifier: {
      return [key.name]
    }
    case AST_NODE_TYPES.PrivateIdentifier: {
      return [`#${key.name}`]
    }
    case AST_NODE_TYPES.Literal: {
      return [String(key.value)]
    }
    default: {
      return []
    }
  }
}

function propertiesOfConstructor(member: TSESTree.ClassElement): string[] {
  const parameters = member.type === AST_NODE_TYPES.MethodDefinition ? member.value.params : []
  return parameters.flatMap((parameter) => {
    const bound = parameter.type === AST_NODE_TYPES.TSParameterProperty ? parameter.parameter : undefined
    const name = bound?.type === AST_NODE_TYPES.AssignmentPattern ? bound.left : bound
    return name?.type === AST_NODE_TYPES.Identifier ? [name.name] : []
  })
}
