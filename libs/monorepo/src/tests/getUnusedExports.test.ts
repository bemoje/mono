import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { findWorkspace } from '../findWorkspace'
import { getUnusedExports } from '../getUnusedExports'
import { it } from 'vitest'

describe(getUnusedExports.name, () => {
  it('should give an entry for each lib asked for, with the files of its src that are its exports', async () => {
    const lib = findWorkspace('stacktrace')!
    const [result, ...others] = await getUnusedExports([lib])
    const exported = Object.keys(lib.packageJson.exports as object).filter((key) => {
      return key !== '.' && key !== './enable'
    })
    expect(others).toEqual([])
    expect(result.workspace).toBe(lib)
    expect(result.exportCount).toBe(exported.length)
    for (const { file } of [...result.unused, ...result.onlyInsideLib]) {
      expect(fs.existsSync(file)).toBe(true)
    }
  })

  it('should not report a side-effect entry, as an export or as a dead file', async () => {
    const [result] = await getUnusedExports([findWorkspace('stacktrace')!])
    const reported = [...result.unused, ...result.onlyInsideLib].map(({ name }) => {
      return name
    })
    expect(reported).not.toContain('enable')
    expect(result.deadFiles).not.toContain('libs/stacktrace/src/internal/enable.ts')
  })

  it('should not report the entries of an app, those that knip.config.ts declares, or what they import', async () => {
    const [work] = await getUnusedExports([findWorkspace('work')!])
    expect(work.exportCount).toBe(0)
    for (const file of ['apps/work/src/main.ts', 'apps/work/src/hook.ts', 'apps/work/site/src/main.ts']) {
      expect(work.deadFiles).not.toContain(file)
    }
  })

  it('should read the .vue files of the site of the work app, so that what they import is used', async () => {
    const [work] = await getUnusedExports([findWorkspace('work')!])
    expect(
      work.deadFiles.filter((file) => {
        return file.startsWith('apps/work/site/')
      })
    ).toEqual([])
  })

  it('should report every lib and app but the playground by default', async () => {
    const reported = (await getUnusedExports()).map(({ workspace }) => {
      return workspace.name
    })
    expect(reported).toContain('@bemoje/work')
    expect(reported).toContain('@bemoje/monorepo')
    expect(reported).not.toContain('@bemoje/playground')
  })
})
