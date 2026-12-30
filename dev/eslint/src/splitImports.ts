import { createRule } from './createRule'
import { importDeclarationText } from './internal/importDeclarationText'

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

          // What follows the imported names, as written: the module path in its
          // own quotes, import attributes (`with { type: 'json' }`) and the
          // semicolon, if the declaration has them.
          const fromModule = sourceCode.getText(node).slice(node.source.range[0] - node.range[0])

          const importStrings = node.specifiers.map((specifier) => {
            return importDeclarationText(sourceCode, node, specifier, fromModule)
          })

          // A comment inside the declaration would be lost by the rewrite, so
          // such a declaration is reported and left for a person to split.
          const hasCommentInside = sourceCode.getCommentsInside(node).length > 0

          context.report({
            fix: hasCommentInside
              ? null
              : (fixer) => {
                  return fixer.replaceText(node, importStrings.join('\n'))
                },
            messageId: 'split-import',
            node,
          })
        }
      },
    }
  },
})
