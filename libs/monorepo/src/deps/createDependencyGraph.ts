import type { DependencyGraph } from './DependencyGraph'
import type { GraphDependency } from './DependencyGraph'
import type { GraphModule } from './DependencyGraph'
import type { IDependency } from 'dependency-cruiser'
import { SemanticExtnamePrefix } from '../util/SemanticExtnamePrefix'
import type { Workspace } from '../workspace/Workspace'
import fs from 'fs-extra'
import { getDependencyName } from './getDependencyName'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import { getWorkspaces } from '../workspace/getWorkspaces'
import { loadDependencyCruiser } from '../internal/loadDependencyCruiser'
import upath from 'upath'

/**
 * Options of `createDependencyGraph`.
 */
export interface CreateDependencyGraphOptions {
  /** The repo root. Defaults to the root of the repo that contains the current working directory. */
  root?: string
  /**
   * The files and directories to start from. Relative paths are resolved against the repo root.
   * Everything they import is followed, also into other workspaces. Defaults to the 'src' directory of every
   * workspace.
   */
  entries?: string[]
  /** Whether to include test files (*.test.*). Defaults to false. */
  includeTests?: boolean
  /** The workspaces of the repo. Defaults to `getWorkspaces(root)`. */
  workspaces?: Workspace[]
  /**
   * Whether to follow imports into the packages in node_modules too. Their files are then modules of the graph,
   * without a workspace. Defaults to false.
   */
  followPackages?: boolean
  /**
   * Whom the imports of packages are resolved for. Defaults to 'node': the conditions import, require, node, default
   * and types. 'browser' resolves as a browser bundler does: the conditions browser, import and default, the main
   * fields browser, module and main, and the aliases of the browser field.
   */
  resolveFor?: 'node' | 'browser'
}

const NODE_MODULES = 'node_modules/'

const RESOLVE_FOR = {
  node: {
    conditionNames: ['import', 'require', 'node', 'default', 'types'],
    mainFields: ['module', 'main', 'types', 'typings'],
  },
  browser: {
    conditionNames: ['browser', 'import', 'default'],
    mainFields: ['browser', 'module', 'main'],
    aliasFields: ['browser'],
  },
}

/**
 * Analyzes which files import what, using dependency-cruiser, and returns it as a graph of plain data.
 *
 * Imports are resolved the same way the repo's TypeScript code is: with the 'paths' of the tsconfig.json in the
 * repo root and the 'exports' of package.json files. Files with a semantic extname prefix (examples, benchmarks,
 * declarations etc.) are left out, and so are test files unless `includeTests` is set. Packages in node_modules
 * are not followed, unless `followPackages` is set.
 *
 * Analyzing a whole repo takes around a second, so create the graph once and pass it to the functions that
 * read from it.
 */
export async function createDependencyGraph(options: CreateDependencyGraphOptions = {}): Promise<DependencyGraph> {
  const root = upath.resolve(options.root ?? getRepoRootDirpath())
  const workspaces = options.workspaces ?? getWorkspaces(root)
  const graph: DependencyGraph = { root, workspaces, modules: new Map() }

  const entries = (
    options.entries ?? workspaces.map((ws) => upath.join(ws.path, 'src')).filter((dir) => fs.existsSync(dir))
  ).map((entry) => upath.relative(root, upath.resolve(root, entry)))
  if (!entries.length) {
    return graph
  }

  const excludedPrefixes = Object.values(SemanticExtnamePrefix).filter(
    (prefix) => !(options.includeTests && prefix === SemanticExtnamePrefix.test)
  )
  const tsConfigPath = upath.join(root, 'tsconfig.json')
  const hasTsConfig = fs.existsSync(tsConfigPath)

  const { cruise } = await loadDependencyCruiser()
  const { default: extractTSConfig } = await import('dependency-cruiser/config-utl/extract-ts-config')

  const { output } = await cruise(
    entries,
    {
      baseDir: root,
      tsPreCompilationDeps: true,
      ...(!options.followPackages && { doNotFollow: { path: ['node_modules'] } }),
      // Only the repo's own files are excluded: packages often resolve to a file in 'dist' or to a '.d.ts' file.
      exclude: {
        path: [
          `^(?!.*${NODE_MODULES}).*[.](${excludedPrefixes.join('|')})[.][^/]+$`,
          `^(?!.*${NODE_MODULES}).*(^|/)(dist|coverage)/`,
        ],
      },
      ...(hasTsConfig && { tsConfig: { fileName: tsConfigPath } }),
      enhancedResolveOptions: {
        extensions: ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.json'],
        ...RESOLVE_FOR[options.resolveFor ?? 'node'],
        exportsFields: ['exports'],
      },
    },
    undefined,
    hasTsConfig ? { tsConfig: extractTSConfig(tsConfigPath) } : undefined
  )
  if (typeof output === 'string') {
    throw new TypeError('Expected dependency-cruiser to return its result as an object.')
  }

  // Longest path first, so that a workspace nested in another one wins.
  const workspacesByPathLength = workspaces.toSorted((a, b) => b.relativePath.length - a.relativePath.length)
  const findWorkspace = (filepath: string) =>
    workspacesByPathLength.find((ws) => filepath.startsWith(`${ws.relativePath}/`))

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
      dependencies: dependencies.map((dependency) => toGraphDependency(dependency, workspace, findWorkspace)),
    }
    graph.modules.set(source, module)
  }

  return graph
}

function toGraphDependency(
  dependency: IDependency,
  from: Workspace | undefined,
  findWorkspace: (filepath: string) => Workspace | undefined
): GraphDependency {
  const { module: specifier, resolved, circular } = dependency
  const base = { specifier, resolved, circular, typeOnly: dependency.dependencyTypes.includes('type-only') }

  if (dependency.coreModule) {
    return { ...base, kind: 'builtin', name: specifier }
  }
  if (dependency.couldNotResolve) {
    return { ...base, kind: 'unresolved' }
  }
  if (resolved.includes(NODE_MODULES)) {
    // Named after its directory in node_modules, which is what has to be listed in a package.json.
    const pathInNodeModules = resolved.slice(resolved.lastIndexOf(NODE_MODULES) + NODE_MODULES.length)
    return { ...base, kind: 'external', name: getDependencyName(pathInNodeModules) }
  }
  const workspace = findWorkspace(resolved)
  return workspace && workspace.name !== from?.name
    ? { ...base, kind: 'workspace', name: workspace.name }
    : { ...base, kind: 'local' }
}
