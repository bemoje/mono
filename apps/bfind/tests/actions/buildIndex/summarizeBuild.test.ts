import { beforeEach } from 'vitest'
import { afterEach } from 'vitest'
import type { IndexBuild } from '../../../src/actions/buildIndex/IndexBuild'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { saveIndex } from '../../../src/actions/buildIndex/saveIndex'
import { summarizeBuild } from '../../../src/actions/buildIndex/summarizeBuild'
import { testRecipe } from '../../helpers/testRecipe'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

/** The summary of a build that found the paths, three seconds after it started. */
const NOW = 1_000_000

async function summarize(fspaths: string[], fileExtensions?: Record<string, number>) {
  const recipe = testRecipe()
  const filter = {
    dir: () => {
      return true
    },
    file: () => {
      return true
    },
  }
  const build: IndexBuild = { settings: recipe.settings, filter, log: () => {}, fspaths, fileExtensions }
  const indexDirpath = await saveIndex(recipe, NOW, fspaths)
  return summarizeBuild(build, indexDirpath, NOW - 3000)
}

describe(summarizeBuild.name, () => {
  // Only the date: what saves the index runs on the real timers
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('should say how many files are indexed, how large the index is and how long the build took', async () => {
    const fspaths = Array.from({ length: 20_000 }, (_, i) => {
      return `/a/file-${i}.ts`
    })
    expect(await summarize(fspaths)).toEqual({ filesIndexed: 20_000, indexSizeMB: 0.4, completedInSeconds: 3 })
  })

  it('should say the counts first, the most first, of a build that counted', async () => {
    const summary = await summarize(['/a/x.md', '/a/y.ts', '/a/z.ts'], { '.md': 1, '.ts': 2 })
    expect(Object.keys(summary)).toEqual(['fileExtensions', 'filesIndexed', 'indexSizeMB', 'completedInSeconds'])
    expect(Object.entries(summary.fileExtensions as object)).toEqual([
      ['.ts', 2],
      ['.md', 1],
    ])
  })

  it('should say the counts that are equal by the extension, in whatever order they were found', async () => {
    const summary = await summarize(['/a/x'], { '.ts': 2, '.md': 1, '': 1, '.json': 2, '.a': 1 })
    expect(Object.keys(summary.fileExtensions as object)).toEqual(['.json', '.ts', '', '.a', '.md'])
  })

  it('should say the counts of a build that counted and found nothing', async () => {
    expect(await summarize([], {})).toMatchObject({ fileExtensions: {}, filesIndexed: 0 })
  })
})
