// The worker thread that reads the imports is started by its file, not imported
// @reads dev/devkit/src/repo/graph/cruiseWorker.ts
import { createDependencyGraph } from '../../../src/repo/graph/createDependencyGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'

describe(createDependencyGraph.name, () => {
  it('should follow what the config of vitest loads with tsImport as imports, which the tests depend on', async () => {
    const config = 'vitest.config.ts'
    const loaded = [...fs.readFileSync(config, 'utf8').matchAll(/tsImport\('(@[^']+)'/g)].map((match) => {
      return match[1]
    })
    const graph = await createDependencyGraph({ entries: [config], includeConfigs: true })
    const imported = graph.modules.get(config)?.dependencies.filter(({ typeOnly }) => {
      return !typeOnly
    })
    expect(loaded.length).toBeGreaterThan(0)
    for (const specifier of loaded) {
      expect(imported).toContainEqual(expect.objectContaining({ specifier, kind: 'workspace' }))
    }
  })

  // Two cruises, each a worker that loads TypeScript: over 5 s while the whole suite runs
  it('should leave out example files unless includeExamples is set', { timeout: 30_000 }, async () => {
    const entries = ['libs/fs/examples/getFileAge.example.ts']
    expect((await createDependencyGraph({ entries })).modules.has(entries[0])).toBe(false)
    expect((await createDependencyGraph({ entries, includeExamples: true })).modules.has(entries[0])).toBe(true)
  })
})
