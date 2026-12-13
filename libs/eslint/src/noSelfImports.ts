import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { OwnPackage } from './internal/OwnPackage'
import type { TSESLint } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'
import { findOwnPackage } from './internal/findOwnPackage'
import fs from 'node:fs'
import { moduleExportName } from './internal/moduleExportName'
import path from 'node:path'
import { relativeSpecifier } from './internal/relativeSpecifier'
import { subpathsOfIndexExports } from './internal/subpathsOfIndexExports'

/**
 * Require a file to import the files of its own package by a relative path, not by the package's name or a subpath of
 * it: in `@bemoje/object`, `import { filterObject } from '@bemoje/object'` becomes `from './filterObject'`. The fix
 * points at the file of the package's `exports` that the import names: the subpath's, the one file that exports
 * every imported name, or else the index. Where `exports` name no such file, or it is not there, it is only reported.
 */
export const noSelfImports = createRule({
  name: 'no-self-imports',
  meta: {
    docs: { description: 'Require a file to import its own package by a relative path, not by its name' },
    fixable: 'code',
    messages: {
      'self-import': "'{{source}}' is the package of this file: import its file by a relative path.",
    },
    type: 'suggestion',
    schema: [],
  },

  create(context) {
    const ownPackage = findOwnPackage(context.physicalFilename)
    if (!ownPackage) {
      return {}
    }

    const reportSelfImport = (source: TSESTree.Node | null | undefined, names?: readonly string[]) => {
      if (source?.type !== AST_NODE_TYPES.Literal || typeof source.value !== 'string') {
        return
      }
      const specifier = source.value
      if (!isOwnPackageSpecifier(ownPackage.name, specifier)) {
        return
      }
      context.report({
        data: { source: specifier },
        fix: selfImportFix(source, targetFile(ownPackage, specifier, names), context.physicalFilename),
        messageId: 'self-import',
        node: source,
      })
    }

    return {
      ImportDeclaration(node) {
        reportSelfImport(node.source, importedNames(node))
      },
      ExportNamedDeclaration(node) {
        reportSelfImport(
          node.source,
          node.specifiers.map((specifier) => {
            return moduleExportName(specifier.local)
          })
        )
      },
      ExportAllDeclaration(node) {
        reportSelfImport(node.source)
      },
      ImportExpression(node) {
        reportSelfImport(node.source)
      },
      CallExpression(node) {
        if (node.callee.type === AST_NODE_TYPES.Identifier && node.callee.name === 'require') {
          reportSelfImport(node.arguments[0])
        }
      },
      TSExternalModuleReference(node) {
        reportSelfImport(node.expression)
      },
    }
  },
})

/** Whether a module specifier names the package or a subpath of it. */
function isOwnPackageSpecifier(packageName: string, specifier: string): boolean {
  return specifier === packageName || specifier.startsWith(`${packageName}/`)
}

/** The names a declaration imports, as the module has them; undefined when it takes the module as a whole. */
function importedNames(node: TSESTree.ImportDeclaration): string[] | undefined {
  const named = node.specifiers.filter((specifier) => {
    return specifier.type === AST_NODE_TYPES.ImportSpecifier
  })
  const isEveryNamed = named.length > 0 && named.length === node.specifiers.length
  return isEveryNamed
    ? named.map((specifier) => {
        return moduleExportName(specifier.imported)
      })
    : undefined
}

/**
 * The file that an import of the package's own name stands for: that of its subpath, or, for the package name, the
 * one file of a subpath that exports all the names, or else the index. Undefined when `exports` name no file there.
 */
function targetFile(
  ownPackage: OwnPackage,
  specifier: string,
  names: readonly string[] | undefined
): string | undefined {
  const subpath =
    specifier === ownPackage.name
      ? (subpathOfAll(ownPackage.dir, names) ?? '.')
      : `./${specifier.slice(ownPackage.name.length + 1)}`
  const file = ownPackage.exports[subpath]
  const filepath = typeof file === 'string' ? path.resolve(ownPackage.dir, file) : undefined
  return filepath && fs.existsSync(filepath) ? filepath : undefined
}

/** The subpath of the index's exports (`./foo`) that every one of the names comes from, if there is one. */
function subpathOfAll(dir: string, names: readonly string[] | undefined): string | undefined {
  const subpathOfName = subpathsOfIndexExports(dir)
  const subpaths = new Set(
    (names ?? []).map((name) => {
      return subpathOfName.get(name)
    })
  )
  const [only] = subpaths
  return subpaths.size === 1 && only !== undefined ? `./${only}` : undefined
}

/** The fix that puts the relative path of the target in place of the specifier, in the same quotes; none without one. */
function selfImportFix(
  source: TSESTree.Literal,
  target: string | undefined,
  filename: string
): TSESLint.ReportFixFunction | null {
  if (!target) {
    return null
  }
  return (fixer) => {
    const quote = source.raw[0]
    return fixer.replaceText(source, `${quote}${relativeSpecifier(filename, target)}${quote}`)
  }
}
