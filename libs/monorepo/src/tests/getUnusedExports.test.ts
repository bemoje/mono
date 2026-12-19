import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getUnusedExports } from '../getUnusedExports'
import { it } from 'vitest'
import type { UnusedExports } from '../types/UnusedExports'

// The whole import graph of the repo is built once for the file: it takes seconds, more on a busy machine
const BUILD_TIMEOUT = 120_000

describe(getUnusedExports.name, () => {
  let results: UnusedExports[]
  const of = (name: string) => {
    return results.find(({ workspace }) => {
      return workspace.name === name
    })!
  }

  beforeAll(async () => {
    results = await getUnusedExports()
  }, BUILD_TIMEOUT)

  it('should report every lib and app but the playground by default', () => {
    const names = results.map(({ workspace }) => {
      return workspace.name
    })
    expect(names).toContain('@bemoje/work')
    expect(names).toContain('@bemoje/monorepo')
    expect(names).not.toContain('@bemoje/playground')
  })

  it('should count the files of a lib that are its exports, and name files that are there', () => {
    const lib = of('@bemoje/stacktrace')
    const exported = Object.keys(lib.workspace.packageJson.exports as object).filter((key) => {
      return key !== '.' && key !== './enable'
    })
    expect(lib.exportCount).toBe(exported.length)
    for (const { file } of [...lib.unused, ...lib.onlyInsideLib]) {
      expect(fs.existsSync(file)).toBe(true)
    }
  })

  it('should not report a side-effect entry, as an export or as a dead file', () => {
    const lib = of('@bemoje/stacktrace')
    const reported = [...lib.unused, ...lib.onlyInsideLib].map(({ name }) => {
      return name
    })
    expect(reported).not.toContain('enable')
    expect(lib.deadFiles).not.toContain('libs/stacktrace/src/internal/enable.ts')
  })

  it('should not report the entries of an app, those that knip.config.ts declares, or what they import', () => {
    const work = of('@bemoje/work')
    expect(work.exportCount).toBe(0)
    for (const file of ['apps/work/src/main.ts', 'apps/work/src/hook.ts', 'apps/work/site/src/main.ts']) {
      expect(work.deadFiles).not.toContain(file)
    }
  })

  it('should read the .vue files of the site of the work app, so that what they import is used', () => {
    expect(
      of('@bemoje/work').deadFiles.filter((file) => {
        return file.startsWith('apps/work/site/')
      })
    ).toEqual([])
  })
})
