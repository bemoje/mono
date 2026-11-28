import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from '../lib/createRule'

/**
 * Require one import declaration per imported name: `import { a, b } from 'mod'` becomes two declarations.
 */
export const splitImports = createRule({
  name: 'split-imports',
  meta: {
    docs: { description: 'Require one line per import, disallow multiple imports' },
    fixable: 'code',
    messages: { 'split-import': 'Split multi-import into seperate import declarations.' },
    type: 'suggestion',
    schema: [],
  },

  create(context) {
    return {
      ImportDeclaration(node) {
        if (node.specifiers.length > 1) {
          const sourceCode = context.sourceCode

          // What follows the imported names, as written: the module path in its own quotes, import attributes
          // (`with { type: 'json' }`) and the semicolon, if the declaration has them.
          const fromModule = sourceCode.getText(node).slice(node.source.range[0] - node.range[0])

          // What kind of import a specifier is comes from the syntax tree, never from its text: a name inside the
          // braces keeps its braces whether or not it carries the `type` keyword.
          const importClause = (specifier: TSESTree.ImportClause) => {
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

          const isTypeImport = (specifier: TSESTree.ImportClause) =>
            node.importKind === 'type' ||
            (specifier.type === AST_NODE_TYPES.ImportSpecifier && specifier.importKind === 'type')

          const importStrings = node.specifiers.map((specifier) =>
            [isTypeImport(specifier) ? 'import type' : 'import', importClause(specifier), 'from', fromModule].join(
              ' '
            )
          )

          // A comment inside the declaration would be lost by the rewrite, so such a declaration is reported and
          // left for a person to split.
          const hasCommentInside = sourceCode.getCommentsInside(node).length > 0

          context.report({
            fix: hasCommentInside ? null : (fixer) => fixer.replaceText(node, importStrings.join('\n')),
            messageId: 'split-import',
            node,
          })
        }
      },
    }
  },
})
