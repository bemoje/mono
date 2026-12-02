import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import fs from 'node:fs'
import { moduleExportName } from './moduleExportName'
import { parse } from '@typescript-eslint/typescript-estree'
import path from 'node:path'

/** A file on the way of an exported name, and the name it exports it by. */
export interface ExportLink {
  file: string
  name: string
}

// The extensions a relative module path may leave out, in the order they are tried
const EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']

/**
 * Every name that `entry` exports, each with the way it takes from `entry` to the file that declares it: `entry`
 * first, then each file that a re-export (`export * from './x'`, `export { a as b } from './x'`) leads to. Only
 * relative module paths are followed. `read` gives a file's content; a file that it cannot read, or that cannot be
 * parsed, exports nothing.
 */
export function exportChains(entry: string, read: (file: string) => string): Map<string, ExportLink[]> {
  const tables = new Map<string, Map<string, ExportLink[]>>()

  const tableOf = (file: string) => {
    const known = tables.get(file)
    if (known) {
      return known
    }

    // Known before it is filled: a file that a cycle of re-exports leads back to gives what it has so far, and the
    // cycle ends there.
    const table = new Map<string, ExportLink[]>()
    tables.set(file, table)

    const own = (name: string) => table.set(name, [{ file, name }])
    const reexported = (name: string, chain: ExportLink[]) => table.set(name, [{ file, name }, ...chain])
    const stars: string[] = []

    for (const statement of statementsOf(file, read)) {
      switch (statement.type) {
        case AST_NODE_TYPES.ExportDefaultDeclaration: {
          own('default')
          break
        }
        case AST_NODE_TYPES.ExportAllDeclaration: {
          if (statement.exported) {
            own(moduleExportName(statement.exported))
          } else {
            const target = resolveRelative(file, statement.source.value)
            if (target) {
              stars.push(target)
            }
          }
          break
        }
        case AST_NODE_TYPES.ExportNamedDeclaration: {
          if (statement.declaration) {
            for (const name of declaredNames(statement.declaration)) {
              own(name)
            }
          }
          const target = statement.source && resolveRelative(file, statement.source.value)
          for (const specifier of statement.specifiers) {
            const chain = target ? (tableOf(target).get(moduleExportName(specifier.local)) ?? []) : []
            reexported(moduleExportName(specifier.exported), chain)
          }
          break
        }
      }
    }

    // A name exported by name wins over the same name from an `export *`, and an `export *` passes on no default
    for (const star of stars) {
      for (const [name, chain] of tableOf(star)) {
        if (name !== 'default' && !table.has(name)) {
          reexported(name, chain)
        }
      }
    }

    return table
  }

  return tableOf(entry)
}

function statementsOf(file: string, read: (file: string) => string): TSESTree.ProgramStatement[] {
  try {
    return parse(read(file), { filePath: file }).body
  } catch {
    return []
  }
}

// What a declaration that follows `export` declares by a plain name: a destructured variable, or a namespace with a
// dotted name, is not looked into.
function declaredNames(declaration: TSESTree.NamedExportDeclarations): string[] {
  if (declaration.type === AST_NODE_TYPES.VariableDeclaration) {
    return declaration.declarations.flatMap((declarator) =>
      declarator.id.type === AST_NODE_TYPES.Identifier ? [declarator.id.name] : []
    )
  }
  const id = declaration.id
  return id?.type === AST_NODE_TYPES.Identifier ? [id.name] : []
}

// The file of a relative module path, as a bundler finds it: as written, with an extension, or as a folder's index
function resolveRelative(from: string, modulePath: string): string | undefined {
  if (!modulePath.startsWith('.')) {
    return undefined
  }
  const base = path.resolve(path.dirname(from), modulePath)
  return [
    base,
    ...EXTENSIONS.map((extension) => base + extension),
    ...EXTENSIONS.map((extension) => path.join(base, `index${extension}`)),
  ].find((file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile())
}
