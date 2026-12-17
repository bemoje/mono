import type { DependencyGraph } from '@bemoje/monorepo/DependencyGraph'
import type { GraphDependency } from '@bemoje/monorepo/GraphDependency'
import { createImportGraph } from '../lib/createImportGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getDependencyGraphFull } from '@bemoje/monorepo/getDependencyGraphFull'
import { getTestsDependentOnFiles } from '@bemoje/monorepo/getTestsDependentOnFiles'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getDependencyGraphFull', () => {
  return { getDependencyGraphFull: vi.fn() }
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
    const importGraph = await createImportGraph('C:/repo', {}, [])
    expect(getDependencyGraphFull).toHaveBeenCalledWith('C:/repo')
    expect([...importGraph]).toEqual([
      ['libs/a/src/a.test.ts', ['libs/a/src/a.ts']],
      ['libs/a/src/a.ts', ['libs/b/src/index.ts']],
      ['libs/b/src/index.ts', []],
    ])
  })

  it('should add an edge from a test to each file that it is declared to read, each once, not to itself', async () => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'create-import-graph-')))
    try {
      for (const file of ['libs/a/package.json', 'libs/b/package.json', 'libs/a/src/a.ts', 'notes.md']) {
        fs.outputFileSync(upath.join(root, file), '')
      }
      vi.mocked(getDependencyGraphFull).mockResolvedValue({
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

  it('should add an edge from each test to each file that decides the result of every test, so that a change in one selects every test', async () => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'create-import-graph-')))
    try {
      for (const file of ['vitest.config.ts', 'tsconfig.json', 'libs/a/src/a.ts']) {
        fs.outputFileSync(upath.join(root, file), '')
      }
      vi.mocked(getDependencyGraphFull).mockResolvedValue({
        root,
        workspaces: [],
        modules: new Map([
          [
            'libs/a/src/a.test.ts',
            { path: 'libs/a/src/a.test.ts', dependencies: [dependency('local', 'libs/a/src/a.ts')] },
          ],
          ['libs/a/src/lonely.test.ts', { path: 'libs/a/src/lonely.test.ts', dependencies: [] }],
          ['libs/a/src/a.ts', { path: 'libs/a/src/a.ts', dependencies: [] }],
          ['vitest.config.ts', { path: 'vitest.config.ts', dependencies: [] }],
        ]),
      })
      const importGraph = await createImportGraph(root, {}, ['vitest.config.ts', 'tsconfig.json'])
      expect(importGraph.get('libs/a/src/a.test.ts')).toEqual([
        'libs/a/src/a.ts',
        'tsconfig.json',
        'vitest.config.ts',
      ])
      expect(importGraph.get('libs/a/src/lonely.test.ts')).toEqual(['tsconfig.json', 'vitest.config.ts'])
      // Only a test has the edges: a source file does not
      expect(importGraph.get('libs/a/src/a.ts')).toEqual([])
      expect(importGraph.get('vitest.config.ts')).toEqual([])
      expect(getTestsDependentOnFiles(['vitest.config.ts'], importGraph)).toEqual([
        'libs/a/src/a.test.ts',
        'libs/a/src/lonely.test.ts',
      ])
      expect(getTestsDependentOnFiles(['libs/a/src/a.ts'], importGraph)).toEqual(['libs/a/src/a.test.ts'])
    } finally {
      fs.removeSync(root)
    }
  })

  it('should select the tests of a file that a test is declared to read', async () => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'create-import-graph-')))
    try {
      fs.outputFileSync(upath.join(root, 'libs/a/package.json'), '')
      vi.mocked(getDependencyGraphFull).mockResolvedValue({
        root,
        workspaces: [],
        modules: new Map([['libs/a/src/a.test.ts', { path: 'libs/a/src/a.test.ts', dependencies: [] }]]),
      })
      const importGraph = await createImportGraph(root, { 'libs/a/src/a.test.ts': ['libs/*/package.json'] }, [])
      expect(getTestsDependentOnFiles(['libs/a/package.json'], importGraph)).toEqual(['libs/a/src/a.test.ts'])
    } finally {
      fs.removeSync(root)
    }
  })
})
