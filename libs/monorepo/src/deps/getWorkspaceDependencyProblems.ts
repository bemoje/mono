import type { DependencyGraph } from './DependencyGraph'
import type { GraphModule } from './DependencyGraph'
import type { PackageJson } from '@bemoje/types/PackageJson'
import type { Workspace } from '../workspace/Workspace'
import fs from 'fs-extra'
import { getTsconfigPaths } from '../util/getTsconfigPaths'
import { getWorkspaceModules } from './getWorkspaceModules'
import { isTestFile } from '../util/isTestFile'
import { summarizeDependencies } from './summarizeDependencies'
import upath from 'upath'

/**
 * The dependency problems of a workspace. A property is left out if there is nothing to report for it.
 */
export interface WorkspaceDependencyProblems {
  /** Name of the directory that contains the workspace, e.g. 'libs' or 'apps'. */
  origin: string
  /** The package name of the workspace. */
  workspace: string
  /** Listed in the 'dependencies' of the workspace's package.json, but not imported by any source file. */
  unused?: string[]
  /** Imported by a source file, but not listed in the 'dependencies' of the workspace's package.json. */
  missing?: string[]
  /** Imported by a test file, but not listed in the workspace's 'dependencies' or 'devDependencies'. */
  missingDev?: string[]
}

/**
 * Compares what the files of a workspace import with what its package.json lists, and returns what does not add
 * up. Returns undefined if there are no problems.
 *
 * A dependency is not reported as missing if the root package.json lists it, or if it is one of the 'paths' in
 * the tsconfig.paths.json of the repo root.
 *
 * @param workspace - The workspace.
 * @param graph - A dependency graph that covers the workspace, see `createDependencyGraph`. Create it with
 * `includeTests` for `missingDev` to be checked.
 */
export function getWorkspaceDependencyProblems(
  workspace: Workspace,
  graph: DependencyGraph
): WorkspaceDependencyProblems | undefined {
  const rootPkg = fs.readJsonSync(upath.join(graph.root, 'package.json')) as PackageJson
  const tsconfigPaths = getTsconfigPaths(graph.root)
  const rootDependencies = rootPkg.dependencies ?? {}
  const rootDevDependencies = rootPkg.devDependencies ?? {}

  const modules = getWorkspaceModules(workspace, graph)
  const imported = importedNames(modules.filter((module) => !isTestFile(module.path)))
  const importedByTests = importedNames(modules.filter((module) => isTestFile(module.path)))
  const dependencies = Object.keys(workspace.packageJson.dependencies ?? {}).sort()
  const devDependencies = Object.keys(workspace.packageJson.devDependencies ?? {})

  const unused = dependencies.filter((name) => !imported.includes(name))
  const missing = imported
    .filter((name) => !dependencies.includes(name))
    .filter((name) => !(name in rootDependencies) && !(name in tsconfigPaths))
  const missingDev = importedByTests
    .filter((name) => !dependencies.includes(name) && !devDependencies.includes(name))
    .filter((name) => !(name in rootDependencies) && !(name in rootDevDependencies) && !(name in tsconfigPaths))

  if (!unused.length && !missing.length && !missingDev.length) {
    return undefined
  }
  return {
    origin: workspace.origin,
    workspace: workspace.name,
    ...(unused.length && { unused }),
    ...(missing.length && { missing }),
    ...(missingDev.length && { missingDev }),
  }
}

function importedNames(modules: GraphModule[]): string[] {
  const { external, internal } = summarizeDependencies(modules)
  return [...external, ...internal].sort()
}
