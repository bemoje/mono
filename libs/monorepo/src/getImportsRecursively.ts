import type { DependencyGraph } from './types/DependencyGraph'
import type { GraphModule } from './types/GraphModule'
import type { ImportedDependencies } from './types/ImportedDependencies'
import type { ImportsRecursivelyResult } from './types/ImportsRecursivelyResult'
import { createDependencyGraph } from './createDependencyGraph'
import fs from 'fs-extra'
import { getExternalDependencyVersions } from './getExternalDependencyVersions'
import { getReachableModules } from './getReachableModules'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { summarizeDependencies } from './summarizeDependencies'
import upath from 'upath'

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
  const entries = entryPoints.map((entry) => {
    return upath.relative(root, upath.resolve(root, entry))
  })
  const missing = entries.find((entry) => {
    return !fs.existsSync(upath.join(root, entry))
  })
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
  const workspaceNames = new Set(
    entryModules.map((module) => {
      return module.workspace?.name
    })
  )
  if (workspaceNames.size > 1) {
    throw new Error(`All entry points must be in the same workspace. Got: ${[...workspaceNames].join(', ')}`)
  }
  const [workspaceName] = workspaceNames

  const reached = getReachableModules(graph, entries)
  for (const module of reached) {
    const unresolved = module.dependencies.find((dep) => {
      return dep.kind === 'unresolved'
    })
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
      internal: internal.filter((name) => {
        return name !== workspaceName
      }),
    }
  }

  return {
    filepaths: reached.map((module) => {
      return module.path
    }),
    recursive: describe(reached),
    local: describe(getReachableModules(graph, entries, ['local'])),
  }
}
