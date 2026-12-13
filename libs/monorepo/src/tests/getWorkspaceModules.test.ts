import { createTestGraph } from '../internal/createTestGraph'
import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceModules } from '../getWorkspaceModules'
import { it } from 'vitest'

describe(getWorkspaceModules.name, () => {
  const a = createTestWorkspace('@fix/a', 'libs/a')
  const b = createTestWorkspace('@fix/b', 'libs/b')
  const graph = createTestGraph([a, b], {
    'libs/a/src/one.ts': [],
    'libs/a/src/one.test.ts': [],
    'libs/b/src/index.ts': [],
    'scripts/build.ts': [],
  })

  it('should return the modules that belong to the workspace', () => {
    expect(
      getWorkspaceModules(a, graph).map((module) => {
        return module.path
      })
    ).toEqual(['libs/a/src/one.ts', 'libs/a/src/one.test.ts'])
    expect(
      getWorkspaceModules(b, graph).map((module) => {
        return module.path
      })
    ).toEqual(['libs/b/src/index.ts'])
  })

  it('should return an empty array for a workspace that is not in the graph', () => {
    expect(getWorkspaceModules(createTestWorkspace('@fix/c', 'libs/c'), graph)).toEqual([])
  })
})
