import type { DependencyGraph } from '@bemoje/monorepo/DependencyGraph'
import type { GraphDependency } from '@bemoje/monorepo/GraphDependency'
import { Workspace } from '@bemoje/monorepo/Workspace'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { createImportGraph } from '../lib/createImportGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/createDependencyGraph', () => {
  return { createDependencyGraph: vi.fn() }
})
vi.mock('@bemoje/monorepo/getWorkspaces', () => {
  return {
    getWorkspaces: vi.fn(() => {
      return WORKSPACES
    }),
  }
})

const WORKSPACES = [new Workspace({ path: 'libs/a', root: 'C:/repo', packageJson: { name: '@x/a' } })]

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
    const importGraph = await createImportGraph('C:/repo', {}, [])
    expect(createDependencyGraph).toHaveBeenCalledWith({
      root: 'C:/repo',
      workspaces: WORKSPACES,
      entries: [],
      includeTests: true,
      includeConfigs: true,
    })
    expect([...importGraph]).toEqual([
      ['libs/a/src/a.test.ts', ['libs/a/src/a.ts']],
      ['libs/a/src/a.ts', ['libs/b/src/index.ts', 'libs/a/src/T.ts']],
      ['libs/b/src/index.ts', []],
    ])
  })

  it('should add an edge from a test to each file that it is declared to read, each once, not to itself', async () => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'create-import-graph-')))
    try {
      for (const file of ['libs/a/package.json', 'libs/b/package.json', 'libs/a/src/a.ts', 'notes.md']) {
        fs.outputFileSync(upath.join(root, file), '')
      }
      vi.mocked(createDependencyGraph).mockResolvedValue({
        root,
        workspaces: [],
        modules: new Map([
          [
            'libs/a/src/a.test.ts',
            { path: 'libs/a/src/a.test.ts', dependencies: [dependency('local', 'libs/a/src/a.ts')] },
          ],
        ]),
      })
      const importGraph = await createImportGraph(
        root,
        {
          'libs/a/src/a.test.ts': ['libs/*/package.json', 'libs/a/src/*.ts', 'libs/a/src/a.test.ts'],
          'libs/b/src/b.test.ts': ['notes.md', '!libs/**'],
        },
        []
      )
      expect(importGraph.get('libs/a/src/a.test.ts')).toEqual([
        'libs/a/src/a.ts',
        'libs/a/package.json',
        'libs/b/package.json',
      ])
      // A test that the graph does not have yet gets its edges too
      expect(importGraph.get('libs/b/src/b.test.ts')).toEqual(['notes.md'])
    } finally {
      fs.removeSync(root)
    }
  })

  it('should start from the src folder of every workspace and from the config files of code that are there', async () => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'create-import-graph-')))
    try {
      for (const file of ['libs/a/src/a.ts', 'eslint.config.ts', 'tsup.config.base.ts', 'package.json']) {
        fs.outputFileSync(upath.join(root, file), '')
      }
      vi.mocked(createDependencyGraph).mockClear()
      vi.mocked(createDependencyGraph).mockResolvedValue({ root, workspaces: [], modules: new Map() })
      const workspace = new Workspace({ path: 'libs/a', root, packageJson: { name: '@x/a' } })
      const configFiles = ['eslint.config.ts', 'tsup.config.base.ts', 'package.json', 'gone.config.ts']
      await createImportGraph(root, {}, configFiles, [workspace])
      expect(vi.mocked(createDependencyGraph).mock.calls[0][0]).toMatchObject({
        entries: ['libs/a/src', 'eslint.config.ts', 'tsup.config.base.ts'],
        includeConfigs: true,
      })
    } finally {
      fs.removeSync(root)
    }
  })
})
