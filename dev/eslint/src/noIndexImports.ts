import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESLint } from '@typescript-eslint/utils'
import { createRule } from './createRule'
import { findWorkspacePackage } from './internal/findWorkspacePackage'
import { importDeclarationText } from './internal/importDeclarationText'
import { moduleExportName } from './internal/moduleExportName'
import { subpathsOfIndexExports } from './internal/subpathsOfIndexExports'

// A package name and nothing after it: `'pkg'` or `'@scope/pkg'`. Not a
// relative or absolute path, a subpath of a package, or a builtin with a
// protocol (`node:fs`).
const PACKAGE_NAME = /^(?:@[^./:\\][^/:\\]*\/)?[^./:\\@][^/:\\]*$/

/**
 * Require a name imported from a workspace package to come from the subpath of the file that exports it, not from
 * the package's index: `import { filter } from '@bemoje/iter'` becomes
 * `import { filter } from '@bemoje/iter/filter'`. The index loads every file of the package; the
 * subpath loads one. The subpaths are the `exports` of the package's package.json that point at one file.
 */
export const noIndexImports = createRule({
  name: 'no-index-imports',
  meta: {
    docs: { description: 'Require imports from workspace packages to name the subpath of a file, not the index' },
    fixable: 'code',
    messages: {
      'no-index-import': "Import {{moves}}: the index of '{{source}}' loads every file of the package.",
    },
    type: 'suggestion',
    schema: [],
  },

  create(context) {
    return {
      ImportDeclaration(node) {
        const source = node.source.value
        if (!PACKAGE_NAME.test(source)) {
          return
        }
        const packageDir = findWorkspacePackage(source, context.physicalFilename)
        if (!packageDir) {
          return
        }

        // A default or namespace import takes the index as a whole and never
        // moves
        const subpaths = subpathsOfIndexExports(packageDir)
        const moved = node.specifiers.map((specifier) => {
          if (specifier.type !== AST_NODE_TYPES.ImportSpecifier) {
            return
          }
          const name = moduleExportName(specifier.imported)
          const subpath = subpaths.get(name)
          return subpath === undefined ? undefined : { name, source: `${source}/${subpath}` }
        })
        const moves = moved.flatMap((move) => {
          return move ? [`${move.name} from '${move.source}'`] : []
        })
        if (!moves.length) {
          return
        }

        const sourceCode = context.sourceCode
        const quote = node.source.raw[0]
        const sources = moved.map((move) => {
          return move?.source ?? source
        })

        const fix = (fixer: TSESLint.RuleFixer) => {
          // All to one subpath: only the module path changes, and everything
          // else stays as written
          if (
            sources.every((moveTo) => {
              return moveTo === sources[0]
            })
          ) {
            return fixer.replaceText(node.source, `${quote}${sources[0]}${quote}`)
          }

          // What follows the module path, as written: import attributes and the
          // semicolon, if the declaration has them. Each name gets a
          // declaration of its own, from where it goes.
          const afterSource = sourceCode.getText(node).slice(node.source.range[1] - node.range[0])
          const declarations = node.specifiers.map((specifier, i) => {
            return importDeclarationText(
              sourceCode,
              node,
              specifier,
              `${quote}${sources[i]}${quote}${afterSource}`
            )
          })
          return fixer.replaceText(node, declarations.join('\n'))
        }

        // A comment inside the declaration would be lost by the rewrite, so
        // such a declaration is reported and left for a person to change.
        const hasCommentInside = sourceCode.getCommentsInside(node).length > 0

        context.report({
          data: { moves: moves.join(', '), source },
          fix: hasCommentInside ? null : fix,
          messageId: 'no-index-import',
          node,
        })
      },
    }
  },
})
