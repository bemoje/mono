// The template, repo.config.ts, the README and the TSDoc of every lib, and the installed packages
// @reads docs/readmeTemplate.md repo.config.ts libs/*/README.md libs/*/src/**/*.ts yarn.lock **/package.json

import { afterEach } from 'vitest'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { loadRepoConfig } from '@bemoje/monorepo/loadRepoConfig'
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

  it('should fill the table of the semantic extname prefixes from the descriptions of repo.config.ts', async () => {
    const summaryPath = upath.join(getRepoRootDirpath(), '.dist/coverage/coverage-summary.json')
    const metric = { total: 10, covered: 5, pct: 50 }
    const { existsSync, readJson } = fs
    vi.spyOn(fs, 'existsSync').mockImplementation((path) => path === summaryPath || existsSync(path))
    vi.spyOn(fs, 'readJson').mockImplementation(async (path, options) =>
      path === summaryPath
        ? { total: { lines: metric, functions: metric, branches: metric } }
        : readJson(path, options)
    )
    const { semanticExtnamePrefixes } = await loadRepoConfig(getRepoRootDirpath())
    const readme = await renderReadme()
    expect(readme).not.toContain('<!-- SEMANTIC_EXTNAME_PREFIX_TABLE -->')
    expect(readme).toMatch(/\| Prefix +\| Description +\|/)
    const rows = readme.split('\n').filter((line) => line.startsWith('| `.'))
    expect(
      rows.map((row) =>
        row
          .split('|')
          .map((cell) => cell.trim())
          .slice(1, 3)
      )
    ).toEqual(
      Object.entries(semanticExtnamePrefixes).map(([prefix, description]) => [`\`.${prefix}.\``, description])
    )
  })
})
