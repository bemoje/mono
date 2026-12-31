import { createTestGraph } from '../../helpers/createTestGraph'
import { describe } from 'vitest'
import { expandGlobs } from '../../../src/repo/files/expandGlobs'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getChangedFilesSinceBaseCommit } from '../../../src/lib/test/getChangedFilesSinceBaseCommit'
import { getDependencyGraphFull } from '../../../src/repo/graph/getDependencyGraphFull'
import { getExamplesDependentOnChangesSinceBaseCommit } from '../../../src/lib/examples/getExamplesDependentOnChangesSinceBaseCommit'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/lib/examples/exampleFilesOfRepo', () => {
  return {
    exampleFilesOfRepo: () => {
      return Promise.resolve([A, B, T])
    },
  }
})
vi.mock('../../../src/lib/test/getChangedFilesSinceBaseCommit')
vi.mock('../../../src/repo/graph/getDependencyGraphFull')
vi.mock('../../../src/repo/files/expandGlobs')
vi.mock('../../../src/repo/config/loadRepoGlobs', () => {
  return {
    loadRepoGlobs: () => {
      return Promise.resolve({ tests: { config: [] } })
    },
  }
})

const A = 'libs/x/examples/a.example.ts'
const B = 'libs/x/examples/b.example.ts'
const T = 'libs/x/examples/T.example.ts'
const IMPORTS = {
  [A]: ['libs/x/src/a.ts'],
  [B]: ['libs/x/src/b.ts'],
  [T]: ['libs/x/src/types/T.ts'],
  'libs/x/src/a.ts': ['libs/x/src/deep.ts'],
  'libs/x/src/b.ts': [A],
  'libs/x/src/deep.ts': [],
  'libs/x/src/types/T.ts': [],
} as const

function reachedBy(changed: string[] | undefined) {
  vi.mocked(getChangedFilesSinceBaseCommit).mockResolvedValue(changed)
  vi.mocked(getDependencyGraphFull).mockResolvedValue(graphOfExamples())
  vi.mocked(expandGlobs).mockResolvedValue(['repo.config.ts'])
  return getExamplesDependentOnChangesSinceBaseCommit()
}

function graphOfExamples() {
  const graph = createTestGraph([], IMPORTS)
  // The example of a type imports it as one, and a link to an example is one
  for (const file of [T, 'libs/x/src/b.ts']) {
    graph.modules.get(file)!.dependencies[0]!.typeOnly = true
  }
  return graph
}

describe(getExamplesDependentOnChangesSinceBaseCommit.name, () => {
  it('should give the examples that changed and those that import a changed file, directly or through others', async () => {
    await expect(reachedBy([B])).resolves.toEqual([B])
    await expect(reachedBy(['libs/x/src/a.ts'])).resolves.toEqual([A])
    await expect(reachedBy(['libs/x/src/deep.ts'])).resolves.toEqual([A])
    await expect(reachedBy(['README.md'])).resolves.toEqual([])
    expect(getDependencyGraphFull).toHaveBeenCalledWith({ includeExamples: true })
  })

  it('should not follow the link of a file to an example', async () => {
    await expect(reachedBy([A])).resolves.toEqual([A])
  })

  it('should give the example of a type that changed', async () => {
    await expect(reachedBy(['libs/x/src/types/T.ts'])).resolves.toEqual([T])
  })

  it('should give every example when a file that decides every test changed, and when there is no base commit', async () => {
    await expect(reachedBy(['repo.config.ts'])).resolves.toEqual([A, B, T])
    await expect(reachedBy(undefined)).resolves.toEqual([A, B, T])
  })

  it('should give paths', () => {
    expectTypeOf(getExamplesDependentOnChangesSinceBaseCommit).toEqualTypeOf<() => Promise<string[]>>()
  })
})
