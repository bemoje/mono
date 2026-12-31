import { TSError } from '@typescript-eslint/typescript-estree'
import { toError } from '@bemoje/fn/toError'
import { AST_NODE_TYPES } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'
import fs from 'node:fs'
import { moduleExportName } from './moduleExportName'
import { parse } from '@typescript-eslint/typescript-estree'
import path from 'node:path'
import ts from 'typescript'

// A file on the way of an exported name, and the name it exports it by.
type ExportLink = {
  file: string
  name: string
}

/**
 * Every name that `entry` exports, each with the way it takes from `entry` to the file that declares it: `entry`
 * first, then each file that a re-export (`export * from './x'`, `export { a as b } from './x'`) leads to. Only
 * relative module paths are followed, to the file that TypeScript resolves them to as a bundler does (a JavaScript
 * extension finds the TypeScript file where that is there), and never into a declaration file. `read` gives a file's
 * content; a file that it cannot read, or that cannot be parsed, exports nothing. `exists` tells whether a file is
 * there, for each path the resolution looks at.
 */
export function exportChains(
  entry: string,
  read: (file: string) => string,
  exists: (file: string) => boolean = fileExists
): Map<string, ExportLink[]> {
  const tables = new Map<string, Map<string, ExportLink[]>>()
  const resolve = (from: string, modulePath: string) => {
    return resolveRelative(from, modulePath, read, exists)
  }

  const tableOf = (file: string) => {
    const known = tables.get(file)
    if (known) {
      return known
    }

    // Known before it is filled: a file that a cycle of re-exports leads back
    // to gives what it has so far, and the cycle ends there.
    const table = new Map<string, ExportLink[]>()
    tables.set(file, table)

    const own = (name: string) => {
      return table.set(name, [{ file, name }])
    }
    const reexported = (name: string, chain: readonly ExportLink[]) => {
      return table.set(name, [{ file, name }, ...chain])
    }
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
            const target = resolve(file, statement.source.value)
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
          const target = statement.source && resolve(file, statement.source.value)
          for (const specifier of statement.specifiers) {
            const chain = target ? (tableOf(target).get(moduleExportName(specifier.local)) ?? []) : []
            reexported(moduleExportName(specifier.exported), chain)
          }
          break
        }
      }
    }

    // A name exported by name wins over the same name from an `export *`, and
    // an `export *` passes on no default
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
  } catch (error) {
    // Not parsed, or not read: an error of the file system names its call
    if (!(error instanceof TSError) && !(error instanceof Error && 'syscall' in error)) {
      throw toError(error)
    }
    return []
  }
}

// What a declaration that follows `export` declares by a plain name: a
// destructured variable, or a namespace with a dotted name, is not looked into.
function declaredNames(declaration: TSESTree.NamedExportDeclarations): string[] {
  if (declaration.type === AST_NODE_TYPES.VariableDeclaration) {
    return declaration.declarations.flatMap((declarator) => {
      return declarator.id.type === AST_NODE_TYPES.Identifier ? [declarator.id.name] : []
    })
  }
  const id = declaration.id
  return id?.type === AST_NODE_TYPES.Identifier ? [id.name] : []
}

// How TypeScript resolves a module path for a bundler, JavaScript files
// included: a JavaScript extension finds the TypeScript file where that is
// there
const COMPILER_OPTIONS: Readonly<ts.CompilerOptions> = {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  allowJs: true,
}

// The file of a relative module path, as TypeScript finds it. A declaration
// file declares and is not followed.
function resolveRelative(
  from: string,
  modulePath: string,
  read: (file: string) => string,
  exists: (file: string) => boolean
): string | undefined {
  if (!modulePath.startsWith('.')) {
    return undefined
  }
  // TypeScript reads a file (a directory's package.json) only once it was told
  // that the file exists
  const resolved = ts.resolveModuleName(modulePath, from, COMPILER_OPTIONS, {
    fileExists: exists,
    readFile: read,
  }).resolvedModule
  return resolved && !DECLARATION_EXTENSIONS.has(resolved.extension)
    ? path.resolve(resolved.resolvedFileName)
    : undefined
}

// What TypeScript names the extension of a declaration file it resolves to
const DECLARATION_EXTENSIONS = new Set<string>([ts.Extension.Dts, ts.Extension.Dmts, ts.Extension.Dcts])

// Whether a file is there: what TypeScript's module resolution asks of the file
// system
function fileExists(file: string): boolean {
  return fs.statSync(file, { throwIfNoEntry: false })?.isFile() ?? false
}
