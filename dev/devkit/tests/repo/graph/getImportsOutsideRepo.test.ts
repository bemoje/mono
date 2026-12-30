import type { GraphDependency } from '../../../src/repo/graph/GraphDependency'
import { createTestGraph } from '../../helpers/createTestGraph'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getImportsOutsideRepo } from '../../../src/repo/graph/getImportsOutsideRepo'
import { it } from 'vitest'

const workspaces = [
  createTestWorkspace('@fix/iter', 'libs/iter'),
  createTestWorkspace('@fix/playground', 'dev/playground'),
]

/** An import of a removed lib, as it resolves in a worktree inside the main checkout. */
const ofMainCheckout: GraphDependency = {
  specifier: '@fix/map/ExtMap',
  resolved: '../../../libs/map/src/ExtMap.ts',
  kind: 'local',
  typeOnly: true,
}

function outsideOf(modules: Record<string, string[]>, importer?: string) {
  const graph = createTestGraph(workspaces, modules)
  if (importer) {
    graph.modules.get(importer)!.dependencies.push(ofMainCheckout)
  }
  return getImportsOutsideRepo(graph)
}

describe(getImportsOutsideRepo.name, () => {
  it('should give an import that resolves above the root, of a type and in a test too', () => {
    const file = 'libs/iter/tests/a.test.ts'
    const outside = outsideOf({ [file]: [] }, file)
    expect(outside).toEqual([{ file, specifier: '@fix/map/ExtMap' }])
    expectTypeOf(outside).toEqualTypeOf<{ file: string; specifier: string }[]>()
  })

  it('should give an import that resolves to nothing', () => {
    expect(outsideOf({ 'libs/iter/src/a.ts': ['?@fix/types/Gone'] })).toEqual([
      { file: 'libs/iter/src/a.ts', specifier: '?@fix/types/Gone' },
    ])
  })

  it('should give none for a file of the repo, a package and a builtin', () => {
    expect(
      outsideOf({ 'libs/iter/src/a.ts': ['libs/iter/src/b.ts', 'upath', 'node:fs'], 'libs/iter/src/b.ts': [] })
    ).toEqual([])
  })

  it('should leave out the playground, a temp file, and the files above the root', () => {
    for (const file of ['dev/playground/src/a.ts', 'libs/iter/src/a.temp.ts', '../../../libs/map/src/a.ts']) {
      expect(outsideOf({ [file]: ['?gone'] }, file)).toEqual([])
    }
  })
})
