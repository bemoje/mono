// The template, repo.config.ts, the README and the TSDoc of every lib, and the installed packages
// @reads docs/readmeTemplate.md repo.config.ts libs/*/README.md libs/*/src/**/*.ts yarn.lock **/package.json

import { afterEach } from 'vitest'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getConfigFileNamesByKey } from '@bemoje/monorepo/getConfigFileNamesByKey'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaceKind } from '@bemoje/monorepo/getWorkspaceKind'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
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
    await expect(renderReadme(vi.fn())).rejects.toThrow(
      'Coverage summary not found. Please run "yarn test-coverage" first.'
    )
    expect(checkLibsTsDoc).not.toHaveBeenCalled()
    expect(outputFileIfChanged).not.toHaveBeenCalled()
  })

  it('should read the coverage summary from .dist/coverage, where vitest writes the report', async () => {
    expect(await renderWithCoverage()).toContain('| Lines     | 10    | 5       | 50%        |')
  })

  it('should fill the table of the semantic extname prefixes from the descriptions of repo.config.ts', async () => {
    const { semanticExtnamePrefixes } = (await loadRepoConfig(getRepoRootDirpath())).config
    const readme = await renderWithCoverage()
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

  it('should list the apps, each with the description of its package.json', async () => {
    const readme = await renderWithCoverage()
    const apps = getWorkspaces().filter((workspace) => getWorkspaceKind(workspace) === 'app')
    expect(apps.length).toBeGreaterThan(1)
    expect(readme).not.toContain('<!-- APPS_LIST -->')
    for (const { relativePath, packageJson } of apps) {
      expect(packageJson.description, relativePath).toBeTruthy()
      expect(readme).toContain(
        `\n- [${upath.basename(relativePath)}](/${relativePath}/README.md) - ${packageJson.description}\n`
      )
    }
  })

  it('should fill the table of the config files by what they configure from repo.config.ts', async () => {
    const { config } = await loadRepoConfig(getRepoRootDirpath())
    const readme = await renderWithCoverage()
    expect(readme).not.toContain('<!-- CONFIG_FILES_TABLE -->')
    expect(rowsOf(readme, 'Configures')).toEqual(
      Object.entries(getConfigFileNamesByKey(config)).map(([key, { root, workspace }]) => [
        key,
        root.map((name) => `\`${name}\``).join(', '),
        workspace.map((name) => `\`${name}\``).join(', '),
      ])
    )
  })

  it('should fill the table of the workspaces by their kind', async () => {
    const readme = await renderWithCoverage()
    const workspaces = getWorkspaces()
    const named = (kind: string | undefined) =>
      workspaces
        .filter((workspace) => getWorkspaceKind(workspace) === kind)
        .map(({ relativePath }) => `\`${relativePath}\``)
        .join(', ')
    expect(readme).not.toContain('<!-- WORKSPACES_TABLE -->')
    expect(rowsOf(readme, 'Kind')).toEqual([
      ['lib', named('lib')],
      ['app', named('app')],
      ['no kind', named(undefined)],
    ])
  })
})

/** Renders the README with a coverage summary, which a fresh checkout does not have. */
async function renderWithCoverage(): Promise<string> {
  const summaryPath = upath.join(getRepoRootDirpath(), '.dist/coverage/coverage-summary.json')
  const metric = { total: 10, covered: 5, pct: 50 }
  const { existsSync, readJson } = fs
  vi.spyOn(fs, 'existsSync').mockImplementation((path) => path === summaryPath || existsSync(path))
  vi.spyOn(fs, 'readJson').mockImplementation(async (path, options) =>
    path === summaryPath
      ? { total: { lines: metric, functions: metric, branches: metric } }
      : readJson(path, options)
  )
  // repo.config.ts of this repo has no problem to warn of
  const warn = vi.fn()
  const readme = await renderReadme(warn)
  expect(warn).not.toHaveBeenCalled()
  return readme
}

/** The cells of the rows of the markdown table whose first header is `header`, without its header and divider. */
function rowsOf(markdown: string, header: string): string[][] {
  const lines = markdown.split('\n')
  const start = lines.findIndex((line) => new RegExp(`^\\| ${header} +\\|`).test(line))
  expect(start, header).toBeGreaterThan(-1)
  const end = lines.findIndex((line, index) => index > start && !line.startsWith('|'))
  return lines.slice(start + 2, end).map((row) =>
    row
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim())
  )
}
