import type { DependencyGraph } from '../types/DependencyGraph'
import type { GraphDependency } from '../types/GraphDependency'
import type { LintImports } from '../types/LintImports'
import type { Workspace } from '../Workspace'
import { afterEach } from 'vitest'
import { createDependencyGraph } from '../createDependencyGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLintImports } from '../getLintImports'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../createDependencyGraph')

// Only its path is read
const WORKSPACE = { path: 'libs/a' } as Workspace

const SCOPE = {
  files: ['libs/a/app.ts', 'libs/a/util.ts'],
  repoFiles: ['libs/a/app.ts', 'libs/a/package.json', 'libs/a/util.ts'],
  resolving: ['libs/a/package.json'],
}

const IMPORTS = {
  'libs/a/app.ts': ['libs/a/util.ts', 'libs/a/package.json'],
  'libs/a/util.ts': ['libs/a/package.json'],
}

function graphOf(modules: Record<string, GraphDependency[]>): DependencyGraph {
  return {
    root: '/repo',
    workspaces: [WORKSPACE],
    modules: new Map(
      Object.entries(modules).map(([path, dependencies]) => {
        return [path, { path, workspace: WORKSPACE, dependencies }]
      })
    ),
  }
}

function dependency(resolved: string, kind: GraphDependency['kind'] = 'local'): GraphDependency {
  return { specifier: resolved, resolved, kind, typeOnly: true, circular: false }
}

const hashOf = (file: string) => {
  return `${file}@1`
}

/** What a run with the SCOPE stores, when no file changed since. */
const CACHED: LintImports = {
  imports: IMPORTS,
  unknown: [],
  hashes: Object.fromEntries(
    [...SCOPE.repoFiles].sort().map((file) => {
      return [file, hashOf(file)]
    })
  ),
}

describe(getLintImports.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should read the imports of every file, those of types too, and the package.json of its workspace', async () => {
    vi.mocked(createDependencyGraph).mockResolvedValue(
      graphOf({ 'libs/a/app.ts': [dependency('libs/a/util.ts')], 'libs/a/util.ts': [] })
    )
    await expect(getLintImports(SCOPE, hashOf, undefined)).resolves.toEqual(CACHED)
    expect(createDependencyGraph).toHaveBeenCalledExactlyOnceWith({
      entries: SCOPE.files,
      includeEveryPrefix: true,
    })
  })

  it('should give a file with an import that does not resolve, or that the graph does not hold, as unknown', async () => {
    vi.mocked(createDependencyGraph).mockResolvedValue(
      graphOf({ 'libs/a/app.ts': [dependency('./gone', 'unresolved')] })
    )
    const { unknown } = await getLintImports(SCOPE, hashOf, undefined)
    expect(unknown).toEqual(['libs/a/app.ts', 'libs/a/util.ts'])
  })

  it('should keep the imports of the last run when no file changed, and read none', async () => {
    await expect(getLintImports(SCOPE, hashOf, CACHED)).resolves.toEqual(CACHED)
    expect(createDependencyGraph).not.toHaveBeenCalled()
  })

  it('should read again only the files that changed, and no further than what they import', async () => {
    vi.mocked(createDependencyGraph).mockResolvedValue(graphOf({ 'libs/a/app.ts': [] }))
    const changed = (file: string) => {
      return file === 'libs/a/app.ts' ? 'new' : hashOf(file)
    }
    const read = await getLintImports(SCOPE, changed, CACHED)
    expect(createDependencyGraph).toHaveBeenCalledExactlyOnceWith({
      entries: ['libs/a/app.ts'],
      includeEveryPrefix: true,
      maxDepth: 1,
    })
    expect(read.imports).toEqual({ ...IMPORTS, 'libs/a/app.ts': ['libs/a/package.json'] })
    expect(read.hashes['libs/a/app.ts']).toBe('new')
  })

  it('should read every file again where a file was added, or one that decides how imports resolve changed', async () => {
    vi.mocked(createDependencyGraph).mockResolvedValue(graphOf({}))
    await getLintImports({ ...SCOPE, repoFiles: [...SCOPE.repoFiles, 'libs/a/new.ts'] }, hashOf, CACHED)
    await getLintImports(
      SCOPE,
      (file) => {
        return file === 'libs/a/package.json' ? 'new' : hashOf(file)
      },
      CACHED
    )
    expect(vi.mocked(createDependencyGraph).mock.calls).toEqual([
      [{ entries: SCOPE.files, includeEveryPrefix: true }],
      [{ entries: SCOPE.files, includeEveryPrefix: true }],
    ])
  })

  it('should read every file again where a changed file imports one that the last run did not know', async () => {
    vi.mocked(createDependencyGraph)
      .mockResolvedValueOnce(graphOf({ 'libs/a/app.ts': [dependency('libs/a/data.json')] }))
      .mockResolvedValueOnce(graphOf({}))
    await getLintImports(
      SCOPE,
      (file) => {
        return file === 'libs/a/app.ts' ? 'new' : hashOf(file)
      },
      CACHED
    )
    expect(vi.mocked(createDependencyGraph).mock.calls.at(-1)).toEqual([
      { entries: SCOPE.files, includeEveryPrefix: true },
    ])
  })
})
