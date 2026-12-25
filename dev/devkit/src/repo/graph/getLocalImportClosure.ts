import { findImportedWorkspace } from '../workspaces/findImportedWorkspace'
import fs from 'fs-extra'
import { getFileImports } from './getFileImports'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import upath from 'upath'

/**
 * The files of the repo that the given files load when they run, however deep, the given files among them: what they
 * import and re-export by a relative path, and of the workspaces of the repo (`getWorkspaces`) by their package name
 * and the `exports` of their package.json: `import`, `export ... from`, `import()` and `require()` (`getFileImports`).
 * A statement with the `type` keyword is not followed (`import type`, `export type`), as it is left out when the code
 * runs, and neither is a package from outside the repo. Braces of `type` names alone are followed: with
 * `verbatimModuleSyntax` the module still runs. As paths from the repo root, sorted.
 *
 * It parses each file by itself, and nothing is resolved by TypeScript or a bundler, so it is quick: for when what a
 * program reads has to be known every time it runs.
 *
 * @param entries - Paths from the repo root, or absolute.
 */
export function getLocalImportClosure(entries: string[]): string[] {
  const root = getRepoRootDirpath()
  const seen = new Set<string>()
  const visit = (filepath: string) => {
    if (seen.has(filepath) || !fs.existsSync(filepath)) {
      return
    }
    seen.add(filepath)
    for (const { specifier, specifierType } of getFileImports(filepath).filter((imp) => {
      return !imp.isTypeOnly
    })) {
      const resolved =
        specifierType === 'relative'
          ? resolveFile(upath.resolve(upath.dirname(filepath), specifier))
          : resolveWorkspaceExport(specifier)
      if (resolved) {
        visit(resolved)
      }
    }
  }
  for (const entry of entries) {
    visit(upath.resolve(root, entry))
  }
  return [...seen]
    .map((filepath) => {
      return upath.relative(root, filepath)
    })
    .sort()
}

function resolveFile(base: string): string | undefined {
  return [base, `${base}.ts`, `${base}.tsx`, upath.join(base, 'index.ts')].find((candidate) => {
    return fs.existsSync(candidate) && fs.statSync(candidate).isFile()
  })
}

function resolveWorkspaceExport(specifier: string): string | undefined {
  const workspace = findImportedWorkspace(specifier)
  if (!workspace) {
    return undefined
  }
  const subpath = specifier === workspace.name ? '.' : `.${specifier.slice(workspace.name.length)}`
  const target = (workspace.packageJson.exports as Record<string, unknown> | undefined)?.[subpath]
  return typeof target === 'string'
    ? resolveFile(upath.resolve(workspace.absolute(workspace.path), target))
    : undefined
}
