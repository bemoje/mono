import { afterEach } from 'vitest'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { outputFileIfChanged } from './outputFileIfChanged'
import { renderReadme } from './renderReadme'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('./outputFileIfChanged', () => ({ outputFileIfChanged: vi.fn() }))
vi.mock('@bemoje/monorepo/checkLibsTsDoc', () => ({ checkLibsTsDoc: vi.fn(() => ({ exports: [] })) }))

describe(renderReadme.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should fail before it reads or writes the README of a lib when the coverage summary is missing', async () => {
    const existsSync = fs.existsSync
    vi.spyOn(fs, 'existsSync').mockImplementation(
      (path) => !String(path).endsWith('coverage-summary.json') && existsSync(path)
    )
    await expect(renderReadme()).rejects.toThrow(
      'Coverage summary not found. Please run "yarn test-coverage" first.'
    )
    expect(checkLibsTsDoc).not.toHaveBeenCalled()
    expect(outputFileIfChanged).not.toHaveBeenCalled()
  })

  it('should read the coverage summary from .dist/coverage, where vitest writes the report', async () => {
    const summaryPath = upath.join(getRepoRootDirpath(), '.dist/coverage/coverage-summary.json')
    const metric = { total: 10, covered: 5, pct: 50 }
    const { existsSync, readJson } = fs
    vi.spyOn(fs, 'existsSync').mockImplementation((path) => path === summaryPath || existsSync(path))
    vi.spyOn(fs, 'readJson').mockImplementation(async (path, options) =>
      path === summaryPath
        ? { total: { lines: metric, functions: metric, branches: metric } }
        : readJson(path, options)
    )
    expect(await renderReadme()).toContain('| Lines     | 10    | 5       | 50%        |')
  })
})
