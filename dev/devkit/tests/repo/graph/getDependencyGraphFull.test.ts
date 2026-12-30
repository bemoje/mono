import { beforeAll } from 'vitest'
import type { DependencyGraph } from '../../../src/repo/graph/DependencyGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getDependencyGraphFull } from '../../../src/repo/graph/getDependencyGraphFull'
import { isExampleFile } from '../../../src/repo/files/isExampleFile'
import { it } from 'vitest'

// The graph of this whole repo: 3 s alone, 14 s among the other tests, 29 s with a second suite beside them
const BUILD_TIMEOUT = 60_000

describe(getDependencyGraphFull.name, () => {
  let graph: DependencyGraph

  beforeAll(async () => {
    graph = await getDependencyGraphFull()
  }, BUILD_TIMEOUT)

  it('should hold a file of a src directory, a test and a config file, and no example', () => {
    const files = [...graph.modules.keys()]
    expect(files).toEqual(
      expect.arrayContaining(['libs/iter/src/map.ts', 'libs/iter/tests/map.test.ts', 'eslint.config.ts'])
    )
    expect(files.filter(isExampleFile)).toEqual([])
  })

  it('should hold the .vue files outside a src directory, with what their script imports', () => {
    const app = graph.modules.get('dev/work/site/src/App.vue')
    expect(app?.dependencies).toContainEqual({
      specifier: './api/changeStream',
      resolved: 'dev/work/site/src/api/changeStream.ts',
      kind: 'local',
      typeOnly: false,
    })
  })

  it('should be typed as a promise of the graph, its option not needed', () => {
    expectTypeOf(getDependencyGraphFull).parameters.toEqualTypeOf<[options?: { includeExamples?: boolean }]>()
    expectTypeOf(getDependencyGraphFull).returns.resolves.toEqualTypeOf<DependencyGraph>()
  })
})
