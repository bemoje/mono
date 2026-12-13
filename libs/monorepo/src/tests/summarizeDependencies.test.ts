import { createTestGraph } from '../internal/createTestGraph'
import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { summarizeDependencies } from '../summarizeDependencies'

describe(summarizeDependencies.name, () => {
  const graph = createTestGraph(
    [createTestWorkspace('@fix/a', 'libs/a'), createTestWorkspace('@fix/b', 'libs/b')],
    {
      'libs/a/src/one.ts': ['libs/a/src/two.ts', 'node:path', 'node:fs', 'zeta', 'alpha', '?./missing'],
      'libs/a/src/two.ts': ['libs/b/src/index.ts', 'node:fs', 'alpha'],
      'libs/b/src/index.ts': ['beta'],
    }
  )

  it('should group the names of what the modules import by kind, sorted and without duplicates', () => {
    const modules = [graph.modules.get('libs/a/src/one.ts')!, graph.modules.get('libs/a/src/two.ts')!]
    expect(summarizeDependencies(modules)).toEqual({
      builtin: ['fs', 'path'],
      external: ['alpha', 'zeta'],
      typeOnly: [],
      internal: ['@fix/b'],
    })
  })

  it('should only count what the given modules import themselves', () => {
    expect(summarizeDependencies([graph.modules.get('libs/a/src/two.ts')!]).external).toEqual(['alpha'])
  })

  it('should return empty lists for no modules', () => {
    expect(summarizeDependencies([])).toEqual({ builtin: [], external: [], typeOnly: [], internal: [] })
  })
})
