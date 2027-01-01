import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import { ASTUtils } from '@typescript-eslint/utils'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { moduleExportName } from './moduleExportName'

const FS_MODULES = new Set(['fs', 'fs/promises', 'fs-extra', 'node:fs', 'node:fs/promises'])

// What a module of fs holds that is itself such a module
const WHOLE_MODULES = new Set(['default', 'promises'])

/** Where a function of fs stands in the code, and its name in fs. */
export type FsUse = { node: TSESTree.Node; name: string }

/**
 * What the file uses of node's file system modules or `fs-extra` through an import, whatever it calls it there. An
 * import of another module gives nothing.
 */
export function fsUsesOf(sourceCode: Readonly<TSESLint.SourceCode>, node: TSESTree.ImportDeclaration): FsUse[] {
  if (!FS_MODULES.has(node.source.value)) {
    return []
  }
  return node.specifiers.flatMap((specifier) => {
    return sourceCode.getDeclaredVariables(specifier).flatMap(({ references }) => {
      return references.flatMap(({ identifier }) => {
        return usesOf(identifier, importedName(specifier))
      })
    })
  })
}

function importedName(specifier: TSESTree.ImportClause): string {
  return specifier.type === AST_NODE_TYPES.ImportSpecifier ? moduleExportName(specifier.imported) : 'default'
}

// What is used of fs where a name of the file stands for it: the function
// itself, a member of the module, or the members it is taken apart into
function usesOf(node: TSESTree.Node, name: string): FsUse[] {
  if (!WHOLE_MODULES.has(name)) {
    return [{ node, name }]
  }
  const { parent } = node
  if (parent?.type === AST_NODE_TYPES.MemberExpression && parent.object === node) {
    const member = ASTUtils.getPropertyName(parent)
    return member === null ? [] : usesOf(parent, member)
  }
  if (parent?.type === AST_NODE_TYPES.VariableDeclarator && parent.id.type === AST_NODE_TYPES.ObjectPattern) {
    return parent.id.properties.flatMap((property) => {
      const member = property.type === AST_NODE_TYPES.Property ? ASTUtils.getPropertyName(property) : null
      return member === null ? [] : [{ node: property, name: member }]
    })
  }
  return []
}
