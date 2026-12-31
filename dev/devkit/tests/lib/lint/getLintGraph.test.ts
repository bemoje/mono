import type { LintGraph } from '../../../src/lib/lint/LintGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getLintGraph } from '../../../src/lib/lint/getLintGraph'
import { getLintStamps } from '../../../src/lib/lint/getLintStamps'
import { it } from 'vitest'
import repo from '../../../../../repo.config.ts'
import { vi } from 'vitest'

vi.mock('../../../src/repo/files/listRepoFiles', () => {
  return {
    listRepoFiles: () => {
      return ['repo.config.ts', 'eslint.config.ts', WORKER]
    },
  }
})
vi.mock('../../../src/lib/lint/getLintImports', () => {
  return {
    getLintImports: () => {
      return { imports: {}, unknown: [], hashes: {} }
    },
  }
})

const WORKER = 'dev/devkit/src/lib/lint/eslintWorker.ts'

describe(getLintGraph.name, () => {
  it('should count the program that runs ESLint as a global file, so that a change of it lints every file', async () => {
    const graph = await getLintGraph(String, undefined)
    expect(graph.global).toContain(WORKER)
    const before = getLintStamps(graph, String).files
    const after = getLintStamps(graph, (file) => {
      return file === WORKER ? 'changed' : file
    }).files
    expect(graph.files).toContain('repo.config.ts')
    for (const file of graph.files) {
      expect(after.get(file)?.stamp).not.toBe(before.get(file)?.stamp)
    }
  })

  it('should count the root package.json, whose scripts the config reads, as a global file', async () => {
    const graph = await getLintGraph(String, undefined)
    expect(graph.global).toContain(repo.root.packageJson)
  })

  it('should give a graph', () => {
    expectTypeOf(getLintGraph).returns.resolves.toEqualTypeOf<LintGraph>()
  })
})
