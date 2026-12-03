import type { Workspace } from '../workspace/Workspace'
import { findImportedWorkspace } from '../workspace/findImportedWorkspace'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import { getWorkspaces } from '../workspace/getWorkspaces'
import upath from 'upath'

// What a file imports, re-exports or loads: `import ... from`, `import '...'`, `export ... from` and `import('...')`.
// The first group is 'type' for a statement that brings in types only, the second the names in braces.
const STATEMENT = /\b(?:import|export)\s+(type\s+)?(?:(\{[^}]*\}|[\w$*][^'"`;]*?)\s+from\s+)?['"]([^'"]+)['"]/g
const DYNAMIC = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g

/**
 * The files of the repo that the given files load when they run, however deep, the given files among them: what they
 * import and re-export by a relative path, and of the workspaces of the repo by their package name and the `exports`
 * of their package.json (`@bemoje/monorepo/getWorkspaces`). An import of types only is not followed (`import type`,
 * or braces of `type` names alone), and neither is a package from outside the repo. As paths from the repo root,
 * sorted.
 *
 * It reads the files, and nothing is resolved by TypeScript or a bundler, so it is quick: for when what a program
 * reads has to be known every time it runs.
 *
 * @param entries - Paths from the repo root, or absolute.
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getLocalImportClosure(
  entries: string[],
  root: string = getRepoRootDirpath(),
  workspaces: Workspace[] = getWorkspaces(root)
): string[] {
  const seen = new Set<string>()
  const visit = (filepath: string) => {
    if (seen.has(filepath) || !fs.existsSync(filepath)) {
      return
    }
    seen.add(filepath)
    for (const specifier of runtimeSpecifiersOf(fs.readFileSync(filepath, 'utf8'))) {
      const resolved = specifier.startsWith('.')
        ? resolveFile(upath.resolve(upath.dirname(filepath), specifier))
        : resolveWorkspaceExport(specifier, workspaces)
      if (resolved) {
        visit(resolved)
      }
    }
  }
  for (const entry of entries) {
    visit(upath.resolve(root, entry))
  }
  return [...seen].map((filepath) => upath.relative(root, filepath)).sort()
}

function runtimeSpecifiersOf(code: string): string[] {
  const specifiers = [...code.matchAll(DYNAMIC)].map((match) => match[1])
  for (const [, typeKeyword, names, specifier] of code.matchAll(STATEMENT)) {
    const typesOnly =
      !!typeKeyword ||
      (!!names?.startsWith('{') &&
        names
          .slice(1, -1)
          .split(',')
          .map((name) => name.trim())
          .filter(Boolean)
          .every((name) => name.startsWith('type ')))
    if (!typesOnly) {
      specifiers.push(specifier)
    }
  }
  return specifiers
}

function resolveFile(base: string): string | undefined {
  return [base, `${base}.ts`, `${base}.tsx`, upath.join(base, 'index.ts')].find(
    (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()
  )
}

function resolveWorkspaceExport(specifier: string, workspaces: Workspace[]): string | undefined {
  const workspace = findImportedWorkspace(specifier, workspaces)
  if (!workspace) {
    return undefined
  }
  const subpath = specifier === workspace.name ? '.' : `.${specifier.slice(workspace.name.length)}`
  const target = (workspace.packageJson.exports as Record<string, unknown> | undefined)?.[subpath]
  return typeof target === 'string' ? resolveFile(upath.resolve(workspace.path, target)) : undefined
}
