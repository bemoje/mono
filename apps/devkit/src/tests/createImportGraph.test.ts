import type { DependencyGraph } from '@bemoje/monorepo/DependencyGraph'
import type { GraphDependency } from '@bemoje/monorepo/GraphDependency'
import { createImportGraph } from '../lib/createImportGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getDependencyGraphFull } from '@bemoje/monorepo/getDependencyGraphFull'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getDependencyGraphFull', () => {
  return { getDependencyGraphFull: vi.fn() }
})
vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: vi.fn(() => {
      return 'C:/repo'
    }),
  }
})

describe(createImportGraph.name, () => {
  const dependency = (kind: GraphDependency['kind'], resolved: string, typeOnly = false): GraphDependency => {
    return {
      specifier: resolved,
      resolved,
      kind,
      typeOnly,
      circular: false,
    }
  }

  it('should map each file to the files of the repo it imports, not types, with the tests, from the root', async () => {
    const graph: DependencyGraph = {
      root: 'C:/repo',
      workspaces: [],
      modules: new Map([
        [
          'libs/a/src/a.test.ts',
          {
            path: 'libs/a/src/a.test.ts',
            dependencies: [dependency('local', 'libs/a/src/a.ts'), dependency('external', 'vitest')],
          },
        ],
        [
          'libs/a/src/a.ts',
          {
            path: 'libs/a/src/a.ts',
            dependencies: [
              dependency('workspace', 'libs/b/src/index.ts'),
              dependency('local', 'libs/a/src/T.ts', true),
              dependency('builtin', 'fs'),
              dependency('unresolved', './gone'),
            ],
          },
        ],
        ['libs/b/src/index.ts', { path: 'libs/b/src/index.ts', dependencies: [] }],
      ]),
    }
    vi.mocked(getDependencyGraphFull).mockResolvedValue(graph)
    const importGraph = await createImportGraph({}, [])
    expect(getDependencyGraphFull).toHaveBeenCalledWith()
    expect([...importGraph]).toEqual([
      ['libs/a/src/a.test.ts', ['libs/a/src/a.ts']],
      ['libs/a/src/a.ts', ['libs/b/src/index.ts']],
      ['libs/b/src/index.ts', []],
    ])
  })
})
