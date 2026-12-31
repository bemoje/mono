import type { DependencyGraph } from '../../../src/repo/graph/DependencyGraph'
import type { GraphDependency } from '../../../src/repo/graph/GraphDependency'
import type { LintImports } from '../../../src/lib/lint/LintImports'
import type { Workspace } from '../../../src/repo/workspaces/Workspace'
import { DELETED_FILE_HASH } from '../../../src/repo/files/DELETED_FILE_HASH'
import { afterEach } from 'vitest'
import { createDependencyGraph } from '../../../src/repo/graph/createDependencyGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLintImports } from '../../../src/lib/lint/getLintImports'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/graph/createDependencyGraph')

// Only its path is read
const WORKSPACE = { path: 'libs/a' } as Readonly<Workspace>

const SCOPE = {
  files: ['libs/a/app.ts', 'libs/a/util.ts'],
  repoFiles: ['libs/a/app.ts', 'libs/a/package.json', 'libs/a/util.ts'],
  resolving: ['libs/a/package.json'],
} as const

const IMPORTS = {
  'libs/a/app.ts': ['libs/a/util.ts', 'libs/a/package.json'],
  'libs/a/util.ts': ['libs/a/package.json'],
} as const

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
  return { specifier: resolved, resolved, kind, typeOnly: true }
}

const hashOf = (file: string) => {
  return `${file}@1`
}

/** The hash of each file as `hashOfFile` gives it, with the files given gone. */
function hashOfWithout(...gone: string[]): (file: string) => string {
  return (file) => {
    return gone.includes(file) ? DELETED_FILE_HASH : hashOf(file)
  }
}

/** What a run with the SCOPE stores, when no file changed since. */
const CACHED: Readonly<LintImports> = {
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

  it('should read every file again where a file the last run linted is gone, and keep no hash of it', async () => {
    vi.mocked(createDependencyGraph).mockResolvedValue(
      graphOf({ 'libs/a/app.ts': [dependency('./util', 'unresolved')] })
    )
    const scope = { ...SCOPE, files: ['libs/a/app.ts'], repoFiles: ['libs/a/app.ts', 'libs/a/package.json'] }
    const read = await getLintImports(scope, hashOfWithout('libs/a/util.ts'), CACHED)
    expect(createDependencyGraph).toHaveBeenCalledExactlyOnceWith({
      entries: scope.files,
      includeEveryPrefix: true,
    })
    expect(read.unknown).toEqual(['libs/a/app.ts'])
    expect(Object.keys(read.hashes)).toEqual(scope.repoFiles)
  })

  it('should read every file again where a file that only the imports of the last run name is gone', async () => {
    vi.mocked(createDependencyGraph).mockResolvedValue(graphOf({}))
    const cached = { ...CACHED, imports: { ...IMPORTS, 'libs/a/app.ts': ['libs/a/data.json'] } }
    await getLintImports(SCOPE, hashOfWithout('libs/a/data.json'), {
      ...cached,
      hashes: { ...cached.hashes, 'libs/a/data.json': hashOf('libs/a/data.json') },
    })
    expect(createDependencyGraph).toHaveBeenCalledExactlyOnceWith({
      entries: SCOPE.files,
      includeEveryPrefix: true,
    })
  })

  it('should read every file again where a file was renamed', async () => {
    vi.mocked(createDependencyGraph).mockResolvedValue(graphOf({}))
    const renamed = (file: string) => {
      return file.replace('util', 'helper')
    }
    const scope = { ...SCOPE, files: SCOPE.files.map(renamed), repoFiles: SCOPE.repoFiles.map(renamed) }
    await getLintImports(scope, hashOfWithout('libs/a/util.ts'), CACHED)
    expect(createDependencyGraph).toHaveBeenCalledExactlyOnceWith({
      entries: scope.files,
      includeEveryPrefix: true,
    })
  })

  it('should keep the imports where a file that decides how imports resolve is still not there', async () => {
    const scope = { ...SCOPE, resolving: [...SCOPE.resolving, 'node_modules/.yarn-state.yml'] }
    await getLintImports(scope, hashOfWithout('node_modules/.yarn-state.yml'), CACHED)
    expect(createDependencyGraph).not.toHaveBeenCalled()
  })
})
