import repo from '../../../../../repo.config.ts'
import type { CreateDependencyGraphOptions } from './CreateDependencyGraphOptions'
import type { DependencyGraph } from './DependencyGraph'
import type { GraphDependency } from './GraphDependency'
import type { GraphModule } from './GraphModule'
import type { IDependency } from 'dependency-cruiser'
import type { Workspace } from '../workspaces/Workspace'
import { enhancedResolveOptionsFor } from './enhancedResolveOptionsFor'
import { findWorkspaceContaining } from '../workspaces/findWorkspaceContaining'
import fs from 'fs-extra'
import { getDependencyName } from '../packages/getDependencyName'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import { getWorkspaceSrcDirpaths } from '../workspaces/getWorkspaceSrcDirpaths'
import { getWorkspaces } from '../workspaces/getWorkspaces'
import { loadDependencyCruiser } from './loadDependencyCruiser'
import { splitNodeModulesPath } from '../packages/splitNodeModulesPath'
import upath from 'upath'

const NODE_MODULES = `${repo.paths.nodeModules}/`

/**
 * Analyzes which files import what, using dependency-cruiser, and returns it as a graph of plain data.
 *
 * Imports are resolved the same way the repo's TypeScript code is: with the 'paths' of the tsconfig.json in the
 * repo root and the 'exports' of package.json files. Files with a semantic extname prefix are left out
 * (`getExcludedPrefixes`): declarations always, example, benchmark and temp files unless `includeExamples` is set, test files
 * unless `includeTests` is set and config files unless `includeConfigs` is; `includeEveryPrefix` leaves out none of
 * them. Packages in node_modules are not followed, unless `followPackages` is set. The string of a `tsImport('<specifier>')` call is an import too.
 *
 * Analyzing a whole repo takes around a second, so create the graph once and pass it to the functions that
 * read from it.
 */
export async function createDependencyGraph(options: CreateDependencyGraphOptions = {}): Promise<DependencyGraph> {
  const root = upath.resolve(getRepoRootDirpath())
  const workspaces = getWorkspaces()
  const graph: DependencyGraph = { root, workspaces, modules: new Map() }

  const entries = (options.entries ?? getWorkspaceSrcDirpaths(workspaces)).map((entry) => {
    return upath.relative(root, upath.resolve(root, entry))
  })
  if (!entries.length) {
    return graph
  }

  const excludedPrefixes = getExcludedPrefixes(options)
  const tsConfigPath = upath.join(root, repo.paths.tsconfig)
  const hasTsConfig = fs.existsSync(tsConfigPath)

  const { cruise } = await loadDependencyCruiser()
  const { default: extractTSConfig } = await import('dependency-cruiser/config-utl/extract-ts-config')

  const { output } = await cruise(
    entries,
    {
      baseDir: root,
      tsPreCompilationDeps: true,
      exoticRequireStrings: ['tsImport'],
      ...(!options.followPackages && { doNotFollow: { path: [NODE_MODULES] } }),
      ...(options.maxDepth && { maxDepth: options.maxDepth }),
      // Only the repo's own files are excluded: packages often resolve to a file in 'dist' or to a '.d.ts' file.
      exclude: {
        path: [
          ...(excludedPrefixes.length
            ? [`^(?!.*${NODE_MODULES}).*[.](${excludedPrefixes.join('|')})[.][^/]+$`]
            : []),
          `^(?!.*${NODE_MODULES}).*(^|/)(${repo.workspace.build}|${repo.paths.dist})/`,
        ],
      },
      ...(hasTsConfig && { tsConfig: { fileName: tsConfigPath } }),
      enhancedResolveOptions: enhancedResolveOptionsFor(options.resolveFor ?? 'node'),
    },
    undefined,
    hasTsConfig ? { tsConfig: extractTSConfig(tsConfigPath) } : undefined
  )
  if (typeof output === 'string') {
    throw new TypeError('Expected dependency-cruiser to return its result as an object.')
  }

  // The innermost workspace, when one is nested in another
  const findWorkspace = (filepath: string) => {
    return findWorkspaceContaining(filepath)
  }

  for (const { source, coreModule, couldNotResolve, dependencies } of output.modules) {
    // The output also lists what the repo's files depend on. Only the repo's own files are modules of the graph, and
    // the files of packages when they are followed.
    if (coreModule || couldNotResolve || (!options.followPackages && source.includes(NODE_MODULES))) {
      continue
    }
    const workspace = findWorkspace(source)
    const module: GraphModule = {
      path: source,
      ...(workspace && { workspace }),
      dependencies: dependencies.map((dependency) => {
        return toGraphDependency(dependency, workspace, findWorkspace)
      }),
    }
    graph.modules.set(source, module)
  }

  return graph
}

/** The extname prefixes of the files that the graph leaves out, by the options. */
function getExcludedPrefixes(options: CreateDependencyGraphOptions): string[] {
  if (options.includeEveryPrefix) {
    return []
  }
  const { tests, config, declaration, ...sides } = repo.extnamePrefixes
  return [
    declaration,
    ...(options.includeExamples ? [] : Object.values(sides)),
    ...(options.includeTests ? [] : tests),
    ...(options.includeConfigs ? [] : [config]),
  ]
}

function toGraphDependency(
  dependency: IDependency,
  from: Workspace | undefined,
  findWorkspace: (filepath: string) => Workspace | undefined
): GraphDependency {
  const { module: specifier, resolved } = dependency
  const base = { specifier, resolved, typeOnly: dependency.dependencyTypes.includes('type-only') }

  if (dependency.coreModule) {
    return { ...base, kind: 'builtin', name: specifier }
  }
  if (dependency.couldNotResolve) {
    return { ...base, kind: 'unresolved' }
  }
  const installed = splitNodeModulesPath(resolved)
  if (installed) {
    // Named after its directory in node_modules, which is what has to be listed in a package.json.
    return { ...base, kind: 'external', name: getDependencyName(installed[1]) }
  }
  const workspace = findWorkspace(resolved)
  return workspace && workspace.name !== from?.name
    ? { ...base, kind: 'workspace', name: workspace.name }
    : { ...base, kind: 'local' }
}
