import { beforeAll } from 'vitest'
import type { DependencyGraph } from '../repo/graph/DependencyGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getDependencyGraphFull } from '../repo/graph/getDependencyGraphFull'
import { it } from 'vitest'

// Of this repo
describe(getDependencyGraphFull.name, () => {
  let graph: DependencyGraph

  beforeAll(async () => {
    graph = await getDependencyGraphFull()
    // it reads every file of the repo: longer than the default while the whole suite runs
  }, 60_000)

  it('should hold a file of a src folder, a test and a config file, and no example', () => {
    const files = [...graph.modules.keys()]
    expect(files).toEqual(
      expect.arrayContaining(['libs/iter/src/map.ts', 'libs/iter/src/tests/map.test.ts', 'eslint.config.ts'])
    )
    expect(
      files.filter((file) => {
        return file.includes('/examples/')
      })
    ).toEqual([])
  })

  it('should hold the .vue files outside a src folder, with what their script imports', () => {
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
