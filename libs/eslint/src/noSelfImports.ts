import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'
import fs from 'node:fs'
import { moduleExportName } from './internal/moduleExportName'
import path from 'node:path'
import { subpathsOfIndexExports } from './internal/subpathsOfIndexExports'

/** The package that a file is in, and the `exports` of its package.json. */
interface OwnPackage {
  dir: string
  name: string
  exports: Record<string, unknown>
}

/**
 * Require a file to import the files of its own package by a relative path, not by the package's name or a subpath of
 * it: in `@bemoje/object`, `import { filterObject } from '@bemoje/object'` becomes `from './filterObject'`. The fix
 * points at the file of the package's `exports` that the import names: the subpath's, the one file that exports
 * every imported name, or else the index. A package without such `exports` is reported and not fixed.
 */
export const noSelfImports = createRule({
  name: 'no-self-imports',
  meta: {
    docs: { description: 'Require a file to import its own package by a relative path, not by its name' },
    fixable: 'code',
    messages: {
      'self-import': "'{{source}}' is the package of this file: import its file by a relative path.",
    },
    type: 'problem',
    schema: [],
  },

  create(context) {
    const own = ownPackageOf(context.physicalFilename)
    if (!own) {
      return {}
    }

    const check = (source: TSESTree.Node | null | undefined, names?: string[]) => {
      if (source?.type !== AST_NODE_TYPES.Literal || typeof source.value !== 'string') {
        return
      }
      const value = source.value
      if (value !== own.name && !value.startsWith(`${own.name}/`)) {
        return
      }
      const target = targetFile(own, value, names)
      context.report({
        data: { source: value },
        fix: target
          ? (fixer) => {
              const quote = source.raw[0]
              return fixer.replaceText(
                source,
                `${quote}${relativeSpecifier(context.physicalFilename, target)}${quote}`
              )
            }
          : null,
        messageId: 'self-import',
        node: source,
      })
    }

    return {
      ImportDeclaration(node) {
        check(node.source, importedNames(node))
      },
      ExportNamedDeclaration(node) {
        check(
          node.source,
          node.specifiers.map((specifier) => {
            return moduleExportName(specifier.local)
          })
        )
      },
      ExportAllDeclaration(node) {
        check(node.source)
      },
      ImportExpression(node) {
        check(node.source)
      },
      CallExpression(node) {
        if (node.callee.type === AST_NODE_TYPES.Identifier && node.callee.name === 'require') {
          check(node.arguments[0])
        }
      },
      TSExternalModuleReference(node) {
        check(node.expression)
      },
    }
  },
})

/** The names a declaration imports, as the module has them; undefined when it takes the module as a whole. */
function importedNames(node: TSESTree.ImportDeclaration): string[] | undefined {
  const names = node.specifiers.map((specifier) => {
    return specifier.type === AST_NODE_TYPES.ImportSpecifier ? moduleExportName(specifier.imported) : undefined
  })
  return names.length &&
    names.every((name) => {
      return name !== undefined
    })
    ? (names as string[])
    : undefined
}

/**
 * The file that an import of the package's own name stands for: that of its subpath, or, for the package name, the
 * one file of a subpath that exports all the names, or else the index.
 */
function targetFile(own: OwnPackage, source: string, names: string[] | undefined): string | undefined {
  const subpath = source === own.name ? '.' : `./${source.slice(own.name.length + 1)}`
  const key = subpath === '.' ? (subpathOfAll(own.dir, names) ?? '.') : subpath
  const file = own.exports[key]
  return typeof file === 'string' ? path.resolve(own.dir, file) : undefined
}

/** The subpath of the index's exports (`./foo`) that every one of the names comes from, if there is one. */
function subpathOfAll(dir: string, names: string[] | undefined): string | undefined {
  const subpaths = new Set(
    (names ?? []).map((name) => {
      return subpathsOfIndexExports(dir).get(name)
    })
  )
  const [only] = subpaths
  return subpaths.size === 1 && only !== undefined ? `./${only}` : undefined
}

/** The specifier of a file from another, as the repo writes it: posix, no extension, `./` in front of a sibling. */
function relativeSpecifier(from: string, to: string): string {
  const relative = path
    .relative(path.dirname(from), to)
    .replaceAll('\\', '/')
    .replace(/\.[cm]?[jt]sx?$/, '')
  return relative.startsWith('.') ? relative : `./${relative}`
}

/** The package of a file: the nearest package.json above it with a name. */
function ownPackageOf(filename: string): OwnPackage | undefined {
  for (let dir = path.dirname(path.resolve(filename)); ; dir = path.dirname(dir)) {
    const json = readJson(path.join(dir, 'package.json'))
    if (typeof json?.name === 'string') {
      return { dir, name: json.name, exports: isRecord(json.exports) ? json.exports : {} }
    }
    if (path.dirname(dir) === dir) {
      return undefined
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readJson(file: string): Record<string, unknown> | undefined {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return undefined
  }
}
