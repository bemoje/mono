import type { DependencyKind } from '../../../src/repo/graph/DependencyKind'
import { createTestGraph } from '../../helpers/createTestGraph'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getReachableModules } from '../../../src/repo/graph/getReachableModules'
import { it } from 'vitest'

describe(getReachableModules.name, () => {
  const graph = createTestGraph(
    [createTestWorkspace('@fix/a', 'libs/a'), createTestWorkspace('@fix/b', 'libs/b')],
    {
      'libs/a/src/index.ts': ['libs/a/src/one.ts', 'libs/a/src/two.ts'],
      'libs/a/src/one.ts': ['libs/a/src/two.ts', 'node:fs', 'ext-one'],
      'libs/a/src/two.ts': ['libs/b/src/index.ts', 'libs/a/src/one.ts'],
      'libs/a/src/unused.ts': [],
      'libs/b/src/index.ts': ['libs/b/src/bee.ts'],
      'libs/b/src/bee.ts': ['ext-two'],
    }
  )

  const reach = (entries: string[], follow?: DependencyKind[]) => {
    return getReachableModules(graph, entries, follow).map((module) => {
      return module.path
    })
  }

  it('should return the entries and everything they import, in order of discovery', () => {
    expect(reach(['libs/a/src/index.ts'])).toEqual([
      'libs/a/src/index.ts',
      'libs/a/src/one.ts',
      'libs/a/src/two.ts',
      'libs/b/src/index.ts',
      'libs/b/src/bee.ts',
    ])
  })

  it('should return each module once, also when imports are circular', () => {
    expect(reach(['libs/a/src/one.ts', 'libs/a/src/two.ts'])).toEqual([
      'libs/a/src/one.ts',
      'libs/a/src/two.ts',
      'libs/b/src/index.ts',
      'libs/b/src/bee.ts',
    ])
  })

  it('should stay within the workspace when only local dependencies are followed', () => {
    expect(reach(['libs/a/src/index.ts'], ['local'])).toEqual([
      'libs/a/src/index.ts',
      'libs/a/src/one.ts',
      'libs/a/src/two.ts',
    ])
  })

  it('should ignore entries that are not in the graph', () => {
    expect(reach(['libs/a/src/nope.ts', 'libs/b/src/bee.ts'])).toEqual(['libs/b/src/bee.ts'])
    expect(reach([])).toEqual([])
  })
})
