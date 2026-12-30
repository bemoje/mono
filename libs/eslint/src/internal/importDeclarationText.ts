import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

/**
 * The text of an import declaration of one of the names of `node`: `import`, or `import type` when the declaration or
 * the name has the `type` keyword, then the name as it was imported, then `from` and `fromModule`. `fromModule` is
 * what follows the names: the module path in its quotes, and the import attributes and the semicolon if wanted.
 */
export function importDeclarationText(
  sourceCode: Readonly<TSESLint.SourceCode>,
  node: TSESTree.ImportDeclaration,
  specifier: TSESTree.ImportClause,
  fromModule: string
): string {
  const isTypeImport =
    node.importKind === 'type' ||
    (specifier.type === AST_NODE_TYPES.ImportSpecifier && specifier.importKind === 'type')

  return [isTypeImport ? 'import type' : 'import', importClause(sourceCode, specifier), 'from', fromModule].join(
    ' '
  )
}

// What kind of import a specifier is comes from the syntax tree, never from its
// text: a name inside the braces keeps its braces whether or not it carries the
// `type` keyword.
function importClause(sourceCode: Readonly<TSESLint.SourceCode>, specifier: TSESTree.ImportClause) {
  const local = specifier.local.name

  if (specifier.type === AST_NODE_TYPES.ImportDefaultSpecifier) {
    return local
  }

  if (specifier.type === AST_NODE_TYPES.ImportNamespaceSpecifier) {
    return `* as ${local}`
  }

  const imported = sourceCode.getText(specifier.imported)

  return imported === local ? `{ ${local} }` : `{ ${imported} as ${local} }`
}
