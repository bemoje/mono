import type { IndexBuild } from '../actions/buildIndex/IndexBuild'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { saveIndex } from '../actions/buildIndex/saveIndex'
import { summarizeBuild } from '../actions/buildIndex/summarizeBuild'
import { testConfig } from './helpers/testConfig'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

/** The summary of a build that found the paths, three seconds after it started. */
async function summarize(fspaths: string[], fileExtensions?: Record<string, number>) {
  const config = testConfig()
  const filter = {
    dir: () => {
      return true
    },
    file: () => {
      return true
    },
  }
  const build: IndexBuild = { config, filter, log: () => {}, fspaths, fileExtensions }
  const indexDirpath = await saveIndex(config, Date.now(), fspaths)
  return summarizeBuild(build, indexDirpath, Date.now() - 3000)
}

describe(summarizeBuild.name, () => {
  it('should say how many files are indexed, how large the index is and how long the build took', async () => {
    const fspaths = Array.from({ length: 20_000 }, (_, i) => {
      return `/a/file-${i}.ts`
    })
    expect(await summarize(fspaths)).toEqual({ filesIndexed: 20_000, indexSizeMB: 0.4, completedInSeconds: 3 })
  })

  it('should say the counts first, the most first, of a build that counted', async () => {
    const summary = await summarize(['/a/x.md', '/a/y.ts', '/a/z.ts'], { '.md': 1, '.ts': 2 })
    expect(Object.keys(summary)).toEqual([
      'fileExtensions',
      'fileTypes',
      'filesIndexed',
      'indexSizeMB',
      'completedInSeconds',
    ])
    expect(Object.entries(summary.fileExtensions as object)).toEqual([
      ['.ts', 2],
      ['.md', 1],
    ])
    expect(Object.entries(summary.fileTypes as object)[0]).toEqual(['ts', 2])
  })

  it('should say the counts of a build that counted and found nothing', async () => {
    expect(await summarize([], {})).toMatchObject({ fileExtensions: {}, filesIndexed: 0 })
  })
})
