import type { DependencyGraph } from '@bemoje/monorepo/DependencyGraph'
import type { GraphDependency } from '@bemoje/monorepo/DependencyGraph'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { createImportGraph } from './createImportGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/createDependencyGraph', () => ({ createDependencyGraph: vi.fn() }))

describe(createImportGraph.name, () => {
  const dependency = (kind: GraphDependency['kind'], resolved: string, typeOnly = false): GraphDependency => ({
    specifier: resolved,
    resolved,
    kind,
    typeOnly,
    circular: false,
  })

  it('should map each file to the files of the repo it imports, types too, with the tests, from the root', async () => {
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
    vi.mocked(createDependencyGraph).mockResolvedValue(graph)
    const importGraph = await createImportGraph('C:/repo')
    expect(createDependencyGraph).toHaveBeenCalledWith({ root: 'C:/repo', includeTests: true })
    expect([...importGraph]).toEqual([
      ['libs/a/src/a.test.ts', ['libs/a/src/a.ts']],
      ['libs/a/src/a.ts', ['libs/b/src/index.ts', 'libs/a/src/T.ts']],
      ['libs/b/src/index.ts', []],
    ])
  })
})
