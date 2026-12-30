import type { DependencyGraph } from '../../../src/repo/graph/DependencyGraph'
import type { GraphDependency } from '../../../src/repo/graph/GraphDependency'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getImportDependencyGraph } from '../../../src/repo/graph/getImportDependencyGraph'
import { it } from 'vitest'

describe(getImportDependencyGraph.name, () => {
  const dependency = (kind: GraphDependency['kind'], resolved: string, typeOnly = false): GraphDependency => {
    return { specifier: resolved, resolved, kind, typeOnly }
  }
  const graphOf = (modules: Record<string, GraphDependency[]>): DependencyGraph => {
    return {
      root: '/repo',
      workspaces: [],
      modules: new Map(
        Object.entries(modules).map(([path, dependencies]) => {
          return [path, { path, dependencies }]
        })
      ),
    }
  }

  it('should list the local and workspace imports of each file, and an empty list for a file that imports none', () => {
    const graph = graphOf({
      'libs/a/src/a.ts': [dependency('local', 'libs/a/src/b.ts'), dependency('workspace', 'libs/b/src/index.ts')],
      'libs/a/src/b.ts': [],
    })
    expect([...getImportDependencyGraph(graph)]).toEqual([
      ['libs/a/src/a.ts', ['libs/a/src/b.ts', 'libs/b/src/index.ts']],
      ['libs/a/src/b.ts', []],
    ])
  })

  it('should not follow a type-only import', () => {
    const graph = graphOf({
      'a.ts': [dependency('local', 'types.ts', true), dependency('workspace', 'lib/types.ts', true)],
      'types.ts': [],
    })
    expect(getImportDependencyGraph(graph).get('a.ts')).toEqual([])
  })

  it('should follow a type-only import with includeTypeOnly, as the types of a file decide its lint result', () => {
    const graph = graphOf({
      'a.ts': [dependency('local', 'types.ts', true), dependency('workspace', 'lib/types.ts', true)],
    })
    expect(getImportDependencyGraph(graph, { includeTypeOnly: true }).get('a.ts')).toEqual([
      'types.ts',
      'lib/types.ts',
    ])
  })

  it('should leave out packages, built-ins and imports that do not resolve', () => {
    const graph = graphOf({
      'a.ts': [
        dependency('external', 'node_modules/vitest/index.js'),
        dependency('builtin', 'fs'),
        dependency('unresolved', './gone'),
        dependency('local', 'b.ts'),
      ],
    })
    expect(getImportDependencyGraph(graph).get('a.ts')).toEqual(['b.ts'])
  })
})
