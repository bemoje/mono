import type { DependencyGraph } from '../deps/DependencyGraph'
import type { NodeTie } from './NodeTie'
import type { Workspace } from '../workspace/Workspace'
import { createDependencyGraph } from '../deps/createDependencyGraph'
import { getRepoRootDirpath } from '../repo/getRepoRootDirpath'
import { getWorkspaceKind } from '../workspace/getWorkspaceKind'
import { getWorkspaceModules } from '../deps/getWorkspaceModules'
import { getWorkspaceSrcDirpath } from '../workspace/getWorkspaceSrcDirpath'
import { getWorkspaceSrcDirpaths } from '../workspace/getWorkspaceSrcDirpaths'
import { getWorkspaces } from '../workspace/getWorkspaces'
import { splitNodeModulesPath } from '../internal/splitNodeModulesPath'
import { typecheckWithoutNode } from '../internal/typecheckWithoutNode'
import upath from 'upath'

/**
 * Options of `getLibNodeTies`.
 */
export interface GetLibNodeTiesOptions {
  /** The repo root. Defaults to the root of the repo that contains the current working directory. */
  root?: string
  /** The workspaces of the repo. Defaults to `getWorkspaces(root)`. Only those in the libs folder are analyzed. */
  workspaces?: Workspace[]
}

/**
 * Tells, for every lib of the repo, what ties it to node (see `NodeTie`). A lib that has no tie can be declared
 * `neutral`: it runs anywhere, in a browser too. Nothing is run or built: it is read from the source.
 *
 * 1. `builtin`: a published source file of the lib imports a node built-in, also as a type.
 * 2. `package`: such a file imports a package from which a built-in is reached, as a browser bundler resolves it
 *    (`createDependencyGraph` with `resolveFor: 'browser'`).
 * 3. `typecheck` and `node-types`: the files do not typecheck without node's types. Only the libs that have no tie by
 *    1 and 2, and none through the libs they import from, are typechecked.
 * 4. `lib`: such a file imports from another lib that has a tie. A published lib is one bundle, so a lib is tied
 *    through every lib it imports from, whichever of its files it imports.
 *
 * An import that a browser bundler cannot resolve is not followed, and is no tie.
 *
 * It takes a few seconds for a whole repo, most of them to read the packages that the libs import.
 *
 * @returns The ties of each lib, by its name, in the order of the workspaces. An empty list: it has none.
 */
export async function getLibNodeTies(options: GetLibNodeTiesOptions = {}): Promise<Map<string, NodeTie[]>> {
  const root = upath.resolve(options.root ?? getRepoRootDirpath())
  const workspaces = options.workspaces ?? getWorkspaces(root)
  const libs = workspaces.filter((ws) => getWorkspaceKind(ws) === 'lib')
  const graph = await createDependencyGraph({
    root,
    workspaces,
    entries: getWorkspaceSrcDirpaths(libs),
    followPackages: true,
    resolveFor: 'browser',
  })
  const reachedFrom = builtinsReachedFrom(graph)

  const ties = new Map(libs.map((ws) => [ws.name, [] as NodeTie[]]))
  const filesOf = new Map<string, string[]>()
  // The files by which each lib imports from each other lib
  const importsOf = new Map(libs.map((ws) => [ws.name, new Map<string, string[]>()]))

  for (const ws of libs) {
    const own = getWorkspaceModules(ws, graph).filter((module) =>
      module.path.startsWith(`${getWorkspaceSrcDirpath(ws, 'root')}/`)
    )
    filesOf.set(
      ws.name,
      own.map((module) => module.path)
    )
    for (const { path: file, dependencies } of own) {
      for (const dependency of dependencies) {
        const { kind, name, resolved, typeOnly } = dependency
        if (kind === 'builtin') {
          ties.get(ws.name)!.push({ kind, file, builtin: name!, typeOnly })
        } else if (kind === 'external' && !typeOnly) {
          for (const [builtin, chain] of reachedFrom(resolved)) {
            ties.get(ws.name)!.push({ kind: 'package', file, package: name!, builtin, chain: [file, ...chain] })
          }
        } else if (kind === 'workspace' && importsOf.has(name!)) {
          const importedBy = importsOf.get(ws.name)!
          importedBy.set(name!, [...(importedBy.get(name!) ?? []), file])
        }
      }
    }
  }

  // The libs that have a tie, and the libs that import from one of them, and so on. Cycles of imports end there.
  const spread = () => {
    const tied = new Set([...ties].filter(([, list]) => list.length).map(([name]) => name))
    let grew: boolean
    do {
      grew = false
      for (const [lib, imported] of importsOf) {
        if (!tied.has(lib) && [...imported.keys()].some((other) => tied.has(other))) {
          tied.add(lib)
          grew = true
        }
      }
    } while (grew)
    return tied
  }

  const tiedSoFar = spread()
  const untied = libs.map((ws) => ws.name).filter((lib) => !tiedSoFar.has(lib))
  const typechecked = typecheckWithoutNode(
    root,
    untied,
    filesOf,
    new Map(untied.map((lib) => [lib, new Set(importsOf.get(lib)!.keys())]))
  )
  for (const [lib, found] of typechecked) {
    ties.get(lib)!.push(...found)
  }

  const tied = spread()
  for (const [lib, imported] of importsOf) {
    for (const [other, files] of imported) {
      if (tied.has(other)) {
        ties.get(lib)!.push(
          ...files.map((file) => {
            return { kind: 'lib' as const, file, lib: other }
          })
        )
      }
    }
  }
  return ties
}

/**
 * For a file of a package: each node built-in that is reached from it, with the shortest chain of files to it. The
 * files of packages are named by their path in node_modules, the built-in by its name. Remembered for each file.
 */
function builtinsReachedFrom(graph: DependencyGraph): (start: string) => [string, string[]][] {
  const remembered = new Map<string, [string, string[]][]>()
  // Every file of the chain is a file of a package
  const inNodeModules = (path: string) => splitNodeModulesPath(path)![1]

  return (start: string) => {
    if (!remembered.has(start)) {
      const chains = new Map<string, string[]>()
      const parentOf = new Map<string, string>()
      const chainTo = (path: string): string[] =>
        parentOf.has(path) ? [...chainTo(parentOf.get(path)!), inNodeModules(path)] : [inNodeModules(path)]
      const queue = [start]
      const seen = new Set(queue)
      for (const path of queue) {
        for (const { kind, name, resolved, typeOnly } of graph.modules.get(path)!.dependencies) {
          if (kind === 'builtin' && !chains.has(name!)) {
            chains.set(name!, [...chainTo(path), name!])
          } else if (kind === 'external' && !typeOnly && !seen.has(resolved)) {
            seen.add(resolved)
            parentOf.set(resolved, path)
            queue.push(resolved)
          }
        }
      }
      remembered.set(
        start,
        [...chains].sort(([a], [b]) => (a < b ? -1 : 1))
      )
    }
    return remembered.get(start)!
  }
}
