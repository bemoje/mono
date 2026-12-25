import type { DependencyGraph } from '../../repo/graph/DependencyGraph'
import type { LintImports } from './LintImports'
import type { LintImportsScope } from './LintImportsScope'
import { DELETED_FILE_HASH } from '../../repo/files/DELETED_FILE_HASH'
import { createDependencyGraph } from '../../repo/graph/createDependencyGraph'
import { getImportDependencyGraph } from '../../repo/graph/getImportDependencyGraph'
import repo from '../../../../../repo.config.ts'
import upath from 'upath'

/**
 * What each file the linter lints imports of the repo, imports of types included, read by dependency-cruiser
 * (`createDependencyGraph`), with an edge from each file to the package.json of its workspace, which
 * `bemoje/no-self-imports` and `bemoje/no-index-imports` read. Those of the last run are kept, and only the files that
 * changed since are read again. All are read again where a file was added or removed (one the last run read or found
 * imported included), where a file that decides how an import resolves changed (`resolving`), and where a changed file
 * imports one the last run did not know.
 *
 * @param hashOf - The hash of the content of a file (`hashOfFile`).
 * @param cached - The imports of the last run.
 */
export async function getLintImports(
  scope: LintImportsScope,
  hashOf: (file: string) => string,
  cached: LintImports | undefined
): Promise<LintImports> {
  if (!cached) {
    return await readAll(scope, hashOf)
  }
  const sources = sourcesOf(scope, cached.imports, hashOf)
  const isSameSources =
    sources.length === Object.keys(cached.hashes).length &&
    sources.every((file) => {
      return Object.hasOwn(cached.hashes, file)
    })
  if (!isSameSources) {
    return await readAll(scope, hashOf)
  }
  const changed = sources.filter((file) => {
    return cached.hashes[file] !== hashOf(file)
  })
  const resolving = new Set(scope.resolving)
  if (
    changed.some((file) => {
      return resolving.has(file)
    })
  ) {
    return await readAll(scope, hashOf)
  }
  const updated = await readChanged(changed, scope, cached)
  return updated
    ? { ...updated, hashes: hashesOf(sourcesOf(scope, updated.imports, hashOf), hashOf) }
    : await readAll(scope, hashOf)
}

/** Every file of the repo and of the graph, and those that decide how an import resolves, that is there, sorted. */
function sourcesOf(
  scope: LintImportsScope,
  imports: LintImports['imports'],
  hashOf: (file: string) => string
): string[] {
  return [...new Set([...scope.repoFiles, ...scope.resolving, ...modulesOf(imports)])]
    .filter((file) => {
      return hashOf(file) !== DELETED_FILE_HASH
    })
    .sort()
}

function modulesOf(imports: LintImports['imports']): string[] {
  return [...Object.keys(imports), ...Object.values(imports).flat()]
}

async function readAll(scope: LintImportsScope, hashOf: (file: string) => string): Promise<LintImports> {
  const graph = await createDependencyGraph({ entries: [...scope.files], includeEveryPrefix: true })
  const imports = importsOf(graph, [...graph.modules.keys()])
  return {
    imports,
    unknown: unknownOf(graph, [...new Set([...scope.files, ...graph.modules.keys()])]),
    hashes: hashesOf(sourcesOf(scope, imports, hashOf), hashOf),
  }
}

/** The imports with those of the changed files read again; undefined when one of them imports a file not known. */
async function readChanged(
  changed: readonly string[],
  scope: LintImportsScope,
  cached: LintImports
): Promise<Omit<LintImports, 'hashes'> | undefined> {
  const known = new Set([...scope.files, ...Object.keys(cached.imports)])
  const entries = changed.filter((file) => {
    return known.has(file)
  })
  if (!entries.length) {
    return cached
  }
  const graph = await createDependencyGraph({ entries, includeEveryPrefix: true, maxDepth: 1 })
  const imports = importsOf(graph, entries)
  const modules = new Set(modulesOf(cached.imports))
  const isEveryImportKnown = Object.values(imports)
    .flat()
    .every((file) => {
      return modules.has(file)
    })
  if (!isEveryImportKnown) {
    return undefined
  }
  const reread = new Set(entries)
  const unknown = cached.unknown.filter((file) => {
    return !reread.has(file)
  })
  return { imports: { ...cached.imports, ...imports }, unknown: [...unknown, ...unknownOf(graph, entries)] }
}

/** What each of the files imports of the repo, and the package.json of its workspace. */
function importsOf(graph: DependencyGraph, files: readonly string[]): Record<string, string[]> {
  const imports = getImportDependencyGraph(graph, { includeTypeOnly: true })
  return Object.fromEntries(
    files.flatMap((file) => {
      const module = graph.modules.get(file)
      if (!module) {
        return []
      }
      const packageJson = upath.join(module.workspace?.path ?? '', repo.workspace.packageJson)
      return [[file, [...(imports.get(file) ?? []), packageJson]]]
    })
  )
}

/** Of the files, those that the graph does not hold, and those with an import that does not resolve. */
function unknownOf(graph: DependencyGraph, files: readonly string[]): string[] {
  return files.filter((file) => {
    return !graph.modules.get(file)?.dependencies.every(({ kind }) => {
      return kind !== 'unresolved'
    })
  })
}

function hashesOf(files: readonly string[], hashOf: (file: string) => string): Record<string, string> {
  return Object.fromEntries(
    files.map((file) => {
      return [file, hashOf(file)]
    })
  )
}
