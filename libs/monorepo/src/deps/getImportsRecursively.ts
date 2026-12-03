import type { DependencyGraph } from './DependencyGraph'
import type { GraphModule } from './DependencyGraph'
import { createDependencyGraph } from './createDependencyGraph'
import fs from 'fs-extra'
import { getExternalDependencyVersions } from './getExternalDependencyVersions'
import { getReachableModules } from './getReachableModules'
import { getRepoRootDirpath } from '../repo/getRepoRootDirpath'
import { summarizeDependencies } from './summarizeDependencies'
import upath from 'upath'

/**
 * What a set of files depends on.
 */
export interface ImportedDependencies {
  /** Packages in node_modules, mapped to a caret range of the installed version. */
  external: Record<string, string>
  /** Of `external`, the packages that the files import only for their types (`import type`). */
  typeOnly: string[]
  /** Node built-in modules, without the 'node:' prefix. */
  builtin: string[]
  /** Package names of other workspaces of the repo. */
  internal: string[]
}

/**
 * The result of `getImportsRecursively`.
 */
export interface ImportsRecursivelyResult {
  /** Every file that is reached from the entry points, in the order of discovery. Relative to the repo root. */
  filepaths: string[]
  /** What all the reached files depend on, including the files in other workspaces. */
  recursive: ImportedDependencies
  /** What the reached files in the workspace of the entry points depend on. */
  local: ImportedDependencies
}

/**
 * Follows the imports of the given entry points through the repo and lists what is depended on along the way.
 *
 * @param entryPoints - Files of a single workspace. Relative paths are resolved against the repo root.
 * @param options.root - The repo root. Defaults to the root of the repo that contains the current working directory.
 * @param options.graph - A dependency graph to read from. By default one is created from the entry points.
 * @throws If the entry points are not all in the same workspace, or if an import cannot be resolved.
 */
export async function getImportsRecursively(
  entryPoints: string[],
  options: { root?: string; graph?: DependencyGraph } = {}
): Promise<ImportsRecursivelyResult> {
  const root = upath.resolve(options.graph?.root ?? options.root ?? getRepoRootDirpath())
  const entries = entryPoints.map((entry) => upath.relative(root, upath.resolve(root, entry)))
  const missing = entries.find((entry) => !fs.existsSync(upath.join(root, entry)))
  if (missing) {
    throw new Error(`Entry point not found: ${missing}`)
  }
  const graph = options.graph ?? (await createDependencyGraph({ root, entries }))

  const entryModules = entries.map((entry) => {
    const module = graph.modules.get(entry)
    if (!module) {
      throw new Error(`Entry point is not in the dependency graph: ${entry}`)
    }
    return module
  })
  const workspaceNames = new Set(entryModules.map((module) => module.workspace?.name))
  if (workspaceNames.size > 1) {
    throw new Error(`All entry points must be in the same workspace. Got: ${[...workspaceNames].join(', ')}`)
  }
  const [workspaceName] = workspaceNames

  const reached = getReachableModules(graph, entries)
  for (const module of reached) {
    const unresolved = module.dependencies.find((dep) => dep.kind === 'unresolved')
    if (unresolved) {
      throw new Error(`Could not resolve "${unresolved.specifier}", imported in ${module.path}`)
    }
  }

  const describe = (modules: GraphModule[]): ImportedDependencies => {
    const { builtin, internal, typeOnly } = summarizeDependencies(modules)
    return {
      external: getExternalDependencyVersions(modules, root),
      typeOnly,
      builtin,
      internal: internal.filter((name) => name !== workspaceName),
    }
  }

  return {
    filepaths: reached.map((module) => module.path),
    recursive: describe(reached),
    local: describe(getReachableModules(graph, entries, ['local'])),
  }
}
